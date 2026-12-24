/** La toile : les pièces se déplacent, s'agrandissent et tournent au doigt, à la souris ou au clavier. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Garment, OutfitLayout, PiecePos } from '../types';
import { describe } from '../engine/explain';
import { cx, pieceStyle } from './bits';
import { useImage } from './images';
import { arrange, H, W, type Piece } from './layout';

/** Transparence de chaque image, pour toucher le vêtement et pas son cadre. */
const alpha = new Map<string, { w: number; h: number; a: Uint8ClampedArray }>();
function learnAlpha(img: HTMLImageElement): void {
  if (alpha.has(img.src) || !img.naturalWidth) return;
  const w = 56, h = Math.max(8, Math.round((56 * img.naturalHeight) / img.naturalWidth));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(img, 0, 0, w, h);
  alpha.set(img.src, { w, h, a: x.getImageData(0, 0, w, h).data });
}
export function hitTest(pieces: Piece[], urls: Map<string, string>, x: number, y: number): string | null {
  for (let i = pieces.length - 1; i >= 0; i--) {
    const p = pieces[i]!, r = (-p.rot * Math.PI) / 180, dx = x - p.x, dy = y - p.y;
    const u = (dx * Math.cos(r) - dy * Math.sin(r)) / p.w + 0.5, v = (dx * Math.sin(r) + dy * Math.cos(r)) / p.h + 0.5;
    if (u < 0 || u > 1 || v < 0 || v > 1) continue;
    const m = alpha.get(urls.get(p.g.id) ?? '');
    if (!m) return p.g.id;
    if (m.a[(Math.min(m.h - 1, Math.floor(v * m.h)) * m.w + Math.min(m.w - 1, Math.floor(u * m.w))) * 4 + 3]! > 60) return p.g.id;
  }
  return null;
}
export const clampScale = (s: number) => Math.min(1.8, Math.max(0.5, s));
export const clampRot = (r: number) => Math.min(45, Math.max(-45, Math.abs(r) < 1.5 ? 0 : r));

function StagePiece({ p, on, onUrl, onKey, onSelect }: { p: Piece; on: boolean; onUrl: (id: string, u: string) => void; onKey: (e: KeyboardEvent) => void; onSelect: () => void }) {
  const url = useImage(p.g, 'cut');
  return (
    <div class={cx('piece', on && 'on')} style={pieceStyle(p)} role="button" tabIndex={0} aria-pressed={on} aria-label={describe(p.g)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(); } else if (on) onKey(e); }}>
      {url && <img src={url} alt="" draggable={false} onLoad={(e) => { learnAlpha(e.currentTarget); onUrl(p.g.id, e.currentTarget.src); }} />}
    </div>
  );
}

export interface Live { id: string; pos: PiecePos; scale: number }
export function Stage({ list, layout, selected, onSelect, onChange }: {
  list: Garment[]; layout: OutfitLayout; selected: string | null; onSelect: (id: string | null) => void; onChange: (l: Live) => void;
}) {
  const box = useRef<HTMLDivElement>(null), urls = useRef(new Map<string, string>());
  const [live, setLive] = useState<Live | null>(null);
  const liveRef = useRef<Live | null>(null);
  const put = (l: Live | null) => { liveRef.current = l; setLive(l); };
  const pieces = useMemo(() => arrange(
    live ? list.map((g) => (g.id === live.id ? { ...g, scale: live.scale } : g)) : list,
    live ? { ...layout, pos: { ...layout.pos, [live.id]: live.pos } } : layout), [list, layout, live]);
  const ref = useRef({ pieces, selected, list, layout }); ref.current = { pieces, selected, list, layout };
  const now = (id: string): Live => ({ id, pos: ref.current.layout.pos[id] ?? { dx: 0, dy: 0, rot: 0 }, scale: ref.current.list.find((g) => g.id === id)?.scale ?? 1 });

  useEffect(() => {
    const el = box.current!;
    const pts = new Map<number, { x: number; y: number }>();
    let start: { live: Live; pts: { x: number; y: number }[] } | null = null, tap: { x: number; y: number; hit: string | null } | null = null, moved = false;
    const cm = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
    const begin = (id: string) => { start = { live: liveRef.current ?? now(id), pts: [...pts.values()].map((p) => ({ ...p })) }; };
    const down = (e: PointerEvent) => {
      if (e.button > 0) return;
      const p = cm(e); pts.set(e.pointerId, p);
      const sel = ref.current.selected;
      if (pts.size === 1) {
        moved = false;
        const hit = hitTest(ref.current.pieces, urls.current, p.x, p.y);
        tap = { ...p, hit };
        // À la souris, on prend la pièce tout de suite. Au doigt, il faut d'abord la toucher, pour laisser la page défiler.
        if (hit && (e.pointerType === 'mouse' || sel)) { if (hit !== sel) onSelectRef.current(hit); begin(hit); el.setPointerCapture(e.pointerId); }
      } else if (sel && pts.size === 2) { tap = null; begin(liveRef.current?.id ?? sel); el.setPointerCapture(e.pointerId); }
    };
    const move = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      const p = cm(e); pts.set(e.pointerId, p);
      if (tap && Math.hypot(p.x - tap.x, p.y - tap.y) > 2) moved = true;
      if (!start || (!moved && pts.size === 1)) return;
      const a = start.pts, b = [...pts.values()], l = start.live;
      if (a.length >= 2 && b.length >= 2) {
        const mid = (q: typeof b) => ({ x: (q[0]!.x + q[1]!.x) / 2, y: (q[0]!.y + q[1]!.y) / 2 }), ang = (q: typeof b) => Math.atan2(q[1]!.y - q[0]!.y, q[1]!.x - q[0]!.x), len = (q: typeof b) => Math.hypot(q[1]!.x - q[0]!.x, q[1]!.y - q[0]!.y);
        const m0 = mid(a), m1 = mid(b); let turn = ((ang(b) - ang(a)) * 180) / Math.PI; if (turn > 180) turn -= 360; if (turn < -180) turn += 360;
        put({ id: l.id, scale: clampScale((l.scale * len(b)) / Math.max(1, len(a))), pos: { dx: l.pos.dx + m1.x - m0.x, dy: l.pos.dy + m1.y - m0.y, rot: clampRot(l.pos.rot + turn) } });
      } else if (a[0] && b[0]) put({ ...l, pos: { ...l.pos, dx: l.pos.dx + b[0].x - a[0].x, dy: l.pos.dy + b[0].y - a[0].y } });
    };
    const up = (e: PointerEvent) => {
      if (!pts.delete(e.pointerId)) return;
      if (pts.size === 1 && liveRef.current) { begin(liveRef.current.id); return; }
      if (pts.size) return;
      const l = liveRef.current;
      if (l) { onChangeRef.current(l); put(null); }
      else if (tap && !moved && e.type === 'pointerup') onSelectRef.current(tap.hit);
      start = null; tap = null;
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
  }, []);
  const onSelectRef = useRef(onSelect), onChangeRef = useRef(onChange); onSelectRef.current = onSelect; onChangeRef.current = onChange;

  const key = (e: KeyboardEvent, id: string) => {
    const l = now(id), step = e.shiftKey ? 5 : 1;
    const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const m = d[e.key];
    if (m) onChange({ ...l, pos: { ...l.pos, dx: l.pos.dx + m[0], dy: l.pos.dy + m[1] } });
    else if (e.key === '+' || e.key === '=') onChange({ ...l, scale: clampScale(l.scale + 0.05) });
    else if (e.key === '-') onChange({ ...l, scale: clampScale(l.scale - 0.05) });
    else if (e.key === 'Escape') onSelect(null);
    else return;
    e.preventDefault();
  };
  return (
    <div ref={box} class={cx('toile stage', selected && 'editing')} role="group" aria-label="Aperçu de la tenue">
      {pieces.map((p) => <StagePiece key={p.g.id} p={p} on={selected === p.g.id} onUrl={(id, u) => urls.current.set(id, u)} onSelect={() => onSelect(selected === p.g.id ? null : p.g.id)} onKey={(e) => key(e, p.g.id)} />)}
    </div>
  );
}
