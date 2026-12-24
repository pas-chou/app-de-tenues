import { useEffect, useState } from 'preact/hooks';
import type { Garment, HouseId, StyleId, Weather } from '../types';
import type { Kind } from '../engine/propose';
import { STYLE_IDS, STYLES } from '../data/styles';
import { KIND_LABEL } from '../engine/propose';
import { describe, listText } from '../engine/explain';
import { longDay } from '../logic/dates';
import { planBag } from '../logic/houses';
import { shortages, shortageText } from '../logic/laundry';
import { cityKey, fetchWeather, LEVELS, seasonLevel, type Level } from '../logic/weather';
import { arrive, cancelWorn, getState, houseToday, layoutOf, setHouseToday, setSettings, useStore, weatherToday } from '../store/store';
import { cx, Empty, FlatLay, PickGrid, Sheet, toggle } from './bits';
import { Icon } from './icons';
import { LookHint } from './Looks';
import { go } from './router';
import { nextRound, roundOf, useProposals } from './session';
import { artInk, StyleArt } from './StyleArt';

/** Demande la météo si elle manque ou date de plus de 2 heures. */
export function useWeatherRefresh(): 'ok' | 'busy' | 'error' {
  const { data: { settings: { city, weatherCache: c } }, today } = useStore();
  const [st, set] = useState<'ok' | 'busy' | 'error'>('ok');
  const key = city ? cityKey(city) : '';
  useEffect(() => {
    if (!city) { set('ok'); return; }
    let live = true;
    const run = () => {
      const now = getState().data.settings.weatherCache;
      if (now && now.cityKey === key && now.date === today && Date.now() - now.at < 7_200_000) return;
      set('busy');
      fetchWeather(city, today).then((w) => { if (live) { setSettings({ weatherCache: w }); set('ok'); } }, () => { if (live) set('error'); });
    };
    run();
    const again = () => { if (!document.hidden) run(); };
    addEventListener('online', run); document.addEventListener('visibilitychange', again);
    return () => { live = false; removeEventListener('online', run); document.removeEventListener('visibilitychange', again); };
  }, [key, today]);
  return st === 'error' && c?.date === today && c.cityKey === key ? 'ok' : st;
}
const levelOf = (w: Weather): Level => (Object.keys(LEVELS) as Level[]).find((l) => LEVELS[l].am === w.am) ?? 'doux';
export function weatherLabel(w: Weather): string {
  const rain = w.rain ? ', pluie' : w.wind >= 35 ? ', vent fort' : '';
  return w.source === 'auto' ? `${w.am}° puis ${w.pm}°${rain}` : `${LEVELS[levelOf(w)].label}${rain}`;
}

function DayBar() {
  const s = useStore(), set = s.data.settings;
  const w = weatherToday(s), h = houseToday(s), state = useWeatherRefresh();
  const [open, setOpen] = useState<'' | 'temps' | 'maison'>('');
  const manual = (level: Level, rain: boolean) => setSettings({ manualWeather: { date: s.today, level, rain } });
  const level = w.source === 'manuel' ? levelOf(w) : seasonLevel(s.today);
  return (
    <>
      <div class="daybar">
        <button class="pill" onClick={() => setOpen('maison')}><Icon n="maison" s={19} />{set.houseNames[h]}</button>
        <button class="pill" onClick={() => setOpen('temps')} aria-label={`Météo : ${weatherLabel(w)}. Modifier`}><Icon n={w.rain ? 'pluie' : Math.min(w.am, w.pm) < 8 ? 'froid' : 'soleil'} s={19} />{weatherLabel(w)}</button>
      </div>
      {state === 'error' && <p class="hint">La météo n’a pas répondu. Temps choisi d’après la saison : touche-le pour le corriger.</p>}
      {open === 'maison' && (
        <Sheet title="Aujourd’hui, je suis à" onClose={() => setOpen('')}>
          <div class="stack">{(['a', 'b'] as HouseId[]).map((x) => <button key={x} class={cx('btn big', x === h && 'main')} aria-pressed={x === h} onClick={() => { if (x !== h) setHouseToday(x); setOpen(''); }}>{set.houseNames[x]}</button>)}</div>
          <p class="hint">{set.calendar ? 'Ce choix vaut pour aujourd’hui seulement. Le calendrier ne change pas.' : 'Tu peux aussi remplir un calendrier dans les réglages.'}</p>
        </Sheet>
      )}
      {open === 'temps' && (
        <Sheet title="Le temps aujourd’hui" onClose={() => setOpen('')}>
          {w.source === 'auto' && <p class="lead">Ressenti de {w.am}° le matin et {w.pm}° l’après-midi. {w.rain ? 'De la pluie est prévue.' : 'Pas de pluie prévue.'} Vent jusqu’à {w.wind} km/h.</p>}
          <h3>{w.source === 'auto' ? 'Choisir à la main' : 'Il fait plutôt'}</h3>
          <div class="seg">{(Object.keys(LEVELS) as Level[]).map((l) => <button key={l} aria-pressed={w.source === 'manuel' && l === level} onClick={() => manual(l, w.rain)}>{LEVELS[l].label}</button>)}</div>
          <div class="seg"><button aria-pressed={w.source === 'manuel' && !w.rain} onClick={() => manual(level, false)}>Sans pluie</button><button aria-pressed={w.source === 'manuel' && w.rain} onClick={() => manual(level, true)}>Pluie</button></div>
          {set.city && set.manualWeather?.date === s.today && <button class="btn" onClick={() => setSettings({ manualWeather: null })}>Reprendre la météo de {set.city.name}</button>}
          {!set.city && <button class="link" onClick={() => { setOpen(''); go('plus/meteo'); }}>Choisir ma ville pour la remplir toute seule</button>}
          <p class="hint">Source météo : <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a></p>
        </Sheet>
      )}
    </>
  );
}

/** Au changement de maison : qu'est-ce qui a fait le trajet ? */
function Arrival() {
  const s = useStore(), { garments, settings, worn } = s.data;
  const h = houseToday(s);
  const from = garments.filter((g) => g.house !== h);
  const last = [...worn].filter((w) => w.date <= s.today).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  const start = [...new Set([...(last?.ids ?? []), ...settings.bag])].filter((id) => from.some((g) => g.id === id));
  const [sel, setSel] = useState(start);
  const [more, setMore] = useState(false);
  if (h === settings.currentHouse || !from.length) return null;
  const quick = from.filter((g) => start.includes(g.id) || sel.includes(g.id));
  return (
    <section class="notice">
      <h2>Tu es à {settings.houseNames[h]}. Qu’as-tu emporté ?</h2>
      {quick.length ? <><p>{last && start.length ? 'Ta dernière tenue est déjà cochée.' : 'Touche ce qui a fait le trajet.'}</p><PickGrid list={quick} chosen={sel} onToggle={(id) => setSel(toggle(sel, id))} /></> : <p>Rien n’est coché pour l’instant.</p>}
      <div class="line">
        <button class="btn main" onClick={() => arrive(h, sel)}>{sel.length ? `Ranger ici (${sel.length})` : 'Rien emporté'}</button>
        <button class="btn" onClick={() => setMore(true)}>Autre chose</button>
      </div>
      {more && <Sheet title="Ce que j’ai emporté" tall onClose={() => setMore(false)}><PickGrid list={from} chosen={sel} onToggle={(id) => setSel(toggle(sel, id))} /><button class="btn main big stick" onClick={() => setMore(false)}>Terminé ({sel.length})</button></Sheet>}
    </section>
  );
}

function Tomorrow() {
  const s = useStore(), { garments, settings } = s.data;
  const cache = settings.weatherCache;
  const plan = planBag(garments, settings, s.today, cache?.date === s.today ? cache.tomorrow : null);
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  if (!plan || houseToday(s) !== settings.currentHouse || !garments.length) return null;
  const name = settings.houseNames[plan.to];
  const here = garments.filter((g) => g.house !== plan.to && !g.dirty);
  const rest = here.filter((g) => !plan.suggested.includes(g));
  const show = () => { setSel(settings.bag.length ? settings.bag : plan.suggested.map((g) => g.id)); setOpen(true); };
  return (
    <section class="notice soft">
      <h2>Demain : {name}</h2>
      <p>{plan.nights > 1 ? `Pour ${plan.nights} jours. ` : 'Pour une journée. '}{!garments.some((g) => g.house === plan.to && !g.dirty) ? 'Rien de propre n’est rangé là-bas.' : plan.lacks.length ? `Là-bas, il y a peu de ${listText(plan.lacks.map((l) => `${l.label} (${l.have})`))}.` : 'Tu as tout ce qu’il faut là-bas.'}</p>
      <button class="btn" onClick={show}><Icon n="sac" s={20} />{settings.bag.length ? `Sac prêt : ${settings.bag.length}` : 'Préparer mon sac'}</button>
      {open && (
        <Sheet title="Dans le sac" tall onClose={() => setOpen(false)}>
          {plan.suggested.length > 0 && <><h3>Conseillé</h3><PickGrid list={plan.suggested} chosen={sel} onToggle={(id) => setSel(toggle(sel, id))} /></>}
          <h3>{plan.suggested.length ? 'Le reste, propre et ici' : 'Propre et ici'}</h3>
          {rest.length ? <PickGrid list={rest} chosen={sel} onToggle={(id) => setSel(toggle(sel, id))} /> : <p class="hint">Rien d’autre de propre ici.</p>}
          <button class="btn main big stick" onClick={() => { setSettings({ bag: sel }, sel.length ? 'Sac noté. Ces vêtements seront cochés demain.' : 'Sac vidé'); setOpen(false); }}>C’est dans le sac ({sel.length})</button>
        </Sheet>
      )}
    </section>
  );
}

function BackupHint() {
  const { data: { settings: s, garments }, demo } = useStore();
  const month = 30 * 86_400_000, now = Date.now();
  if (demo || garments.length < 3 || now - Math.max(s.lastBackupAt ?? 0, s.firstUseAt, s.backupSnoozedAt ?? 0) < month) return null;
  return <p class="quiet">Pas de sauvegarde depuis un mois. <button class="link" onClick={() => go('plus/donnees')}>Sauvegarder</button> <button class="link dim" onClick={() => setSettings({ backupSnoozedAt: now })}>Plus tard</button></p>;
}

const byIds = (all: Garment[], ids: string[]) => ids.map((id) => all.find((g) => g.id === id)).filter((g): g is Garment => !!g);
export const outfitPath = (style: StyleId, ids: string[], kind?: Kind) => `tenue/${style}/${ids.join('.')}${kind ? `/${kind}` : ''}`;

export function Morning({ style }: { style: StyleId | null }) {
  const s = useStore(), { garments, settings, worn } = s.data;
  const [, redraw] = useState(0);
  const round = style ? roundOf(s.today, style) : 0;
  const res = useProposals(style, round);
  const today = worn.find((w) => w.date === s.today);
  const [again, setAgain] = useState(false);
  const h = houseToday(s);
  const fav = settings.styles.length ? settings.styles : STYLE_IDS.slice(0, 2), others = STYLE_IDS.filter((x) => !fav.includes(x));
  const low = shortages(garments, h);
  useEffect(() => { setAgain(false); }, [today?.at]);

  if (!garments.length) return (
    <main class="page"><h1 class="date">{longDay(s.today)}</h1>
      <Empty title="Ta garde-robe est vide">
        <p>Ajoute un haut, un bas et des chaussures : l’app te proposera une première tenue.</p>
        <button class="btn main big" onClick={() => go('ajouter')}><Icon n="ajouter" />Ajouter un vêtement</button>
      </Empty>
    </main>
  );
  const pick = (id: StyleId) => go(`matin/${id}`, !!style);
  const head = (
    <><h1 class="date">{longDay(s.today)}</h1><DayBar /><Arrival /><Tomorrow />
      {low.length > 0 && <p class="quiet"><button class="link" onClick={() => go('linge')}>{low.map(shortageText).join('. ')}.</button></p>}<BackupHint /></>
  );
  const worn1 = today && !again && !style;
  return (
    <main class={cx('page morning', style ? 'has-style' : !worn1 && 'choose')}>
      <div class="m-left">
        {head}
        {!worn1 && (
          <section class="ask">
            <h2>Quel style aujourd’hui ?</h2>
            <div class={cx('favs', fav.length === 1 && 'one')}>
              {fav.map((id) => <button key={id} class="style-card" aria-pressed={style === id} onClick={() => pick(id)} style={{ color: artInk(id) }}><StyleArt id={id} /><span class="style-name">{STYLES[id].label}</span></button>)}
            </div>
            {others.length > 0 && <div class="others">{others.map((id) => <button key={id} class="style-mini" aria-pressed={style === id} onClick={() => pick(id)}><StyleArt id={id} /><span>{STYLES[id].label}</span></button>)}</div>}
            <p class="side"><button class="link" onClick={() => go('looks')}><Icon n="images" s={20} />Refaire un look</button><button class="link dim" onClick={() => go('moment')}>En ce moment</button></p>
          </section>
        )}
      </div>
      {worn1 && (
        <section class="worn">
          <button class="worn-lay" onClick={() => go(outfitPath(today.style, today.ids))} aria-label="Voir la tenue du jour"><FlatLay list={byIds(garments, today.ids)} layout={layoutOf(today.ids)} /></button>
          <div><h2>Ta tenue du jour</h2><p>{listText(byIds(garments, today.ids).map(describe))}.</p>
            <div class="line"><button class="btn" onClick={() => cancelWorn(s.today)}>Annuler</button><button class="btn" onClick={() => setAgain(true)}>Changer de tenue</button></div></div>
        </section>
      )}
      {style && res && (
        <section class="results" aria-live="polite">
          <header class="res-h"><button class="ic m-only" onClick={() => go('matin', true)} aria-label="Changer de style"><Icon n="retour" /></button><div><h2>{STYLES[style].label}</h2><p>{STYLES[style].phrase}</p></div></header>
          {res.missing && <p class="note">{res.missing}</p>}
          <LookHint style={style} />
          <div class="outfits">
            {res.outfits.map((o) => (
              <button key={o.ids.join()} class={cx('outfit', o.kind)} onClick={() => go(outfitPath(style, o.ids, o.kind))}>
                <FlatLay list={byIds(garments, o.ids)} layout={layoutOf(o.ids)} />
                <span class="o-text"><b>{KIND_LABEL[o.kind]}</b><span>{o.pitch}</span></span>
              </button>
            ))}
          </div>
          {!res.outfits.length && <Empty title="Pas de tenue possible"><p>{res.notice}</p><div class="line"><button class="btn" onClick={() => go('linge')}>Voir le linge</button><button class="btn" onClick={() => go('ajouter')}>Ajouter un vêtement</button></div></Empty>}
          {res.outfits.length > 0 && res.notice && <p class="note">{res.notice}</p>}
          {res.looped && <p class="note">Tu as vu toutes les tenues possibles. On repart du début.</p>}
          {res.outfits.length === 3 && <button class="btn big more" onClick={() => { nextRound(s.today, style); redraw((n) => n + 1); scrollTo({ top: 0 }); }}>Trois autres</button>}
        </section>
      )}
    </main>
  );
}
