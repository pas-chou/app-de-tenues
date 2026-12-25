// Accessibilité : axe-core sur chaque écran, en clair et en sombre, plus la taille des zones à toucher et le clavier.
import { readFileSync } from 'node:fs';
import { serve, browser, page, goto, demo, check, PHONE, DESK } from './lib.mjs';
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8'), s = await serve(), b = await browser();
const audit = async (p, where, found) => {
  await p.waitForTimeout(350); // fin des animations
  const r = await p.evaluate(async (src) => {
    if (!window.axe) (0, eval)(src);
    const x = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] });
    const small = [...document.querySelectorAll('button, a, input, [tabindex="0"]')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && q.height && (q.height < 43.5 || q.width < 39.5) && !e.closest('p') && !e.closest('label.file') && e.type !== 'file'; }).map((e) => `${e.className || e.tagName} « ${(e.innerText || e.ariaLabel || '').slice(0, 20)} » ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`);
    return { v: x.violations.map((v) => `${v.id} : ${v.nodes.slice(0, 2).map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message ?? '').slice(0, 110)).join(' | ')} (${v.nodes.length})`), small: [...new Set(small)] };
  }, axe);
  for (const v of r.v) found.add(`${v} — ${where}`); for (const z of r.small) found.add(`petite zone : ${z} — ${where}`);
};
await Promise.all([['tel clair', PHONE, 'light'], ['tel sombre', PHONE, 'dark'], ['pc clair', DESK, 'light'], ['pc sombre', DESK, 'dark']].map(async ([name, dev, colorScheme]) => {
  const p = await page(b, { ...dev, colorScheme, reducedMotion: 'reduce' }, s.url), found = new Set();
  await p.locator('.onb').waitFor(); await audit(p, 'styles', found);
  await p.getByRole('button', { name: 'Décontracté' }).click(); await p.getByRole('button', { name: 'Chic' }).click();
  for (const w of ['jamais', 'maisons', 'ville', 'debut']) { await p.locator('.dock .btn').click(); await audit(p, w, found); }
  await p.getByRole('button', { name: 'Voir un exemple rempli' }).click(); await p.locator('.ask').waitFor(); await audit(p, 'matin', found);
  for (const h of ['matin/chic', 'vetements', 'linge', 'ajouter', 'ajouter/sans-photo', 'plus', 'plus/donnees', 'plus/styles', 'plus/maisons', 'plus/meteo', 'plus/installer', 'plus/portees', 'plus/retenu', 'plus/apropos', 'plus/tendances', 'moment', 'connaitre', 'couleurs', 'couleurs/beige', 'looks', 'look/nouveau']) { await goto(p, h); await audit(p, h, found); }
  await goto(p, 'vetements'); await p.locator('.tile').first().click(); await audit(p, 'fiche', found);
  await goto(p, 'matin/chic'); await p.locator('.outfit').first().click(); await audit(p, 'tenue', found); await p.locator('.part').first().click(); await audit(p, 'changer', found);
  await p.keyboard.press('Escape'); await p.waitForTimeout(100); check(await p.locator('dialog').count() === 0, `${name} : Échap ferme la feuille`);
  await p.locator('.stage .piece').first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(80); check(await p.locator('.tools').count() === 1, `${name} : une pièce se choisit au clavier`);
  const over = []; for (const h of ['matin', 'matin/chic', 'vetements', 'linge', 'plus', 'plus/tendances', 'moment', 'connaitre', 'couleurs', 'couleurs/beige', 'looks', 'look/nouveau']) { await goto(p, h); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) over.push(h); } check(!over.length, `${name} : rien ne dépasse en largeur`, over.join(', '));
  check(!found.size, `${name} : aucun défaut relevé`, found.size ? `\n   ${[...found].slice(0, 25).join('\n   ')}` : '');
}));
await b.close(); s.close();
