// Captures des nouveaux écrans : iPhone et PC, clair et sombre.
import { serve, browser, page, goto, demo, PHONE, DESK, OUT } from './lib.mjs';
const s = await serve(), b = await browser(), errors = [];
await Promise.all([['tel', PHONE, 'light'], ['tel-nuit', PHONE, 'dark'], ['pc', DESK, 'light'], ['pc-nuit', DESK, 'dark']].map(async ([n, d, colorScheme]) => {
  const p = await page(b, { ...d, colorScheme, reducedMotion: 'reduce' }, s.url, errors); await demo(p);
  const snap = async (x, full = false) => { await p.waitForTimeout(250); await p.screenshot({ path: `${OUT}/t-${x}-${n}.png`, fullPage: full }); };
  await snap('matin', true); await goto(p, 'matin/minimaliste'); await snap('cartes', true); await p.locator('.outfit').nth(1).click(); await p.waitForTimeout(200); await snap('tenue', true); await p.getByRole('button', { name: /^Pourquoi/ }).click(); await snap('pourquoi'); await p.keyboard.press('Escape');
  await goto(p, 'moment'); await p.locator('.idea, .empty').first().waitFor(); await snap('moment', true); await goto(p, 'plus/tendances'); await p.locator('.rule-t').first().click(); await snap('reglages', true); await goto(p, 'connaitre'); await snap('connaitre');
  await goto(p, 'look/nouveau'); await p.locator('input[type=file]').setInputFiles('captures/faux-look.png'); await p.locator('.shot-pic canvas').waitFor();
  for (const [t, x, y] of [['Pull', .5, .3], ['Pantalon', .42, .62], ['Baskets', .4, .93]]) { await p.getByRole('button', { name: /Ajouter une (autre )?pièce/ }).click(); await p.locator('.type', { hasText: new RegExp(`^${t}$`) }).click(); const q = await p.locator('.shot-pic canvas').boundingBox(); await p.mouse.click(q.x + q.width * x, q.y + q.height * y); await p.waitForTimeout(80); }
  await snap('decrire', true); await p.getByRole('button', { name: 'Voir ma version' }).click(); await snap('version', true); await p.getByRole('button', { name: 'Minimaliste' }).click(); await p.getByRole('button', { name: 'Garder dans' }).click(); await snap('inspirations', true); await goto(p, 'matin/minimaliste'); await snap('rappel', true); await p.context().close();
}));
console.log(errors.length ? errors.join('\n') : 'aucune erreur'); await b.close(); s.close();
