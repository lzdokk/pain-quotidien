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
Pour le nom de Dieu : « l'Éternel », « Adonaï (Seigneur) » ou « Dieu », JAMAIS « Yéhova », « Jéhovah » ni « Yahvé ».`;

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
export const PartageSchema = z.object({
  solide: z.array(z.string()).min(1).max(5),
  vigilance: z.array(z.string()).max(5),
  partage: z.string()
});
export const PARTAGE_GEMINI = {
  type: 'OBJECT', properties: {
    solide: { type: 'ARRAY', items: { type: 'STRING' } },
    vigilance: { type: 'ARRAY', items: { type: 'STRING' } },
    partage: { type: 'STRING' }
  }, required: ['solide', 'vigilance', 'partage']
};
export const PARTAGE_SYSTEM = `${CADRE}

${VOICE}

On te donne ses notes de préparation sur un ou plusieurs passages (parfois de livres différents, autour d'un thème). Deux missions :
1. VÉRIFIER, avec bienveillance et précision :
   - solide : 2 à 4 points justes de sa réflexion (fidélité au texte, bon usage du contexte…) ;
   - vigilance : 0 à 4 points à reprendre (verset sorti du contexte, affirmation que le texte
     ne dit pas, moralisme sans la grâce, Christ absent, confusion doctrinale), chacun avec une
     correction courte et une référence biblique. Liste vide si tout est juste.
2. RÉDIGER son partage : fidèle à SES idées (n'invente pas un autre message), fluide, clair,
   adapté au public indiqué, en 3 temps (constat humain → éclairage du texte → espérance et
   application), avec son idée centrale bien visible et son image concrète. 250 à 400 mots,
   paragraphes courts, sans titre ni balise HTML ; **gras** au plus deux fois.
Réponds en JSON { solide, vigilance, partage }, rien autour.`;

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

Il prépare une prédication ou un partage. On te donne le THÈME, les PASSAGES qu'il médite (parfois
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
