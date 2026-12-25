// Néon par défaut, clair au choix, et le choix tient après rechargement.
import { serve, browser, page, goto, demo, check, PHONE } from './lib.mjs';
const s = await serve(), b = await browser(), e = [], p = await page(b, PHONE, s.url, e), clair = () => p.evaluate(() => document.documentElement.classList.contains('clair')), bg = () => p.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
check(!await clair() && await bg() === 'rgb(11, 14, 22)', 'néon par défaut, même si le téléphone est en clair'); await demo(p); await goto(p, 'plus/apparence');
await p.getByRole('button', { name: 'Clair' }).click(); check(await clair() && await bg() === 'rgb(241, 244, 249)', 'le clair se choisit'); await p.reload(); check(await clair(), 'le choix reste après rechargement');
await p.evaluate(() => localStorage.setItem('apparence', 'auto')); await p.emulateMedia({ colorScheme: 'dark' }); await p.reload(); check(!await clair(), 'comme le téléphone : sombre'); await p.emulateMedia({ colorScheme: 'light' }); await p.waitForTimeout(100); check(await clair(), 'et il suit le changement en direct');
check(!e.length, 'aucune erreur', e.join(' | ')); await b.close(); s.close();
