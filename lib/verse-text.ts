import { admin } from '@/lib/supabase/admin';
import { searchBooks } from '@/lib/bible-books';
import { BOOKS } from '@/lib/refs';

/**
 * « Matthieu 6.33 » / « Mt 6:33-34 » → le vrai texte (Segond), et une étiquette propre.
 * Sert à VÉRIFIER une référence donnée par l'IA : si elle n'existe pas, on ne l'affiche pas.
 */
export async function versetDe(ref: string): Promise<{ label: string; texte: string; book: number; chapter: number; v1: number; v2: number } | null> {
  const m = String(ref ?? '').replace(/[()«»"]/g, '').trim().replace(/\s+/g, ' ')
    .match(/^(.*?[A-Za-zÀ-ÿ].*?)\s*(\d+)\s*[.,:]\s*(\d+)(?:\s*[-–]\s*(\d+))?/);
  if (!m) return null;
  const book = searchBooks(m[1]).ids[0];
  const ch = +m[2], v1 = +m[3], v2 = Math.min(m[4] ? +m[4] : v1, v1 + 7);
  if (!book || !ch || !v1 || v2 < v1) return null;
  const { data } = await admin.from('verses').select('verse, text').eq('translation', 'FRLSG')
    .eq('book', book).eq('chapter', ch).gte('verse', v1).lte('verse', v2).order('verse');
  const texte = (data ?? []).map((r: any) => String(r.text ?? '').trim()).filter(Boolean).join(' ');
  if (!texte) return null;
  const nom = BOOKS[book - 1]?.[1] ?? m[1];
  return { label: `${nom} ${ch}.${v1}${v2 > v1 ? `-${v2}` : ''}`, texte, book, chapter: ch, v1, v2 };
}
