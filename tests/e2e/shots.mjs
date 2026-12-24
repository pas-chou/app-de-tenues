// Captures de tous les écrans : node tests/e2e/shots.mjs [tel|pc] [clair|sombre]
import { serve, browser, page, demo, goto, PHONE, DESK, OUT } from './lib.mjs';
const [size = 'tel', mode = 'clair'] = process.argv.slice(2);
const s = await serve(), b = await browser(), errors = [];
const p = await page(b, { ...(size === 'tel' ? PHONE : DESK), deviceScaleFactor: 1, colorScheme: mode === 'clair' ? 'light' : 'dark', reducedMotion: 'reduce' }, s.url, errors);
const shot = (n, full = false) => p.screenshot({ path: `${OUT}/${size}-${mode}-${n}.png`, fullPage: full });
await p.locator('.onb').waitFor(); await p.waitForTimeout(300); await shot('01-styles', true);
await p.getByRole('button', { name: 'Décontracté' }).click(); await p.getByRole('button', { name: 'Chic' }).click(); await p.getByRole('button', { name: 'Streetwear' }).click();
await p.locator('.dock .btn').click(); await p.getByRole('button', { name: 'Violet' }).click(); await shot('02-jamais', true);
await p.locator('.dock .btn').click(); await p.getByRole('button', { name: 'Remplir un calendrier' }).click(); for (const i of [7, 8, 9, 10, 11, 12, 13]) await p.locator('.day').nth(i).click(); await shot('03-maisons', true);
await p.locator('.dock .btn').click(); await shot('04-ville', true); await p.locator('.dock .btn').click(); await shot('05-debut', true);
await p.getByRole('button', { name: 'Voir un exemple rempli' }).click(); await p.locator('.ask').waitFor(); await shot('06-matin', true);
await goto(p, 'matin/chic'); await p.locator('.outfit').first().waitFor(); await shot('07-tenues', true);
await p.locator('.outfit').nth(1).click(); await p.locator('.stage .piece img').first().waitFor(); await p.waitForTimeout(200); await shot('08-tenue'); await shot('08b-tenue', true);
await p.locator('.stage .piece').nth(2).focus(); await p.keyboard.press('Enter'); await shot('09-reglage'); await p.getByRole('button', { name: 'Changer', exact: true }).click(); await p.waitForTimeout(200); await shot('10-changer'); await p.keyboard.press('Escape');
await goto(p, 'vetements'); await shot('11-vetements'); await shot('11b-vetements', true); await goto(p, 'vetement/ex10'); await shot('12-fiche', true);
await goto(p, 'linge'); await shot('13-linge', true); await goto(p, 'plus'); await shot('14-reglages', true); await goto(p, 'plus/installer'); await shot('15-installer');
await goto(p, 'matin'); await p.locator('.pill').nth(1).click(); await p.waitForTimeout(150); await shot('16-temps'); await p.keyboard.press('Escape');
console.log(size, mode, errors.length ? errors : 'aucune erreur'); await b.close(); s.close();
