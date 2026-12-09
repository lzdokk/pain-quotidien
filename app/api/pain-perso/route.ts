import { NextRequest, NextResponse } from 'next/server';
import { admin } from '@/lib/supabase/admin';
import { callJSON } from '@/lib/llm';
import { aiAccess, needKey, keyError } from '@/lib/ai-access';
import { PainPersoSchema, PAIN_PERSO_SYSTEM, PAIN_PERSO_GEMINI } from '@/lib/prompts/pain-perso';

export const maxDuration = 60;

/**
 * MON PAIN DU JOUR : le lecteur choisit le verset qui lui a parlé (et écrit ce qu'il ressent),
 * on refait un pain court centré sur ce verset, relié au thème et aux lectures du jour.
 * Personnel : rien n'est gardé en base ici (le lecteur le garde sur son compte côté navigateur).
 * Un seul appel IA, avec la clé Gemini du lecteur (celle du site pour le responsable).
 * POST { date, ref, verse, note }
 */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const date = String(b.date ?? ''), ref = String(b.ref ?? '').slice(0, 80);
  const verse = String(b.verse ?? '').slice(0, 1200), note = String(b.note ?? '').slice(0, 4000);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !ref || !verse) return NextResponse.json({ error: 'Choisis d’abord un verset.' }, { status: 400 });

  const access = await aiAccess(req);
  if (!access) return needKey();

  const [{ data: day }, { data: lectures }] = await Promise.all([
    admin.from('daily_bread').select('theme_title, theme_lede, central_message, verse_ref, bread_close').eq('date', date).maybeSingle(),
    admin.from('readings').select('reference, title').eq('date', date).order('position')
  ]);

  const user = [
    `PAIN DU JOUR (${date})`,
    day ? `Thème : ${day.theme_title}\nAccroche : ${day.theme_lede ?? ''}\nMessage central : ${day.central_message ?? ''}\nVerset du jour : ${day.verse_ref ?? ''}\nÀ retenir : ${day.bread_close ?? ''}` : '(pain du jour indisponible)',
    `LECTURES DU JOUR\n${(lectures ?? []).map(l => `- ${l.reference} : ${l.title}`).join('\n') || '(aucune)'}`,
    `LE VERSET CHOISI PAR LE LECTEUR\n${ref} : « ${verse} »`,
    `CE QU'IL A ÉCRIT (sa méditation du verset : ce que Dieu lui dit, le verset à la première personne, sa prière, ce qu'il veut vivre)\n${note.trim() || '(rien écrit)'}`
  ].join('\n\n');

  try {
    const { data } = await callJSON(PainPersoSchema, {
      system: PAIN_PERSO_SYSTEM, user, responseSchema: PAIN_PERSO_GEMINI,
      maxTokens: 2500, temperature: 0.6, userKey: access.userKey
    });
    return NextResponse.json(data);
  } catch (e) { return keyError(e); }
}
