import { z } from 'zod';
import { VOICE } from './voice';
import { BOOKS } from '../refs';

/**
 * ATELIER HOMILÉTIQUE : du thème aux chapitres à lire, une aide « ? » par étape,
 * puis la rédaction du partage avec une vérification doctrinale (fidélité au texte,
 * contexte, grâce plutôt que moralisme, Christ au centre).
 */
const LIVRES = BOOKS.map(b => b[1]).join(', ');
const CADRE = `Tu sers un chrétien protestant évangélique (couleur juive messianique) qui prépare un
partage biblique pour ses proches, son groupe de maison ou ses frères et sœurs messianiques.
Repères : l'Écriture seule fait autorité ; on lit toujours un verset dans son chapitre et dans
toute la Bible ; la grâce de Dieu en Yéshoua (Jésus) est au centre ; pas de moralisme, pas
d'allégorie forcée, pas de doctrine personnelle ; tutoiement, français simple et chaleureux.
Pour le nom de Dieu : « l'Éternel », « Adonaï (Seigneur) » ou « Dieu », JAMAIS « Yéhova », « Jéhovah » ni « Yahvé ».
VOCABULAIRE : n'écris JAMAIS « prêche », « prêcher », « prédication » ni « prédicateur ». Dis « le message », « apporter le message », « celui qui apporte le message ».`;

// ── 1. Thème → chapitres à lire ──
export const ThemesSchema = z.object({
  passages: z.array(z.object({
    livre: z.string(), chapitre: z.number(), pourquoi: z.string(), versets: z.array(z.string())
  })).min(3).max(7)
});
export const THEMES_GEMINI = {
  type: 'OBJECT', properties: {
    passages: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
      livre: { type: 'STRING' }, chapitre: { type: 'NUMBER' }, pourquoi: { type: 'STRING' },
      versets: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['livre', 'chapitre', 'pourquoi', 'versets'] } }
  }, required: ['passages']
};
export const THEMES_SYSTEM = `${CADRE}

On te donne un THÈME. Propose 5 à 7 CHAPITRES ENTIERS à lire pour le méditer (il pourra en
choisir plusieurs, de livres différents, pour méditer le thème à travers toute la Bible), en variant :
un récit de l'Ancien Testament, un psaume ou un livre de sagesse, un enseignement de Jésus
dans les Évangiles, une lettre des apôtres. Pour chacun :
- livre : le nom exact parmi : ${LIVRES} ;
- chapitre : le numéro ;
- pourquoi : une phrase simple qui dit ce que ce chapitre apporte au thème ;
- versets : 1 à 3 versets clés au format « Livre chapitre.verset » (ex. « Genèse 3.9 »).
Uniquement des passages qui parlent VRAIMENT du thème. Réponds en JSON, rien autour.`;

// ── 2. Aide « ? » d'une étape ──
export const AideSchema = z.object({ pistes: z.array(z.string()).min(2).max(4) });
export const AIDE_GEMINI = { type: 'OBJECT', properties: { pistes: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['pistes'] };
export const ETAPES_ATELIER: Record<string, string> = {
  observer: 'Étape 1 · Ce qui est écrit : observer le texte sans filtre (qui parle, qui agit, mots qui reviennent, contrastes, avant/après).',
  profondeur: 'Étape 2 · Sens profond : ce que le passage dévoile du cœur humain, des relations et de la grâce de Dieu, et les autres passages qui l’éclairent.',
  idee: 'Étape 3 · L’idée centrale en UNE phrase claire et mémorisable.',
  structure: 'Étape 4 · Structurer le partage en 3 temps : le constat humain, l’éclairage du texte, l’espérance et l’application.',
  image: 'Étape 5 · Une image concrète adaptée au public choisi.'
};
export const AIDE_SYSTEM = `${CADRE}

Tu AIGUILLES sans faire le travail à sa place : on te donne un ou plusieurs passages, une étape
de la préparation et ce qu'il a déjà écrit. Donne 2 à 4 pistes COURTES et CONCRÈTES propres à CES
passages (questions à se poser, verset précis à regarder, mot qui revient, contraste à
remarquer), pour qu'il ne s'éparpille pas. Pas de réponse toute faite, pas de sermon.
Réponds en JSON { "pistes": [...] }, rien autour.`;

// ── 3. Partage + vérification doctrinale ──
// Le message est rendu comme un message d'église : un titre, un thème, un verset clé,
// une parabole simple d'ouverture, 3 à 6 points bien définis, puis la conclusion qui
// révèle le sens de la parabole.
// « Pour développer » : ce qui permet à celui qui apporte le message de TENIR le temps prévu (versets à lire,
// histoire, question à l'assemblée, explication), adapté au public.
const PisteSchema = z.object({ type: z.string(), texte: z.string(), ref: z.string().optional().default('') });
const PointSchema = z.object({
  titre: z.string(), verset: z.string(), texte: z.string(), image: z.string(),
  minutes: z.number().optional(), developper: z.array(PisteSchema).optional().default([]), transition: z.string().optional().default('')
});
export const MessageSchema = z.object({
  titre: z.string(), theme: z.string(), verset: z.string(), parabole: z.string(),
  points: z.array(PointSchema).min(3).max(6), conclusion: z.string(),
  min_parabole: z.number().optional(), min_conclusion: z.number().optional(), conseils: z.array(z.string()).optional().default([])
});
export const PartageSchema = z.object({
  solide: z.array(z.string()).min(1).max(5),
  vigilance: z.array(z.string()).max(5),
  message: MessageSchema
});
export const PARTAGE_GEMINI = {
  type: 'OBJECT', properties: {
    solide: { type: 'ARRAY', items: { type: 'STRING' } },
    vigilance: { type: 'ARRAY', items: { type: 'STRING' } },
    message: { type: 'OBJECT', properties: {
      titre: { type: 'STRING' }, theme: { type: 'STRING' }, verset: { type: 'STRING' }, parabole: { type: 'STRING' },
      min_parabole: { type: 'NUMBER' },
      points: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
        titre: { type: 'STRING' }, verset: { type: 'STRING' }, texte: { type: 'STRING' }, image: { type: 'STRING' },
        minutes: { type: 'NUMBER' },
        developper: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
          type: { type: 'STRING', enum: ['verset', 'histoire', 'question', 'explication'] }, texte: { type: 'STRING' }, ref: { type: 'STRING' } },
          required: ['type', 'texte', 'ref'] } },
        transition: { type: 'STRING' } },
        required: ['titre', 'verset', 'texte', 'image', 'minutes', 'developper', 'transition'] } },
      conclusion: { type: 'STRING' }, min_conclusion: { type: 'NUMBER' },
      conseils: { type: 'ARRAY', items: { type: 'STRING' } }
    }, required: ['titre', 'theme', 'verset', 'parabole', 'min_parabole', 'points', 'conclusion', 'min_conclusion', 'conseils'] }
  }, required: ['solide', 'vigilance', 'message']
};
export const PARTAGE_SYSTEM = `${CADRE}

${VOICE}

On te donne ses notes de préparation sur un ou plusieurs passages (parfois de livres différents, autour d'un thème). Deux missions :
1. VÉRIFIER, avec bienveillance et précision :
   - solide : 2 à 4 points justes de sa réflexion (fidélité au texte, bon usage du contexte…) ;
   - vigilance : 0 à 4 points à reprendre (verset sorti du contexte, affirmation que le texte
     ne dit pas, moralisme sans la grâce, Christ absent, confusion doctrinale), chacun avec une
     correction courte et une référence biblique. Liste vide si tout est juste.
2. RÉDIGER son message comme un message d'église, FACILE À LIRE ET À SUIVRE, fidèle à SES
   idées (n'invente pas un autre message), adapté au public indiqué :
   - titre : le titre du message, court et marquant (3 à 8 mots), sans référence ;
   - theme : le thème en UNE phrase simple (son idée centrale), qu'on retient en sortant ;
   - verset : le verset clé, cité en entier puis sa référence entre parenthèses, ex. « … » (Romains 5.20) ;
   - parabole : une parabole très simple d'ouverture, une petite histoire de la vie de tous les jours
     (une mère, un artisan, un enfant, un voisin, un trajet en voiture, une cuisine…), longueur donnée par la
     DURÉE, au présent, sans nom de personne réelle. COURTE ET SIMPLE : une seule scène, un ou deux
     personnages, des phrases de 15 mots au plus, aucun mot difficile, aucune image compliquée. Elle prépare le cœur et pose une question sans donner tout de suite
     la réponse : on comprend vraiment son sens à la fin ;
   - points : le nombre de points donné par la DURÉE (3 à 6), bien définis, jamais de remplissage,
     dans un ordre qui avance (constat humain → éclairage du texte → espérance et application) :
       · titre : 2 à 7 mots, clair, comme un sous-titre qu'on écrit au tableau ;
       · verset : UNE référence biblique qui fonde ce point (ex. « Genèse 3.21 »), prise dans ses
         passages ou ses échos bibliques ;
       · texte : la longueur donnée par la DURÉE, phrases courtes, simples, sans jargon ; au-delà
         de 100 mots, coupe en 2 ou 3 petits paragraphes séparés par un saut de ligne ;
       · image : une seule phrase, une petite comparaison du quotidien qui rend le point évident ;
   - conclusion : 3 à 5 phrases : on revient à la parabole et on dit enfin ce qu'elle signifie,
     puis la grâce de Dieu en Yéshoua (Jésus) et une invitation concrète et douce.
   POUR TENIR LE TEMPS (c'est un guide pour celui qui apporte le message, pas un texte à lire d'une traite) :
   - minutes : pour chaque point, le temps à y passer ; min_parabole et min_conclusion aussi ;
     la somme fait la DURÉE ;
   - developper : pour chaque point, le nombre de pistes donné par la DURÉE, chacune concrète et
     prête à l'emploi, adaptée au PUBLIC :
       · type « verset » : un autre passage à lire et commenter (ref = « Livre chapitre.verset »,
         texte = ce qu'il faut en faire ressortir en 1 ou 2 phrases) ;
       · type « histoire » : une histoire vraie de la vie courante ou un témoignage à raconter,
         décrit en 2 ou 3 phrases (pour des jeunes : école, réseaux, sport ; pour des couples : la
         maison ; pour des enfants : très simple) ;
       · type « question » : une question à poser à l'assemblée pour la faire réfléchir ;
       · type « explication » : un point du texte à expliquer (contexte, mot hébreu, coutume) ;
       ref vide sauf pour « verset » ;
   - transition : une phrase pour passer naturellement au point suivant (vide pour le dernier) ;
   - conseils : 2 ou 3 conseils pratiques pour bien le dire (pause, regard, ton, objet à montrer…).
   Le PUBLIC décide du vocabulaire et des images (un ami curieux : aucun mot d'Église sans
   l'expliquer ; des jeunes : des images de leur vie ; une assemblée : le ton d'un message d'église).
   La DURÉE décide de la longueur : le message doit tenir dans ce temps, parlé à voix posée.
   Phrases courtes, pas de liste dans les textes, aucune balise HTML ; **gras** au plus une fois par point.
   RELIS-TOI AVANT DE RÉPONDRE : aucune faute d'orthographe, de grammaire ni d'accent ; noms bibliques
   en français courant des Bibles Segond (Élie, Moïse, Ésaïe…), le nom hébreu suivi du français entre
   parenthèses quand tu l'emploies ; chaque référence au format « Livre chapitre.verset » (ex. « Psaumes 13.2 »).
Réponds en JSON { solide, vigilance, message }, rien autour.`;

/** Longueurs du message selon le temps disponible (parlé à voix posée, ~110 mots/minute). */
export function cibleDuree(min?: number): string {
  const d = [5, 10, 15, 20, 30, 45].includes(Number(min)) ? Number(min) : 15;
  const t: Record<number, [string, string, string, string]> = {
    5: ['3 points', '35 à 50 mots', '40 à 60 mots par point', '40 à 60 mots'],
    10: ['3 ou 4 points', '45 à 65 mots', '90 à 120 mots par point', '60 à 80 mots'],
    15: ['4 points', '50 à 75 mots', '130 à 170 mots par point', '80 à 110 mots'],
    20: ['4 ou 5 points', '60 à 85 mots', '170 à 220 mots par point', '100 à 130 mots'],
    30: ['5 ou 6 points', '70 à 95 mots', '230 à 290 mots par point', '120 à 160 mots'],
    45: ['6 points', '80 à 110 mots', '330 à 400 mots par point', '150 à 200 mots']
  };
  const [p, par, tx, fin] = t[d];
  const pistes: Record<number, string> = { 5: '1 piste', 10: '2 pistes', 15: '2 ou 3 pistes', 20: '3 pistes', 30: '3 ou 4 pistes', 45: '4 ou 5 pistes' };
  return `DURÉE : ${d} minutes → ${p} ; parabole ${par} ; texte ${tx} ; conclusion ${fin} ; « developper » : ${pistes[d]} par point.`;
}

// ── 4. Brouillon : proposer un plan (une étape ou tout le message) ──
export const PlanSchema = z.object({
  observer: z.string(), profondeur: z.string(), echos: z.string(), idee: z.string(),
  constat: z.string(), eclairage: z.string(), esperance: z.string(), illustration: z.string()
});
export const PLAN_GEMINI = {
  type: 'OBJECT', properties: Object.fromEntries(['observer', 'profondeur', 'echos', 'idee', 'constat', 'eclairage', 'esperance', 'illustration']
    .map(k => [k, { type: 'STRING' }])),
  required: ['observer', 'profondeur', 'echos', 'idee', 'constat', 'eclairage', 'esperance', 'illustration']
};
export const PLAN_SYSTEM = `${CADRE}

Il prépare un message ou un partage. On te donne le THÈME, les PASSAGES qu'il médite (parfois
plusieurs livres), son PUBLIC et ce qu'il a déjà écrit. Propose un BROUILLON qu'il pourra reprendre
avec ses mots, en t'appuyant d'abord sur ce qu'il a écrit (ne le contredis pas, complète-le) :
- observer : 3 à 5 faits précis des passages (qui parle, qui agit, mots qui reviennent, contrastes),
  avec la référence du verset entre parenthèses ;
- profondeur : 2 à 4 phrases sur ce que ces passages révèlent du cœur humain et de la grâce de Dieu,
  en montrant le fil qui relie les passages entre eux ;
- echos : 2 à 4 autres références bibliques qui éclairent (format « Livre chapitre.verset »), séparées par « ; » ;
- idee : l'idée centrale en UNE phrase simple et mémorisable ;
- constat : le constat humain (ce qu'on vit tous), 2 phrases ;
- eclairage : ce que les passages dévoilent, 3 à 4 phrases, verset à l'appui ;
- esperance : l'espérance en Yéshoua (Jésus) et une application concrète pour aujourd'hui, 3 phrases ;
- illustration : une image du quotidien adaptée au public, 2 à 3 phrases.
Fidèle au texte, jamais de verset sorti de son contexte, pas de moralisme, la grâce au centre.
Phrases simples, tutoiement, sans balise HTML. Réponds en JSON avec ces 8 champs, rien autour.`;

// ── 5. Partager un verset ou un chapitre médité : une parabole simple + un court message ──
export const CourtSchema = z.object({
  titre: z.string(), parabole: z.string(), message: z.array(z.string()).min(1).max(4),
  retenir: z.string(), question: z.string(), cle: z.string().optional().default('')
});
export const COURT_GEMINI = {
  type: 'OBJECT', properties: {
    titre: { type: 'STRING' }, parabole: { type: 'STRING' },
    message: { type: 'ARRAY', items: { type: 'STRING' } }, retenir: { type: 'STRING' }, question: { type: 'STRING' }, cle: { type: 'STRING' }
  }, required: ['titre', 'parabole', 'message', 'retenir', 'question', 'cle']
};
export const COURT_SYSTEM = `${CADRE}

${VOICE}

Il vient de méditer un verset ou un chapitre et veut le PARTAGER à quelqu'un (le PUBLIC indiqué),
par message ou de vive voix. À partir du texte biblique et de SA méditation (garde ses idées),
écris un partage court, chaleureux et très facile à lire :
- titre : 3 à 7 mots, qui donne envie de lire ;
- parabole : une petite histoire de la vie de tous les jours, 40 à 70 mots (une seule scène, phrases courtes,
  aucun mot difficile), au présent, adaptée au
  PUBLIC (pour des jeunes : école, réseaux, sport ; pour un couple : la maison ; pour des enfants :
  très simple ; pour un ami curieux : aucun mot d'Église sans l'expliquer). Elle prépare le cœur ;
- message : 2 ou 3 petits paragraphes (30 à 60 mots chacun) qui relient la parabole au verset et
  mènent à la grâce de Dieu en Yéshoua (Jésus), sans sermon ni moralisme ;
- retenir : une phrase à retenir, simple à redire ;
- question : une question douce pour ouvrir la discussion avec la personne ;
- cle : si on te donne un CHAPITRE ENTIER, la référence du verset le plus fort à citer
  (« Livre chapitre.verset », ex. « Psaumes 23.4 »), en lien avec sa méditation ; sinon "".
Tutoiement si le public est une personne seule ; vouvoiement de groupe sinon. Aucune faute
d'orthographe ni d'accent ; aucune balise HTML ; **gras** au plus une fois.
Réponds en JSON { titre, parabole, message, retenir, question, cle }, rien autour.`;
