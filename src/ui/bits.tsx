import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Garment, OutfitLayout } from '../types';
import { describe } from '../engine/explain';
import { useImage } from './images';
import { arrange, H, W, type Piece } from './layout';
import { Icon } from './icons';
import { back } from './router';

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

export function GarmentImg({ g, size = 'thumb', lazy = false }: { g: Garment; size?: 'thumb' | 'cut'; lazy?: boolean }) {
  const box = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(!lazy);
  useEffect(() => {
    if (near || !box.current) return;
    const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); o.disconnect(); } }, { rootMargin: '400px' });
    o.observe(box.current);
    return () => o.disconnect();
  }, [near]);
  const url = useImage(g, size, !near);
  return <span class="gimg" ref={box}>{url && near ? <img src={url} alt="" draggable={false} decoding="async" /> : null}</span>;
}

export const pieceStyle = (p: Piece) => ({
  left: `${((p.x - p.w / 2) / W) * 100}%`, top: `${((p.y - p.h / 2) / H) * 100}%`,
  width: `${(p.w / W) * 100}%`, height: `${(p.h / H) * 100}%`, transform: `rotate(${p.rot}deg)`,
});
function StaticPiece({ p }: { p: Piece }) {
  const url = useImage(p.g, 'thumb');
  return <div class="piece" style={pieceStyle(p)}>{url && <img src={url} alt="" draggable={false} />}</div>;
}
/** Tenue étalée, sans réglage : pour les listes. */
export function FlatLay({ list, layout }: { list: Garment[]; layout: OutfitLayout }) {
  return <div class="toile" role="img" aria-label={list.map(describe).join(', ')}>{arrange(list, layout).map((p) => <StaticPiece key={p.g.id} p={p} />)}</div>;
}

export function Sheet({ title, onClose, children, tall }: { title: string; onClose: () => void; children: ComponentChildren; tall?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => { const d = ref.current!; d.showModal(); return () => { if (d.open) d.close(); }; }, []);
  return (
    <dialog ref={ref} class={cx('sheet', tall && 'tall')} aria-label={title}
      onCancel={(e) => { e.preventDefault(); close.current(); }} onClick={(e) => { if (e.target === ref.current) close.current(); }}>
      <div class="sheet-in">
        <header><h2>{title}</h2><button class="ic" onClick={onClose} aria-label="Fermer"><Icon n="fermer" /></button></header>
        <div class="sheet-body">{children}</div>
      </div>
    </dialog>
  );
}
export function Chips<T extends string>({ value, options, onPick, label }: { value: T | null; options: { id: T; label: string }[]; onPick: (v: T) => void; label: string }) {
  return <div class="chips" role="group" aria-label={label}>{options.map((o) => <button key={o.id} class="chip" aria-pressed={value === o.id} onClick={() => onPick(o.id)}>{o.label}</button>)}</div>;
}
export function Top({ title, to, children }: { title: string; to: string; children?: ComponentChildren }) {
  return <header class="top"><button class="ic" onClick={() => back(to)} aria-label="Retour"><Icon n="retour" /></button><h1>{title}</h1><div class="top-r">{children}</div></header>;
}
export function Empty({ title, children }: { title: string; children?: ComponentChildren }) {
  return <div class="empty"><h2>{title}</h2>{children}</div>;
}
export const Waiting = ({ text = 'Chargement' }: { text?: string }) => <p class="waiting" role="status"><span class="spin" aria-hidden="true" />{text}</p>;

/** Grille de vêtements à cocher. */
export function PickGrid({ list, chosen, onToggle }: { list: Garment[]; chosen: string[]; onToggle: (id: string) => void }) {
  return (
    <div class="pick">
      {list.map((g) => (
        <button key={g.id} class="pick-it" aria-pressed={chosen.includes(g.id)} aria-label={describe(g)} onClick={() => onToggle(g.id)}>
          <GarmentImg g={g} lazy /><span class="tick"><Icon n="coche" s={16} /></span>
        </button>
      ))}
    </div>
  );
}
export const toggle = <T,>(l: T[], v: T): T[] => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
