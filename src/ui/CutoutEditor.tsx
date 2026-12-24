import { useEffect, useRef, useState } from 'preact/hooks';
import type { Photo } from '../types';
import { buildDraft, findMask, PhotoError, reopen, type Draft } from '../photo/process';
import { cx, Waiting } from './bits';
import { Icon } from './icons';

const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** Correction du détourage : gomme, pinceau, deux doigts pour zoomer, annuler. */
export function CutoutEditor({ photo, onSave, onClose }: { photo: Photo; onSave: (d: Draft) => Promise<void> | void; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null), out = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<'gomme' | 'pinceau'>('gomme');
  const [size, setSize] = useState(34);
  const [ghost, setGhost] = useState(true);
  const [steps, setSteps] = useState(0);
  const [state, setState] = useState<'charge' | 'pret' | 'calcul' | 'erreur'>('charge');
  const [msg, setMsg] = useState('');
  const r = useRef({ original: null as HTMLCanvasElement | null, work: null as HTMLCanvasElement | null, mask: null as HTMLCanvasElement | null, cut: null as HTMLCanvasElement | null, view: { k: 1, x: 0, y: 0 }, fit: 1, undo: [] as Uint8Array[], cursor: null as { x: number; y: number } | null, raf: 0 });
  const opt = useRef({ tool, size, ghost }); opt.current = { tool, size, ghost };

  const readMask = (): Uint8Array => { const m = r.current.mask!, d = m.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, m.width, m.height).data, a = new Uint8Array(m.width * m.height); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]!; return a; };
  const writeMask = (a: Uint8Array) => { const m = r.current.mask!, x = m.getContext('2d', { willReadFrequently: true })!, d = x.createImageData(m.width, m.height); for (let i = 0; i < a.length; i++) d.data[i * 4 + 3] = a[i]!; x.putImageData(d, 0, 0); };
  const compose = () => { const { cut, work, mask } = r.current; const x = cut!.getContext('2d')!; x.globalCompositeOperation = 'copy'; x.drawImage(work!, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(mask!, 0, 0); };
  const paint = () => {
    cancelAnimationFrame(r.current.raf);
    r.current.raf = requestAnimationFrame(() => {
      const c = out.current, { work, cut, view: v, cursor } = r.current;
      if (!c || !work) return;
      const x = c.getContext('2d')!, d = devicePixelRatio || 1;
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
      x.setTransform(v.k * d, 0, 0, v.k * d, v.x * d, v.y * d);
      if (opt.current.ghost) { x.globalAlpha = 0.3; x.drawImage(work, 0, 0); x.globalAlpha = 0.2; x.fillStyle = '#d6402a'; x.fillRect(0, 0, work.width, work.height); x.globalAlpha = 1; }
      x.drawImage(cut!, 0, 0);
      if (cursor) { x.beginPath(); x.arc(cursor.x, cursor.y, opt.current.size / 2 / v.k, 0, 7); x.lineWidth = 3 / v.k; x.strokeStyle = 'rgba(0,0,0,.55)'; x.stroke(); x.lineWidth = 1.4 / v.k; x.strokeStyle = '#fff'; x.stroke(); }
    });
  };
  const fitView = () => {
    const b = box.current, c = out.current, w = r.current.work; if (!b || !c || !w) return;
    const d = devicePixelRatio || 1; c.width = b.clientWidth * d; c.height = b.clientHeight * d;
    const k = Math.min(b.clientWidth / w.width, b.clientHeight / w.height) * 0.96;
    r.current.fit = k; r.current.view = { k, x: (b.clientWidth - w.width * k) / 2, y: (b.clientHeight - w.height * k) / 2 };
    paint();
  };
  useEffect(() => {
    let live = true;
    reopen(photo).then(({ original, work, mask }) => {
      if (!live) return;
      Object.assign(r.current, { original, work, mask: cv(work.width, work.height), cut: cv(work.width, work.height) });
      writeMask(mask); compose(); setState('pret'); requestAnimationFrame(fitView);
    }, (e: unknown) => { console.error(e); if (live) { setState('erreur'); setMsg('La photo d’origine n’a pas pu être relue.'); } });
    addEventListener('resize', fitView);
    return () => { live = false; removeEventListener('resize', fitView); };
  }, [photo]);
  useEffect(paint, [ghost, size]);

  useEffect(() => {
    const el = out.current!; const pts = new Map<number, { x: number; y: number }>();
    let last: { x: number; y: number } | null = null, pinch: { d: number; mx: number; my: number; k: number; x: number; y: number } | null = null, drew = false, before: Uint8Array | null = null;
    const at = (e: PointerEvent | WheelEvent) => { const b = el.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    const img = (p: { x: number; y: number }) => { const v = r.current.view; return { x: (p.x - v.x) / v.k, y: (p.y - v.y) / v.k }; };
    const clampK = (k: number) => Math.min(r.current.fit * 10, Math.max(r.current.fit * 0.8, k));
    const dab = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      const x = r.current.mask!.getContext('2d', { willReadFrequently: true })!, w = opt.current.size / r.current.view.k;
      x.globalCompositeOperation = opt.current.tool === 'gomme' ? 'destination-out' : 'source-over';
      x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#000';
      // Un bord doux, puis le cœur du trait.
      for (const [k, al] of [[1.08, 0.45], [0.94, 1]] as const) { x.globalAlpha = al; x.lineWidth = Math.max(1, w * k); x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x + 0.01, b.y); x.stroke(); }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; drew = true; compose();
    };
    const two = () => { const [a, b] = [...pts.values()] as [{ x: number; y: number }, { x: number; y: number }]; return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
    const keep = () => { if (drew && before) { r.current.undo.push(before); if (r.current.undo.length > 20) r.current.undo.shift(); setSteps(r.current.undo.length); } drew = false; before = null; };
    const down = (e: PointerEvent) => {
      if (!r.current.work || e.button > 0) return;
      e.preventDefault(); el.setPointerCapture(e.pointerId); pts.set(e.pointerId, at(e));
      if (pts.size === 1) { before = readMask(); last = img(at(e)); r.current.cursor = last; if (e.pointerType !== 'touch') dab(last, last); paint(); }
      else if (pts.size === 2) {
        // Deuxième doigt : on zoome, et le petit trait commencé par erreur disparaît.
        if (drew && before) { writeMask(before); compose(); } drew = false; before = null; last = null; r.current.cursor = null;
        pinch = { ...two(), ...r.current.view };
      }
    };
    const move = (e: PointerEvent) => {
      if (!r.current.work) return;
      if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse') { r.current.cursor = img(at(e)); paint(); } return; }
      pts.set(e.pointerId, at(e));
      if (pinch && pts.size >= 2) { const t = two(), k = clampK((pinch.k * t.d) / Math.max(1, pinch.d)), s = k / pinch.k; r.current.view = { k, x: t.mx - (pinch.mx - pinch.x) * s, y: t.my - (pinch.my - pinch.y) * s }; }
      else if (last) { const p = img(at(e)); dab(last, p); last = p; r.current.cursor = p; }
      paint();
    };
    const up = (e: PointerEvent) => {
      if (!pts.delete(e.pointerId)) return;
      if (last && !drew && e.type === 'pointerup') dab(last, last);
      if (!pts.size) { keep(); last = null; pinch = null; if (e.pointerType === 'touch') r.current.cursor = null; paint(); }
    };
    const wheel = (e: WheelEvent) => { if (!r.current.work) return; e.preventDefault(); const p = at(e), v = r.current.view, k = clampK(v.k * Math.exp(-e.deltaY * 0.0015)), s = k / v.k; r.current.view = { k, x: p.x - (p.x - v.x) * s, y: p.y - (p.y - v.y) * s }; paint(); };
    const leave = () => { if (!pts.size) { r.current.cursor = null; paint(); } };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', leave); el.addEventListener('wheel', wheel, { passive: false });
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('pointerleave', leave); el.removeEventListener('wheel', wheel); };
  }, []);

  const undo = () => { const m = r.current.undo.pop(); if (!m) return; writeMask(m); compose(); setSteps(r.current.undo.length); paint(); };
  const redo = async () => {
    setState('calcul'); setMsg('Détourage en cours');
    try { const before = readMask(), d = await findMask(r.current.work!); r.current.undo.push(before); setSteps(r.current.undo.length); writeMask(d.mask); compose(); paint(); } catch (e) { console.error(e); setMsg('Le détourage automatique ne marche pas ici. La gomme et le pinceau restent disponibles.'); }
    setState('pret');
  };
  const save = async () => {
    setState('calcul'); setMsg('Enregistrement');
    try { await onSave(await buildDraft(r.current.original!, r.current.work!, readMask())); } catch (e) { console.error(e); setState('pret'); setMsg(e instanceof PhotoError ? e.message : 'L’image n’a pas pu être enregistrée.'); }
  };
  return (
    <div class="cut" role="dialog" aria-modal="true" aria-label="Corriger le détourage">
      <header class="top"><button class="ic" onClick={onClose} aria-label="Fermer sans enregistrer"><Icon n="fermer" /></button><h1>Détourage</h1>
        <div class="top-r"><button class="ic" disabled={!steps || state !== 'pret'} onClick={undo} aria-label="Annuler le dernier trait"><Icon n="annuler" /></button></div></header>
      <div class="cut-box" ref={box}><canvas ref={out} aria-label="Photo du vêtement. Dessine avec le doigt ou la souris." />
        {state !== 'pret' && <div class="cut-wait">{state === 'erreur' ? <p class="note warn">{msg}</p> : <Waiting text={msg || 'Ouverture de la photo'} />}</div>}</div>
      <footer class="cut-tools">
        <p class="hint center" role="status">{state === 'pret' && msg && msg !== 'Détourage en cours' ? msg : 'Un doigt pour dessiner, deux doigts pour zoomer.'}</p>
        <div class="seg">
          <button aria-pressed={tool === 'gomme'} onClick={() => setTool('gomme')}><Icon n="gomme" s={20} />Gomme</button>
          <button aria-pressed={tool === 'pinceau'} onClick={() => setTool('pinceau')}><Icon n="pinceau" s={20} />Pinceau</button>
        </div>
        <label class="range"><span>Taille</span><input type="range" min={8} max={90} value={size} onInput={(e) => setSize(+e.currentTarget.value)} /></label>
        <div class="line spread"><button class={cx('chip')} aria-pressed={!ghost} onClick={() => setGhost(!ghost)}>Voir le résultat</button><button class="chip" disabled={state !== 'pret'} onClick={redo}>Refaire tout seul</button></div>
        <button class="btn main big" disabled={state !== 'pret'} onClick={save}>Enregistrer</button>
      </footer>
    </div>
  );
}
