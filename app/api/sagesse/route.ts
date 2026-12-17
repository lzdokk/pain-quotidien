import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { admin } from '@/lib/supabase/admin';
import { callJSON } from '@/lib/llm';
import { aiAccess, needKey, keyError } from '@/lib/ai-access';
import { polishDeep } from '@/lib/accents';
import { SagesseSchema, SAGESSE_GEMINI, SAGESSE_SYSTEM, sagesseUser } from '@/lib/prompts/sagesse';
import { LIVRES_SAGESSE, portionsDe, idPortion, refPortion } from '@/lib/sagesse';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

/**
 * Explication courte d'une portion de Job, Psaumes, Ecclésiaste ou Cantique.
 * Rédigée une seule fois (avec la clé IA du lecteur), puis gardée pour tous
 * (table « dictionnaire », source « sagesse »).
 *   GET  ?b=19&i=12 → l'explication si elle existe
 *   POST { b, i }    → la rédige si besoin
 */
const trouver = (b: number, i: number) => {
  const livre = LIVRES_SAGESSE.find(l => l.book === b);
  const p = livre ? portionsDe(b)[i] : undefined;
  return livre && p ? { livre, p, id: idPortion(b, p) } : null;
};
const lire = async (id: number) => {
  const { data } = await admin.from('dictionnaire').select('texte').eq('source', 'sagesse').eq('id', id).maybeSingle();
  try { return data?.texte ? JSON.parse(data.texte) : null; } catch { return null; }
};

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const t = trouver(Number(sp.get('b')), Number(sp.get('i')));
  if (!t) return NextResponse.json(null, { status: 400 });
  const f = await lire(t.id);
  return f ? NextResponse.json(f) : NextResponse.json(null, { status: 404 });
}

export async function POST(req: NextRequest) {
  const { b, i } = await req.json().catch(() => ({}));
  const t = trouver(Number(b), Number(i));
  if (!t) return NextResponse.json({ error: 'Portion inconnue' }, { status: 400 });
  const deja = await lire(t.id);
  if (deja) return NextResponse.json(deja);

  const access = await aiAccess(req);
  if (!access) return needKey();
  let { data: vs } = await admin.from('verses').select('verse, text').eq('translation', 'S21')
    .eq('book', t.livre.book).eq('chapter', t.p.c).gte('verse', t.p.v1).lte('verse', t.p.v2).order('verse');
  if (!vs?.length) ({ data: vs } = await admin.from('verses').select('verse, text').eq('translation', 'FRLSG')
    .eq('book', t.livre.book).eq('chapter', t.p.c).gte('verse', t.p.v1).lte('verse', t.p.v2).order('verse'));
  if (!vs?.length) return NextResponse.json({ error: 'Texte introuvable' }, { status: 404 });

  let data: any;
  try {
    ({ data } = await callJSON(SagesseSchema, {
      system: SAGESSE_SYSTEM, user: sagesseUser(refPortion(t.livre.ref, t.p), vs.map((v: any) => `${v.verse}. ${v.text}`).join('\n')),
      responseSchema: SAGESSE_GEMINI, maxTokens: 2500, temperature: 0.5, userKey: access.userKey
    }));
  } catch (e) { return keyError(e); }
  const f: any = polishDeep(data, { gloss: false });
  if (!vs.some((v: any) => v.verse === f.key_verse)) f.key_verse = vs[0].verse;
  await admin.from('dictionnaire').upsert({ source: 'sagesse', id: t.id, titre: f.title, texte: JSON.stringify(f) }, { onConflict: 'source,id' });
  revalidateTag('sagesse');
  return NextResponse.json(f);
}
