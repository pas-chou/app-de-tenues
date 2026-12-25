// Tous les parcours, quelques-uns à la fois. « npm run build » d'abord.
import { spawn } from 'node:child_process';
const suites = ['vie', 'donnees', 'reseau', 'tendances', 'looks', 'apparence', 'acces', 'gomme', 'photos', 'deuxcents'], bad = [];
const run = (n) => new Promise((ok) => { const c = spawn(process.execPath, [`tests/e2e/${n}.mjs`]); let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; }); const k = setTimeout(() => { out += '\n✗ ÉCHEC trop long'; c.kill(); }, 120_000); c.on('close', (code) => { clearTimeout(k); console.log(`\n— ${n} ${code === 0 ? 'OK' : 'ÉCHEC'}\n${out.trim()}`); if (code !== 0) bad.push(n); ok(); }); });
const alone = suites.splice(-1); await Promise.all([0, 1, 2, 3].map(async () => { for (let n; (n = suites.shift());) await run(n); })); for (const n of alone) await run(n); // la mesure de vitesse passe seule
console.log(bad.length ? `\nEn échec : ${bad.join(', ')}` : '\nTout passe.'); process.exitCode = bad.length ? 1 : 0;
