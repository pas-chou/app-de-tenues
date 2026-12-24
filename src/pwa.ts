import { useEffect, useState } from 'preact/hooks';

/** Nouvelle version prête, en attente de l'accord. */
let waiting: ServiceWorker | null = null;
let offlineReady = false;
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());

export function registerWorker(): void {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  let asked = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload(); });
  void navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
    const watch = (w: ServiceWorker | null) => {
      if (!w) return;
      const check = () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller && reg.waiting) { waiting = reg.waiting; notify(); }
        if (w.state === 'activated') { offlineReady = true; notify(); }
      };
      w.addEventListener('statechange', check); check();
    };
    watch(reg.waiting); watch(reg.installing); watch(reg.active);
    reg.addEventListener('updatefound', () => watch(reg.installing));
    // Vérifie s'il y a du nouveau quand on revient dans l'app.
    document.addEventListener('visibilitychange', () => { if (!document.hidden && navigator.onLine) void reg.update().catch(() => {}); });
    updateNow = () => { asked = true; reg.waiting?.postMessage('mettre-a-jour'); };
  }).catch((e: unknown) => console.warn('Marche sans réseau indisponible', e));
}
let updateNow = () => {};
export function usePwa(): { update: (() => void) | null; offlineReady: boolean } {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return { update: waiting ? () => updateNow() : null, offlineReady };
}
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
export const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);
