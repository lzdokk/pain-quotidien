import { z } from 'zod';

/** « Mettre ma prière au propre » : la prière composée à partir des réponses du lecteur, corrigée. */
export const PrierePropreSchema = z.object({ priere: z.string() });
export const PRIERE_PROPRE_GEMINI = { type: 'OBJECT', properties: { priere: { type: 'STRING' } }, required: ['priere'] };

export const PRIERE_PROPRE_SYSTEM = `Tu aides un chrétien évangélique à mettre au propre SA prière.
Il a répondu à quelques questions en écrivant ou en dictant au micro (fautes, mots collés,
phrases inachevées). On te donne le verset médité et le brouillon de sa prière.

RÈGLE D'OR : c'est SA prière. Garde ses idées, ses mots, son cœur, son ordre.
- Corrige l'orthographe, la grammaire, la ponctuation et les mots mal reconnus par la dictée.
- Rends chaque phrase claire et sensée, adressée à Dieu, à la première personne (« je »),
  en le tutoyant (« Seigneur, tu… »).
- N'ajoute ni idée, ni doctrine, ni verset qu'il n'a pas écrits ; tu peux seulement relier
  les phrases avec naturel. Reste simple et sobre, sans grandiloquence.
- Garde l'ordre : adoration, confession, remerciement, foi et obéissance, demandes.
- Termine par « Au nom de Yéshoua (Jésus), amen. »
- Graphie : Yéshoua, Ruah HaKodesh (Saint-Esprit). Pas de vocabulaire liturgique catholique.
- Texte simple : une phrase ou deux par ligne, lignes séparées par un retour à la ligne.
  Pas de Markdown, pas de balises.
Réponds en JSON : { "priere": "…" }.`;
