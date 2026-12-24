/** Réglages partagés entre le premier lancement et la page Réglages. */
import { useState } from 'preact/hooks';
import type { City, HouseId } from '../types';
import { SLOTS, TYPES } from '../data/catalog';
import { STYLE_IDS, STYLES } from '../data/styles';
import { FAMILIES } from '../engine/color';
import { daysBetween, mondayOf } from '../logic/dates';
import { searchCity, type Place } from '../logic/weather';
import { setSettings, useStore } from '../store/store';
import { cx, toggle, Waiting } from './bits';
import { Icon } from './icons';
import { artInk, StyleArt } from './StyleArt';

export function StylesEditor() {
  const { styles } = useStore().data.settings;
  return (
    <div class="style-grid">
      {STYLE_IDS.map((id) => (
        <button key={id} class="style-card" aria-pressed={styles.includes(id)} onClick={() => setSettings({ styles: toggle(styles, id) })} style={{ color: artInk(id) }}>
          <StyleArt id={id} /><span class="style-name">{STYLES[id].label}</span><span class="tick"><Icon n="coche" s={18} /></span>
        </button>
      ))}
    </div>
  );
}

export function NeverEditor() {
  const { neverColors, neverTypes } = useStore().data.settings;
  return (
    <>
      <h2 class="h3">Couleurs</h2>
      <div class="swatches">
        {FAMILIES.map((f) => (
          <button key={f.id} class="swatch no" aria-pressed={neverColors.includes(f.id)} onClick={() => setSettings({ neverColors: toggle(neverColors, f.id) })}>
            <i style={{ background: f.hex }} /><span>{f.label}</span>
          </button>
        ))}
      </div>
      <h2 class="h3">Types de vêtements</h2>
      <div class="chips wrap">
        {SLOTS.flatMap((s) => s.types).map((t) => <button key={t} class="chip no" aria-pressed={neverTypes.includes(t)} onClick={() => setSettings({ neverTypes: toggle(neverTypes, t) })}>{TYPES[t].plural}</button>)}
      </div>
    </>
  );
}

const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
/** Une lettre ou un chiffre par maison, toujours différents. */
export function houseMarks(n: Record<HouseId, string>): Record<HouseId, string> {
  const m = (s: string) => (s.match(/\d+$/)?.[0] ?? s.trim()[0]?.toUpperCase() ?? '');
  const a = m(n.a), b = m(n.b);
  return a && b && a !== b ? { a, b } : { a: '1', b: '2' };
}
export function HousesEditor() {
  const { data: { settings: s }, today } = useStore();
  const marks = houseMarks(s.houseNames);
  const monday = mondayOf(today);
  // Affiche toujours la semaine en cours en premier.
  const shift = s.calendar ? ((daysBetween(s.calendarStart, monday) % 14) + 14) % 14 : 0;
  const cells = Array.from({ length: 14 }, (_, i) => (i + shift) % 14);
  const todayCell = daysBetween(monday, today);
  const rename = (h: HouseId, v: string) => setSettings({ houseNames: { ...s.houseNames, [h]: v.trim().slice(0, 24) || (h === 'a' ? 'Maison 1' : 'Maison 2') } });
  const flip = (i: number) => {
    const c = s.calendar ?? Array<HouseId>(14).fill('a');
    setSettings({ calendar: c.map((h, k) => (k === i ? (h === 'a' ? 'b' : 'a') : h)) });
  };
  return (
    <>
      <div class="two">
        {(['a', 'b'] as HouseId[]).map((h) => (
          <label key={h} class="field"><span><b class={cx('mark', h)}>{marks[h]}</b> {h === 'a' ? 'Première maison' : 'Deuxième maison'}</span>
            <input value={s.houseNames[h]} maxLength={24} onChange={(e) => rename(h, e.currentTarget.value)} /></label>
        ))}
      </div>
      <h2 class="h3">Calendrier de 14 jours</h2>
      {s.calendar ? (
        <>
          <p class="hint">Touche un jour pour changer de maison. Ces deux semaines se répètent.</p>
          <div class="cal">
            <div class="cal-h" aria-hidden="true">{['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i}>{d}</span>)}</div>
            {[0, 1].map((w) => (
              <div class="cal-w" key={w} role="group" aria-label={w ? 'Semaine suivante' : 'Cette semaine'}>
                {cells.slice(w * 7, w * 7 + 7).map((idx, i) => (
                  <button key={idx} class={cx('day', s.calendar![idx], w * 7 + i === todayCell && 'now')} onClick={() => flip(idx)}
                    aria-label={`${DAYS[i]}, ${w ? 'semaine suivante' : 'cette semaine'} : ${s.houseNames[s.calendar![idx]!]}`}>{marks[s.calendar![idx]!]}</button>
                ))}
              </div>
            ))}
            <p class="hint">En haut, cette semaine. En bas, la suivante.</p>
          </div>
          <button class="link" onClick={() => setSettings({ calendar: null })}>Ne pas utiliser de calendrier</button>
        </>
      ) : (
        <>
          <p class="hint">Sans calendrier, tu choisis la maison chaque matin, d’un geste.</p>
          <button class="btn" onClick={() => setSettings({ calendar: Array<HouseId>(14).fill('a'), calendarStart: monday })}>Remplir un calendrier</button>
        </>
      )}
    </>
  );
}

export function CityEditor() {
  const { city } = useStore().data.settings;
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Place[] | null>(null);
  const [state, setState] = useState<'' | 'busy' | 'error'>('');
  const search = async (e: Event) => {
    e.preventDefault();
    if (q.trim().length < 2) return;
    setState('busy'); setRes(null);
    try { setRes(await searchCity(q.trim())); setState(''); } catch { setState('error'); }
  };
  const pick = (p: Place) => { const c: City = { name: p.name, lat: p.lat, lon: p.lon }; setSettings({ city: c, weatherCache: null, manualWeather: null }); setRes(null); setQ(''); };
  return (
    <>
      {city && <p class="city-now"><b>{city.name}</b><button class="link" onClick={() => setSettings({ city: null, weatherCache: null })}>Enlever</button></p>}
      <form class="search" onSubmit={search} role="search">
        <label class="field"><span>{city ? 'Changer de ville' : 'Nom de la ville'}</span>
          <input type="search" value={q} onInput={(e) => setQ(e.currentTarget.value)} enterkeyhint="search" autocomplete="off" /></label>
        <button class="btn" disabled={state === 'busy' || q.trim().length < 2}>Chercher</button>
      </form>
      {state === 'busy' && <Waiting text="Recherche" />}
      {state === 'error' && <p class="note warn" role="alert">La recherche n’a pas répondu. Vérifie le réseau, ou continue sans ville : tu choisiras le temps à la main.</p>}
      {res && !res.length && <p class="note">Aucune ville trouvée. Essaie une ville plus grande à côté.</p>}
      {res && res.length > 0 && <ul class="rows">{res.map((p, i) => <li key={i}><button onClick={() => pick(p)}><span><b>{p.name}</b><small>{p.region}</small></span><Icon n="suite" s={18} /></button></li>)}</ul>}
      <p class="hint">Seul un point approximatif de la ville est envoyé au service météo <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>. Rien d’autre ne sort de l’appareil.</p>
    </>
  );
}
