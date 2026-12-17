import portions from './sagesse-portions.json';

/** Livres de « Poésie et sagesse » proposés dans Sagesse du jour (les Proverbes ont leur propre page). */
export const LIVRES_SAGESSE = [
  { slug: 'psaumes', book: 19, nom: 'Psaumes', ref: 'Psaume', hebreu: 'Tehilim (Psaumes)' },
  { slug: 'job', book: 18, nom: 'Job', ref: 'Job', hebreu: 'Iyov (Job)' },
  { slug: 'ecclesiaste', book: 21, nom: 'Ecclésiaste', ref: 'Ecclésiaste', hebreu: 'Qohèleth (Ecclésiaste)' },
  { slug: 'cantique', book: 22, nom: 'Cantique des cantiques', ref: 'Cantique', hebreu: 'Shir HaShirim (Cantique des cantiques)' }
] as const;
export type LivreSagesse = typeof LIVRES_SAGESSE[number];
export type Portion = { c: number; v1: number; v2: number; t: string };

export const portionsDe = (book: number): Portion[] => (portions as Record<string, Portion[]>)[String(book)] ?? [];

/** Jour de l'année (1 → 366) de la date « AAAA-MM-JJ ». */
export function jourAn(d: string) {
  const [y, m, j] = d.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, j) - Date.UTC(y, 0, 1)) / 86400000) + 1;
}
/** La portion du jour : on avance d'une portion par jour, en boucle. */
export const indexDuJour = (book: number, d: string) => {
  const n = portionsDe(book).length || 1;
  return (jourAn(d) - 1) % n;
};
export const refPortion = (nom: string, p: Portion, n?: number) =>
  `${nom} ${p.c}${p.v1 === 1 && (n === undefined || p.v2 >= n) ? '' : `.${p.v1}-${p.v2}`}`;
/** Identifiant de rangement de l'explication (table générique). */
export const idPortion = (book: number, p: Portion) => book * 1_000_000 + p.c * 1000 + p.v1;
