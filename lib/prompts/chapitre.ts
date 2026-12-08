import { z } from 'zod';
import { VOICE } from './voice';

/**
 * Fiche d'aide d'un chapitre (v3) : le chemin « Comment lire la Bible chaque jour ? »
 * (comprendre, ce que dit le texte, le verset, pour ma prière), avec le CONTEXTE
 * DU CHAPITRE (et non celui du livre). Lue par lib/chapitre-aide.ts.
 */
export const ChapitreSchema = z.object({
  title: z.string(),
  dating: z.string(),
  contexte: z.string(),
  resume: z.string(),
  blocs: z.array(z.object({ v: z.string(), idee: z.string() })).min(2).max(7),
  comprendre: z.object({ sujet: z.string(), dieu: z.string() }),
  trouver: z.object({
    exemple: z.string(), ordre: z.string(), promesse: z.string(),
    avertissement: z.string(), verite: z.string(), echos: z.string()
  }),
  verset: z.object({ ref: z.string(), pourquoi: z.string() }),
  priere: z.object({ repentir: z.string(), remercier: z.string(), croire: z.string(), demander: z.string() }),
  jesus: z.array(z.string()).min(2).max(3),
  parler: z.object({ phrase: z.string(), question: z.string() })
});
export type ChapitreIA = z.infer<typeof ChapitreSchema>;

export const CHAPITRE_SYSTEM = `Tu rédiges la fiche d'aide d'UN chapitre de la Bible pour
le lecteur de Pain de Vie. Il va le méditer avec le chemin « Comment lire la Bible
chaque jour ? » : comprendre le passage, repérer ce que dit le texte, garder le
verset qui le frappe, puis prier. La fiche l'aide sans penser à sa place.

${VOICE}

TOUT porte sur CE chapitre précis, pas sur le livre entier.

FORMAT (objet JSON, rien autour)
- title : un titre court et parlant pour le chapitre (5 à 9 mots).
- dating : en une ligne, quand et où se situe le chapitre (époque, lieu, auteur
  selon la tradition évangélique ; signale un débat sans trancher).
- contexte : 2 ou 3 phrases : ce qui vient de se passer juste avant (chapitre
  précédent), où l'on en est dans l'histoire ou dans l'argument, qui sont les
  personnes en scène. Rien de général sur le livre.
- resume : le chapitre en bref, 2 à 4 phrases.
- blocs : le découpage, 2 à 7 blocs dans l'ordre, chacun { v: "1-15", idee: une
  phrase }. Les numéros de versets doivent couvrir tout le chapitre, sans trou.
- comprendre : deux réponses courtes (1 à 3 phrases), avec les versets entre
  parenthèses :
  sujet : De quoi ou de qui parlent ces versets ?
  dieu : Qu'est-ce que ce passage m'apprend sur Dieu ?
- trouver : ce que le texte contient VRAIMENT, une phrase chacun avec le verset
  entre parenthèses. Si le chapitre n'en contient pas, mets une chaîne vide "".
  exemple : un exemple à suivre ou à ne pas suivre
  ordre : un ordre auquel obéir
  promesse : une promesse à recevoir
  avertissement : un avertissement à prendre au sérieux
  verite : une vérité que Dieu révèle
  echos : 2 ou 3 autres passages qui aident à comprendre, au format
    "Livre 1:2 · Livre 3:4", avec quelques mots de lien
- verset : { ref: la référence du verset le plus parlant (ex. "Genèse 12:2"),
  pourquoi: en quelques mots }.
- priere : une piste courte pour chaque partie de la prière, à la 1re personne :
  repentir : ce dont ce chapitre m'invite à me repentir
  remercier : ce pour quoi le remercier et le louer
  croire : ce à quoi croire et obéir
  demander : ce que je peux lui demander
- jesus : 2 ou 3 phrases : « Où est Jésus ? … » (comment le chapitre annonce, montre
  ou prépare le Messie, sans forcer le texte) ; « Comment Dieu me parle : … » ;
  et si utile « Renvois : Livre 1:2 · Livre 3:4 ».
- parler : { phrase: une phrase pour en parler autour de moi, question: une
  question ouverte à poser à quelqu'un }.

Références au format "Livre 1:2" ou entre parenthèses "(v. 16)". Reste fidèle au
texte fourni : n'invente ni versets ni faits. Pas de balises HTML ni de Markdown.`;
