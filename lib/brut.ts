/** Texte brut pour un aperçu (retire les balises et les marques de mise en forme). */
export const brut = (t?: string | null, max = 140) => {
  const s = String(t ?? '').replace(/<[^>]+>/g, '').replace(/[*_#>]+/g, '').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max).replace(/\s+\S*$/, '') + '…' : s;
};
