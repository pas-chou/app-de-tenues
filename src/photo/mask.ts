/** Calculs sur le masque de détourage. Aucun accès à la page : testable et utilisable hors de l'écran. */
import { rgbToHex, rgbToLab } from '../engine/color';

export type Gray = Float32Array;

export function normalize(a: Gray): Gray {
  let lo = Infinity, hi = -Infinity;
  for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const k = hi - lo > 1e-6 ? 1 / (hi - lo) : 0;
  return a.map((v) => (v - lo) * k);
}

/** Garde la plus grande forme, et celles qui font au moins un quart d'elle (une paire de chaussures = deux formes). */
export function keepMain(a: Gray, w: number, h: number, threshold = 0.5): Gray {
  const label = new Int32Array(w * h), sizes = [0], stack = new Int32Array(w * h);
  for (let s = 0; s < a.length; s++) {
    if (a[s]! < threshold || label[s]) continue;
    const id = sizes.length; let top = 0, n = 0;
    stack[top++] = s; label[s] = id;
    while (top) {
      const p = stack[--top]!, x = p % w; n++;
      const visit = (q: number) => { if (a[q]! >= threshold && !label[q]) { label[q] = id; stack[top++] = q; } };
      if (x > 0) visit(p - 1); if (x < w - 1) visit(p + 1); if (p >= w) visit(p - w); if (p < a.length - w) visit(p + w);
    }
    sizes.push(n);
  }
  const max = Math.max(...sizes), ok = sizes.map((n) => n >= max * 0.25 && n > 0);
  // Les pixels faibles autour d'une forme gardée restent, pour un bord doux.
  const near = new Uint8Array(w * h), R = 2;
  for (let p = 0; p < a.length; p++) if (ok[label[p]!]) {
    const x = p % w, y = (p / w) | 0;
    for (let j = Math.max(0, y - R); j <= Math.min(h - 1, y + R); j++) for (let i = Math.max(0, x - R); i <= Math.min(w - 1, x + R); i++) near[j * w + i] = 1;
  }
  return a.map((v, p) => (label[p] ? (ok[label[p]!] ? v : 0) : near[p] ? v : 0));
}

export function resize(a: Gray, w: number, h: number, W: number, H: number): Gray {
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const fy = Math.max(0, Math.min(h - 1, ((y + 0.5) * h) / H - 0.5)), y0 = fy | 0, y1 = Math.min(h - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < W; x++) {
      const fx = Math.max(0, Math.min(w - 1, ((x + 0.5) * w) / W - 0.5)), x0 = fx | 0, x1 = Math.min(w - 1, x0 + 1), tx = fx - x0;
      out[y * W + x] = (a[y0 * w + x0]! * (1 - tx) + a[y0 * w + x1]! * tx) * (1 - ty) + (a[y1 * w + x0]! * (1 - tx) + a[y1 * w + x1]! * tx) * ty;
    }
  }
  return out;
}

function boxBlur(a: Gray, w: number, h: number, r: number): Gray {
  const t = new Float32Array(a.length), out = new Float32Array(a.length);
  for (let y = 0; y < h; y++) {
    let s = 0, n = 0; const o = y * w;
    for (let x = 0; x < Math.min(r, w); x++) { s += a[o + x]!; n++; }
    for (let x = 0; x < w; x++) { if (x + r < w) { s += a[o + x + r]!; n++; } if (x - r - 1 >= 0) { s -= a[o + x - r - 1]!; n--; } t[o + x] = s / n; }
  }
  for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let y = 0; y < Math.min(r, h); y++) { s += t[y * w + x]!; n++; }
    for (let y = 0; y < h; y++) { if (y + r < h) { s += t[(y + r) * w + x]!; n++; } if (y - r - 1 >= 0) { s -= t[(y - r - 1) * w + x]!; n--; } out[y * w + x] = s / n; }
  }
  return out;
}
/** Filtre guidé : recale le bord du masque sur les vrais bords de la photo. */
export function guided(mask: Gray, guide: Gray, w: number, h: number, r: number, eps: number): Gray {
  const mul = (a: Gray, b: Gray) => a.map((v, i) => v * b[i]!);
  const mI = boxBlur(guide, w, h, r), mP = boxBlur(mask, w, h, r), II = boxBlur(mul(guide, guide), w, h, r), IP = boxBlur(mul(guide, mask), w, h, r);
  const a = new Float32Array(mask.length), b = new Float32Array(mask.length);
  for (let i = 0; i < a.length; i++) { a[i] = (IP[i]! - mI[i]! * mP[i]!) / (II[i]! - mI[i]! ** 2 + eps); b[i] = mP[i]! - a[i]! * mI[i]!; }
  const mA = boxBlur(a, w, h, r), mB = boxBlur(b, w, h, r);
  return guide.map((v, i) => mA[i]! * v + mB[i]!);
}
const smooth = (v: number, lo: number, hi: number) => { const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
export const harden = (a: Gray, lo = 0.42, hi = 0.72): Gray => a.map((v) => smooth(v, lo, hi));
export const coverage = (a: Gray) => a.reduce((s, v) => s + (v > 0.5 ? 1 : 0), 0) / a.length;
export function overlap(a: Gray, b: Gray): number {
  let i = 0, u = 0; for (let p = 0; p < a.length; p++) { const x = a[p]! > 0.5, y = b[p]! > 0.5; if (x && y) i++; if (x || y) u++; } return u ? i / u : 0;
}

/** Secours : enlève un fond uni en partant des bords. `even` dit si le fond est vraiment uni. */
export function fromBorder(rgba: Uint8ClampedArray, w: number, h: number): { mask: Gray; even: boolean } {
  const lab = new Float32Array(w * h * 3);
  for (let p = 0; p < w * h; p++) { const l = rgbToLab(rgba[p * 4]!, rgba[p * 4 + 1]!, rgba[p * 4 + 2]!); lab[p * 3] = l[0]; lab[p * 3 + 1] = l[1]; lab[p * 3 + 2] = l[2]; }
  const edge: number[] = [];
  for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) edge.push(y * w, y * w + w - 1);
  const med = [0, 1, 2].map((c) => edge.map((p) => lab[p * 3 + c]!).sort((a, b) => a - b)[edge.length >> 1]!);
  // La clarté compte moins que la teinte : l'ombre du vêtement fait partie du fond.
  const dist = (p: number, q: ArrayLike<number>, o = 0) => Math.hypot((lab[p * 3]! - q[o]!) * 0.7, lab[p * 3 + 1]! - q[o + 1]!, lab[p * 3 + 2]! - q[o + 2]!);
  const spread = edge.map((p) => dist(p, med)).sort((a, b) => a - b)[Math.floor(edge.length * 0.85)]!;
  const far = Math.max(12, Math.min(26, spread * 2.2)), step = Math.max(3, Math.min(7, spread));
  const bg = new Uint8Array(w * h), stack: number[] = [];
  for (const p of edge) if (!bg[p] && dist(p, med) < far) { bg[p] = 1; stack.push(p); }
  while (stack.length) {
    const p = stack.pop()!, x = p % w;
    for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
      if (q < 0 || q >= bg.length || bg[q]) continue;
      if (dist(q, med) < far && dist(q, lab, p * 3) < step * 2) { bg[q] = 1; stack.push(q); }
    }
  }
  const raw = new Float32Array(w * h); for (let p = 0; p < raw.length; p++) raw[p] = bg[p] ? 0 : 1;
  return { mask: harden(boxBlur(keepMain(raw, w, h), w, h, 1), 0.45, 0.95), even: spread < 7 };
}

export function luma(rgba: Uint8ClampedArray): Gray {
  const g = new Float32Array(rgba.length / 4);
  for (let p = 0; p < g.length; p++) g[p] = (0.299 * rgba[p * 4]! + 0.587 * rgba[p * 4 + 1]! + 0.114 * rgba[p * 4 + 2]!) / 255;
  return g;
}

/** Du masque 320 × 320 du modèle au masque final. */
export function finish(raw: Gray | null, n: number, rgba: Uint8ClampedArray, w: number, h: number): { mask: Gray; method: 'modele' | 'fond' } {
  const border = fromBorder(rgba, w, h), bc = coverage(border.mask), borderOk = bc > 0.03 && bc < 0.93;
  if (raw) {
    const small = keepMain(normalize(raw), n, n);
    const big = harden(guided(resize(small, n, n, w, h), luma(rgba), w, h, Math.max(3, Math.round(Math.max(w, h) / 160)), 1e-4));
    const c = coverage(big);
    if (c > 0.02 && c < 0.97) {
      if (!borderOk || !border.even || overlap(border.mask, big) < 0.8) return { mask: keepMain(big, w, h), method: 'modele' };
      // Fond uni : le modèle décide du dedans et du dehors, la photo affine seulement la bande du bord.
      const near = boxBlur(big, w, h, Math.max(3, Math.round(Math.max(w, h) / 90)));
      // Les deux méthodes sont presque d'accord : un trou vu par la photo (entre deux jambes) est un vrai trou.
      const gaps = overlap(border.mask, big) > 0.93;
      return { mask: keepMain(big.map((v, i) => (near[i]! > 0.985 && !gaps ? 1 : near[i]! < 0.03 ? 0 : Math.min(border.mask[i]!, Math.max(v, near[i]! > 0.5 ? 1 : 0)))), w, h), method: 'modele' };
    }
  }
  return borderOk ? { mask: border.mask, method: 'fond' } : { mask: new Float32Array(w * h).fill(1), method: 'fond' };
}

export function bounds(a: ArrayLike<number>, w: number, h: number, min = 0.12): { x: number; y: number; w: number; h: number } | null {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y * w + x]! > min) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Couleur principale du vêtement : le plus gros groupe de couleurs proches, sans les bords ni les ombres. */
export function mainColor(rgba: Uint8ClampedArray, mask: ArrayLike<number>): string {
  const labs: [number, number, number, number][] = [], step = Math.max(1, Math.floor(mask.length / 9000));
  for (let p = 0; p < mask.length; p += step) if (mask[p]! > 0.95) { const l = rgbToLab(rgba[p * 4]!, rgba[p * 4 + 1]!, rgba[p * 4 + 2]!); labs.push([l[0], l[1], l[2], p]); }
  if (!labs.length) return '#8d9095';
  const K = Math.min(5, labs.length), cs = Array.from({ length: K }, (_, i) => labs[Math.floor(((i + 0.5) * labs.length) / K)]!.slice(0, 3) as number[]);
  const own = new Int32Array(labs.length);
  // Les plis changent la clarté, pas la teinte.
  const d = (a: ArrayLike<number>, b: ArrayLike<number>) => ((a[0]! - b[0]!) * 0.5) ** 2 + (a[1]! - b[1]!) ** 2 + (a[2]! - b[2]!) ** 2;
  for (let it = 0; it < 10; it++) {
    const sum = cs.map(() => [0, 0, 0, 0]);
    labs.forEach((l, i) => { let b = 0; for (let k = 1; k < K; k++) if (d(l, cs[k]!) < d(l, cs[b]!)) b = k; own[i] = b; const s = sum[b]!; s[0]! += l[0]; s[1]! += l[1]; s[2]! += l[2]; s[3]!++; });
    sum.forEach((s, k) => { if (s[3]) cs[k] = [s[0]! / s[3]!, s[1]! / s[3]!, s[2]! / s[3]!]; });
  }
  const count = cs.map((_, k) => own.filter((o) => o === k).length);
  // Réunit les groupes de même teinte avant de choisir le plus gros.
  const weight = cs.map((c, k) => cs.reduce((s, e, j) => s + (d(c, e) < 120 ? count[j]! : 0), 0) + count[k]! * 0.01);
  const best = weight.indexOf(Math.max(...weight));
  const mine = labs.filter((_, i) => d(cs[own[i]!]!, cs[best]!) < 120).sort((a, b) => a[0] - b[0]);
  // Clarté médiane : ni les plis, ni les reflets.
  const at = Math.floor(mine.length * 0.5), part = mine.slice(Math.max(0, at - 60), at + 60);
  const avg = [0, 1, 2].map((c) => part.reduce((s, l) => s + rgba[l[3] * 4 + c]!, 0) / part.length);
  return rgbToHex(avg[0]!, avg[1]!, avg[2]!);
}
