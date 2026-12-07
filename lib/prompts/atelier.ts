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
d'allégorie forcée, pas de doctrine personnelle ; tutoiement, français simple et chaleureux.`;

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

On te donne un THÈME. Propose 4 à 6 CHAPITRES ENTIERS à lire pour le méditer, en variant :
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

Tu AIGUILLES sans faire le travail à sa place : on te donne un chapitre, une étape de
l'atelier et ce qu'il a déjà écrit. Donne 2 à 4 pistes COURTES et CONCRÈTES propres à CE
chapitre (questions à se poser, verset précis à regarder, mot qui revient, contraste à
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

On te donne ses notes d'atelier sur un chapitre. Deux missions :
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
