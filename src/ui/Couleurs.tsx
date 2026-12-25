/** Les couleurs et les petits détails à l'écran : le guide, « Avec quoi ça va » et « Le petit détail ». */
import { useMemo, useState } from 'preact/hooks';
import { amis, duoPrecis, PRINCIPES, SRC, TEINTE_IDS, TEINTES, type Duo, type TeinteId } from '../data/couleurs';
import { SLOTS } from '../data/catalog';
import { GESTES } from '../data/gestes';
import { accords, changement, copains, gestesPour, teinteOf, type Changement, type Conseil } from '../engine/conseils';
import { describe } from '../engine/explain';
import { slotOf, type Kind, type Request } from '../engine/propose';
import { useStore } from '../store/store';
import type { Garment } from '../types';
import { cx, GarmentImg, Sheet, Top } from './bits';
import { Icon } from './icons';
import { go } from './router';
import { Sources } from './Style';

const AVIS = { sur: 'Valeur sûre', oser: 'À oser', delicat: 'Délicat' } as const;
const srcOf = (l: Duo['src']) => l.map((k) => SRC[k]);
const Pair = ({ a, b }: { a: string; b: string }) => <span class="pair" aria-hidden="true"><i style={{ background: a }} /><i style={{ background: b }} /></span>;

function Groupe({ titre, id, niveau, onPick }: { titre: string; id: TeinteId; niveau: Duo['niveau']; onPick: (t: TeinteId) => void }) {
  const l = amis(id, niveau);
  if (!l.length) return null;
  return (
    <section class="block"><h2>{titre}</h2>
      <ul class="duos">{l.map((x) => <li key={x.id}><button onClick={() => onPick(x.id)}><Pair a={TEINTES[id].hex} b={TEINTES[x.id].hex} /><span><b>{TEINTES[x.id].nom}</b><small>{x.duo.phrase}</small></span></button></li>)}</ul>
    </section>
  );
}
export function ColorsPage({ id }: { id?: string }) {
  const t = TEINTE_IDS.find((x) => x === id), garments = useStore().data.garments;
  const mine = useMemo(() => (t ? garments.filter((g) => teinteOf(g) === t) : []), [garments, t]);
  if (!t) return (
    <main class="page narrow"><Top title="Les couleurs" to="plus" />
      <p class="lead">Touche une couleur pour voir avec quoi elle va.</p>
      <div class="swatches">{TEINTE_IDS.map((x) => <button key={x} class="swatch" onClick={() => go(`couleurs/${x}`)}><i style={{ background: TEINTES[x].hex }} /><span>{TEINTES[x].nom}</span></button>)}</div>
      <section class="block"><h2>Les règles qui aident</h2>{PRINCIPES.map((p) => <article key={p.nom} class="why-s"><h3>{p.nom}</h3><p>{p.texte}</p><Sources list={p.src} /></article>)}</section>
      <section class="block"><h2>Les petits gestes</h2><p class="hint">L’app te propose ceux qui vont avec ta tenue du jour.</p>{GESTES.map((g) => <article key={g.id} class="why-s"><h3>{g.nom}</h3><p>{g.explication}</p><Sources list={g.sources} /></article>)}</section>
    </main>
  );
  const x = TEINTES[t], pick = (n: TeinteId) => go(`couleurs/${n}`);
  const cites = [...new Set([...x.src, ...(['sur', 'oser', 'delicat'] as const).flatMap((n) => amis(t, n).flatMap((d) => d.duo.src))])];
  return (
    <main class="page narrow"><Top title={x.nom} to="couleurs" />
      <div class="teinte"><i style={{ background: x.hex }} /><p>{x.conseil}</p></div>
      {mine.length > 0 && <section class="block first"><h2>Dans tes vêtements</h2><div class="mini">{mine.slice(0, 12).map((g) => <button key={g.id} onClick={() => go(`vetement/${g.id}`)} aria-label={describe(g)}><GarmentImg g={g} lazy /></button>)}</div></section>}
      <Groupe titre="Valeurs sûres" id={t} niveau="sur" onPick={pick} />
      <Groupe titre="À oser" id={t} niveau="oser" onPick={pick} />
      <Groupe titre="Délicat" id={t} niveau="delicat" onPick={pick} />
      <p class="hint">Une couleur absente n’est pas interdite : les sources lues n’en parlent pas.</p>
      <Sources list={srcOf(cites)} />
    </main>
  );
}

/** Sur la fiche d'un vêtement : ses couleurs amies et les pièces de la garde-robe qui vont avec. */
export function GoesWith({ g }: { g: Garment }) {
  const garments = useStore().data.garments, t = teinteOf(g);
  const l = useMemo(() => copains(g, garments), [g, garments]);
  const [slot, setSlot] = useState<string>('');
  const slots = SLOTS.filter((s) => l.some((c) => slotOf(c.g) === s.id));
  // Sans choix, un peu de chaque place plutôt que douze pantalons.
  const shown = slot ? l.filter((c) => slotOf(c.g) === slot).slice(0, 9) : l.filter((c) => l.filter((y) => slotOf(y.g) === slotOf(c.g)).indexOf(c) < 2).slice(0, 8);
  const couleurs = amis(t, 'sur').filter((x) => x.precis).slice(0, 5), top = couleurs.length ? couleurs : amis(t, 'sur').slice(0, 5);
  return (
    <section class="block goes" id="avec-quoi"><h2>Avec quoi ça va</h2>
      <p>{TEINTES[t].conseil}</p>
      <button class="friends" onClick={() => go(`couleurs/${t}`)}><span class="dots">{top.map((x) => <i key={x.id} style={{ background: TEINTES[x.id].hex }} />)}</span><span>{top.slice(0, 3).map((x) => TEINTES[x.id].nom).join(', ')}…</span><Icon n="suite" s={18} /></button>
      {l.length > 0 && <><h3>Dans tes vêtements</h3>
        {slots.length > 1 && <div class="chips wrap">{slots.map((s) => <button key={s.id} class="chip" aria-pressed={slot === s.id} onClick={() => setSlot(slot === s.id ? '' : s.id)}>{s.label}</button>)}</div>}
        <ul class="mates">{shown.map((c) => <li key={c.g.id}><button onClick={() => go(`vetement/${c.g.id}`)}><GarmentImg g={c.g} lazy /><span><b>{describe(c.g)}</b><small>{c.duo.niveau === 'oser' ? 'À oser. ' : ''}{c.duo.phrase}</small></span></button></li>)}</ul></>}
    </section>
  );
}

/** Sur une tenue : l'accord des couleurs, la pièce à changer, et un ou deux gestes. */
export function Details({ list, req, ids, kind, before, onTry, onBack }: { list: Garment[]; req: Request; ids: string[]; kind?: Kind; /** La tenue d'avant l'essai. */ before: boolean; onTry: (c: Changement) => void; onBack: () => void }) {
  const [open, setOpen] = useState(false);
  const key = [ids.join(), kind, req.style, req.date, req.house].join('|');
  const deps = [key, req.garments, req.settings, req.weather.am, req.weather.pm, req.weather.rain, req.votes, req.worn];
  const change = useMemo(() => changement(req, ids, kind), deps);
  const gestes = useMemo<Conseil[]>(() => gestesPour(list, req), deps);
  // Un vrai duo d'abord ; « le blanc va avec tout » seulement s'il n'y a rien d'autre à dire.
  const duos = useMemo(() => { const all = accords(list), own = all.filter((x) => duoPrecis(teinteOf(x.a), teinteOf(x.b))); return (own.length ? own : all).slice(0, 2); }, deps);
  if (!duos.length && !change && !gestes.length && !before) return null;
  return (
    <section class="details" aria-label="Les couleurs et le petit détail">
      {duos.length > 0 && <><h2>Les couleurs</h2>
        <ul class="duos">{duos.map((d) => { const a = teinteOf(d.a), b = teinteOf(d.b); return <li key={`${a}${b}`}><button onClick={() => go(`couleurs/${a}`)}><Pair a={d.a.color} b={d.b.color} /><span><b>{TEINTES[a].nom} et {TEINTES[b].nom.toLowerCase()}</b><small>{d.duo.phrase}</small></span><em class={cx('avis', d.duo.niveau)}>{AVIS[d.duo.niveau]}</em></button></li>; })}</ul></>}
      {(change || gestes.length > 0 || before) && <div class="h-row"><h2>Le petit détail</h2>{gestes.length > 0 && <button class="link" onClick={() => setOpen(true)} aria-label="En savoir plus sur le petit détail">En savoir plus</button>}</div>}
      {before ? <div class="try"><p>Tu essaies un changement.</p><button class="btn" onClick={onBack}><Icon n="annuler" s={20} />Revenir à la tenue d’avant</button></div>
        : change && <div class="try"><div class="try-p">{change.avant && <><GarmentImg g={change.avant} /><Icon n="suite" s={20} /></>}<GarmentImg g={change.apres} /></div><p>{change.phrase}</p><button class="btn" onClick={() => onTry(change)}>{change.avant ? 'Essayer' : 'Ajouter'}</button></div>}
      {gestes.length > 0 && <ul class="gestes">{gestes.map((g) => <li key={g.id}><Icon n="coche" s={18} /><span>{g.phrase}</span></li>)}</ul>}
      {open && <Sheet title="Le petit détail" onClose={() => setOpen(false)}>{gestes.map((g) => <section key={g.id} class="why-s"><h3>{g.nom}</h3><p>{g.explication}</p><Sources list={g.sources} /></section>)}<button class="btn" onClick={() => go('couleurs')}>Tous les gestes et les couleurs</button></Sheet>}
    </section>
  );
}
