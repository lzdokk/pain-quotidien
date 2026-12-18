'use client';
import type { ReactNode } from 'react';

/**
 * Barre de sélection de plusieurs versets.
 * 1) Mode « choix » : on touche les versets un par un, puis Valider ou Annuler.
 * 2) Une fois validé : les actions sur la sélection (image, partager, copier…).
 */
export default function MultiBar({ choix, refLabel, count, onValider, onAnnuler, onModifier, children }: {
  choix: boolean; refLabel: string; count: number;
  onValider: () => void; onAnnuler: () => void; onModifier: () => void; children?: ReactNode;
}) {
  const n = `${count} verset${count > 1 ? 's' : ''}`;
  if (choix) return (
    <div className="mbar mbar-choix" role="toolbar" aria-label="Choisir plusieurs versets">
      <div className="mbar-tete">
        <span className="mbar-k">Choisir des versets</span>
        <span className="mbar-ref">{count ? `${refLabel} · ${n}` : 'Touche les versets à ajouter'}</span>
      </div>
      <div className="mbar-row">
        <button className="btn sm mbar-annuler" onClick={onAnnuler}>Annuler</button>
        <button className="btn sm primary mbar-valider" disabled={!count} onClick={onValider}>
          ✓ Valider{count ? ` (${count})` : ''}
        </button>
      </div>
    </div>
  );
  return (
    <div className="mbar" role="toolbar" aria-label="Versets choisis">
      <div className="mbar-tete">
        <span className="mbar-ref">{refLabel} · {n}</span>
        <button className="mbar-lien" onClick={onModifier}>Modifier</button>
        <button className="mbar-x" onClick={onAnnuler} aria-label="Effacer la sélection">×</button>
      </div>
      <div className="mbar-row mbar-actions">{children}</div>
    </div>
  );
}
