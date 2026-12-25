import { useMemo, useState } from 'preact/hooks';
import type { Garment, OutfitLayout, OuterMode, Slot, StyleId } from '../types';
import { SLOTS, TYPES } from '../data/catalog';
import { STYLES } from '../data/styles';
import { alternatives, isAllowed, judge, slotOf, type Kind } from '../engine/propose';
import { describe } from '../engine/explain';
import { apply, layoutOf, say, useStore, vote, wear } from '../store/store';
import { cx, Empty, GarmentImg, Sheet, Top } from './bits';
import { giveFile, outfitImage } from './exportImage';
import { Icon } from './icons';
import { Details } from './Couleurs';
import { arrange } from './layout';
import { outfitPath } from './Morning';
import { WhySheet } from './Style';
import { go } from './router';
import { requestFor } from './session';
import { clampRot, clampScale, Stage, type Live } from './Stage';

const OUTER: { id: OuterMode; label: string }[] = [{ id: 'cote', label: 'À côté' }, { id: 'dessus', label: 'Par-dessus' }, { id: 'cachee', label: 'Cachée' }];
const ORDER: Slot[] = ['chapeau', 'echarpe', 'veste', 'maille', 'haut', 'robe', 'bas', 'chaussures'];
const ONE: Record<Slot, string> = { haut: 'un haut', maille: 'un sweat ou un pull', veste: 'une veste', bas: 'un bas', robe: 'une robe', chaussures: 'des chaussures', chapeau: 'un chapeau', echarpe: 'une écharpe' };

export function OutfitPage({ style, ids, kind }: { style: StyleId; ids: string[]; kind?: Kind }) {
  const s = useStore(), { garments, votes, worn } = s.data;
  const [sel, setSel] = useState<string | null>(null);
  const [swap, setSwap] = useState<Slot | null>(null);
  // La tenue d'avant un essai du « petit détail », pour y revenir d'un toucher.
  const [trial, setTrial] = useState<{ from: string[]; to: string } | null>(null);
  const [busy, setBusy] = useState(false), [why, setWhy] = useState(false);
  const list = useMemo(() => ids.map((id) => garments.find((g) => g.id === id)).filter((g): g is Garment => !!g), [garments, ids.join()]);
  const layout = useMemo(() => layoutOf(ids), [s.data.layouts, ids.join()]);
  const req = requestFor(s, style);
  const info = useMemo(() => {
    // Le pouce donné ici ne fait pas disparaître l'explication qu'on est en train de lire.
    const same = (v: { date: string; ids: string[] }) => v.date === s.today && [...v.ids].sort().join() === [...ids].sort().join();
    return judge({ ...req, votes: votes.filter((v) => !same(v)) }, ids, kind);
  }, [garments, votes, worn, s.data.settings, style, ids.join(), kind]);
  const hits = info?.boost.hits ?? [], lead = hits[0];
  // Une seule phrase nomme l'astuce ; la couleur et les volumes ne sont pas racontés deux fois.
  const reasons = !info ? [] : !lead ? info.reasons : info.reasons.filter((t, i) => i !== 1 && !(lead.id === 'volumes' && /^Le (volume|bas large)/.test(t)));
  if (!list.length) return <main class="page"><Top title="Tenue" to="matin" /><Empty title="Cette tenue n’existe plus"><p>Un de ses vêtements a été supprimé.</p><button class="btn" onClick={() => go('matin', true)}>Revenir au matin</button></Empty></main>;

  const piece = list.find((g) => g.id === sel) ?? null;
  const saveLayout = (l: OutfitLayout, g?: Garment) => apply({ layouts: { [l.key]: l }, ...(g ? { garments: { [g.id]: g } } : {}) });
  const change = (v: Live) => { const g = list.find((x) => x.id === v.id)!; saveLayout({ ...layout, pos: { ...layout.pos, [v.id]: v.pos } }, g.scale !== v.scale ? { ...g, scale: v.scale } : undefined); };
  const pos = piece ? layout.pos[piece.id] ?? { dx: 0, dy: 0, rot: 0 } : null;
  const resize = (d: number) => piece && change({ id: piece.id, pos: pos!, scale: clampScale(Math.round((piece.scale + d) * 100) / 100) });
  const turn = (d: number) => piece && change({ id: piece.id, scale: piece.scale, pos: { ...pos!, rot: clampRot(pos!.rot + d) } });
  const depth = (d: 1 | -1) => {
    if (!piece) return;
    const order = arrange(list, layout).map((p) => p.g.id), i = order.indexOf(piece.id), j = i + d;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j]!, order[i]!];
    saveLayout({ ...layout, order });
  };
  const touched = Object.keys(layout.pos).length > 0 || !!layout.order || layout.outer !== 'cote' || list.some((g) => g.scale !== 1);
  const reset = () => { setSel(null); apply({ layouts: { [layout.key]: null }, garments: Object.fromEntries(list.filter((g) => g.scale !== 1).map((g) => [g.id, { ...g, scale: 1 }])) }, 'Tout est remis comme avant'); };
  const has = (sl: Slot) => list.some((g) => slotOf(g) === sl);
  const put = (g: Garment | null, slot: Slot) => {
    const next = [...list.filter((x) => slotOf(x) !== slot), ...(g ? [g] : [])].map((x) => x.id);
    setSwap(null); setSel(null);
    go(outfitPath(style, next, kind), true);
    return next.join();
  };
  const today = worn.find((w) => w.date === s.today), isToday = !!today && [...today.ids].sort().join() === [...ids].sort().join();
  const blocked = list.filter((g) => !isAllowed(g, req));
  const mine = votes.find((v) => v.date === s.today && [...v.ids].sort().join() === [...ids].sort().join())?.value;
  const save = async () => {
    setBusy(true);
    try { const r = await giveFile(await outfitImage(list, layout), `tenue-${s.today}.png`); if (r === 'telecharge') say('Image enregistrée dans les téléchargements'); }
    catch (e) { console.error(e); say('L’image n’a pas pu être créée. Réessaie.'); }
    setBusy(false);
  };
  const optional = (['maille', 'veste', 'echarpe', 'chapeau'] as Slot[]).filter((x) => !has(x) && garments.some((g) => slotOf(g) === x && isAllowed(g, req)));
  return (
    <main class="page outfit-page">
      <Top title={STYLES[style].label} to={`matin/${style}`}>
        {touched && <button class="ic" onClick={reset} aria-label="Remettre comme avant" title="Remettre comme avant"><Icon n="annuler" /></button>}
        <button class="ic" onClick={save} disabled={busy} aria-label="Enregistrer l’image"><Icon n="partage" /></button>
      </Top>
      <div class="o-stage">
        <Stage list={list} layout={layout} selected={sel} onSelect={setSel} onChange={change} />
        {piece ? (
          <div class="tools" role="toolbar" aria-label={`Régler : ${describe(piece)}`}>
            <button onClick={() => resize(-0.05)} aria-label="Plus petit"><Icon n="moins" /></button>
            <button onClick={() => resize(0.05)} aria-label="Plus grand"><Icon n="ajouter" /></button>
            <button onClick={() => turn(-5)} aria-label="Tourner à gauche"><Icon n="tourneG" /></button>
            <button onClick={() => turn(5)} aria-label="Tourner à droite"><Icon n="tourneD" /></button>
            <button onClick={() => depth(1)} aria-label="Passer devant"><Icon n="devant" /></button>
            <button onClick={() => depth(-1)} aria-label="Passer derrière"><Icon n="derriere" /></button>
            <button class="wide" onClick={() => setSwap(slotOf(piece))}>Changer</button>
            <button onClick={() => setSel(null)} aria-label="Fini"><Icon n="coche" /></button>
          </div>
        ) : has('veste') ? (
          <div class="outer"><span>{TYPES[list.find((g) => slotOf(g) === 'veste')!.type].label}</span><div class="seg">{OUTER.map((o) => <button key={o.id} aria-pressed={layout.outer === o.id} onClick={() => saveLayout({ ...layout, outer: o.id })}>{o.label}</button>)}</div></div>
        ) : <p class="hint center">Touche une pièce pour la régler ou la changer.</p>}
      </div>
      <div class="o-info">
        {info && <div class="why">{lead && <p>{lead.phrase} <button class="link" onClick={() => setWhy(true)}>Pourquoi ?</button></p>}{reasons.map((r, i) => <p key={i}>{r}</p>)}</div>}
        {blocked.length > 0 && !isToday && <p class="note warn">{blocked.map((g) => `${describe(g)} : ${g.dirty ? 'au sale' : g.house !== req.house ? `dans ${s.data.settings.houseNames[g.house]}` : 'pas adapté aujourd’hui'}`).join('. ')}.</p>}
        {info && <Details list={list} req={req} ids={ids} kind={kind} before={trial?.to === ids.join()} onTry={(c) => setTrial({ from: ids, to: put(c.apres, c.slot) })} onBack={() => { const f = trial!.from; setTrial(null); go(outfitPath(style, f, kind), true); }} />}
        <ul class="parts">
          {[...list].sort((a, b) => ORDER.indexOf(slotOf(a)) - ORDER.indexOf(slotOf(b))).map((g) => (
            <li key={g.id}><button class={cx('part', sel === g.id && 'on')} onClick={() => setSwap(slotOf(g))} aria-label={`Changer : ${describe(g)}`}><GarmentImg g={g} /><span>{describe(g)}</span><Icon n="changer" s={20} /></button></li>
          ))}
        </ul>
        {optional.length > 0 && <div class="chips wrap">{optional.map((x) => <button key={x} class="chip add" onClick={() => setSwap(x)}><Icon n="ajouter" s={16} />{ONE[x]}</button>)}</div>}
      </div>
      <footer class="dock o-dock">
        <button class="ic thumb" aria-pressed={mine === -1} onClick={() => vote(ids, style, -1, hits.map((h) => h.id))} aria-label="Je n’aime pas cette association"><Icon n="bas" /></button>
        <button class="ic thumb" aria-pressed={mine === 1} onClick={() => vote(ids, style, 1, hits.map((h) => h.id))} aria-label="J’aime cette association"><Icon n="haut" /></button>
        <button class="btn main big" disabled={isToday || !info} onClick={() => { wear(ids, style); go('matin', true); }}>{isToday ? 'C’est ta tenue du jour' : info ? 'Je mets ça' : 'Tenue incomplète'}</button>
      </footer>
      {why && <WhySheet hits={hits} onClose={() => setWhy(false)} />}
      {swap && <SwapSheet slot={swap} current={list.find((g) => slotOf(g) === swap) ?? null} onClose={() => setSwap(null)} onPick={(g) => put(g, swap)} alts={alternatives(req, ids, swap).map((a) => a.garment)} />}
    </main>
  );
}
function SwapSheet({ slot, current, alts, onPick, onClose }: { slot: Slot; current: Garment | null; alts: Garment[]; onPick: (g: Garment | null) => void; onClose: () => void }) {
  const removable = current && (['maille', 'veste', 'chapeau', 'echarpe', 'haut'] as Slot[]).includes(slot);
  return (
    <Sheet title={current ? `Changer : ${TYPES[current.type].label}` : `Ajouter ${ONE[slot]}`} tall onClose={onClose}>
      {alts.length ? <><p class="hint">Du mieux assorti au moins assorti. Seulement ce qui est propre, ici, et adapté au temps.</p>
        <div class="pick big">{alts.map((g) => <button key={g.id} class="pick-it" onClick={() => onPick(g)}><GarmentImg g={g} lazy /><small>{describe(g)}</small></button>)}</div></>
        : <p class="note">Aucun autre choix propre et adapté au temps ici ({SLOTS.find((x) => x.id === slot)!.label.toLowerCase()}).</p>}
      {removable && <button class="btn big" onClick={() => onPick(null)}>Enlever de la tenue</button>}
    </Sheet>
  );
}
