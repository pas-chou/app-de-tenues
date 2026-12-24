import { useEffect, useState } from 'preact/hooks';
const read = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
const subs = new Set<() => void>();
addEventListener('hashchange', () => subs.forEach((f) => f()));
export function useRoute(): string[] {
  const [r, set] = useState(read);
  useEffect(() => { const f = () => set(read()); subs.add(f); return () => { subs.delete(f); }; }, []);
  return r;
}
let depth = 0;
export function go(path: string, replace = false): void {
  if (replace) { history.replaceState(null, '', `#/${path}`); subs.forEach((f) => f()); }
  else { depth++; location.hash = `/${path}`; }
}
/** Retour, ou page de repli si l'app a été ouverte directement ici. */
export function back(fallback: string): void {
  if (depth > 0) { depth--; history.back(); } else go(fallback, true);
}
