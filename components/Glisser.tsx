'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * GLISSER POUR SUPPRIMER (comme sur les apps du téléphone)
 * - On glisse vers la gauche : le bouton rouge « Supprimer » apparaît.
 * - On glisse jusqu'au bout d'un grand geste : c'est supprimé tout de suite.
 * Dans les deux cas, un bandeau « Supprimé · Annuler » reste 5 secondes : rien n'est
 * vraiment effacé avant la fin du bandeau.
 */
const BOUTON = 92;
const EVT = 'pq-glisser-ouvert';

export default function Glisser({ children, onSupprimer, quoi = 'Supprimé', className = '' }:
  { children: ReactNode; onSupprimer: () => void | Promise<void>; quoi?: string; className?: string }) {
  const zone = useRef<HTMLDivElement>(null);
  const moi = useRef(Math.random().toString(36).slice(2));
  const [x, setX] = useState(0);
  const [glisse, setGlisse] = useState(false);
  const [parti, setParti] = useState(false);
  const xRef = useRef(0); xRef.current = x;
  const aBouge = useRef(false);
  const minuterie = useRef<ReturnType<typeof setTimeout> | null>(null);
  const action = useRef(onSupprimer); action.current = onSupprimer;

  // Une seule ligne ouverte à la fois.
  useEffect(() => {
    const f = (e: Event) => { if ((e as CustomEvent).detail !== moi.current) setX(0); };
    window.addEventListener(EVT, f);
    return () => window.removeEventListener(EVT, f);
  }, []);

  // Le geste (écouteurs « non passifs » pour bloquer le défilement pendant le glissé horizontal).
  useEffect(() => {
    const el = zone.current; if (!el) return;
    let x0 = 0, y0 = 0, base = 0, sens: '' | 'h' | 'v' = '';
    const debut = (e: TouchEvent) => {
      const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; base = xRef.current; sens = ''; aBouge.current = false;
    };
    const bouge = (e: TouchEvent) => {
      const t = e.touches[0]; const dx = t.clientX - x0, dy = t.clientY - y0;
      if (!sens) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; sens = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v'; }
      if (sens !== 'h') return;
      e.preventDefault(); aBouge.current = true; setGlisse(true);
      const l = el.offsetWidth;
      setX(Math.max(-l, Math.min(0, base + dx)));
    };
    const fin = () => {
      if (sens !== 'h') return;
      setGlisse(false);
      const l = el.offsetWidth, v = -xRef.current;
      if (v > l * 0.55) { setX(-l); retirer(); }
      else if (v > 40) { setX(-BOUTON); window.dispatchEvent(new CustomEvent(EVT, { detail: moi.current })); }
      else setX(0);
    };
    el.addEventListener('touchstart', debut, { passive: true });
    el.addEventListener('touchmove', bouge, { passive: false });
    el.addEventListener('touchend', fin); el.addEventListener('touchcancel', fin);
    return () => {
      el.removeEventListener('touchstart', debut); el.removeEventListener('touchmove', bouge);
      el.removeEventListener('touchend', fin); el.removeEventListener('touchcancel', fin);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Si la liste disparaît pendant le bandeau, on efface pour de bon.
  useEffect(() => () => { if (minuterie.current) { clearTimeout(minuterie.current); action.current(); } }, []);

  function retirer() {
    setParti(true);
    minuterie.current = setTimeout(() => { minuterie.current = null; action.current(); }, 5000);
  }
  function annuler() {
    if (minuterie.current) clearTimeout(minuterie.current);
    minuterie.current = null; setParti(false); setX(0);
  }

  return (
    <>
      <div ref={zone} className={`gl ${className}${parti ? ' parti' : ''}`}>
        <div className="gl-fond" aria-hidden={x === 0}>
          <button type="button" className="gl-sup" tabIndex={x === 0 ? -1 : 0} onClick={() => { setX(-(zone.current?.offsetWidth ?? 400)); retirer(); }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3" />
            </svg>
            Supprimer
          </button>
        </div>
        <div className="gl-av" style={{ transform: `translateX(${x}px)`, transition: glisse ? 'none' : undefined }}
             onClickCapture={e => {
               if (aBouge.current) { e.stopPropagation(); e.preventDefault(); aBouge.current = false; return; }
               if (xRef.current !== 0) { e.stopPropagation(); e.preventDefault(); setX(0); }
             }}>
          {children}
        </div>
      </div>
      {parti && typeof document !== 'undefined' && createPortal(
        <div className="gl-toast" role="status">
          <span>{quoi}</span>
          <button type="button" onClick={annuler}>Annuler</button>
        </div>,
        document.body
      )}
    </>
  );
}
