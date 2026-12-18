import { NextRequest, NextResponse } from 'next/server';
import { callText } from '@/lib/llm';
import { aiAccess, needKey, keyError } from '@/lib/ai-access';
import { admin } from '@/lib/supabase/admin';
import { lireCache, ecrireCache, norm, questionGenerale } from '@/lib/ai-cache';
import { VOICE } from '@/lib/prompts/voice';

export const maxDuration = 45;
export const dynamic = 'force-dynamic';

/**
 * Réponse IA à une question libre sur un (ou plusieurs) verset(s), avec la
 * clé Gemini du lecteur (ou le pool du site pour l'admin).
 *   body : { reference, text, question }
 */
export async function POST(req: NextRequest) {
  const { reference, text, question } = await req.json();
  if (!question?.trim()) return NextResponse.json({ error: 'Question vide.' }, { status: 400 });

  // 1. Déjà répondu pour quelqu'un (question générale) : on ressert la réponse, sans IA ni clé.
  const generale = questionGenerale(question);
  const cle = `${norm(reference)}|${norm(question)}`;
  if (generale) {
    const deja = await lireCache<string>('ia-question', cle);
    if (deja) {
      await ecrireCacheCompte(cle, reference, question, deja);
      return NextResponse.json({ answer: deja, cached: true });
    }
  }

  const access = await aiAccess(req);
  if (!access) return needKey();

  try {
    const { text: answer } = await callText({
      system: `${VOICE}

Tu réponds à une question précise posée sur un passage biblique. Appuie-toi sur le texte cité et son contexte, reste fidèle et clair. Deux à quatre courts paragraphes maximum. Pas de salutations ni de formule d'ouverture.`,
      user: `Passage : « ${text} » (${reference}).

Question : ${question}`,
      maxTokens: 1200,
      timeoutMs: 45_000,
      userKey: access.userKey
    });

    // Seules les questions générales sont gardées (sans nom ni compte), pour resservir à tous.
    // Une question personnelle (je, mon mari…) n'est jamais enregistrée.
    if (generale && answer?.trim()) await ecrireCache('ia-question', cle, norm(reference), answer, { q: question.trim().slice(0, 170), n: 1 });
    return NextResponse.json({ answer });
  } catch (e) {
    return keyError(e);
  }
}

/** Une question resservie : on compte combien de fois elle a aidé (pour la proposer aux autres). */
async function ecrireCacheCompte(cle: string, reference: string, question: string, answer: string) {
  try {
    const { data } = await admin.from('dictionnaire').select('texte').eq('source', 'ia-question').eq('titre', norm(reference)).limit(50);
    const row = (data ?? []).map((r: any) => { try { return JSON.parse(r.texte); } catch { return null; } }).find((v: any) => v?.k === cle);
    await ecrireCache('ia-question', cle, norm(reference), answer, { q: row?.q ?? question.trim().slice(0, 170), n: (row?.n ?? 1) + 1 });
  } catch {}
}

/** GET ?ref=Matthieu 5.3 → les questions déjà posées sur ce passage (les plus utiles d'abord). */
export async function GET(req: NextRequest) {
  const ref = new URL(req.url).searchParams.get('ref') ?? '';
  if (!ref.trim()) return NextResponse.json({ questions: [] });
  const { data } = await admin.from('dictionnaire').select('texte').eq('source', 'ia-question').eq('titre', norm(ref)).limit(40);
  const questions = (data ?? []).map((r: any) => { try { return JSON.parse(r.texte); } catch { return null; } })
    .filter((v: any) => v?.q).sort((a: any, b: any) => (b.n ?? 1) - (a.n ?? 1)).slice(0, 5).map((v: any) => v.q as string);
  return NextResponse.json({ questions }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' } });
}
