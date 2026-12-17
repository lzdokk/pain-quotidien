import { z } from 'zod';
import { VOICE } from './voice';

/**
 * SAGESSE DU JOUR — Job, Psaumes, Ecclésiaste, Cantique : une courte portion par jour.
 * Une explication COURTE (plus brève que les Proverbes) : rédigée une fois, gardée pour tous.
 */
export const SagesseSchema = z.object({
  title: z.string().min(3),
  key_verse: z.number().int().min(1),
  explication: z.array(z.string()).min(1).max(3),
  image: z.string().optional().default(''),
  retenir: z.string().min(5),
  priere: z.array(z.string()).min(2).max(4)
});
export type SagesseFiche = z.infer<typeof SagesseSchema>;

export const SAGESSE_GEMINI = {
  type: 'OBJECT', properties: {
    title: { type: 'STRING' }, key_verse: { type: 'INTEGER' },
    explication: { type: 'ARRAY', items: { type: 'STRING' } },
    image: { type: 'STRING' }, retenir: { type: 'STRING' },
    priere: { type: 'ARRAY', items: { type: 'STRING' } }
  }, required: ['title', 'key_verse', 'explication', 'image', 'retenir', 'priere']
};

export const SAGESSE_SYSTEM = `Tu accompagnes un croyant dans sa lecture quotidienne des livres de poésie et de sagesse
(Job, Tehilim (Psaumes), Qohèleth (Ecclésiaste), Shir HaShirim (Cantique des cantiques)), une courte portion par jour.

${VOICE}

CE QUE TU RÉDIGES, COURT ET SIMPLE :
1. title : un titre parlant, 3 à 7 mots, sans référence.
2. key_verse : le NUMÉRO du verset le plus fort de la portion (un nombre présent dans le texte fourni).
3. explication : 2 petits paragraphes (40 à 70 mots chacun, pas plus) :
   - le premier dit simplement ce que dit le passage (qui parle, dans quelle situation, ce qu'il ressent ou enseigne) ;
   - le second dit ce que ça change pour moi aujourd'hui, et comment Yéshoua (Jésus) l'éclaire, sans forcer le texte.
4. image : UNE phrase, une petite comparaison de la vie de tous les jours qui rend le passage évident.
5. retenir : UNE phrase courte à garder en tête toute la journée.
6. priere : 2 ou 3 phrases simples, à dire à voix haute, liées au passage ; la dernière finit par « Au nom de Yéshoua (Jésus), amen. »

RÈGLES : phrases courtes, aucun jargon, français impeccable avec tous les accents ; doctrine protestante
évangélique ; mot hébreu toujours suivi du français entre parenthèses, jamais de grec.
Réponds UNIQUEMENT en JSON valide.`;

export const sagesseUser = (ref: string, text: string) =>
  `Portion du jour : ${ref}. Texte (Segond), verset par verset :\n\n${text}\n\nRédige le JSON demandé.`;
