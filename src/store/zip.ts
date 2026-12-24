/** Un fichier ZIP sans compression : simple, lisible partout, et les photos sont déjà compressées. */
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export function crc32(b: Uint8Array): number { let c = 0xffffffff; for (const v of b) c = TABLE[(c ^ v) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

export class ZipWriter {
  private parts: BlobPart[] = []; private dir: Uint8Array<ArrayBuffer>[] = []; private at = 0;
  add(name: string, data: Uint8Array<ArrayBuffer>): void {
    const n = new TextEncoder().encode(name), crc = crc32(data);
    const head = (sig: number, central: boolean) => {
      const h = new Uint8Array((central ? 46 : 30) + n.length), v = new DataView(h.buffer); let o = 0;
      const u16 = (x: number) => { v.setUint16(o, x, true); o += 2; }, u32 = (x: number) => { v.setUint32(o, x, true); o += 4; };
      u32(sig); if (central) u16(20); u16(20); u16(0x0800); u16(0); u16(0); u16(0x21); u32(crc); u32(data.length); u32(data.length); u16(n.length); u16(0);
      if (central) { u16(0); u16(0); u16(0); u32(0); u32(this.at); }
      h.set(n, o); return h;
    };
    this.dir.push(head(0x02014b50, true));
    const local = head(0x04034b50, false);
    // Un Blob par morceau : le navigateur peut le sortir de la mémoire vive.
    this.parts.push(new Blob([local, data])); this.at += local.length + data.length;
  }
  finish(): Blob {
    const size = this.dir.reduce((s, d) => s + d.length, 0), e = new Uint8Array(22), v = new DataView(e.buffer);
    v.setUint32(0, 0x06054b50, true); v.setUint16(8, this.dir.length, true); v.setUint16(10, this.dir.length, true); v.setUint32(12, size, true); v.setUint32(16, this.at, true);
    return new Blob([...this.parts, ...this.dir, e], { type: 'application/zip' });
  }
}
export interface Entry { offset: number; size: number; crc: number }
export async function listZip(f: Blob): Promise<Map<string, Entry>> {
  const tail = new Uint8Array(await f.slice(Math.max(0, f.size - 66_000)).arrayBuffer()), tv = new DataView(tail.buffer);
  let e = tail.length - 22; while (e >= 0 && tv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Pas un fichier ZIP');
  const n = tv.getUint16(e + 10, true), size = tv.getUint32(e + 12, true), at = tv.getUint32(e + 16, true);
  const d = new Uint8Array(await f.slice(at, at + size).arrayBuffer()), v = new DataView(d.buffer), out = new Map<string, Entry>();
  for (let i = 0, o = 0; i < n; i++) {
    if (v.getUint32(o, true) !== 0x02014b50) throw new Error('ZIP abîmé');
    const nl = v.getUint16(o + 28, true), name = new TextDecoder().decode(d.subarray(o + 46, o + 46 + nl));
    if (v.getUint16(o + 10, true) !== 0) throw new Error('ZIP compressé : ce n’est pas un fichier de cette app');
    out.set(name, { offset: v.getUint32(o + 42, true), size: v.getUint32(o + 24, true), crc: v.getUint32(o + 16, true) });
    o += 46 + nl + v.getUint16(o + 30, true) + v.getUint16(o + 32, true);
  }
  return out;
}
export async function readEntry(f: Blob, e: Entry): Promise<ArrayBuffer> {
  const h = new DataView(await f.slice(e.offset, e.offset + 30).arrayBuffer());
  const start = e.offset + 30 + h.getUint16(26, true) + h.getUint16(28, true), b = await f.slice(start, start + e.size).arrayBuffer();
  if (crc32(new Uint8Array(b)) !== e.crc) throw new Error('Fichier abîmé');
  return b;
}
