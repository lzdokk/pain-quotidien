import { NextRequest, NextResponse } from 'next/server';
import { admin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

/**
 * CHERCHER DANS L'APP, avant de demander à l'IA (assistant) :
 *   GET /api/trouver?q=comment s'écrit le nom de Dieu en hébreu
 * → les mots hébreux, les entrées Strong, le dictionnaire biblique, les questions déjà
 *   répondues et les histoires qui correspondent. Sans IA, mis en cache par le CDN.
 */
const CACHE = { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' };

const sansAcc = (x: string) => (x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Mots de la question qui ne disent rien du sujet.
const VIDES = new Set(`a ai au aux avec ce ces cet cette comme comment dans de des du elle en est et eux il ils je la le les leur lui ma me mes moi mon ne ni nous on ou par pas pour qu que quel quelle quelles quels qui sa se ses si son sur ta te tes toi ton tu un une vos votre vous y
c d j l m n s t qu est-ce estce ca cela ceci quoi pourquoi quand combien ou dont
ecrit ecrire ecrit-on s'ecrit dit dire disent dis veut veux voudrais signifie signification sens veut-dire explique expliquer explique-moi parle parler trouve trouver trouve-moi cherche chercher donne donner montre montrer peux peut faut
bible biblique verset versets passage texte quelque chose chose hebreu hebreux hebraique grec langue original originale`.split(/\s+/).map(sansAcc));

// Quelques graphies qui désignent la même chose dans l'app.
const SYNONYMES: Array<[RegExp, string[]]> = [
  [/^(yahweh|yahwe|yahve|yhwh|yhvh|jehovah|jehova|yehova|tetragramme)$/, ['YHWH', 'tétragramme']],
  [/^(jesus|yeshua|yeshoua|jeshua)$/, ['Yéshoua', 'Jésus']],
  [/^(saint-esprit|esprit)$/, ['Ruah', 'Esprit']],
  [/^(seigneur|adonai)$/, ['Adonaï', 'Seigneur']],
  [/^(eternel)$/, ['YHWH', 'Éternel']],
  [/^(elohim|dieu)$/, ['Elohim', 'Dieu']]
];

function motsCles(q: string): string[] {
  const bruts = q.replace(/[’']/g, ' ').split(/[^A-Za-zÀ-ÿ0-9-]+/).filter(Boolean);
  const out: string[] = [];
  for (const m of bruts) {
    const n = sansAcc(m);
    if (n.length < 3 || VIDES.has(n)) continue;
    const syn = SYNONYMES.find(([re]) => re.test(n));
    for (const x of syn ? [m, ...syn[1]] : [m]) if (!out.some(o => sansAcc(o) === sansAcc(x))) out.push(x);
    // « shéma » doit aussi trouver « Shema » : on cherche aussi le mot sans accents.
    if (n !== m.toLowerCase() && !out.some(o => o === n)) out.push(n);
  }
  return out.slice(0, 8);
}

const propre = (x: string) => x.replace(/[%_,()*.:"\\]/g, ' ').trim();
const ou = (champs: string[], mots: string[]) =>
  mots.flatMap(m => champs.map(c => `${c}.ilike.%${propre(m)}%`)).join(',');

/** Combien de mots de la question l'élément contient (le cœur du classement). */
function score(texte: string, mots: string[], titre: string) {
  const t = sansAcc(texte), ti = sansAcc(titre);
  let s = 0;
  for (const m of mots) { const n = sansAcc(m); if (t.includes(n)) s += 10; if (ti === n) s += 8; else if (ti.startsWith(n)) s += 3; }
  return s;
}

export async function GET(req: NextRequest) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim().slice(0, 200);
  const mots = motsCles(q);
  if (!mots.length) return NextResponse.json({ items: [] });

  const [mo, st, di, fa, pa] = await Promise.all([
    admin.from('bible_words').select('slug, term, translit, lang, gloss, theme, sense')
      .or(ou(['translit', 'term', 'gloss', 'theme'], mots)).limit(40),
    admin.from('strongs').select('code, lemma, translit, definition_fr')
      .or(ou(['translit', 'lemma'], mots)).limit(30),
    admin.from('dictionnaire').select('id, titre').eq('source', 'westphal')
      .or(ou(['titre'], mots)).limit(30),
    admin.from('faq').select('id, question, short_answer').eq('reviewed', true)
      .or(ou(['question'], mots)).limit(30),
    admin.from('parables').select('slug, title, hook')
      .or(ou(['title', 'hook'], mots)).limit(20)
  ]);

  type Item = { type: string; id: string; titre: string; sous?: string; texte?: string; score: number };
  const items: Item[] = [];
  for (const w of mo.data ?? []) items.push({
    type: 'mot', id: w.slug, titre: w.translit || w.term, sous: [w.term !== w.translit ? w.term : '', w.gloss].filter(Boolean).join(' · '),
    texte: w.sense ?? '', score: score(`${w.translit} ${w.term} ${w.gloss} ${w.theme}`, mots, w.translit ?? '') + 4
  });
  for (const w of st.data ?? []) items.push({
    type: 'strong', id: w.code, titre: `${w.translit || w.lemma}`, sous: `Strong ${w.code}${w.definition_fr ? ' · ' + String(w.definition_fr).slice(0, 90) : ''}`,
    score: score(`${w.translit} ${w.lemma}`, mots, w.translit ?? '')
  });
  for (const w of di.data ?? []) items.push({
    type: 'dico', id: String(w.id), titre: w.titre, sous: 'Dictionnaire biblique', score: score(w.titre, mots, w.titre) + 1
  });
  for (const w of fa.data ?? []) items.push({
    type: 'question', id: String(w.id), titre: w.question, sous: 'Question déjà répondue', texte: w.short_answer ?? '',
    score: score(w.question, mots, '') + 2
  });
  for (const w of pa.data ?? []) items.push({
    type: 'histoire', id: w.slug, titre: w.title, sous: 'Théologie racontée', score: score(`${w.title} ${w.hook}`, mots, w.title)
  });

  // Les éléments qui reprennent le plus de mots de la question d'abord ; au plus 3 par sorte.
  items.sort((a, b) => b.score - a.score);
  const parType = new Map<string, number>();
  // Ce qui ne reprend qu'un mot banal (« Dieu ») quand d'autres collent mieux est écarté.
  const seuil = Math.max(10, (items[0]?.score ?? 0) * 0.5);
  const garde = items.filter(x => x.score >= seuil && (parType.set(x.type, (parType.get(x.type) ?? 0) + 1).get(x.type)! <= 3)).slice(0, 8);
  return NextResponse.json({ mots, items: garde }, { headers: CACHE });
}
