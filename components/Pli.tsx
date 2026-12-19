'use client';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/**
 * UN VOLET QUI SE DÉPLIE : titre, petit aperçu, et le contenu au toucher.
 * Le contenu reste monté (les champs gardent ce qu'on a écrit) ; l'ouverture
 * est animée en CSS. `className` garde le style du bloc d'origine
 * (« card pad », « prayer opening », « md-card »…).
 *
 * Tous les volets sont OUVERTS d'office (on lit tout sans rien toucher) ;
 * on peut en replier un si on veut, sans que les autres bougent.
 */
export default function Pli({ titre, apercu, n, fait, ouvert = true, className = 'card pad', id, tete, actif, onBascule, children }: {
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
  /** Mode « une étape à la fois » : le parent dit quel volet est ouvert (les autres se replient). */
  actif?: boolean;
  onBascule?: () => void;
  children: ReactNode;
}) {
  const pilote = actif !== undefined;
  const [libre, setOpen] = useState(ouvert);
  const open = pilote ? !!actif : libre;
  const moi = useRef<HTMLElement>(null);
  const ancre = useRef<number | null>(null);
  const toucher = () => {
    if (pilote) { onBascule?.(); return; }
    if (moi.current) ancre.current = moi.current.getBoundingClientRect().top;
    setOpen(o => !o);
  };
  // Étape ouverte (mode pilote) : elle vient se placer juste sous ce qui reste collé en haut
  // (le verset), une fois l'étape précédente refermée.
  const premier = useRef(true);
  useEffect(() => {
    if (!pilote) return;
    if (premier.current) { premier.current = false; return; }
    if (!open || !moi.current) return;
    const t = setTimeout(() => moi.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 400);
    return () => clearTimeout(t);
  }, [open, pilote]);
  // Le volet touché ne bouge pas à l'écran, même si celui du dessus s'est refermé.
  useLayoutEffect(() => {
    const top = ancre.current; ancre.current = null;
    if (top === null || !moi.current) return;
    const d = moi.current.getBoundingClientRect().top - top;
    if (Math.abs(d) > 1) {
      // Volet dans une feuille qui défile (méditation…) ou dans la page.
      let sc: HTMLElement | null = moi.current.parentElement;
      while (sc && !(sc.scrollHeight > sc.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
      if (sc) sc.scrollTop += d; else window.scrollBy({ top: d, behavior: 'instant' as ScrollBehavior });
    }
  }, [open]);
  // Une fois ouvert, le contenu peut déborder (bulles, menus d'un verset…).
  const [fini, setFini] = useState(ouvert);
  useEffect(() => {
    if (!open) { setFini(false); return; }
    const t = setTimeout(() => setFini(true), 420);
    return () => clearTimeout(t);
  }, [open]);
  return (
    <section ref={moi} className={`pli ${className}${open ? ' open' : ''}${fini ? ' fini' : ''}`} id={id}>
      <button type="button" className="pli-h" aria-expanded={open} onClick={toucher}>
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

