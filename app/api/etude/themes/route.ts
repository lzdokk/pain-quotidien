import { NextResponse } from 'next/server';
import { getIndexList } from '@/lib/cache';
import { allEntries } from '@/lib/prompts/study-index';
import { BOOKS } from '@/lib/refs';

export const revalidate = 900;

// Catégories de la Bible d'étude qui font de bons thèmes de message (le reste reste cherchable).
const PRECHABLE = /^(I|II|III|IV|V|VI|VII|VIII|IX|X|XIV|XV|XVI|XIX|XXI|XXII|XXIII)\./;
const K: Record<string, string> = { theme: 't', personne: 'p', lieu: 'l', mot: 'm' };

/**
 * Bibliothèque de thèmes pour « Préparer un message » :
 * [titre, genre (t/p/l/m), slug, fiche prête (1/0), bon thème de message (1/0)].
 * Les idées au hasard ne prennent que les « bons thèmes » ; la recherche prend tout.
 */
export async function GET() {
  const prets = new Set((await getIndexList().catch(() => [] as [string, string][])).map(([s]) => s));
  const livres = new Set(BOOKS.map(b => String(b[1]).toLowerCase()));
  const t = allEntries().map(e => [e.title, K[e.kind] ?? 't', e.slug, prets.has(e.slug) ? 1 : 0,
    e.kind === 'theme' && PRECHABLE.test(e.category) && !livres.has(e.title.toLowerCase()) ? 1 : 0]);
  return NextResponse.json({ t }, { headers: { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=86400' } });
}
