import { NextRequest, NextResponse } from 'next/server';
import { callText } from '@/lib/llm';
import { aiAccess, needKey, keyError } from '@/lib/ai-access';
import { admin } from '@/lib/supabase/admin';
import { supabaseServer } from '@/lib/supabase/server';
import { lireCache, ecrireCache, norm, questionGenerale } from '@/lib/ai-cache';
import { VOICE } from '@/lib/prompts/voice';

export const maxDuration = 45;
export const dynamic = 'force-dynamic';

/**
 * Réponse IA à une question libre sur un (ou plusieurs) verset(s), avec la
 * clé Gemini du lecteur (ou le pool du site pour l'admin).
 *   body : { reference, text, question, historique? }  (historique : [{ q, a }], la discussion en cours)
 */
export async function POST(req: NextRequest) {
  const { reference, text, question, historique, discussionId } = await req.json();
  // La discussion en cours (6 derniers échanges, raccourcis) : l'assistant garde le fil.
  const fil: Array<{ q: string; a: string }> = (Array.isArray(historique) ? historique : [])
    .filter((x: any) => x?.q && x?.a).slice(-6)
    .map((x: any) => ({ q: String(x.q).slice(0, 400), a: String(x.a).slice(0, 1500) }));
  if (!question?.trim()) return NextResponse.json({ error: 'Question vide.' }, { status: 400 });

  // 1. Déjà répondu pour quelqu'un (question générale) : on ressert la réponse, sans IA ni clé.
  const generale = !fil.length && questionGenerale(question); // une relance dépend du fil : jamais gardée
  const cle = `${norm(reference)}|${norm(question)}`;
  if (generale) {
    const deja = await lireCache<string>('ia-question', cle);
    if (deja) {
      await ecrireCacheCompte(cle, reference, question, deja);
      const id = await garderDiscussion(discussionId, reference, fil, question, deja);
      return NextResponse.json({ answer: deja, cached: true, discussionId: id });
    }
  }

  const access = await aiAccess(req);
  if (!access) return needKey();

  try {
    const { text: answer } = await callText({
      system: `${VOICE}

Tu réponds à une question précise posée sur un passage biblique. Appuie-toi sur le texte cité et son contexte, reste fidèle et clair. Deux à quatre courts paragraphes maximum. Pas de salutations ni de formule d'ouverture.`,
      user: `Passage : « ${text} » (${reference}).
${fil.length ? `\nDISCUSSION DÉJÀ EN COURS (garde le fil, ne répète pas ce qui a été dit) :\n${fil.map((x, i) => `Q${i + 1} : ${x.q}\nR${i + 1} : ${x.a}`).join('\n\n')}\n` : ''}
Question : ${question}`,
      maxTokens: 1200,
      timeoutMs: 45_000,
      userKey: access.userKey
    });

    // Seules les questions générales sont gardées (sans nom ni compte), pour resservir à tous.
    // Une question personnelle (je, mon mari…) n'est jamais enregistrée.
    if (generale && answer?.trim()) await ecrireCache('ia-question', cle, norm(reference), answer, { q: question.trim().slice(0, 170), n: 1 });
    const id = answer?.trim() ? await garderDiscussion(discussionId, reference, fil, question, answer) : null;
    return NextResponse.json({ answer, discussionId: id });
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

/**
 * MES DISCUSSIONS (profil) : toute la discussion est gardée d'un bloc, pour le lecteur connecté
 * seulement (table « conversations », visible de lui seul). Une ligne par discussion, mise à jour
 * à chaque nouvelle question : { ref, fil: [{ q, a }] }.
 */
async function garderDiscussion(discussionId: unknown, reference: string, fil: Array<{ q: string; a: string }>, question: string, answer: string) {
  try {
    const sb = await supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return null;
    const id = Number(discussionId) || 0;
    if (id) {
      const { data: row } = await admin.from('conversations').select('id, user_id, content').eq('id', id).maybeSingle();
      if (row && row.user_id === user.id) {
        let d: any = {}; try { d = JSON.parse(row.content); } catch {}
        const suite = [...(Array.isArray(d.fil) ? d.fil : fil), { q: question, a: answer }].slice(-60);
        await admin.from('conversations').update({ content: JSON.stringify({ ref: reference, fil: suite }) }).eq('id', id);
        return id;
      }
    }
    const { data: neuf } = await admin.from('conversations').insert({
      user_id: user.id, role: 'discussion', source: 'verset', context_ref: String(reference ?? '').slice(0, 120),
      content: JSON.stringify({ ref: reference, fil: [...fil, { q: question, a: answer }] })
    }).select('id').single();
    return neuf?.id ?? null;
  } catch { return null; }
}
