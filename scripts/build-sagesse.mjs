#!/usr/bin/env node
/**
 * Sagesse du jour : découpe Job, Psaumes, Ecclésiaste et Cantique en portions
 * courtes (≤ 18 versets environ), aux titres de sections, pour un passage par jour.
 * Nombre de versets : numérotation des Bibles françaises (titres des psaumes = verset 1).
 *   node scripts/build-sagesse.mjs  → lib/sagesse-portions.json
 */
import fs from 'node:fs';
import readline from 'node:readline';
const dir = new URL('../stepbible/', import.meta.url);
const f = fs.readdirSync(dir).find(x => x.startsWith('TAHOT Job-Sng'));
const BOOK = { Job: 18, Psa: 19, Ecc: 21, Sng: 22 };
const count = {}; // "b-c" → dernier verset (numérotation hébraïque pour les Psaumes, sinon anglaise)
const rl = readline.createInterface({ input: fs.createReadStream(decodeURIComponent(new URL(f, dir).pathname)) });
for await (const line of rl) {
  const m = line.match(/^(Job|Psa|Ecc|Sng)\.(\d+)\.(\d+)(?:\((\d+)\.(\d+)\))?#/); if (!m) continue;
  const b = BOOK[m[1]];
  const [c, v] = b === 19 && m[4] ? [+m[4], +m[5]] : [+m[2], +m[3]];
  if (v < 1) continue;
  const k = `${b}-${c}`; if (v > (count[k] ?? 0)) count[k] = v;
}
const titres = b => JSON.parse(fs.readFileSync(new URL(`../public/titres/${b}.json`, import.meta.url)));
const out = {};
for (const b of [18, 19, 21, 22]) {
  const T = titres(b), parts = [];
  const nch = Math.max(...Object.keys(count).filter(k => k.startsWith(b + '-')).map(k => +k.split('-')[1]));
  for (let c = 1; c <= nch; c++) {
    const n = count[`${b}-${c}`]; if (!n) continue;
    const secs = (T[c] ?? []).filter(([v]) => v >= 1 && v <= n).sort((a, z) => a[0] - z[0]);
    if (!secs.length || secs[0][0] !== 1) secs.unshift([1, secs[0]?.[1] ?? '']);
    if (n <= 20) { parts.push({ c, v1: 1, v2: n, t: secs[0][1] || '' }); continue; }
    // sections [début, fin, titre]
    let s = secs.map(([v, t], i) => [v, (secs[i + 1]?.[0] ?? n + 1) - 1, t]);
    const strophes = b === 19 && c === 119;
    // une section trop longue est coupée en morceaux égaux (≈ 12 versets)
    s = s.flatMap(([a, z, t]) => { const L = z - a + 1; if (L <= 22) return [[a, z, t]]; const k = Math.ceil(L / 14), pas = Math.ceil(L / k);
      return Array.from({ length: k }, (_, i) => [a + i * pas, Math.min(z, a + (i + 1) * pas - 1), i ? `${t} (suite)` : t]); });
    // on regroupe les petites sections voisines (sauf les strophes du Psaume 119)
    const g = [];
    for (const x of s) { const last = g[g.length - 1];
      if (!strophes && last && (x[1] - last[0] + 1) <= 18) last[1] = x[1]; else g.push([...x]); }
    for (const [a, z, t] of g) parts.push({ c, v1: a, v2: z, t: t || '' });
  }
  out[b] = parts;
}
fs.writeFileSync(new URL('../lib/sagesse-portions.json', import.meta.url), JSON.stringify(out));
for (const b of Object.keys(out)) console.log(b, out[b].length, 'portions');
console.log('Ps 119 :', out[19].filter(p => p.c === 119).length, 'parties ; Ps 78 :', out[19].filter(p => p.c === 78).map(p => `${p.v1}-${p.v2}`).join(' '));
