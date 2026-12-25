import { useEffect, useRef } from 'preact/hooks';
import type { StyleId } from '../types';
import { STYLE_IDS } from '../data/styles';
import { closeDemo, closeToast, start, useStore, type Toast } from '../store/store';
import { usePwa } from '../pwa';
import { cx, Waiting } from './bits';
import { AddPage, GarmentPage, Wardrobe } from './Garments';
import { ColorsPage } from './Couleurs';
import { Icon } from './icons';
import { Laundry } from './Laundry';
import { LookNew, LookPage, LookResult, LooksPage } from './Looks';
import { MorePage } from './More';
import { Morning } from './Morning';
import { Onboarding } from './Onboarding';
import { OutfitPage } from './Outfit';
import { KnowPage, MomentPage } from './Style';
import { KIND_LABEL, type Kind } from '../engine/propose';
import { go, useRoute } from './router';

const TABS = [['matin', 'Matin'], ['vetements', 'Vêtements'], ['linge', 'Linge'], ['plus', 'Réglages']] as const;
const TAB_OF: Record<string, string> = { matin: 'matin', tenue: 'matin', vetements: 'vetements', vetement: 'vetements', ajouter: 'vetements', linge: 'linge', plus: 'plus', looks: 'matin', look: 'matin', moment: 'matin', connaitre: 'vetements', couleurs: 'plus' };

function ToastBox({ t, high }: { t: Toast; high: boolean }) {
  useEffect(() => { const k = setTimeout(() => closeToast(t.id), t.undo ? 8000 : 5000); return () => clearTimeout(k); }, [t.id]);
  return <div class={cx('toast', high && 'high')} role="status"><span>{t.text}</span>{t.action && <button onClick={() => { closeToast(t.id); t.action!.run(); }}>{t.action.label}</button>}{t.undo && <button onClick={t.undo}>Annuler</button>}</div>;
}
export function App() {
  const s = useStore(), r = useRoute(), { update } = usePwa();
  const page = r[0] ?? 'matin';
  const shown = useRef(0);
  useEffect(() => { shown.current = Date.now(); }, [s.toast?.id]);
  // Un message ne suit pas d'une page à l'autre : il cacherait un bouton.
  useEffect(() => { scrollTo(0, 0); if (s.toast && Date.now() - shown.current > 600) closeToast(s.toast.id); }, [r.slice(0, 2).join('/')]);
  if (s.loadError) return <main class="page"><div class="empty"><h1>L’app ne peut pas s’ouvrir</h1><p role="alert">{s.loadError}</p><button class="btn main" onClick={() => void start()}>Réessayer</button></div></main>;
  if (!s.ready) return <main class="page"><Waiting text="Ouverture" /></main>;
  const banner = update && <aside class="banner" aria-label="Mise à jour"><span>Une nouvelle version est prête.</span><button onClick={update}>Mettre à jour</button></aside>;
  if (!s.data.settings.onboarded) return <>{banner}<Onboarding /></>;
  const style = STYLE_IDS.includes(r[1] as StyleId) ? (r[1] as StyleId) : null;
  const tab = TAB_OF[page] ?? 'matin';
  const view = page === 'tenue' && style && r[2] ? <OutfitPage style={style} ids={r[2].split('.')} kind={r[3] && r[3] in KIND_LABEL ? (r[3] as Kind) : undefined} />
    : page === 'looks' ? <LooksPage /> : page === 'look' ? (r[1] === 'version' ? <LookResult /> : r[1] && r[1] !== 'nouveau' ? <LookPage key={r[1]} id={r[1]} /> : <LookNew />) : page === 'moment' ? <MomentPage /> : page === 'connaitre' ? <KnowPage /> : page === 'couleurs' ? <ColorsPage key={r[1]} id={r[1]} />
    : page === 'vetements' ? <Wardrobe /> : page === 'vetement' && r[1] ? <GarmentPage key={r[1]} id={r[1]} />
    : page === 'ajouter' ? <AddPage plain={r[1] === 'sans-photo'} /> : page === 'linge' ? <Laundry /> : page === 'plus' ? <MorePage sub={r[1] ?? ''} /> : <Morning style={style} />;
  return (
    <div class={cx('app', page === 'tenue' && 'no-nav')}>
      <nav class="nav" aria-label="Menu principal"><b class="brand">Tenues</b>
        {TABS.map(([id, l]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}><Icon n={id} /><span>{l}</span></button>)}</nav>
      <div class="view">
        {banner}
        {s.demo && <aside class="banner demo" aria-label="Exemple"><span>Exemple : rien n’est enregistré.</span><button onClick={() => void closeDemo().then(() => go('matin', true))}>Fermer</button></aside>}
        {s.saveError && <aside class="banner err" aria-label="Alerte"><span role="alert">{s.saveError}</span></aside>}
        {view}
      </div>
      {s.toast && <ToastBox key={s.toast.id} t={s.toast} high={page === 'tenue'} />}
    </div>
  );
}
