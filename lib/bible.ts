import { admin } from '@/lib/supabase/admin';

export type Verse = { verse: number; text: string };

const denorm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/**
 * Abreviations AELF vers noms complets du canon protestant.
 * Sans cette table, les evangiles (Mt, Mc, Lc, Jn) et la plupart des
 * epitres ne correspondent a aucun livre et sont perdus silencieusement.
 * Les livres deuterocanoniques (Tb, Jdt, 1 M, 2 M, Sg, Si, Ba) sont
 * remplaces en amont dans lib/aelf.ts, ils n'ont pas besoin d'entree ici.
 */
const ABBREV: Record<string, string> = {
  'gn': 'Genese', 'ex': 'Exode', 'lv': 'Levitique', 'nb': 'Nombres', 'dt': 'Deuteronome',
  'jos': 'Josue', 'jg': 'Juges', 'rt': 'Ruth',
  '1 s': '1 Samuel', '2 s': '2 Samuel', '1 r': '1 Rois', '2 r': '2 Rois',
  '1 ch': '1 Chroniques', '2 ch': '2 Chroniques', 'esd': 'Esdras', 'ne': 'Nehemie',
  'est': 'Esther', 'jb': 'Job', 'job': 'Job', 'ps': 'Psaumes', 'pr': 'Proverbes',
  'qo': 'Ecclesiaste', 'ec': 'Ecclesiaste', 'ct': 'Cantique',
  'is': 'Esaie', 'jr': 'Jeremie', 'lm': 'Lamentations', 'ez': 'Ezechiel', 'dn': 'Daniel',
  'os': 'Osee', 'jl': 'Joel', 'am': 'Amos', 'ab': 'Abdias', 'jon': 'Jonas', 'mi': 'Michee',
  'na': 'Nahum', 'ha': 'Habacuc', 'so': 'Sophonie', 'ag': 'Aggee', 'za': 'Zacharie', 'ml': 'Malachie',
  'mt': 'Matthieu', 'mc': 'Marc', 'lc': 'Luc', 'jn': 'Jean', 'ac': 'Actes', 'rm': 'Romains',
  '1 co': '1 Corinthiens', '2 co': '2 Corinthiens', 'ga': 'Galates', 'ep': 'Ephesiens',
  'ph': 'Philippiens', 'col': 'Colossiens', '1 th': '1 Thessaloniciens', '2 th': '2 Thessaloniciens',
  '1 tm': '1 Timothee', '2 tm': '2 Timothee', 'tt': 'Tite', 'phm': 'Philemon', 'he': 'Hebreux',
  'jc': 'Jacques', '1 p': '1 Pierre', '2 p': '2 Pierre',
  '1 jn': '1 Jean', '2 jn': '2 Jean', '3 jn': '3 Jean', 'jude': 'Jude', 'jud': 'Jude', 'ap': 'Apocalypse'
};

/** Reference "Michee 7.14-15,18-20" ou "Mt 5, 1-12" vers { name, chapter, verses[] } */
export function parseRef(ref: string) {
  const cleaned = ref.replace(/ /g, ' ').trim();
  // Psaume donne sans nom de livre par AELF : "33 (34), 2-3" ou "119, 1-8".
  // Attention : ne jamais confondre avec "2 Co 4, 7-15" ou "1 S 3, 1-10",
  // ou le chiffre initial fait partie du nom du livre. On exige donc que les
  // chiffres soient suivis d'une virgule ou d'une parenthese, pas d'une lettre.
  const c2 = /^\d+\s*(\(\d+[A-Za-z]*\))?\s*[,.:]/.test(cleaned) ? 'Psaumes ' + cleaned : cleaned;
  const nameM = c2.match(/^(.+?)\s+\d/);
  if (!nameM) return null;
  const name = nameM[1].trim();

  // Tout ce qui suit le nom du livre : "15, 3-4.15-16 ; 16, 1-2".
  // Une reference peut enjamber PLUSIEURS chapitres, separes par ";" :
  // chaque segment peut redefinir son chapitre ("16, 1-2"). Sans distinguer
  // les chapitres, les versets d'un 2e chapitre etaient injectes a tort dans
  // le 1er (ex. "16,1-2" affichait v1-2 sous le chapitre 15). On collecte donc
  // les versets par chapitre, puis on retourne le chapitre principal (le 1er).
  // « 9, 35 – 10, 1.5a.6-8 » : le tiret long AELF enjambe deux chapitres
  // (du v. 35 jusqu'à la fin du ch. 9, puis le ch. 10). On le réécrit en deux segments.
  const body = c2.slice(nameM[1].length).trim()
    .replace(/(\d+)[a-z]*\s*[–—]\s*(\d+)\s*,/gi, '$1-200 ; $2,')
    .replace(/[–—]/g, '-');
  const byChapter = new Map<number, number[]>();
  let curChapter: number | null = null;
  let primary: number | null = null;

  for (const seg of body.split(';')) {
    let s = seg.trim();
    if (!s) continue;
    // Tete de segment "15,", "16 :", "3." ou "33 (34)," → (re)definit le chapitre.
    // Un "3-4" (suite du meme chapitre) ne matche pas : le "-" bloque.
    // AELF numerote les psaumes a la grecque, l'hebreu (Segond) est entre ().
    const chM = s.match(/^(\d+)\s*(\(\d+[A-Za-z]*\))?\s*[,.:]/);
    if (chM) {
      const paren = chM[2]?.match(/\d+/);
      curChapter = paren ? +paren[0] : +chM[1];
      s = s.slice(chM[0].length);
    } else if (curChapter === null) {
      curChapter = +nameM[0].match(/\d+$/)![0];
    }
    if (primary === null) primary = curChapter;
    const list = byChapter.get(curChapter!) ?? [];
    // AELF decoupe parfois un verset en sous-parties (« 5AB », « 5CD ») : on
    // tolere donc des lettres apres le chiffre pour ne PAS perdre le verset.
    s.split(/[.,]/).forEach(part => {
      const t = part.trim();
      const range = t.match(/^(\d+)[a-z]*\s*-\s*(\d+)[a-z]*$/i);
      const single = t.match(/^(\d+)[a-z]*$/i);
      if (range) { for (let v = +range[1]; v <= +range[2]; v++) list.push(v); }
      else if (single) list.push(+single[1]);
    });
    byChapter.set(curChapter!, list);
  }

  if (primary === null) return null;
  // Dedoublonne (5AB + 5CD → 5 une seule fois) et remet dans l'ordre.
  const clean = (l: number[]) => [...new Set(l)].sort((a, b) => a - b);
  const verses = clean(byChapter.get(primary) ?? []);
  // Tous les chapitres, dans l'ordre de la référence (une lecture peut en enjamber plusieurs).
  const parts = [...byChapter.entries()].map(([chapter, l]) => ({ chapter, verses: clean(l) }));
  return { name, chapter: primary, verses, parts };
}

export async function bookIdByName(name: string) {
  const key = denorm(name);
  const full = ABBREV[key] ?? name;
  const norm = denorm(full);
  const { data } = await admin.from('books').select('id,name');
  return data?.find(b => denorm(b.name).startsWith(norm))?.id ?? null;
}

export async function getVerses(translation: string, book: number, chapter: number, only?: number[]) {
  let q = admin.from('verses').select('verse,text')
    .eq('translation', translation).eq('book', book).eq('chapter', chapter)
    .order('verse');
  if (only?.length) q = q.in('verse', only);
  const { data } = await q;
  return (data ?? []) as Verse[];
}

/** Traduction par defaut des lectures du jour : Segond 21 si elle est importee
 *  et activee, sinon repli sur la Segond 1910 (FRLSG). Ainsi le changement est
 *  sans risque meme avant l'import de la S21. */
export async function bdsTranslation(): Promise<{ code: string; name: string }> {
  const { data: s21 } = await admin.from('translations')
    .select('code, name').eq('code', 'S21').eq('enabled', true).maybeSingle();
  if (s21) return s21;
  const { data } = await admin.from('translations')
    .select('code, name').eq('code', 'FRLSG').maybeSingle();
  return data ?? { code: 'FRLSG', name: 'Segond 1910' };
}

/**
 * Recharge le texte des lectures du jour dans une traduction donnee (BDS par
 * defaut), en (re)calculant book/chapter au passage. Sans cela, les lectures
 * generees avant l'ajout de book/chapter n'affichaient aucun verset. Repli
 * silencieux sur le texte deja stocke si la reference ne se resout pas.
 */
export async function readingsWithTranslation(readings: any[], translation: string) {
  return Promise.all((readings ?? []).map(async (r: any) => {
    try {
      const p = await getPassage(r.reference, translation);
      if (p && p.verses.length) {
        return {
          ...r, book: p.book, chapter: p.chapter,
          // 3e case : le chapitre, seulement quand la lecture passe au chapitre suivant
          verses: p.verses.map(v => (v.chapter !== p.chapter ? [v.verse, v.text, v.chapter] : [v.verse, v.text]))
        };
      }
    } catch { /* repli ci-dessous */ }
    return r;
  }));
}

/** Recupere le texte d'une reference complete, dans la traduction demandee. */
export async function getPassage(ref: string, translation = 'FRLSG') {
  const parsed = parseRef(ref);
  if (!parsed) return null;
  const book = await bookIdByName(parsed.name);
  if (!book) return null;
  // Chaque chapitre de la lecture, à la suite (« Mt 9, 35 – 10, 8 » → fin du ch. 9 puis ch. 10).
  const verses: Array<Verse & { chapter: number }> = [];
  for (const part of parsed.parts) {
    const vs = await getVerses(translation, book, part.chapter, part.verses);
    verses.push(...vs.map(v => ({ ...v, chapter: part.chapter })));
  }
  return { book, chapter: parsed.chapter, verses };
}

/**
 * Texte d'un verset CITE (verset du jour, verset-cle d'un cours, d'une parabole,
 * verset celebre...) dans la traduction PAR DEFAUT du site : Segond 21 si elle
 * est importee, sinon Segond 1910. Repli sur le texte deja stocke si la
 * reference ne se resout pas. `name` = nom a afficher sous la citation.
 *
 * Ainsi tout le site cite les versets en S21 sans avoir a regenerer le contenu :
 * on re-resout simplement la reference a l'affichage.
 */
export async function citedVerse(ref?: string | null, fallbackText?: string | null):
  Promise<{ text: string; name: string }> {
  const def = await bdsTranslation();
  if (ref) {
    try {
      const p = await getPassage(ref, def.code);
      if (p && p.verses.length) {
        return { text: p.verses.map(v => v.text).join(' '), name: def.name };
      }
    } catch { /* repli ci-dessous */ }
  }
  return { text: (fallbackText ?? '').trim(), name: 'Segond 1910' };
}
