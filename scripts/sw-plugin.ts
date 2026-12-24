import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin } from 'vite';

/** Après la construction, écrit sw.js avec la liste exacte des fichiers du site. */
export function serviceWorker(): Plugin {
  let out = 'docs';
  return {
    name: 'service-worker',
    apply: 'build',
    configResolved(c) { out = c.build.outDir; },
    closeBundle() {
      const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
      const files = walk(out).map((f) => relative(out, f).replaceAll('\\', '/')).filter((f) => f !== 'sw.js' && f !== '.nojekyll').sort();
      const list = files.map((f) => [f, createHash('sha256').update(readFileSync(join(out, f))).digest('hex').slice(0, 12)]);
      const version = createHash('sha256').update(JSON.stringify(list)).digest('hex').slice(0, 12);
      const code = readFileSync('scripts/sw-template.js', 'utf8').replace('__VERSION__', version).replace('__FILES__', JSON.stringify(list));
      writeFileSync(join(out, 'sw.js'), code);
    },
  };
}
