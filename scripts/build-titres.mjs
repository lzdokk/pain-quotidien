// Construit public/titres/<livre>.json à partir de scripts/titres/*.txt
// Format source : « ## <n° livre> <nom> » puis « <chapitre>. <verset> Titre | <verset> Titre »
import fs from 'node:fs';
import path from 'node:path';
const src = path.join(process.cwd(), 'scripts/titres');
const out = path.join(process.cwd(), 'public/titres');
fs.mkdirSync(out, { recursive: true });
const livres = {};
let cur = null;
for (const f of fs.readdirSync(src).filter(f => f.endsWith('.txt')).sort()) {
  for (const raw of fs.readFileSync(path.join(src, f), 'utf8').split('\n')) {
    const l = raw.trim();
    if (!l) continue;
    const h = l.match(/^##\s+(\d+)\s/);
    if (h) { cur = +h[1]; livres[cur] = {}; continue; }
    const m = l.match(/^(\d+)\.\s+(.+)$/);
    if (!m || !cur) throw new Error(`Ligne illisible (${f}) : ${l}`);
    livres[cur][m[1]] = m[2].split(' | ').map(p => {
      const s = p.match(/^(\d+)\s+(.+)$/);
      if (!s) throw new Error(`Section illisible (${f}) : ${p}`);
      return [+s[1], s[2].trim()];
    });
  }
}
const tous = [];
for (const [b, d] of Object.entries(livres)) {
  fs.writeFileSync(path.join(out, `${b}.json`), JSON.stringify(d));
  for (const [c, l] of Object.entries(d)) for (const [v, t] of l) tous.push([+b, +c, v, t]);
}
// Index de tous les titres pour les propositions de la recherche.
fs.writeFileSync(path.join(out, 'tous.json'), JSON.stringify(tous));
console.log(Object.keys(livres).length, 'livres');
