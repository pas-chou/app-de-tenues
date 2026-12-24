// Met une espace insécable devant : ; ? ! » et après «, seulement dans les textes affichés.
import ts from 'typescript'; import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const files = ['ui', 'engine', 'data', 'logic', 'photo', 'store'].flatMap((d) => readdirSync(`src/${d}`).filter((f) => /\.tsx?$/.test(f)).map((f) => `src/${d}/${f}`));
let n = 0;
for (const f of files) {
  const s = readFileSync(f, 'utf8'), src = ts.createSourceFile(f, s, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS), cuts = [];
  const visit = (k) => {
    if (ts.isStringLiteral(k) || ts.isJsxText(k) || ts.isNoSubstitutionTemplateLiteral(k) || ts.isTemplateHead(k) || ts.isTemplateMiddle(k) || ts.isTemplateTail(k)) {
      const a = k.getStart(src, false), t = s.slice(a, k.end); if (/[a-zàéèêç’]/i.test(t) || ts.isTemplateMiddle(k) || ts.isTemplateTail(k) || ts.isJsxText(k)) for (const m of t.matchAll(/ (?=[:;?!»](\s|$|['`<{.,]))|(?<=«) /g)) cuts.push(a + m.index);
    } ts.forEachChild(k, visit);
  }; visit(src);
  if (cuts.length) { const u = s.split(''); for (const i of cuts) u[i] = '\u00a0'; writeFileSync(f, u.join('')); n += cuts.length; }
}
console.log(n, 'espaces');
