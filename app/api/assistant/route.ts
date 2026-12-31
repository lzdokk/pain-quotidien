import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { callJSON } from '@/lib/llm';
import { aiAccess, needKey, keyError } from '@/lib/ai-access';
import { VOICE } from '@/lib/prompts/voice';
import { GARDE_FOUS } from '@/lib/prompts/doctrine';
import { versetDe } from '@/lib/verse-text';
import { lireCache, ecrireCache, norm, questionGenerale } from '@/lib/ai-cache';
import { garderDiscussion } from '@/lib/discussions';

export const maxDuration = 60;

/**
 * L'ASSISTANT (la bulle ✦ présente partout).
 * POST { question, historique?: [{ q, a }], discussionId?, contexte? }
 *  → { reponse, versets: [{ ref, texte, pourquoi, lien }], suites: [string], discussionId }
 * Trouver un verset (« le verset où ça parle de chercher d'abord le Royaume »), répondre à une
 * question de foi, expliquer un mot… Chaque référence donnée par l'IA est VÉRIFIÉE dans la Bible :
 * une référence qui n'existe pas n'est jamais affichée.
 */
const Schema = z.object({
  reponse: z.string().min(1),
  versets: z.array(z.object({ ref: z.string(), pourquoi: z.string().optional().default('') })).max(6).optional().default([]),
  suites: z.array(z.string()).max(3).optional().default([])
});
const GEMINI = {
  type: 'OBJECT', properties: {
    reponse: { type: 'STRING' },
    versets: { type: 'ARRAY', items: { type: 'OBJECT', properties: { ref: { type: 'STRING' }, pourquoi: { type: 'STRING' } }, required: ['ref'] } },
    suites: { type: 'ARRAY', items: { type: 'STRING' } }
  }, required: ['reponse', 'versets', 'suites']
};

const SYSTEM = `Tu es l'assistant de l'application chrétienne « Pain de Vie » (lecture évangélique protestante de la Bible).
Tu tutoies, en français simple, sans jargon.

${VOICE}

${GARDE_FOUS}

CE QUE TU FAIS
- TROUVER UN VERSET : si on cherche un passage (« le verset où ça parle de… »), donne d'abord LE verset le plus juste,
  puis 1 à 3 autres qui vont dans le même sens. Références exactes, numérotation de la Bible Segond (ex. « Matthieu 6.33 »).
  N'invente JAMAIS une référence : si tu n'es pas sûr, dis-le simplement.
- RÉPONDRE À UNE QUESTION de foi ou de Bible : une réponse claire et fidèle à l'Écriture, avec les versets qui la fondent.
  Si le sujet est débattu entre chrétiens, dis-le avec respect.
- Tu gardes le fil de la discussion : ne répète pas ce qui a déjà été dit.

FORME
- « reponse » : 40 à 150 mots, 1 à 3 petits paragraphes séparés par une ligne vide. **gras** permis pour un mot clé.
  Ne recopie pas le texte des versets dans la réponse (ils s'affichent à part, avec leur texte).
- « versets » : 0 à 5 références, la plus importante d'abord, chacune avec « pourquoi » (une courte phrase).
- « suites » : 2 ou 3 questions courtes que la personne pourrait poser ensuite (à la première personne, moins de 9 mots).

RÈGLES DE VOCABULAIRE
- Noms hébreux suivis du français entre parenthèses : Yéshoua (Jésus), Ruah HaKodesh (l'Esprit Saint).
- Le nom de Dieu : « l'Éternel » (jamais « Yahvé », « Yéhova » ni « Jéhovah »).
- Pas de vocabulaire liturgique catholique (Avent, Carême, messe, sacrements au sens catholique…).
- Ne dis jamais « Notre Père » : dis « la prière que Jésus a enseignée » (Matthieu 6.9-13).`;

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const question = String(b.question ?? '').trim().slice(0, 600);
  if (!question) return NextResponse.json({ error: 'Question vide' }, { status: 400 });
  const fil: Array<{ q: string; a: string }> = (Array.isArray(b.historique) ? b.historique : [])
    .filter((x: any) => x?.q && x?.a).slice(-6)
    .map((x: any) => ({ q: String(x.q).slice(0, 400), a: String(x.a).slice(0, 1500) }));
  const contexte = String(b.contexte ?? '').slice(0, 160);

  // Une première question générale déjà posée par quelqu'un : réponse immédiate, sans IA.
  const generale = !fil.length && !contexte && questionGenerale(question);
  const cle = norm(question);
  if (generale) {
    const d = await lireCache<any>('ia-assistant', cle);
    if (d) {
      const discussionId = await garderDiscussion({ discussionId: b.discussionId, ref: 'Assistant', source: 'assistant', fil, question, answer: texteGarde(d) });
      return NextResponse.json({ ...d, cached: true, discussionId });
    }
  }

  const access = await aiAccess(req);
  if (!access) return needKey();

  let data: any;
  try {
    ({ data } = await callJSON(Schema, {
      system: SYSTEM,
      user: [
        contexte ? `La personne lit en ce moment : ${contexte}.` : '',
        fil.length ? `DISCUSSION EN COURS :\n${fil.map((x, i) => `Q${i + 1} : ${x.q}\nR${i + 1} : ${x.a}`).join('\n\n')}` : '',
        `QUESTION : ${question}`
      ].filter(Boolean).join('\n\n'),
      responseSchema: GEMINI, maxTokens: 1400, temperature: 0.4, userKey: access.userKey, gloss: false
    }));
  } catch (e) { return keyError(e); }

  // Chaque référence est vérifiée dans la Bible : le vrai texte, ou rien.
  const vus = new Set<string>();
  const versets = (await Promise.all((data.versets ?? []).slice(0, 5).map(async (v: any) => {
    const t = await versetDe(v.ref).catch(() => null);
    return t ? { ref: t.label, texte: t.texte, pourquoi: v.pourquoi ?? '', lien: `/lire?ref=${encodeURIComponent(t.label)}` } : null;
  }))).filter((x): x is NonNullable<typeof x> => !!x && !vus.has(x.ref) && !!vus.add(x.ref));

  const res = { reponse: data.reponse.trim(), versets, suites: (data.suites ?? []).map((s: string) => s.trim()).filter(Boolean).slice(0, 3) };
  if (generale) await ecrireCache('ia-assistant', cle, 'assistant', res, { q: question.slice(0, 170) });
  const discussionId = await garderDiscussion({ discussionId: b.discussionId, ref: contexte || 'Assistant', source: 'assistant', fil, question, answer: texteGarde(res) });
  return NextResponse.json({ ...res, discussionId });
}

/** Ce qui est gardé dans « Mes discussions » : la réponse, puis les versets cités. */
function texteGarde(r: { reponse: string; versets?: Array<{ ref: string; texte: string }> }) {
  return [r.reponse, ...(r.versets ?? []).map(v => `📖 ${v.ref} : « ${v.texte} »`)].join('\n\n');
}
