import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { supabasePublic } from '@/lib/supabase/public';
import { admin } from '@/lib/supabase/admin';
import { polishDeep } from '@/lib/accents';
import { allEntries } from '@/lib/prompts/study-index';
import { aiAccess, needKey, keyError } from '@/lib/ai-access';
import { genererFiche } from '@/lib/fiche-gen';

export const maxDuration = 120;

/** Une fiche de la Bible d'étude (?slug=abraham). */
export async function GET(req: NextRequest) {
  const slug = new URL(req.url).searchParams.get('slug') ?? '';
  const sb = await supabasePublic();
  const { data } = await sb.from('bible_index').select('*').eq('slug', slug).maybeSingle();
  if (!data) return NextResponse.json({ error: 'Fiche en préparation' }, { status: 404 });
  return NextResponse.json(polishDeep(data),
    { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=604800' } });
}

/**
 * POST { slug } : écrit tout de suite une fiche prévue mais pas encore faite,
 * avec la clé Gemini du lecteur (ou celle du site pour le responsable).
 * Écrite UNE fois, elle sert ensuite gratuitement à tout le monde.
 */
export async function POST(req: NextRequest) {
  const { slug } = await req.json().catch(() => ({}));
  const e = typeof slug === 'string' ? allEntries().find(x => x.slug === slug) : undefined;
  if (!e) return NextResponse.json({ error: 'Fiche inconnue' }, { status: 404 });

  const { data: deja } = await admin.from('bible_index').select('*').eq('slug', e.slug).maybeSingle();
  if (deja) return NextResponse.json(polishDeep(deja));

  const access = await aiAccess(req);
  if (!access) return needKey();

  try {
    const { row } = await genererFiche(e, { userKey: access.userKey, timeoutMs: 100_000 });
    revalidatePath('/etude'); revalidateTag('etude');
    return NextResponse.json(polishDeep(row));
  } catch (err: any) {
    if (err?.status) return keyError(err);
    return NextResponse.json({ error: 'La fiche n’a pas pu être écrite, réessaie dans un instant.' }, { status: 502 });
  }
}
