import type { City, Settings, Weather } from '../types';
import { addDays, type Day } from './dates';

export const LEVELS = {
  froid: { label: 'Froid', am: 3, pm: 7 },
  doux: { label: 'Doux', am: 13, pm: 18 },
  chaud: { label: 'Chaud', am: 22, pm: 28 },
} as const;
export type Level = keyof typeof LEVELS;

export function manualWeather(level: Level, rain: boolean): Weather {
  return { am: LEVELS[level].am, pm: LEVELS[level].pm, rain, wind: 10, source: 'manuel' };
}
export const cityKey = (c: City) => `${c.lat},${c.lon}`;

/** Sans ville ni réseau : une idée raisonnable d'après la saison, à corriger d'un geste. */
export function seasonLevel(day: Day): Level {
  const m = Number(day.slice(5, 7));
  return m <= 3 || m >= 11 ? 'froid' : m >= 6 && m <= 8 ? 'chaud' : 'doux';
}
export function weatherFor(s: Settings, today: Day): Weather {
  if (s.manualWeather?.date === today) return manualWeather(s.manualWeather.level, s.manualWeather.rain);
  const c = s.weatherCache;
  if (c && s.city && c.cityKey === cityKey(s.city)) {
    if (c.date === today) return c.today;
    if (addDays(c.date, 1) === today) return c.tomorrow;
  }
  return manualWeather(seasonLevel(today), false);
}

interface Hourly { time: string[]; apparent_temperature: (number | null)[]; precipitation: (number | null)[]; precipitation_probability: (number | null)[]; wind_speed_10m: (number | null)[] }

export function summarize(h: Hourly, day: Day): Weather | null {
  const pick = (key: keyof Omit<Hourly, 'time'>, from: number, to: number) =>
    h.time.flatMap((t, i) => {
      const hour = Number(t.slice(11, 13));
      const v = h[key]?.[i];
      return t.startsWith(day) && hour >= from && hour <= to && typeof v === 'number' ? [v] : [];
    });
  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const am = pick('apparent_temperature', 7, 10), pm = pick('apparent_temperature', 14, 17);
  if (!am.length || !pm.length) return null;
  const mm = pick('precipitation', 7, 20).reduce((x, y) => x + y, 0);
  const prob = Math.max(0, ...pick('precipitation_probability', 7, 20));
  return {
    am: Math.round(avg(am)), pm: Math.round(avg(pm)),
    rain: mm >= 0.5 && prob >= 40, wind: Math.round(Math.max(0, ...pick('wind_speed_10m', 7, 20))), source: 'auto',
  };
}

export async function fetchWeather(city: City, today: Day): Promise<NonNullable<Settings['weatherCache']>> {
  const q = new URLSearchParams({
    latitude: String(city.lat), longitude: String(city.lon), timezone: 'auto',
    hourly: 'apparent_temperature,precipitation,precipitation_probability,wind_speed_10m',
    start_date: today, end_date: addDays(today, 1),
  });
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Météo : réponse ${r.status}`);
  const h = ((await r.json()) as { hourly: Hourly }).hourly;
  const a = summarize(h, today), b = summarize(h, addDays(today, 1));
  if (!a || !b) throw new Error('Météo : réponse incomplète');
  return { date: today, at: Date.now(), cityKey: cityKey(city), today: a, tomorrow: b };
}

export interface Place { name: string; region: string; lat: number; lon: number }
export async function searchCity(name: string): Promise<Place[]> {
  const q = new URLSearchParams({ name, count: '6', language: 'fr', format: 'json' });
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${q}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Recherche : réponse ${r.status}`);
  const j = (await r.json()) as { results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[] };
  // Deux décimales suffisent pour la météo et restent vagues sur l'endroit.
  const round = (n: number) => Math.round(n * 100) / 100;
  return (j.results ?? []).map((p) => ({ name: p.name, region: [p.admin1, p.country].filter(Boolean).join(', '), lat: round(p.latitude), lon: round(p.longitude) }));
}
