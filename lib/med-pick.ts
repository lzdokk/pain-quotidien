/**
 * « Garder ce verset pour méditer le chapitre » : le verset est ajouté au
 * brouillon de « Méditer le chapitre » (même clé que components/Mediter.tsx),
 * il est donc déjà coché quand on ouvre la méditation, d'où qu'on l'ouvre.
 */
export const cleMed = (book: number, chapter: number) => `pq-med-${book}-${chapter}`;

export function versetsGardes(book: number, chapter: number): number[] {
  try { return (JSON.parse(localStorage.getItem(cleMed(book, chapter)) || 'null')?.sel ?? []) as number[]; } catch { return []; }
}

export function garderVerset(book: number, chapter: number, verse: number, garder = true) {
  try {
    const k = cleMed(book, chapter);
    const d = JSON.parse(localStorage.getItem(k) || 'null') ?? {};
    const sel = new Set<number>(d.sel ?? []);
    garder ? sel.add(verse) : sel.delete(verse);
    localStorage.setItem(k, JSON.stringify({ ...d, sel: [...sel].sort((a, b) => a - b) }));
    window.dispatchEvent(new Event('pq-med'));
  } catch {}
}

/** Lien qui ouvre le chapitre dans le lecteur avec « Méditer le chapitre » déjà ouvert. */
export const lienMediter = (bookName: string, chapter: number, verse?: number) => {
  let from = '';
  try { from = `&from=${encodeURIComponent(location.pathname + location.search)}`; } catch {}
  return `/lire?ref=${encodeURIComponent(`${bookName} ${chapter}${verse ? `.${verse}` : ''}`)}&mediter=1${from}`;
};
