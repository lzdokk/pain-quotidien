import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { callJSON } from '@/lib/llm';
import { aiAccess, needKey, keyError } from '@/lib/ai-access';
import { VOICE } from '@/lib/prompts/voice';
import { GARDE_FOUS } from '@/lib/prompts/doctrine';
import { versetDe } from '@/lib/verse-text';

export const maxDuration = 60;

/**
 * TRANSFORMER UNE DISCUSSION DE L'ASSISTANT
 * POST { mode: 'message' | 'pain', fil: [{ q, a }], prenom? }
 *  - message → de quoi préremplir l'onglet Message (thème, public, passages, idées de départ)
 *  - pain    → un « pain du jour » personnalisé pour une personne (verset, message, prière, un pas)
 * Chaque référence est vérifiée dans la Bible : une référence qui n'existe pas est écartée.
 */
const PUBLICS = ['Assemblée au culte', 'Groupe de maison', 'Croyant habitué à la Bible', 'Ami curieux de la foi', 'Jeunes', 'Enfants', 'Couple', 'Personne en difficulté'];

const RÈGLES = `${GARDE_FOUS}

RÈGLES DE VOCABULAIRE
- Tu tutoies, en français simple, chaleureux, sans jargon.
- Noms hébreux suivis du français entre parenthèses : Yéshoua (Jésus), Ruah HaKodesh (l'Esprit Saint).
- Le nom de Dieu : « l'Éternel » ou Adonaï (Seigneur) — jamais « Yahvé », « Yéhova » ni « Jéhovah ».
- Pas de vocabulaire liturgique catholique. Ne dis jamais « Notre Père ».
- Jamais les mots « prêche », « prêcher », « prédication », « prédicateur » : dis « message ».
- Pas d'émoji.`;

const MsgSchema = z.object({
  theme: z.string().min(2),
  public: z.string().optional().default(''),
  passages: z.array(z.string()).max(4).optional().default([]),
  idee: z.string().optional().default(''),
  constat: z.string().optional().default(''),
  eclairage: z.string().optional().default(''),
  esperance: z.string().optional().default('')
});
const MSG_G = {
  type: 'OBJECT', properties: {
    theme: { type: 'STRING' }, public: { type: 'STRING' }, passages: { type: 'ARRAY', items: { type: 'STRING' } },
    idee: { type: 'STRING' }, constat: { type: 'STRING' }, eclairage: { type: 'STRING' }, esperance: { type: 'STRING' }
  }, required: ['theme', 'passages', 'idee', 'constat', 'eclairage', 'esperance']
};

const PainSchema = z.object({
  titre: z.string().min(2),
  verset: z.string().min(3),
  message: z.string().min(20),
  priere: z.string().min(10),
  pas: z.string().optional().default('')
});
const PAIN_G = {
  type: 'OBJECT', properties: {
    titre: { type: 'STRING' }, verset: { type: 'STRING' }, message: { type: 'STRING' }, priere: { type: 'STRING' }, pas: { type: 'STRING' }
  }, required: ['titre', 'verset', 'message', 'priere', 'pas']
};

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const mode = b.mode === 'pain' ? 'pain' : 'message';
  const fil: Array<{ q: string; a: string }> = (Array.isArray(b.fil) ? b.fil : [])
    .filter((x: any) => x?.q).slice(-10)
    .map((x: any) => ({ q: String(x.q).slice(0, 500), a: String(x.a ?? '').slice(0, 1800) }));
  if (!fil.length) return NextResponse.json({ error: 'Discussion vide' }, { status: 400 });
  const prenom = String(b.prenom ?? '').trim().slice(0, 40);
  const discussion = fil.map((x, i) => `Q${i + 1} : ${x.q}\nR${i + 1} : ${x.a}`).join('\n\n');

  const access = await aiAccess(req);
  if (!access) return needKey();

  try {
    if (mode === 'message') {
      const { data } = await callJSON(MsgSchema, {
        system: `Tu aides un croyant évangélique à préparer un MESSAGE biblique (à partager ou à envoyer à quelqu'un) à partir d'une discussion qu'il a eue avec l'assistant de l'application « Pain de Vie ».
${VOICE}
${RÈGLES}

À PARTIR DE LA DISCUSSION, DONNE :
- « theme » : le thème du message en quelques mots (moins de 9 mots), concret, sans deux-points.
- « public » : choisis UN public parmi : ${PUBLICS.join(' ; ')}. Si la discussion parle d'une personne précise qu'on veut aider, choisis « Personne en difficulté » ou le plus juste.
- « passages » : 1 à 3 passages bibliques au cœur du sujet (numérotation Segond, ex. « Jean 8.31-36 », « 1 Jean 4.1-6 »), le principal d'abord. N'invente jamais une référence.
- « idee » : l'idée centrale du message, en une phrase.
- « constat » : la situation de départ, ce que vit la personne (2 phrases au plus, sans nom propre).
- « eclairage » : ce que la Parole de Dieu apporte sur cette situation (2 à 3 phrases).
- « esperance » : l'espérance et le pas concret qu'on veut laisser (1 à 2 phrases).`,
        user: `DISCUSSION :\n${discussion}`,
        responseSchema: MSG_G, maxTokens: 1200, temperature: 0.4, userKey: access.userKey, gloss: false
      });
      const passages = (await Promise.all((data.passages ?? []).slice(0, 3).map(async (r: string) => {
        const t = await versetDe(r).catch(() => null);
        return t ? r.trim() : null;
      }))).filter(Boolean);
      const pub = PUBLICS.find(p => p.toLowerCase() === String(data.public ?? '').toLowerCase().trim()) ?? '';
      return NextResponse.json({ ...data, public: pub, passages });
    }

    const { data } = await callJSON(PainSchema, {
      system: `Tu écris un « PAIN DU JOUR » PERSONNALISÉ : un court message chrétien évangélique, chaleureux, à envoyer par message (WhatsApp) à une personne, à partir d'une discussion qu'un croyant a eue avec l'assistant de l'application « Pain de Vie » à son sujet.
${VOICE}
${RÈGLES}

- Tu écris DIRECTEMENT À LA PERSONNE (tu la tutoies)${prenom ? `, elle s'appelle ${prenom}` : ''}. Jamais de reproche ni de ton qui fait la leçon : de la douceur, de la vérité, de l'espérance.
- Ne cite pas la discussion, ne dis pas « on m'a dit que… ». Parle de ce qu'elle vit à travers la Parole.
- « titre » : un titre court et beau (moins de 8 mots).
- « verset » : LA référence biblique qui porte le message (numérotation Segond, ex. « Jean 10.27 »). Un seul passage, au plus 3 versets. N'invente jamais une référence.
- « message » : 120 à 200 mots, 2 ou 3 petits paragraphes séparés par une ligne vide${prenom ? `, qui commence par « ${prenom}, »` : ''}.
- « priere » : une prière courte (50 à 90 mots) que la personne peut faire elle-même, à la première personne (« Seigneur, … »), qui finit par « Au nom de Yéshoua (Jésus), amen. »
- « pas » : un petit pas concret pour aujourd'hui (une phrase).`,
      user: `DISCUSSION :\n${discussion}`,
      responseSchema: PAIN_G, maxTokens: 1600, temperature: 0.6, userKey: access.userKey, gloss: false
    });
    const v = await versetDe(data.verset).catch(() => null);
    return NextResponse.json({ ...data, verset: v ? { ref: v.label, texte: v.texte } : null });
  } catch (e) { return keyError(e); }
}
