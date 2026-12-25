import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { STYLES } from '../data/styles';
import { describe } from '../engine/explain';
import { learnPairs } from '../engine/score';
import { relativeDay } from '../logic/dates';
import { makeBackup, readBackup, restoreBackup, type BackupInfo } from '../store/backup';
import { apply, askPersist, cancelWorn, closeDemo, openDemo, say, setSettings, useStore } from '../store/store';
import { isInstalled, isIos, usePwa } from '../pwa';
import type { Garment } from '../types';
import { Empty, FlatLay, GarmentImg, Top, Waiting } from './bits';
import { CityEditor, HousesEditor, NeverEditor, StylesEditor } from './editors';
import { giveFile } from './exportImage';
import { Icon } from './icons';
import { outfitPath } from './Morning';
import { lookNow, setLook, type Look } from './apparence';
import { allOver } from '../engine/moment';
import { RulesPage, rulesSummary } from './Style';
import { go } from './router';
import { layoutOf } from '../store/store';

const mb = (n: number) => (n < 1_000_000 ? `${Math.max(1, Math.round(n / 1000))} Ko` : `${(n / 1_000_000).toFixed(1).replace('.', ',')} Mo`);
const date = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

const LOOKS: Record<Look, string> = { neon: 'Néon', clair: 'Clair', auto: 'Comme le téléphone' };
function LookPage() {
  const [v, set] = useState(lookNow());
  return <Page t="Apparence" lead="En clair, l’app garde quelques touches de lumière. Elle est plus lisible en plein soleil."><div class="seg" role="group" aria-label="Apparence">{(Object.keys(LOOKS) as Look[]).map((k) => <button key={k} aria-pressed={v === k} onClick={() => { setLook(k); set(k); }}>{LOOKS[k]}</button>)}</div></Page>;
}
export function More() {
  const s = useStore(), { settings: x, worn, votes } = s.data;
  const rows: [string, string, string][] = [
    ['plus/styles', 'Mes styles', x.styles.map((i) => STYLES[i].label).join(', ') || 'Aucun choisi'],
    ['plus/jamais', 'Jamais sur moi', x.neverColors.length + x.neverTypes.length ? `${x.neverColors.length + x.neverTypes.length} choix` : 'Rien d’exclu'],
    ['plus/maisons', 'Mes deux maisons', `${x.houseNames.a} et ${x.houseNames.b}${x.calendar ? ', avec calendrier' : ''}`],
    ['plus/meteo', 'Ma ville', x.city?.name ?? 'Temps choisi à la main'],
    ['plus/tendances', 'Astuces et tendances', rulesSummary(x, votes)],
    ['looks', 'Mes inspirations', s.data.looks.length ? `${s.data.looks.length} ${s.data.looks.length > 1 ? 'looks gardés' : 'look gardé'}` : 'Aucune pour l’instant'],
    ['connaitre', 'Mieux connaître mes vêtements', 'Motif, matière et détails'],
    ['plus/portees', 'Tenues portées', worn.length ? `${worn.length}` : 'Aucune pour l’instant'],
    ['plus/retenu', 'Ce que l’app a retenu', votes.length ? `${votes.length} avis` : 'Aucun avis'],
    ['plus/donnees', 'Sauvegarde et données', x.lastBackupAt ? `Dernière sauvegarde le ${date(x.lastBackupAt)}` : 'Jamais sauvegardé'],
    ['plus/installer', 'Installer sur l’écran d’accueil', isInstalled() ? 'C’est fait' : 'Pour l’ouvrir comme une app'],
    ['plus/apparence', 'Apparence', LOOKS[lookNow()]],
    ['plus/apropos', 'À propos', 'Sources et licences'],
  ];
  return (
    <main class="page narrow"><h1>Réglages</h1>
      {allOver(s.today) && !x.trendsOverSeen && <p class="note">Les tendances connues sont toutes passées. L’app continue normalement, avec les astuces qui durent. <button class="link" onClick={() => setSettings({ trendsOverSeen: true })}>Compris</button></p>}
      <ul class="rows">{rows.map(([to, t, d]) => <li key={to}><button onClick={() => go(to)}><span><b>{t}</b><small>{d}</small></span><Icon n="suite" s={18} /></button></li>)}</ul>
      <button class="link" onClick={() => { if (s.demo) void closeDemo().then(() => go('plus', true)); else { openDemo(); go('matin'); } }}>{s.demo ? 'Fermer l’exemple' : 'Voir un exemple rempli'}</button>
    </main>
  );
}
const Page = ({ t, lead, children }: { t: string; lead?: string; children: ComponentChildren }) => <main class="page narrow"><Top title={t} to="plus" />{lead && <p class="lead">{lead}</p>}{children}</main>;

function WornPage() {
  const s = useStore(), { worn, garments } = s.data, l = [...worn].sort((a, b) => (a.date < b.date ? 1 : -1));
  const of = (ids: string[]) => ids.map((i) => garments.find((g) => g.id === i)).filter((g): g is Garment => !!g);
  return <Page t="Tenues portées">{l.length ? <div class="history">{l.slice(0, 60).map((w) => { const p = of(w.ids); return (
    <article key={w.date}><button class="worn-lay" onClick={() => go(outfitPath(w.style, w.ids))} aria-label={`Voir la tenue : ${relativeDay(w.date, s.today)}`}>{p.length ? <FlatLay list={p} layout={layoutOf(w.ids)} /> : null}</button>
      <div><h2>{relativeDay(w.date, s.today)}</h2><p>{STYLES[w.style].label}</p><button class="link" onClick={() => cancelWorn(w.date)}>Retirer</button></div></article>); })}</div>
    : <Empty title="Aucune tenue portée"><p>Touche « Je mets ça » le matin : la tenue apparaîtra ici.</p></Empty>}</Page>;
}
function LearnedPage() {
  const { votes, garments } = useStore().data;
  const pairs = useMemo(() => [...learnPairs(votes)].map(([k, v]) => { const [a, b] = k.split('|').map((i) => garments.find((g) => g.id === i)); return a && b && v ? { k, v, a, b } : null; }).filter((x) => !!x).sort((x, y) => Math.abs(y.v) - Math.abs(x.v)), [votes, garments]);
  const forget = (k: string) => { const [a, b] = k.split('|') as [string, string]; apply({ votes: Object.fromEntries(votes.filter((v) => v.ids.includes(a) && v.ids.includes(b)).map((v) => [v.id, null])) }, 'Oublié, avec les avis donnés sur ces tenues'); };
  const Part = ({ t, l }: { t: string; l: typeof pairs }) => l.length ? <section><h2>{t}</h2><ul class="pairs">{l.slice(0, 30).map((p) => <li key={p.k}><GarmentImg g={p.a} lazy /><GarmentImg g={p.b} lazy /><span>{describe(p.a)} avec {describe(p.b)}</span><button class="ic" onClick={() => forget(p.k)} aria-label="Oublier cette association"><Icon n="fermer" s={20} /></button></li>)}</ul></section> : null;
  return <Page t="Ce que l’app a retenu" lead="Tes pouces changent l’ordre des propositions : les associations aimées remontent, les autres descendent.">
    {votes.length ? <><Part t="Reviennent plus souvent" l={pairs.filter((p) => p.v > 0)} /><Part t="Reviennent moins" l={pairs.filter((p) => p.v < 0)} />{!pairs.length && <p class="note">Tes avis se compensent, ou parlent de vêtements supprimés.</p>}<button class="btn" onClick={() => apply({ votes: Object.fromEntries(votes.map((v) => [v.id, null])) }, 'Tous les avis sont effacés')}>Tout effacer</button></>
      : <Empty title="Rien pour l’instant"><p>Sur une tenue, touche le pouce haut ou bas.</p></Empty>}</Page>;
}

function DataPage() {
  const s = useStore();
  const [busy, setBusy] = useState(''), [file, setFile] = useState<{ blob: Blob; name: string } | null>(null), [found, setFound] = useState<BackupInfo | null>(null), [err, setErr] = useState('');
  const [space, setSpace] = useState<{ used: number; kept: boolean } | null>(null);
  const live = useRef(true);
  useEffect(() => { void (async () => { const e = await navigator.storage?.estimate?.().catch(() => null), k = await navigator.storage?.persisted?.().catch(() => false); if (live.current && e) setSpace({ used: e.usage ?? 0, kept: !!k }); })(); return () => { live.current = false; }; }, [busy]);
  if (s.demo) return <Page t="Sauvegarde et données"><Empty title="Tu es dans l’exemple"><p>L’exemple ne garde rien. Ferme-le pour sauvegarder ou restaurer tes données.</p><button class="btn main" onClick={() => void closeDemo()}>Fermer l’exemple</button></Empty></Page>;
  const make = async () => { setErr(''); setBusy('Préparation du fichier'); try { setFile(await makeBackup(s.data, s.today)); } catch (e) { console.error(e); setErr('La sauvegarde n’a pas pu être créée. Ferme d’autres apps et réessaie.'); } setBusy(''); };
  const give = async () => { const r = await giveFile(file!.blob, file!.name); if (r === 'annule') return; setSettings({ lastBackupAt: Date.now() }); setFile(null); say(r === 'partage' ? 'Sauvegarde confiée à l’app choisie' : 'Sauvegarde dans les téléchargements'); };
  const open = async (e: Event) => { const i = e.currentTarget as HTMLInputElement, f = i.files?.[0]; i.value = ''; if (!f) return; setErr(''); setFound(null); setBusy('Lecture du fichier'); try { setFound(await readBackup(f)); } catch (x) { console.error(x); setErr(x instanceof Error && x.name === 'BackupError' ? x.message : 'Ce fichier n’a pas pu être lu. Choisis un fichier de sauvegarde fait avec cette app.'); } setBusy(''); };
  const restore = async () => { setBusy('Restauration'); try { await restoreBackup(found!, s.data); setFound(null); say('Tout est restauré'); } catch (e) { console.error(e); setErr('La restauration a échoué. Tes données d’avant sont toujours là.'); } setBusy(''); };
  const n = s.data.garments.length;
  return (
    <Page t="Sauvegarde et données">
      <p class="lead">Tout est dans cet appareil, et nulle part ailleurs. Ton téléphone et ton PC ne sont pas synchronisés. Effacer l’app efface tout.</p>
      {busy && <Waiting text={busy} />}{err && <p class="note warn" role="alert">{err}</p>}
      <section class="block"><h2>Sauvegarder</h2><p>Un seul fichier, avec tes vêtements, tes photos, tes réglages et tes tenues. Garde-le dans Fichiers, iCloud ou sur ton PC.</p>
        {file ? <><p class="hint">Prêt : {mb(file.blob.size)}</p><button class="btn main big" onClick={() => void give()}><Icon n="enregistrer" />Enregistrer le fichier</button></>
          : <button class="btn main big" disabled={!!busy || !n} onClick={() => void make()}>Sauvegarder</button>}
        <p class="hint">{!n ? 'Ajoute d’abord un vêtement.' : s.data.settings.lastBackupAt ? `Dernière sauvegarde : ${date(s.data.settings.lastBackupAt)}.` : 'Aucune sauvegarde pour l’instant.'}</p></section>
      <section class="block"><h2>Restaurer</h2>
        {found ? <div class="found"><p>Sauvegarde du <b>{date(found.at)}</b> :</p><ul><li>{found.data.garments.length} vêtements, dont {found.photos} avec photo</li><li>{found.data.worn.length} tenues portées</li><li>{found.data.votes.length} avis</li>{found.data.looks.length > 0 && <li>{found.data.looks.length} {found.data.looks.length > 1 ? 'inspirations' : 'inspiration'}</li>}</ul>
          <p class="note warn">{n ? `Les ${n} vêtements de cet appareil seront remplacés.` : 'Cet appareil est vide : rien ne sera perdu.'}</p>
          <div class="line"><button class="btn main" disabled={!!busy} onClick={() => void restore()}>{n ? 'Tout remplacer' : 'Restaurer'}</button><button class="btn" onClick={() => setFound(null)}>Annuler</button></div></div>
          : <><p>Relit un fichier de sauvegarde. Tu verras ce qu’il contient avant de décider.</p><label class="btn big file"><Icon n="images" />Choisir le fichier<input type="file" accept=".zip,application/zip,application/x-zip-compressed" disabled={!!busy} onChange={(e) => void open(e)} /></label></>}</section>
      {space && <p class="hint">Place utilisée : {mb(space.used)}. {space.kept ? 'Le navigateur a accepté de garder tes données.' : <>Le navigateur peut effacer tes données s’il manque de place. <button class="link" onClick={() => void askPersist().then((k) => { setSpace({ ...space, kept: k }); say(k ? 'Tes données seront gardées' : 'Refusé pour l’instant. Installe l’app sur l’écran d’accueil et fais des sauvegardes.'); })}>Demander à les garder</button></>}</p>}
    </Page>
  );
}
function InstallPage() {
  const { offlineReady } = usePwa();
  return <Page t="Installer">{isInstalled() ? <p class="lead">L’app est ouverte depuis ton écran d’accueil. Tout est en ordre.</p> : <>
    <p class="note warn">Installe l’app avant d’ajouter tes vêtements. Sur iPhone, l’app de l’écran d’accueil et Safari ont des données séparées.</p>
    {isIos() ? <ol class="how"><li>Dans Safari, touche Partager.</li><li>Choisis « Sur l’écran d’accueil ».</li><li>Ouvre l’app depuis l’écran d’accueil, puis ajoute tes vêtements.</li></ol>
      : <ol class="how"><li>Dans Edge ou Chrome, cherche l’icône d’installation au bout de la barre d’adresse.</li><li>Accepte l’installation.</li><li>Sur iPhone : ouvre cette adresse dans Safari, touche Partager, puis « Sur l’écran d’accueil ».</li></ol>}</>}
    <p class="hint">{offlineReady ? 'L’app est prête à marcher sans réseau.' : 'Laisse l’app ouverte un instant avec du réseau : elle se prépare à marcher sans.'}</p></Page>;
}
const LIBS = [['Preact', 'MIT'], ['idb', 'ISC'], ['ONNX Runtime Web', 'MIT'], ['Modèle U²-Net (petite version)', 'Apache 2.0'], ['Police Familjen Grotesk', 'SIL OFL 1.1'], ['Données météo Open-Meteo.com', 'CC BY 4.0']];
const About = () => <Page t="À propos" lead="Aucun compte, aucune publicité, aucun suivi. Les conseils viennent de règles écrites à la main, pas d’une intelligence artificielle. Seul le détourage utilise un petit modèle, dans ton appareil."><ul class="rows plain">{LIBS.map(([a, b]) => <li key={a}><span><b>{a}</b><small>{b}</small></span></li>)}</ul></Page>;

export function MorePage({ sub }: { sub: string }) {
  switch (sub) {
    case 'styles': return <Page t="Mes styles" lead="Ceux que tu choisis s’affichent en grand le matin."><StylesEditor /></Page>;
    case 'jamais': return <Page t="Jamais sur moi" lead="L’app ne proposera jamais ce que tu touches ici."><NeverEditor /></Page>;
    case 'maisons': return <Page t="Mes deux maisons"><HousesEditor /></Page>;
    case 'meteo': return <Page t="Ma ville"><CityEditor /></Page>;
    case 'tendances': return <RulesPage />;
    case 'portees': return <WornPage />;
    case 'retenu': return <LearnedPage />;
    case 'donnees': return <DataPage />;
    case 'installer': return <InstallPage />;
    case 'apparence': return <LookPage />;
    case 'apropos': return <About />;
    default: return <More />;
  }
}
