'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * La petite bulle d'un verset : elle s'ouvre juste sous (ou au-dessus) du verset touché,
 * avec une pointe vers lui, et le suit quand on fait défiler. Remplace le volet du bas.
 */
export default function BulleVerset({ anchor, children, onClose, plein = false }: { anchor: string; children: React.ReactNode; onClose?: () => void; plein?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  // Plein écran (Expliquer, Strong, Comparer, note) : la bulle prend toute la zone visible,
  // calée sur la vraie hauteur (clavier compris), au-dessus de la barre d'onglets.
  const pleinRef = useRef(plein); pleinRef.current = plein;
  // Clavier ouvert (iPhone) : Safari fait défiler la PAGE pour montrer le champ, et la bulle
  // part avec. Pendant la saisie on fige donc la page (elle ne peut plus bouger) et la bulle
  // se cale exactement sur la zone visible au-dessus du clavier ; le champ reste en vue dedans.
  const [zone, setZone] = useState<{ top: number; h: number } | null>(null);
  useEffect(() => {
    const root = document.documentElement, body = document.body;
    if (!plein) { root.classList.remove('vb-plein'); return; }
    root.classList.add('vb-plein');
    const vv = window.visualViewport;
    let fige: number | null = null;
    const figer = () => {
      if (fige !== null) return;
      fige = window.scrollY;
      Object.assign(body.style, { position: 'fixed', top: `-${fige}px`, left: '0', right: '0', width: '100%' });
    };
    const liberer = () => {
      if (fige === null) return;
      const y = fige; fige = null;
      Object.assign(body.style, { position: '', top: '', left: '', right: '', width: '' });
      window.scrollTo({ top: y, left: 0, behavior: 'instant' as ScrollBehavior });
    };
    const champ = (t: EventTarget | null) => !!(t as HTMLElement | null)?.matches?.('input, textarea, [contenteditable="true"]') && !!box.current?.contains(t as Node);
    const maj = () => {
      if (!vv) return;
      const clavier = window.innerHeight - vv.height > 120 || (fige !== null && champ(document.activeElement));
      setZone(clavier ? { top: Math.max(0, Math.round(vv.offsetTop)), h: Math.round(vv.height) } : null);
    };
    const enVue = (t: HTMLElement) => {
      const sc = box.current?.querySelector('.vb-in') as HTMLElement | null;
      if (!sc) return;
      const zr = sc.getBoundingClientRect(), r = t.getBoundingClientRect();
      if (r.bottom > zr.bottom - 16) sc.scrollTop += r.bottom - zr.bottom + 16;
      else if (r.top < zr.top + 16) sc.scrollTop -= zr.top + 16 - r.top;
    };
    const entree = (ev: FocusEvent) => {
      if (!champ(ev.target)) return;
      figer(); maj();
      const t = ev.target as HTMLElement;
      [120, 400, 750].forEach(ms => setTimeout(() => { maj(); requestAnimationFrame(() => enVue(t)); }, ms));
    };
    const sortie = () => setTimeout(() => {
      if (champ(document.activeElement)) return;
      liberer(); maj();
    }, 120);
    maj();
    vv?.addEventListener('resize', maj); vv?.addEventListener('scroll', maj);
    document.addEventListener('focusin', entree);
    document.addEventListener('focusout', sortie);
    return () => {
      vv?.removeEventListener('resize', maj); vv?.removeEventListener('scroll', maj);
      document.removeEventListener('focusin', entree); document.removeEventListener('focusout', sortie);
      liberer(); root.classList.remove('vb-plein');
    };
  }, [plein]);
  const [pos, setPos] = useState<{ top: number; left: number; w: number; ax: number; up: boolean; maxH: number; z: number } | null>(null);
  const premier = useRef(true);

  const placer = () => {
    if (pleinRef.current) return;
    const el = document.getElementById(anchor), b = box.current;
    if (!el || !b) return;
    const rs = el.getClientRects(); if (!rs.length) return;
    const first = rs[0], last = rs[rs.length - 1];
    const vw = window.innerWidth, vh = window.visualViewport?.height ?? window.innerHeight;
    const haut = 70, bas = 96;                      // barre du haut, barre d'onglets
    const w = Math.min(430, vw - 20), left = Math.round((vw - w) / 2);
    const h = b.offsetHeight;
    const dessous = last.bottom + 12, dessus = first.top - 12 - h;
    // À la première ouverture, si la bulle ne tient ni dessous ni dessus, on remonte le verset.
    if (premier.current) {
      premier.current = false;
      if (dessous + h > vh - bas && dessus < haut) {
        const dy = first.top - haut - 24;
        el.scrollIntoView({ block: 'nearest' });
        window.scrollBy({ top: dy, behavior: 'smooth' });
        setTimeout(placer, 380);
      }
    }
    let top: number, up = false;
    if (dessous + h <= vh - bas) top = dessous;
    else if (dessus >= haut) { top = dessus; up = true; }
    else top = Math.max(haut, Math.min(dessous, vh - bas - h));
    const ax = Math.max(22, Math.min(first.left + 14 - left, w - 22));
    const z = el.closest('.sheet,.modal,.rsheet,.refsheet,.pdfmodal,.vi-ov') ? 470 : 76;
    setPos({ top: Math.round(top), left, w, ax, up, z, maxH: Math.max(220, vh - haut - bas - 20) });
  };

  useLayoutEffect(() => { premier.current = true; placer(); }, [anchor]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (!plein) placer(); }, [plein]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let raf = 0;
    const tick = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(placer); };
    window.addEventListener('scroll', tick, true);
    window.addEventListener('resize', tick);
    window.visualViewport?.addEventListener('resize', tick);
    // Quand la bulle grandit (menu « Plus », note, Strong…), on remonte doucement le verset pour qu'elle tienne dessous.
    let h0 = 0;
    const ro = new ResizeObserver(() => {
      const b = box.current, el = document.getElementById(anchor);
      if (pleinRef.current) { h0 = 0; return; }
      if (b && el && h0 && b.offsetHeight > h0 + 8) {
        const rs = el.getClientRects();
        if (rs.length) {
          const vh = window.visualViewport?.height ?? window.innerHeight;
          const need = rs[rs.length - 1].bottom + 12 + b.offsetHeight - (vh - 96);
          const room = rs[0].top - 78;
          if (need > 0 && room > 0) window.scrollBy({ top: Math.min(need, room), behavior: 'smooth' });
        }
      }
      if (b) h0 = b.offsetHeight;
      tick();
    }); if (box.current) ro.observe(box.current);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      window.removeEventListener('scroll', tick, true); window.removeEventListener('resize', tick);
      window.visualViewport?.removeEventListener('resize', tick);
    };
  }, [anchor]); // eslint-disable-line react-hooks/exhaustive-deps

  // Toucher ailleurs (hors verset, hors fenêtre ouverte) ou Échap referme la bulle.
  const fermer = useRef(onClose); fermer.current = onClose;
  useEffect(() => {
    const down = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t || !fermer.current || box.current?.contains(t)) return;
      if (pleinRef.current && t.closest('.vbulle-fond')) { fermer.current(); return; }
      if (t.closest('.vs, [id^="v-"], .sheet, .modal, .rsheet, .rsheet-back, .vi-ov, .vi-gal-back, .pdfmodal, .multibar, .tabbar, .nav')) return;
      fermer.current();
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') fermer.current?.(); };
    const id = setTimeout(() => document.addEventListener('pointerdown', down, true), 0);
    document.addEventListener('keydown', key);
    return () => { clearTimeout(id); document.removeEventListener('pointerdown', down, true); document.removeEventListener('keydown', key); };
  }, []);

  if (typeof document === 'undefined') return null;
  if (plein) return createPortal(
    <>
      <div className="vbulle-fond" aria-hidden="true" />
      <div className="vbulle plein" ref={box} role="dialog" aria-modal="true"
           style={zone ? { top: zone.top, height: zone.h, bottom: 'auto', zIndex: 480, paddingBottom: 8 } : { top: 0, bottom: 0, zIndex: 480 }}>
        <div className="vbar-inline vb-in"><div className="vb-plein-in">{children}</div></div>
      </div>
    </>,
    document.body
  );
  return createPortal(
    <div className={`vbulle${pos?.up ? ' up' : ''}`} ref={box}
         style={pos ? { top: pos.top, left: pos.left, width: pos.w, zIndex: pos.z, ['--ax' as any]: `${pos.ax}px` } : { visibility: 'hidden', top: 0, left: 10 }}>
      <span className="vbulle-pointe" aria-hidden="true" />
      <div className="vbar-inline vb-in" style={pos ? { maxHeight: pos.maxH } : undefined}>{children}</div>
    </div>,
    document.body
  );
}
