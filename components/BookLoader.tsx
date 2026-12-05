/**
 * Chargement « classe » : une Bible ouverte (croix sur la page de gauche)
 * dont les pages se tournent doucement. Remplace les blocs gris qui clignotaient.
 * `page` = chargement d'une page entière (centré, avec « Pain de Vie »).
 */
export default function BookLoader({ page = false, label }: { page?: boolean; label?: string }) {
  return (
    <div className={`bl${page ? ' bl-page' : ''}`} role="status" aria-live="polite" aria-label={label ?? 'Chargement'}>
      <div className="bl-book" aria-hidden="true">
        <span className="bl-left" />
        <span className="bl-right" />
        <span className="bl-leaf l1" />
        <span className="bl-leaf l2" />
        <span className="bl-leaf l3" />
      </div>
      {page && <span className="bl-k">{label ?? 'Pain de Vie'}</span>}
    </div>
  );
}
