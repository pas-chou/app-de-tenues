/** Jours au format AAAA-MM-JJ. Les écarts se comptent en jours civils : le changement d'heure n'a aucun effet. */
export type Day = string;
const pad = (n: number) => String(n).padStart(2, '0');

export function dayOf(d: Date): Day {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function serial(day: Day): number {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}
export function daysBetween(from: Day, to: Day): number {
  return serial(to) - serial(from);
}
export function addDays(day: Day, n: number): Day {
  return new Date((serial(day) + n) * 86_400_000).toISOString().slice(0, 10);
}
/** Lundi de la semaine du jour donné. */
export function mondayOf(day: Day): Day {
  const wd = (new Date(serial(day) * 86_400_000).getUTCDay() + 6) % 7;
  return addDays(day, -wd);
}
export function longDay(day: Day): string {
  const s = new Date(serial(day) * 86_400_000).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
export function relativeDay(day: Day, today: Day): string {
  const d = daysBetween(day, today);
  return d === 0 ? 'Aujourd’hui' : d === 1 ? 'Hier' : longDay(day);
}
