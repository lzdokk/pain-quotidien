import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { admin } from '@/lib/supabase/admin';
import { allRows } from '@/lib/supabase/all-rows';
import { allEntries } from '@/lib/prompts/study-index';
import { genererFiche } from '@/lib/fiche-gen';

export const maxDuration = 300;
export const dynamic = 'force-dynamic';

/**
 * INDEX D'ETUDE : genere les fiches manquantes, quelques-unes par appel.
 *   /api/cron/index?n=3          fiches manquantes suivantes
 *   /api/cron/index?slug=abraham regenere UNE fiche precise
 * Appele par le workflow GitHub .github/workflows/index.yml.
 */
export async function GET(req: NextRequest) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const sp = new URL(req.url).searchParams;
  const n = Math.min(Math.max(1, Number(sp.get('n') ?? 2)), 4);
  const only = sp.get('slug');

  const planned = allEntries();
  // Toutes les fiches déjà écrites (au-delà de 1 000) : on ne réécrit jamais une fiche existante.
  const existing = await allRows(from => admin.from('bible_index').select('slug').order('slug').range(from, from + 999));
  const have = new Set((existing ?? []).map((e: any) => e.slug));
  const todo = only ? planned.filter(e => e.slug === only) : planned.filter(e => !have.has(e.slug)).slice(0, n);

  const started = Date.now();
  const done: string[] = [];
  const errors: string[] = [];

  for (const e of todo) {
    if (Date.now() - started > 240_000) { errors.push(`${e.slug} : temps écoulé, au prochain passage`); break; }
    try {
      const { row, refsKept, refsDropped } = await genererFiche(e);
      done.push(`${row.title} (${refsKept} réf.${refsDropped ? `, ${refsDropped} écartées` : ''})`);
    } catch (err: any) {
      errors.push(`${e.slug} : ${String(err?.message ?? err)}`);
    }
  }

  if (done.length) { revalidatePath('/etude'); revalidateTag('etude'); }
  const total = (existing?.length ?? 0) + (only ? 0 : done.length);
  return NextResponse.json({
    ok: done.length > 0 || todo.length === 0,
    done, errors: errors.length ? errors : undefined,
    progress: `${Math.min(total, planned.length)}/${planned.length}`
  });
}
