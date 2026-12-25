// Le guide des couleurs, « Avec quoi ça va » et « Le petit détail » : lire, essayer, revenir.
import { serve, browser, page, goto, demo, check, PHONE } from './lib.mjs';
const s = await serve(), b = await browser(), errors = [], p = await page(b, PHONE, 'about:blank', errors);
await p.clock.setFixedTime(new Date('2026-12-28T09:00:00')); await p.goto(s.url); await demo(p);
await goto(p, 'plus'); await p.getByRole('button', { name: /^Les couleurs/ }).click(); await p.locator('.swatch').first().waitFor();
check(await p.locator('.swatch').count() === 25, '25 couleurs dans le guide');
await p.getByRole('button', { name: 'Camel', exact: true }).click(); await p.getByRole('heading', { name: 'Valeurs sûres' }).waitFor();
check(/Bleu marine/.test(await p.locator('.duos').first().innerText()), 'camel va avec le bleu marine');
check(await p.locator('.hint a[href^="https://"]').count() > 0, 'les sources sont citées');
await p.locator('.duos button').first().click(); await p.waitForTimeout(200); check(await p.evaluate(() => scrollY) === 0 && await p.locator('.teinte').count() === 1, 'on passe d’une couleur à l’autre');
await goto(p, 'vetement/ex10'); await p.getByRole('button', { name: 'Avec quoi ça va' }).click(); await p.waitForTimeout(500);
check(await p.locator('#avec-quoi').evaluate((e) => e.getBoundingClientRect().top < 300), 'le raccourci mène au bon endroit');
check(await p.locator('.mates img').count() > 0, 'les vêtements qui vont avec sont visibles');
await p.locator('.goes .chip', { hasText: 'Chaussures' }).click(); check(await p.locator('.mates li').count() > 0, 'on peut trier par place');
await p.waitForTimeout(700); check(await p.locator('.mates li').count() === await p.locator('.mates li img').count(), 'chaque vêtement de la liste a son image');
await p.screenshot({ path: 'captures/c-goes.png' });
let tries = 0;
for (const st of ['chic', 'decontracte', 'streetwear', 'vintage']) {
  await goto(p, `matin/${st}`); await p.locator('.outfit').first().click(); await p.locator('.parts').waitFor();
  const go = p.locator('.try .btn', { hasText: /Essayer|Ajouter/ }); if (!await go.count()) continue;
  const parts = () => p.locator('.part').allInnerTexts(), avant = await parts(); await go.click(); await p.getByRole('button', { name: 'Revenir à la tenue d’avant' }).waitFor(); const pendant = await parts();
  if (!tries) { await p.locator('.details').scrollIntoViewIfNeeded(); await p.screenshot({ path: 'captures/c-essai.png' }); }
  await p.getByRole('button', { name: 'Revenir à la tenue d’avant' }).click(); await p.waitForTimeout(150);
  if (pendant.join() !== avant.join() && (await parts()).join() === avant.join()) tries++;
}
check(tries >= 3, 'essayer change la tenue, revenir la remet', `${tries} sur 4`);
await p.getByRole('button', { name: 'En savoir plus sur le petit détail' }).click(); check(await p.locator('dialog .why-s').count() > 0, 'chaque geste est expliqué');
await p.getByRole('button', { name: 'Tous les gestes et les couleurs' }).click(); await p.waitForTimeout(200); check(await p.locator('.swatch').count() === 25, 'on arrive au guide');
check(!errors.length, 'aucune erreur, aucune adresse extérieure', errors.join(' ; ')); await b.close(); s.close();
