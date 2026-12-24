/** Astuces et tendances à l'écran : « Pourquoi ? », les réglages, « En ce moment » et « Mieux connaître mes vêtements ». */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { ASTUCES, TROP } from '../data/astuces';
import { DETAILS, DETAILS_OF, MATERIAL_IDS, MATERIALS, PATTERNS } from '../data/catalog';
import { STYLES } from '../data/styles';
import { TENDANCES, type Source, type Tendance } from '../data/tendances';
import { describe } from '../engine/explain';
import { allOver, askList, current, ideaFor, type Ask, type Idea } from '../engine/moment';
import { addMonths, ageOf, downsOf, inSeason, STOP, weightOf, type Hit } from '../engine/regles';
import { listText } from '../engine/words';
import { apply, garment, houseToday, layoutOf, setSettings, updateGarments, useStore } from '../store/store';
import type { Detail, Garment, Material, Pattern, Question, Settings } from '../types';
import { Empty, FlatLay, GarmentImg, Sheet, toggle, Top, Waiting } from './bits';
import { outfitPath } from './Morning';
import { back, go } from './router';
import { requestFor } from './session';

const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const Sources = ({ list }: { list: Source[] }) => <p class="hint">{list.length > 1 ? 'Sources' : 'Source'} : {list.map((s, i) => <span key={s.url}>{i > 0 && ' ; '}<a href={s.url} target="_blank" rel="noreferrer">{s.nom}</a>, {s.date}</span>)}.</p>;

export function WhySheet({ hits, onClose }: { hits: Hit[]; onClose: () => void }) {
  return (
    <Sheet title="Pourquoi cette tenue ?" onClose={onClose}>
      {hits.map((h) => <section key={h.id} class="why-s"><h3>{h.nom}</h3>{hits.length > 1 && <p>{h.phrase}</p>}<p>{h.explication}</p><Sources list={h.sources} />{h.tendance && <p class="hint">C’est une tendance du moment : elle ne compte plus quand elle est passée.</p>}</section>)}
      <button class="link" onClick={() => { onClose(); go('plus/tendances'); }}>Régler les astuces et les tendances</button>
    </Sheet>
  );
}

const LEVELS: { id: Settings['trends']; label: string }[] = [{ id: 'aucune', label: 'Aucune' }, { id: 'peu', label: 'Un peu' }, { id: 'plus', label: 'Plus' }];
const LEVEL_TEXT: Record<Settings['trends'], string> = {
  aucune: 'L’app ne suit aucune tendance. Les astuces continuent.', peu: 'Une tendance peut départager la tenue osée, sans passer avant ton style ni tes goûts.', plus: 'Les tendances comptent presque deux fois plus, toujours dans la tenue osée seulement.',
};
export function RulesPage() {
  const s = useStore(), { settings: x, votes } = s.data;
  const [open, setOpen] = useState<string | null>(null);
  const flip = (id: string) => {
    // Reprendre une règle arrêtée par les pouces : on oublie qu'elle était en cause, les pouces restent.
    if (downsOf(votes, id) >= STOP) apply({ votes: Object.fromEntries(votes.filter((v) => v.rules?.includes(id)).map((v) => [v.id, { ...v, rules: v.rules!.filter((r) => r !== id) }])), settings: { rulesOff: x.rulesOff.filter((r) => r !== id) } }, 'Reprise. L’app l’utilise de nouveau.');
    else setSettings({ rulesOff: toggle(x.rulesOff, id) });
  };
  const Row = ({ id, nom, explication, sources, state }: { id: string; nom: string; explication: string; sources: Source[]; state?: string }) => {
    const stopped = downsOf(votes, id) >= STOP, on = !stopped && !x.rulesOff.includes(id);
    return (
      <li class="rule">
        <div><button class="rule-t" aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}><b>{nom}</b><small>{stopped ? 'Arrêtée après trois pouces bas' : on ? state ?? 'Utilisée' : 'Coupée'}</small></button>
          <button class="switch" role="switch" aria-checked={on} aria-label={nom} onClick={() => flip(id)}><i /></button></div>
        {open === id && <div class="rule-more"><p>{explication}</p><Sources list={sources} /></div>}
      </li>
    );
  };
  const stateOf = (t: Tendance): string => {
    const a = ageOf(t, s.today);
    if (!a) return 'Passée';
    if (!inSeason(t, s.today)) return t.saison === 'froid' ? 'Revient en octobre' : 'Revient en avril';
    return a === 1 ? `Jusqu’au ${day(t.fin)}` : `Sur la fin, jusqu’au ${day(addMonths(t.fin, 3))}`;
  };
  const sorted = [...TENDANCES].sort((a, b) => ageOf(b, s.today) - ageOf(a, s.today));
  return (
    <main class="page narrow"><Top title="Astuces et tendances" to="plus" />
      <section class="block first"><h2>Tendances du moment</h2>
        <div class="seg" role="group" aria-label="Place des tendances">{LEVELS.map((l) => <button key={l.id} aria-pressed={x.trends === l.id} onClick={() => setSettings({ trends: l.id })}>{l.label}</button>)}</div>
        <p class="hint">{LEVEL_TEXT[x.trends]}</p>
        {allOver(s.today) ? <p class="note">Toutes les tendances connues sont passées. L’app marche normalement, avec les astuces.</p> : <button class="link" onClick={() => go('moment')}>Voir celles que je peux porter</button>}
      </section>
      <section class="block"><h2>Astuces qui durent</h2><ul class="rows">{[...ASTUCES, TROP].map((a) => <Row key={a.id} {...a} />)}</ul></section>
      <section class="block"><h2>Liste des tendances</h2>{x.trends === 'aucune' ? <p class="hint">Elles sont toutes coupées par le réglage du haut.</p> : <ul class="rows">{sorted.map((t) => <Row key={t.id} id={t.id} nom={t.nom} explication={t.explication} sources={t.sources} state={stateOf(t)} />)}</ul>}</section>
      <p class="hint">L’app ne se connecte à aucun réseau social. Ces idées ont été relevées à la main, avec leur source et leur date.</p>
    </main>
  );
}

export function MomentPage() {
  const s = useStore(), { settings: x, garments, votes } = s.data;
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const list = useMemo(() => current({ date: s.today, settings: x, votes }), [s.today, x, votes]);
  useEffect(() => {
    // Une tendance à la fois, pour laisser l'écran répondre.
    let live = true; const out: Idea[] = []; setIdeas(null);
    const { style: _s, ...base } = requestFor(s, 'decontracte');
    void (async () => { for (const t of list) { await new Promise((ok) => setTimeout(ok)); if (!live) return; const i = ideaFor(t, base, x.styles); if (i) out.push(i); } if (live) setIdeas(out.sort((a, b) => Number(b.today) - Number(a.today))); })();
    return () => { live = false; };
  }, [list, garments]);
  const pieces = (i: Idea) => i.ids.map((id) => garments.find((g) => g.id === id)).filter((g): g is Garment => !!g);
  const h = houseToday(s);
  const why = (l: Garment[]) => l.filter((g) => g.dirty || g.house !== h).map((g) => `${describe(g)} : ${g.dirty ? 'au sale' : `dans ${x.houseNames[g.house]}`}`).join('. ');
  return (
    <main class="page"><Top title="En ce moment" to="matin" />
      <p class="lead">Ce qui se porte en ce moment et que tu as déjà dans tes vêtements.</p>
      {x.trends === 'aucune' && <p class="note">Les tendances sont coupées : elles ne changent pas tes tenues. <button class="link" onClick={() => go('plus/tendances')}>Modifier</button></p>}
      {!ideas ? <Waiting text="Recherche dans tes vêtements" /> : !ideas.length ? <Empty title={list.length ? 'Rien pour l’instant' : 'Plus de tendance en cours'}><p>{list.length ? 'Aucune tendance ne se fait avec tes vêtements, ou il manque des informations sur leur motif et leur matière.' : 'L’app continue avec les astuces qui durent.'}</p>{list.length > 0 && <button class="btn" onClick={() => go('connaitre')}>Mieux connaître mes vêtements</button>}</Empty>
        : <div class="ideas">{ideas.map((i) => { const l = pieces(i); return (
          <article key={i.t.id} class="idea">
            <button class="idea-lay" onClick={() => go(outfitPath(i.style, i.ids, 'osee'))} aria-label={`Voir la tenue : ${i.t.nom}`}><FlatLay list={l} layout={layoutOf(i.ids)} /></button>
            <div><h2>{i.t.nom}</h2><p class="hint">{STYLES[i.style].label}</p><p>{i.hit.phrase}</p>{!i.today && <p class="note">Pas aujourd’hui. {why(l)}.</p>}<Sources list={i.t.sources} /></div>
          </article>); })}</div>}
    </main>
  );
}

const TITLE: Record<Question, string> = { motif: 'Quel motif ?', matiere: 'Quelle matière ?', detail: 'Lequel est-ce ?' };
const MOTIFS: { id: Pattern; label: string }[] = [{ id: 'uni', label: 'Uni' }, ...(['raye', 'rayelarge', 'carreaux', 'jacquard'] as const).map((id) => ({ id, label: PATTERNS[id].label })), { id: 'imprime', label: 'Imprimé' }];
const choices = (g: Garment, q: Question): { id: string; label: string }[] => (q === 'motif' ? MOTIFS : q === 'matiere' ? MATERIAL_IDS.map((id) => ({ id, label: MATERIALS[id].label })) : (DETAILS_OF[g.type] ?? []).map((id) => ({ id, label: DETAILS[id] })));
export function KnowPage() {
  const s = useStore(), { settings: x, garments } = s.data;
  // La liste est fixée à l'arrivée : répondre ne la fait pas bouger.
  const [asks] = useState<Ask[]>(() => askList(garments, s.today, x.styles));
  const [n, setN] = useState(0);
  const a = asks[n], g = a && garment(a.id);
  const total = new Set(asks.map((q) => q.id)).size, at = new Set(asks.slice(0, n + 1).map((q) => q.id)).size;
  useEffect(() => { if (a && !g) setN(n + 1); }, [a, g]);
  const answer = (v: string | null) => {
    if (!a || !g) return;
    const skipped = (g.skipped ?? []).filter((q) => q !== a.q);
    updateGarments([v === null ? { ...g, skipped: [...skipped, a.q] } : a.q === 'motif' ? { ...g, skipped, pattern: v as Pattern, patternKnown: true } : a.q === 'matiere' ? { ...g, skipped, material: v as Material } : { ...g, skipped, detail: v as Detail }]);
    setN(n + 1);
  };
  return (
    <main class="page know"><Top title="Mieux connaître" to="vetements">{a && <span class="hint">{at} sur {total}</span>}</Top>
      {!a || !g ? <Empty title={asks.length ? 'C’est tout, merci' : 'Rien à demander'}><p>{asks.length ? 'Tes tenues peuvent maintenant utiliser plus d’astuces.' : garments.length ? 'L’app sait déjà ce qui lui est utile. Tu peux toujours compléter la fiche d’un vêtement.' : 'Ajoute d’abord quelques vêtements.'}</p><button class="btn main" onClick={() => go('matin')}>Voir mes tenues</button></Empty> : (
        <div class="know-c">
          <div class="bar" aria-hidden="true"><i style={{ width: `${(n / asks.length) * 100}%` }} /></div>
          <div class="shot"><GarmentImg g={g} size="cut" /></div>
          <div class="know-q" key={`${a.id}${a.q}`}><p class="hint">{describe(g)}</p><h2>{TITLE[a.q]}</h2>
            <div class="answers">{choices(g, a.q).map((c) => <button key={c.id} class="btn big" onClick={() => answer(c.id)}>{c.label}</button>)}</div>
            <button class="btn big ghost" onClick={() => answer(null)}>Je ne sais pas</button>
            <div class="line spread"><button class="link" disabled={!n} onClick={() => setN(n - 1)}>Question d’avant</button><button class="link" onClick={() => back('vetements')}>Arrêter là</button></div></div>
        </div>)}
    </main>
  );
}
export const rulesSummary = (x: Settings, votes: Parameters<typeof downsOf>[0]): string => {
  const stop = [...ASTUCES, TROP, ...TENDANCES].filter((r) => weightOf(votes, r.id) === 0);
  return stop.length ? `Arrêtée après tes pouces bas : ${listText(stop.map((r) => r.nom))}` : `Tendances : ${LEVELS.find((l) => l.id === x.trends)!.label.toLowerCase()}`;
};
