/** Néon (sombre) ou clair. Le choix appartient à l'appareil : il n'entre pas dans la sauvegarde. */
export type Look = 'neon' | 'clair' | 'auto';
const KEY = 'apparence', light = matchMedia('(prefers-color-scheme: light)');
export const lookNow = (): Look => { try { const v = localStorage.getItem(KEY); return v === 'clair' || v === 'auto' ? v : 'neon'; } catch { return 'neon'; } };
let look = lookNow();
function paint(): void {
  const clair = look === 'clair' || (look === 'auto' && light.matches);
  document.documentElement.classList.toggle('clair', clair);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', clair ? '#f1f4f9' : '#0b0e16');
}
export function setLook(v: Look): void { look = v; try { localStorage.setItem(KEY, v); } catch { /* navigation privée : le choix dure le temps de la visite */ } paint(); }
light.addEventListener('change', paint);
paint();
