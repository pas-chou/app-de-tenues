/** « Refaire un look » et « Mes inspirations ». La capture reste dans l'appareil et ne sert qu'à prélever des couleurs. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { FIT_IDS, FITS, PATTERNS, TYPES } from '../data/catalog';
import { STYLE_IDS, STYLES } from '../data/styles';
import { colorInfo, rgbToHex } from '../engine/color';
import { LOOKS_MIN, summarize, summaryLines } from '../engine/gouts';
import { lookName, remake, VERDICTS, withPiece } from '../engine/look';
import { asOutfit } from '../engine/propose';
import { colorWord } from '../engine/words';
import { openPhoto, workCanvas } from '../photo/process';
import { getPic, putPic } from '../store/db';
import { apply, layoutOf, newId, say, setSettings, useStore } from '../store/store';
import type { Garment, Look, LookPiece, Pattern, StyleId, TypeId } from '../types';
import { cx, Empty, FlatLay, Sheet, Top } from './bits';
import { drawingUrl } from './drawings';
import { ColorSheet, TypeTiles } from './Garments';
import { Icon } from './icons';
import { outfitPath } from './Morning';
import { go } from './router';
import { requestFor } from './session';

/** Le look en cours de description, gardé tant que l'app est ouverte. */
interface Draft { canvas: HTMLCanvasElement | null; pieces: LookPiece[]; style: StyleId | null }
let draft: Draft = { canvas: null, pieces: [], style: null };
const START: Partial<Record<TypeId, string>> = { jean: '#4c6b92', baskets: '#f5f4f0', habillees: '#6a4631', bottines: '#17181b' };

/** Couleur du milieu dans un petit carré : un reflet ou un pli ne la change pas. */
function colorAt(c: HTMLCanvasElement, x: number, y: number): string {
  const r = Math.max(3, Math.round(Math.max(c.width, c.height) / 110)), left = Math.max(0, Math.min(c.width - 2 * r, Math.round(x) - r)), top = Math.max(0, Math.min(c.height - 2 * r, Math.round(y) - r));
  const d = c.getContext('2d', { willReadFrequently: true })!.getImageData(left, top, 2 * r, 2 * r).data, mid = (k: number) => { const v: number[] = []; for (let i = k; i < d.length; i += 4) v.push(d[i]!); return v.sort((a, b) => a - b)[v.length >> 1]!; };
  return rgbToHex(mid(0), mid(1), mid(2));
}
function Shot({ source, target, onColor }: { source: HTMLCanvasElement; target: string | null; onColor: (hex: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), [dot, setDot] = useState<{ x: number; y: number; hex: string } | null>(null);
  useEffect(() => { const c = ref.current!; c.width = source.width; c.height = source.height; c.getContext('2d')!.drawImage(source, 0, 0); setDot(null); }, [source]);
  useEffect(() => { setDot(null); }, [target]);
  const tap = (e: MouseEvent) => {
    if (!target) return;
    const b = ref.current!.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height, hex = colorAt(source, x * source.width, y * source.height);
    setDot({ x, y, hex }); onColor(hex);
  };
  return <div class="shot-pic"><div><canvas ref={ref} onClick={tap} role="img" aria-label="Ta capture" class={cx(!!target && 'aim')} />{dot && <i style={{ left: `${dot.x * 100}%`, top: `${dot.y * 100}%`, background: dot.hex }} />}</div></div>;
}

const MOTIFS: { id: Pattern; label: string }[] = [{ id: 'uni', label: 'Uni' }, ...(['raye', 'rayelarge', 'carreaux'] as const).map((id) => ({ id, label: PATTERNS[id].label })), { id: 'imprime', label: 'Imprimé' }];
export function LookNew() {
  const [d, setD] = useState(draft), [on, setOn] = useState<TypeId | null>(null), [sheet, setSheet] = useState<'' | 'type' | 'couleur'>(''), [busy, setBusy] = useState(false);
  const save = (p: Partial<Draft>) => { draft = { ...draft, ...p }; setD(draft); };
  const cur = d.pieces.find((p) => p.type === on) ?? null;
  const edit = (p: Partial<LookPiece>) => cur && save({ pieces: draft.pieces.map((q) => (q.type === cur.type ? { ...q, ...p } : q)) });
  const file = async (e: Event) => {
    const i = e.currentTarget as HTMLInputElement, f = i.files?.[0]; i.value = ''; if (!f) return; setBusy(true);
    try { save({ canvas: workCanvas(await openPhoto(f)) }); } catch (x) { say(x instanceof Error ? x.message : 'Cette image ne s’ouvre pas.'); }
    setBusy(false);
  };
  const add = (type: TypeId) => { save({ pieces: withPiece(draft.pieces, { type, color: START[type] ?? '#8d9095' }) }); setOn(type); setSheet(''); };
  const soft = cur && ['chaussures', 'chapeau', 'echarpe'].includes(TYPES[cur.type].slot);
  return (
    <main class="page look-new"><Top title="Refaire un look" to="looks">{(d.canvas || d.pieces.length > 0) && <button class="link" onClick={() => { save({ canvas: null, pieces: [], style: null }); setOn(null); }}>Recommencer</button>}</Top>
      <div class="look-cols">
        <div class="look-l">
          {d.canvas ? <><Shot source={d.canvas} target={on} onColor={(color) => edit({ color })} /><p class="hint">{cur ? `Touche ${TYPES[cur.type].the} sur l’image pour prendre ${TYPES[cur.type].many ? 'leur' : 'sa'} couleur.` : 'Ajoute une pièce, puis touche-la sur l’image pour prendre sa couleur.'}</p></>
            : <><p class="lead">Une tenue t’a plu quelque part ? Décris-la, et l’app cherche la version la plus proche dans tes vêtements.</p>
              <label class={cx('btn big file', busy && 'busy')}><Icon n="images" />{busy ? 'Ouverture' : 'Ajouter une capture d’écran'}<input type="file" accept="image/*,.heic,.heif" disabled={busy} onChange={(e) => void file(e)} /></label>
              <p class="hint">Ce n’est pas obligatoire. L’image reste dans cet appareil. L’app ne reconnaît pas les vêtements : c’est toi qui dis ce que tu vois.</p></>}
        </div>
        <div class="look-r">
          <h2>Ce que je vois</h2>
          {d.pieces.length > 0 && <ul class="seen">{d.pieces.map((p) => (
            <li key={p.type} class={cx(on === p.type && 'on')}>
              <div class="seen-h"><button class="part" aria-expanded={on === p.type} onClick={() => setOn(on === p.type ? null : p.type)}><img src={drawingUrl({ type: p.type, color: p.color, pattern: p.pattern ?? 'uni', fit: p.fit ?? 'normale' })} alt="" /><span>{TYPES[p.type].label} {colorWord(p)}</span></button><button class="ic" aria-label={`Enlever : ${TYPES[p.type].label}`} onClick={() => { save({ pieces: draft.pieces.filter((q) => q.type !== p.type) }); if (on === p.type) setOn(null); }}><Icon n="fermer" s={20} /></button></div>
              {on === p.type && <div class="seen-more">
                <button class="colorline" onClick={() => setSheet('couleur')}><i style={{ background: p.color }} /><span>{colorInfo(p.color).name}</span><b>Changer</b></button>
                {!soft && <div class="seg" role="group" aria-label="Coupe">{FIT_IDS.map((f) => <button key={f} aria-pressed={p.fit === f} onClick={() => edit({ fit: p.fit === f ? undefined : f })}>{FITS[f]}</button>)}</div>}
                <div class="chips wrap" role="group" aria-label="Motif">{MOTIFS.map((m) => <button key={m.id} class="chip" aria-pressed={p.pattern === m.id} onClick={() => edit({ pattern: p.pattern === m.id ? undefined : m.id })}>{m.label}</button>)}</div>
                <p class="hint">Coupe et motif : seulement si tu les vois bien.</p>
              </div>}
            </li>))}</ul>}
          <button class={cx('btn big', !d.pieces.length && 'main')} onClick={() => setSheet('type')}><Icon n="ajouter" />{d.pieces.length ? 'Ajouter une autre pièce' : 'Ajouter une pièce'}</button>
          {d.pieces.length > 1 && <button class="btn main big" onClick={() => go('look/version')}>Voir ma version</button>}
        </div>
      </div>
      {sheet === 'type' && <Sheet title="Quelle pièce ?" tall onClose={() => setSheet('')}><TypeTiles color="#8d9095" onPick={add} /></Sheet>}
      {sheet === 'couleur' && cur && <ColorSheet value={cur.color} onPick={(color) => edit({ color })} onClose={() => setSheet('')} />}
    </main>
  );
}

function Pic({ id }: { id: string }) {
  const [url, set] = useState<string | null>(null);
  useEffect(() => { let u: string | null = null, live = true; void getPic(id).then((p) => { if (p && live) { u = URL.createObjectURL(new Blob([p.jpeg], { type: 'image/jpeg' })); set(u); } }).catch(() => {}); return () => { live = false; if (u) URL.revokeObjectURL(u); }; }, [id]);
  return url ? <img class="look-pic" src={url} alt="Capture du look" /> : null;
}
/** Le look décrit, dessiné à plat : utile quand il n'y a pas de capture. */
const asDrawings = (l: LookPiece[]): Garment[] => l.map((p, i) => ({ id: `look${i}`, type: p.type, name: '', color: p.color, pattern: p.pattern ?? 'uni', fit: p.fit ?? 'normale', warmth: 1, dress: 1, house: 'a', wears: 0, dirty: false, washAfter: null, scale: 1, photoId: null, aspect: null, createdAt: 0 }));
const NOLAY = { key: '', pos: {}, order: null, outer: 'cote' as const };
export function useRemake(pieces: LookPiece[]) {
  const s = useStore(), { garments, settings } = s.data;
  return useMemo(() => remake(pieces, requestFor(s, 'decontracte')), [pieces, garments, settings, s.today]);
}
function Version({ pieces, style, pic }: { pieces: LookPiece[]; style: StyleId | null; pic: preact.ComponentChildren }) {
  const { garments, settings } = useStore().data, r = useRemake(pieces);
  const list = r.ids.map((id) => garments.find((g) => g.id === id)).filter((g): g is Garment => !!g), full = !!asOutfit(list);
  return (
    <div class="version">
      <div class="versus"><figure>{pic ?? <FlatLay list={asDrawings(pieces)} layout={NOLAY} />}<figcaption>Le look</figcaption></figure>
        <figure>{list.length ? <FlatLay list={list} layout={layoutOf(r.ids)} /> : <div class="toile" />}<figcaption>Avec tes vêtements</figcaption></figure></div>
      <div class="version-t"><h2>{VERDICTS[r.verdict]}</h2>
        {r.notes.length ? <ul class="notes">{r.notes.map((n) => <li key={n}>{n}</li>)}</ul> : <p>Tu as toutes les pièces, dans les bonnes couleurs.</p>}
        {full ? <button class="btn main" onClick={() => go(outfitPath(style ?? settings.styles[0] ?? 'decontracte', r.ids))}>Ouvrir cette tenue</button> : list.length > 0 && <p class="hint">Il manque un haut ou un bas pour en faire une tenue complète.</p>}
      </div>
    </div>
  );
}
const StylePick = ({ value, onPick }: { value: StyleId | null; onPick: (s: StyleId | null) => void }) => <div class="field"><span>C’est plutôt quel style ?</span><div class="chips wrap" role="group" aria-label="Style du look">{STYLE_IDS.map((i) => <button key={i} class="chip" aria-pressed={value === i} onClick={() => onPick(value === i ? null : i)}>{STYLES[i].label}</button>)}</div><p class="hint">Un matin où tu choisis ce style, l’app te rappellera ce look s’il est faisable.</p></div>;

export function LookResult() {
  const [d, setD] = useState(draft), demo = useStore().demo, [busy, setBusy] = useState(false);
  if (d.pieces.length < 2) return <main class="page"><Top title="Ma version" to="look/nouveau" /><Empty title="Décris d’abord un look"><button class="btn main" onClick={() => go('look/nouveau', true)}>Commencer</button></Empty></main>;
  const keep = async () => {
    setBusy(true);
    const id = newId(); let pic = false;
    try {
      if (d.canvas && !demo) { const b = await new Promise<Blob | null>((ok) => d.canvas!.toBlob(ok, 'image/jpeg', 0.8)); if (b) { await putPic({ id, jpeg: await b.arrayBuffer() }); pic = true; } }
      apply({ looks: { [id]: { id, at: Date.now(), style: d.style, pieces: d.pieces, pic } } }, 'Gardé dans Mes inspirations');
      draft = { canvas: null, pieces: [], style: null }; go('looks', true);
    } catch (e) { console.error(e); say('Le look n’a pas pu être gardé. La mémoire de l’appareil est peut-être pleine.'); setBusy(false); }
  };
  return (
    <main class="page look-page"><Top title="Ma version" to="look/nouveau" />
      <Version pieces={d.pieces} style={d.style} pic={d.canvas ? <Still source={d.canvas} /> : null} />
      <StylePick value={d.style} onPick={(style) => { draft = { ...draft, style }; setD(draft); }} />
      <div class="line"><button class="btn main" disabled={busy} onClick={() => void keep()}>Garder dans Mes inspirations</button><button class="btn" onClick={() => go('look/nouveau')}>Corriger la description</button></div>
    </main>
  );
}
function Still({ source }: { source: HTMLCanvasElement }) {
  const url = useMemo(() => source.toDataURL('image/jpeg', 0.8), [source]);
  return <img class="look-pic" src={url} alt="Capture du look" />;
}

export function LookPage({ id }: { id: string }) {
  const s = useStore(), l = s.data.looks.find((x) => x.id === id);
  if (!l) return <main class="page"><Top title="Inspiration" to="looks" /><Empty title="Ce look n’existe plus"><button class="btn" onClick={() => go('looks', true)}>Mes inspirations</button></Empty></main>;
  const set = (p: Partial<Look>, text?: string) => apply({ looks: { [l.id]: { ...l, ...p } } }, text);
  return (
    <main class="page look-page"><Top title={lookName(l.pieces)} to="looks" />
      <Version pieces={l.pieces} style={l.style} pic={l.pic ? <Pic id={l.id} /> : null} />
      <StylePick value={l.style} onPick={(style) => set({ style })} />
      <div class="line">{l.pic && <button class="btn" onClick={() => set({ pic: false }, 'Capture effacée, la description reste')}>Effacer la capture</button>}<button class="link danger" onClick={() => { apply({ looks: { [l.id]: null } }, 'Look supprimé'); go('looks', true); }}><Icon n="poubelle" s={20} />Supprimer ce look</button></div>
    </main>
  );
}
function LookCard({ l }: { l: Look }) {
  const r = useRemake(l.pieces);
  return <article class="look-card"><button onClick={() => go(`look/${l.id}`)} aria-label={`Ouvrir : ${lookName(l.pieces)}`}><div class="look-th">{l.pic ? <Pic id={l.id} /> : <FlatLay list={asDrawings(l.pieces)} layout={NOLAY} />}</div><b>{lookName(l.pieces)}</b><small>{VERDICTS[r.verdict]} aujourd’hui</small></button></article>;
}
export function LooksPage() {
  const { looks, settings } = useStore().data, l = [...looks].sort((a, b) => b.at - a.at);
  const sum = useMemo(() => summarize(looks), [looks]), lines = sum ? summaryLines(sum) : [];
  return (
    <main class="page"><Top title="Mes inspirations" to="matin" />
      <div class="line"><button class="btn main" onClick={() => go('look/nouveau')}><Icon n="ajouter" s={20} />Refaire un look</button></div>
      {lines.length > 0 && <section class="notice"><h2>Ce qui revient dans tes looks</h2><ul>{lines.map((x) => <li key={x}>{x}</li>)}</ul>
        <p>{settings.looksTaste === null ? 'Est-ce que cela doit compter un peu dans tes propositions ?' : settings.looksTaste ? 'Cela compte un peu dans tes propositions.' : 'Cela ne compte pas dans tes propositions.'}</p>
        <div class="line">{settings.looksTaste !== true && <button class="btn main" onClick={() => setSettings({ looksTaste: true }, 'C’est noté, cela compte un peu')}>{settings.looksTaste === null ? 'Oui' : 'Le faire compter'}</button>}{settings.looksTaste !== false && <button class="btn" onClick={() => setSettings({ looksTaste: false }, 'C’est noté, cela ne compte pas')}>{settings.looksTaste === null ? 'Non' : 'Ne plus le compter'}</button>}</div></section>}
      {l.length ? <div class="looks">{l.map((x) => <LookCard key={x.id} l={x} />)}</div> : <Empty title="Aucune inspiration gardée"><p>Quand une tenue te plaît sur un réseau ou dans la rue, décris-la ici. L’app te montre la version la plus proche avec tes vêtements.</p></Empty>}
      {l.length > 0 && l.length < LOOKS_MIN && <p class="hint">À partir de {LOOKS_MIN} looks, l’app te dira ce qui revient.</p>}
    </main>
  );
}
/** Le matin : une inspiration du même style, si elle est faisable. Une seule, et elle change de jour en jour. */
export function LookHint({ style }: { style: StyleId }) {
  const s = useStore(), { looks, garments, settings, worn } = s.data;
  const pick = useMemo(() => {
    const ok = looks.filter((l) => l.style === style).map((l) => ({ l, r: remake(l.pieces, requestFor(s, style)) })).filter(({ r }) => r.verdict !== 'manque' && asOutfit(r.ids.map((i) => garments.find((g) => g.id === i)!)) && !worn.some((w) => w.date !== s.today && [...w.ids].sort().join() === [...r.ids].sort().join()));
    return ok.length ? ok[Number(s.today.slice(-2)) % ok.length]! : null;
  }, [looks, garments, settings, worn, style, s.today]);
  return pick && <button class="hint-look" onClick={() => go(`look/${pick.l.id}`)}><span><b>Une de tes inspirations est faisable</b><small>{lookName(pick.l.pieces)}. {VERDICTS[pick.r.verdict]}.</small></span><Icon n="suite" s={18} /></button>;
}
