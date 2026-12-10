'use client';
import { useEffect, useState, type ReactNode } from 'react';

/**
 * UN VOLET QUI SE DÉPLIE : titre, petit aperçu, et le contenu au toucher.
 * Le contenu reste monté (les champs gardent ce qu'on a écrit) ; l'ouverture
 * est animée en CSS. `className` garde le style du bloc d'origine
 * (« card pad », « prayer opening », « md-card »…).
 */
export default function Pli({ titre, apercu, n, fait, ouvert = false, className = 'card pad', id, tete, children }: {
  titre?: ReactNode;
  /** En-tête sur mesure (remplace numéro, titre et aperçu). */
  tete?: ReactNode;
  /** Une phrase d'aperçu, cachée quand le volet est ouvert. */
  apercu?: ReactNode;
  /** Numéro d'étape (devient ✓ quand l'étape est faite). */
  n?: number | string;
  fait?: boolean;
  ouvert?: boolean;
  className?: string;
  id?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(ouvert);
  // Une fois ouvert, le contenu peut déborder (bulles, menus d'un verset…).
  const [fini, setFini] = useState(ouvert);
  useEffect(() => {
    if (!open) { setFini(false); return; }
    const t = setTimeout(() => setFini(true), 420);
    return () => clearTimeout(t);
  }, [open]);
  return (
    <section className={`pli ${className}${open ? ' open' : ''}${fini ? ' fini' : ''}`} id={id}>
      <button type="button" className="pli-h" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        {tete ?? (<>
          {n !== undefined && <span className={`pli-n${fait ? ' ok' : ''}`}>{fait ? '✓' : n}</span>}
          <span className="pli-t">
            <span className="pli-k">{titre}</span>
            {apercu && <span className="pli-a">{apercu}</span>}
          </span>
        </>)}
        <span className="pli-chev" aria-hidden />
      </button>
      <div className="pli-b" aria-hidden={!open}>
        <div className="pli-in">{children}</div>
      </div>
    </section>
  );
}

