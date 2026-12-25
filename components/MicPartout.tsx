'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * LE MICRO PARTOUT : dès qu'on touche une zone de texte (n'importe où dans l'app),
 * un petit micro apparaît dans le champ. On le touche, on parle, le texte s'écrit.
 * Reconnaissance vocale du navigateur (gratuite). Les champs qui ont déjà leur micro
 * (méditations) et les champs sensibles (clé, e-mail, mot de passe) sont laissés de côté.
 */
type Champ = HTMLInputElement | HTMLTextAreaElement;

const TYPES_OK = new Set(['text', 'search', '']);
function accepte(el: Element | null): el is Champ {
  if (!el) return false;
  const tag = el.tagName;
  if (tag !== 'TEXTAREA' && !(tag === 'INPUT' && TYPES_OK.has(((el as HTMLInputElement).getAttribute('type') ?? '').toLowerCase()))) return false;
  const c = el as Champ;
  if (c.readOnly || c.disabled || c.closest('[data-nomic]')) return false;
  // Déjà un micro à côté (Ma méditation, Méditer un verset) : on ne double pas.
  const p = c.parentElement, gp = p?.parentElement;
  if (p?.querySelector('.mp-mic') || gp?.querySelector(':scope > * > .mp-mic, :scope > .md-l .mp-mic')) return false;
  return true;
}

const colle = (a: string, b: string) => {
  const t = b.trim(); if (!t) return a;
  if (!a.trim()) return t.charAt(0).toUpperCase() + t.slice(1);
  return /[\s(«'’-]$/.test(a) ? a + t : `${a} ${t}`;
};

/** Écrit dans un champ géré par React (sinon React remet l'ancienne valeur). */
function ecrire(el: Champ, v: string) {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

export default function MicPartout() {
  const [cible, setCible] = useState<Champ | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [ecoute, setEcoute] = useState(false);
  const [msg, setMsg] = useState('');
  const [monte, setMonte] = useState(false);
  const cibleRef = useRef<Champ | null>(null); cibleRef.current = cible;
  const ecouteRef = useRef(false); ecouteRef.current = ecoute;
  const rec = useRef<any>(null);
  const bouton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMonte(true);
    const surFocus = (ev: FocusEvent) => {
      const el = ev.target as Element;
      if (accepte(el)) { if (ecouteRef.current && cibleRef.current !== el) arreter(); setCible(el); setMsg(''); }
    };
    const surBlur = () => setTimeout(() => {
      const a = document.activeElement;
      if (ecouteRef.current || a === bouton.current) return;
      if (!accepte(a)) setCible(null);
    }, 220);
    document.addEventListener('focusin', surFocus);
    document.addEventListener('focusout', surBlur);
    return () => { document.removeEventListener('focusin', surFocus); document.removeEventListener('focusout', surBlur); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Le micro suit son champ (défilement, clavier, champ qui grandit).
  useEffect(() => {
    if (!cible) { setPos(null); return; }
    cible.classList.add('mic-pad');
    const maj = () => {
      if (!cible.isConnected) { setCible(null); return; }
      const r = cible.getBoundingClientRect();
      if (r.width < 60 || r.height < 18) { setPos(null); return; }
      const h = 34;
      const top = cible.tagName === 'TEXTAREA' && r.height > 56 ? r.bottom - h - 6 : r.top + (r.height - h) / 2;
      setPos({ top: Math.round(top), left: Math.round(r.right - h - 6) });
    };
    maj();
    const vv = window.visualViewport;
    window.addEventListener('scroll', maj, true); window.addEventListener('resize', maj);
    vv?.addEventListener('resize', maj); vv?.addEventListener('scroll', maj);
    const id = setInterval(maj, 300);
    return () => {
      cible.classList.remove('mic-pad');
      window.removeEventListener('scroll', maj, true); window.removeEventListener('resize', maj);
      vv?.removeEventListener('resize', maj); vv?.removeEventListener('scroll', maj); clearInterval(id);
    };
  }, [cible]);

  useEffect(() => () => { try { rec.current?.stop(); } catch {} }, []);

  function arreter() { try { rec.current?.stop(); } catch {} setEcoute(false); }

  function dicter() {
    const el = cibleRef.current; if (!el) return;
    if (ecouteRef.current) { arreter(); return; }
    const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setMsg('La dictée n’est pas proposée ici : touche le micro de ton clavier.'); return; }
    const r = new SR();
    r.lang = 'fr-FR'; r.continuous = true; r.interimResults = true;
    const avant = el.value;
    const base = avant.trim() ? avant.trimEnd() + ' ' : '';
    let finals = '';
    r.onresult = (ev: any) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const t = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) finals = colle(finals, t); else interim = colle(interim, t);
      }
      ecrire(el, colle(base + finals, interim).replace(/\s+/g, ' '));
    };
    r.onerror = (er: any) => {
      setEcoute(false);
      if (er?.error === 'not-allowed' || er?.error === 'service-not-allowed') setMsg('Autorise le micro pour ce site, puis réessaie.');
    };
    r.onend = () => setEcoute(false);
    try { r.start(); rec.current = r; setEcoute(true); setMsg(''); }
    catch { setMsg('La dictée n’a pas pu démarrer : touche le micro de ton clavier.'); }
  }

  if (!monte || !cible || !pos) return null;
  return createPortal(
    <>
      <button ref={bouton} type="button" className={`mic-partout${ecoute ? ' on' : ''}`} style={{ top: pos.top, left: pos.left }}
              onPointerDown={e => e.preventDefault()} onMouseDown={e => e.preventDefault()}
              onTouchEnd={e => { e.preventDefault(); dicter(); }} onClick={dicter}
              aria-pressed={ecoute} aria-label={ecoute ? 'Arrêter la dictée' : 'Parler au lieu d’écrire'}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" />
        </svg>
      </button>
      {(ecoute || msg) && (
        <div className="mic-partout-msg" style={{ top: Math.max(8, pos.top - 40), left: Math.max(8, pos.left - 150) }}>
          {ecoute ? 'J’écoute… touche le micro pour finir' : msg}
        </div>
      )}
    </>,
    document.body
  );
}
