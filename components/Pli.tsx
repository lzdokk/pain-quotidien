'use client';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/**
 * UN VOLET QUI SE DÉPLIE : titre, petit aperçu, et le contenu au toucher.
 * Le contenu reste monté (les champs gardent ce qu'on a écrit) ; l'ouverture
 * est animée en CSS. `className` garde le style du bloc d'origine
 * (« card pad », « prayer opening », « md-card »…).
 *
 * Comme les lectures du jour : ouvrir un volet referme celui qui était ouvert
 * à côté (même groupe = même parent), sans animation, et le volet touché
 * reste exactement à sa place à l'écran.
 */
const EVT = 'pq-pli-open';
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
  const [net, setNet] = useState(false);            // fermeture sans animation (quand un autre s'ouvre)
  const moi = useRef<HTMLElement>(null);
  const ancre = useRef<number | null>(null);
  // Un autre volet du même groupe s'ouvre : je me referme tout de suite.
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail as { el: HTMLElement; groupe: Element | null };
      if (d.el === moi.current || !moi.current || moi.current.parentElement !== d.groupe) return;
      setNet(true); setOpen(false);
    };
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, []);
  const toucher = () => {
    const el = moi.current;
    if (el) ancre.current = el.getBoundingClientRect().top;
    setNet(false);
    if (!open && el) window.dispatchEvent(new CustomEvent(EVT, { detail: { el, groupe: el.parentElement } }));
    setOpen(o => !o);
  };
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
    <section ref={moi} className={`pli ${className}${open ? ' open' : ''}${fini ? ' fini' : ''}${net ? ' net' : ''}`} id={id}>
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

