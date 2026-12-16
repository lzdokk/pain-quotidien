#!/usr/bin/env node
/**
 * Strong : remet le mot à mot sur la NUMÉROTATION DES BIBLES FRANÇAISES.
 *
 * Quand l'hébreu numérote autrement que l'anglais, STEPBible écrit
 * « Psa.85.6(85.7)#01 » : 85.6 en anglais, 85.7 en hébreu. Les Bibles
 * françaises (Segond…) suivent tantôt l'une, tantôt l'autre : dans les Psaumes,
 * le titre compte comme verset 1, comme en hébreu.
 *
 * Règle, chapitre par chapitre : on compte les versets du chapitre en français
 * (table `verses`, Segond 1910). Si ce nombre est celui de la numérotation
 * hébraïque (et pas de l'anglaise), les mots de ce chapitre passent à la
 * numérotation hébraïque (titre des psaumes compris). Sinon rien ne bouge.
 * La traduction française déjà faite d'un mot le suit.
 *
 *   node scripts/strong-versification.mjs            → fait la correction
 *   node scripts/strong-versification.mjs --essai    → montre ce qui changerait, sans rien écrire
 *   node scripts/strong-versification.mjs --build    → au déploiement : une seule fois, jamais bloquant
 */
import fs from 'node:fs';
import readline from 'node:readline';
import { createClient } from '@supabase/supabase-js';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUILD = process.argv.includes('--build');
const ESSAI = process.argv.includes('--essai');
/** Pour tester sans base : nombre de versets français = numérotation hébraïque partout. */
const SIMULER = process.argv.includes('--simuler');
const sortir = (code) => process.exit(BUILD ? 0 : code);
if (!SIMULER && (!URL || !KEY || (BUILD && /localhost|127\.0\.0\.1/.test(URL)))) {
  if (!BUILD) console.error('❌ Définis NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY.');
  sortir(1);
}
const sb = SIMULER ? null : createClient(URL, KEY, { auth: { persistSession: false } });

const BOOKS = {
  Gen:1,Exo:2,Lev:3,Num:4,Deu:5,Jos:6,Jdg:7,Rut:8,'1Sa':9,'2Sa':10,'1Ki':11,'2Ki':12,
  '1Ch':13,'2Ch':14,Ezr:15,Neh:16,Est:17,Job:18,Psa:19,Pro:20,Ecc:21,Sng:22,Isa:23,Jer:24,
  Lam:25,Eze:26,Ezk:26,Dan:27,Hos:28,Joe:29,Jol:29,Amo:30,Oba:31,Jon:32,Mic:33,Nah:34,Nam:34,
  Hab:35,Zep:36,Hag:37,Zec:38,Mal:39,Mat:40,Mar:41,Mrk:41,Luk:42,Jhn:43,Act:44,Rom:45,
  '1Co':46,'2Co':47,Gal:48,Eph:49,Php:50,Col:51,'1Th':52,'2Th':53,'1Ti':54,'2Ti':55,Tit:56,
  Phm:57,Heb:58,Jas:59,'1Pe':60,'2Pe':61,'1Jn':62,'2Jn':63,'3Jn':64,Jud:65,Rev:66
};
const REF_RE = /^([0-9A-Za-z]+)\.(\d+)\.(\d+)(?:\((\d+)\.(\d+)\))?#(\d+)/;
const HEB = /[֐-׿]/, GRC = /[Ͱ-Ͽἀ-῿]/;
const canonStrong = (code) => { if (!code) return null; const m = code.replace(/[{}]/g, '').trim().match(/^([HG])0*(\d+)[A-Za-z]?$/i); return m ? m[1].toUpperCase() + m[2] : null; };
const cleanGloss = (raw) => { let g = (raw || '').trim().replace(/^:\s*/, ''); g = g.split('»')[0].split('§')[0].split('@')[0].split('|')[0]; return g.replace(/:\d.*$/, '').replace(/_/g, ' ').trim(); };

if (BUILD) {
  // Déjà fait ? Psaumes 85 a 14 versets en français : le 14e n'existe qu'après la correction.
  const { data, error } = await sb.from('verse_words').select('position').eq('book', 19).eq('chapter', 85).eq('verse', 14).limit(1);
  if (error) { console.log('Strong (numérotation) : vérification impossible —', error.message); sortir(0); }
  if (data?.length) { console.log('Strong (numérotation) : déjà à jour.'); sortir(0); }
}

// 1. Lire STEPBible : nombre de versets par chapitre dans les deux numérotations + les mots décalés.
const dir = new globalThis.URL('../stepbible/', import.meta.url);
const files = fs.readdirSync(dir).filter(f => /^TA(HOT|GNT).*\.txt$/.test(f)).map(f => decodeURIComponent(new globalThis.URL(f, dir).pathname));
const engMax = new Map(), hebMax = new Map(); // "livre-chapitre" → dernier verset
const decales = [];                            // mots dont la numérotation hébraïque diffère
const maj = (m, k, v) => { if (v > (m.get(k) ?? 0)) m.set(k, v); };
for (const path of files) {
  const rl = readline.createInterface({ input: fs.createReadStream(path), crlfDelay: Infinity });
  for await (const line of rl) {
    const cols = line.split('\t');
    const rm = (cols[0] || '').trim().match(REF_RE); if (!rm) continue;
    const book = BOOKS[rm[1]]; if (!book) continue;
    const c = +rm[2], v = +rm[3], hc = rm[4] ? +rm[4] : c, hv = rm[5] ? +rm[5] : v, position = +rm[6];
    if (v > 0) maj(engMax, `${book}-${c}`, v);
    if (hv > 0) maj(hebMax, `${book}-${hc}`, hv);
    if (!rm[4] || hv === 0) continue;
    const w1 = cols[1] || '';
    let word, strong = null, gloss = null, lang;
    if (HEB.test(w1)) {
      lang = 'hebreu'; word = w1.replace(/[/\\]/g, '').trim();
      const exp = cols.find(x => /\{[HG]\d{1,4}[A-Za-z]?=[^=]*=/.test(x));
      const em = exp && exp.match(/\{([HG]\d{1,4}[A-Za-z]?)=[^=]*=([^}]*)\}/);
      if (em) { strong = canonStrong(em[1]); gloss = cleanGloss(em[2]); }
      else { const ds = cols.find(x => /\{[HG]\d/.test(x)); const dm = ds && ds.match(/\{([HG]\d{1,4}[A-Za-z]?)\}/); if (dm) strong = canonStrong(dm[1]); }
    } else if (GRC.test(w1)) {
      lang = 'grec'; word = w1.replace(/\s*\([^)]*\)\s*$/, '').trim();
      const dsi = cols.findIndex(x => /^[HG]\d{1,4}[A-Za-z]?=/.test(x));
      if (dsi >= 0) { strong = canonStrong(cols[dsi].split('=')[0]); const gc = cols[dsi + 1] || ''; gloss = cleanGloss(gc.includes('=') ? gc.split('=').slice(1).join('=') : gc); }
    } else continue;
    if (!word) continue;
    decales.push({ book, c, v, hc, hv, position, lang, word, strong, gloss });
  }
}

// 2. Nombre de versets en français pour chaque chapitre concerné.
const chapitres = new Set();
for (const d of decales) { chapitres.add(`${d.book}-${d.c}`); chapitres.add(`${d.book}-${d.hc}`); }
const fr = new Map();
const liste = [...chapitres];
for (let i = 0; i < liste.length; i += 12) {
  await Promise.all(liste.slice(i, i + 12).map(async k => {
    if (SIMULER) { fr.set(k, hebMax.get(k) ?? 0); return; }
    const [b, c] = k.split('-').map(Number);
    const { data } = await sb.from('verses').select('verse').eq('translation', 'FRLSG').eq('book', b).eq('chapter', c).order('verse', { ascending: false }).limit(1);
    fr.set(k, data?.[0]?.verse ?? 0);
  }));
}

// 3. Décision par chapitre (numérotation anglaise du mot).
const hebreu = (d) => {
  const kE = `${d.book}-${d.c}`, kH = `${d.book}-${d.hc}`;
  return fr.get(kH) === hebMax.get(kH) && fr.get(kE) !== engMax.get(kE);
};
const aDeplacer = decales.filter(hebreu);
const parChap = new Map();
for (const d of aDeplacer) { const k = `${d.book}-${d.c}`; parChap.set(k, (parChap.get(k) ?? 0) + 1); }
console.log(`Strong (numérotation) : ${aDeplacer.length.toLocaleString('fr-FR')} mots sur ${decales.length.toLocaleString('fr-FR')} passent à la numérotation des Bibles françaises, dans ${parChap.size} chapitres.`);
if (ESSAI || SIMULER) {
  const nom = Object.fromEntries(Object.entries(BOOKS).map(([a, b]) => [b, a]));
  const parLivre = new Map();
  for (const k of parChap.keys()) { const b = nom[+k.split('-')[0]]; parLivre.set(b, (parLivre.get(b) ?? 0) + 1); }
  console.log('Chapitres par livre :', [...parLivre].map(([b, n]) => `${b} ${n}`).join(', '));
  const garde = decales.length - aDeplacer.length;
  console.log(`Gardent la numérotation anglaise : ${garde.toLocaleString('fr-FR')} mots.`);
  process.exit(0);
}

// 4. Déplacement : on garde la traduction française déjà faite, on efface les anciennes places, on écrit les nouvelles.
let faits = 0;
for (const [k] of parChap) {
  const [b, c] = k.split('-').map(Number);
  const mots = aDeplacer.filter(d => d.book === b && d.c === c);
  const anciens = [...new Set(mots.filter(d => d.v > 0).map(d => d.v))];
  const gl = new Map();
  if (anciens.length) {
    const { data } = await sb.from('verse_words').select('verse, position, gloss_fr').eq('book', b).eq('chapter', c).in('verse', anciens);
    for (const r of data ?? []) if (r.gloss_fr) gl.set(`${r.verse}-${r.position}`, r.gloss_fr);
    const { error } = await sb.from('verse_words').delete().eq('book', b).eq('chapter', c).in('verse', anciens);
    if (error) { console.error(`❌ ${k} :`, error.message); continue; }
  }
  const lignes = new Map();
  for (const d of mots) {
    const r = { book: b, chapter: d.hc, verse: d.hv, position: d.position, lang: d.lang, word: d.word, strong: d.strong, gloss: d.gloss };
    const g = gl.get(`${d.v}-${d.position}`); if (g) r.gloss_fr = g;
    lignes.set(`${d.hc}-${d.hv}-${d.position}`, r);
  }
  const { error } = await sb.from('verse_words').upsert([...lignes.values()], { onConflict: 'book,chapter,verse,position' });
  if (error) { console.error(`❌ ${k} :`, error.message); continue; }
  faits += lignes.size;
}
console.log(`✅ Strong (numérotation) : ${faits.toLocaleString('fr-FR')} mots remis à leur place.`);
