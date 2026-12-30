'use client';
import { Fragment, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * LE MICRO PARTOUT : chaque zone de texte de l’app (où qu’elle soit) a son micro, toujours visible.
 * On le touche, on parle, le texte s’écrit.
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

type Place = { el: Champ; top: number; left: number };

/** Le champ est-il vraiment visible à cet endroit (pas caché sous une fenêtre ouverte) ? */
function visible(el: Champ, x: number, y: number) {
  if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
  const pile = document.elementsFromPoint(x, y).filter(n => !(n as HTMLElement).closest?.('.mic-partout, .mic-partout-msg'));
  const haut = pile[0];
  return !!haut && (haut === el || el.contains(haut) || haut.contains(el) && haut.tagName === 'LABEL');
}

export default function MicPartout() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [ecoute, setEcoute] = useState<Champ | null>(null);
  const [msg, setMsg] = useState<{ el: Champ; t: string } | null>(null);
  const [monte, setMonte] = useState(false);
  const ecouteRef = useRef<Champ | null>(null); ecouteRef.current = ecoute;
  const rec = useRef<any>(null);
  const ecrit = useRef<any>(null);   // la reconnaissance dont on écrit encore les mots
  const manuel = useRef(false);     // arrêtée à la main : on ne l’envoie pas toute seule

  // Toutes les zones de texte à l'écran reçoivent leur micro, en permanence.
  useEffect(() => {
    setMonte(true);
    let raf = 0;
    const maj = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const out: Place[] = [];
        document.querySelectorAll('textarea, input').forEach(n => {
          if (!accepte(n)) return;
          const el = n as Champ;
          const r = el.getBoundingClientRect();
          if (r.width < 90 || r.height < 24 || r.bottom < 0 || r.top > innerHeight) return;
          const h = 34;
          const top = el.tagName === 'TEXTAREA' && r.height > 60 ? r.bottom - h - 6 : r.top + (r.height - h) / 2;
          const left = r.right - h - 6;
          if (!visible(el, left + h / 2, top + h / 2) && ecouteRef.current !== el) return;
          if (el.style.getPropertyValue('padding-right') !== '46px') el.style.setProperty('padding-right', '46px', 'important');
          out.push({ el, top: Math.round(top), left: Math.round(left) });
        });
        setPlaces(prev => prev.length === out.length && prev.every((p, i) => p.el === out[i].el && p.top === out[i].top && p.left === out[i].left) ? prev : out);
      });
    };
    maj();
    const vv = window.visualViewport;
    window.addEventListener('scroll', maj, true); window.addEventListener('resize', maj);
    vv?.addEventListener('resize', maj); vv?.addEventListener('scroll', maj);
    document.addEventListener('focusin', maj); document.addEventListener('input', maj, true);
    const id = setInterval(maj, 450);
    return () => {
      cancelAnimationFrame(raf); clearInterval(id);
      window.removeEventListener('scroll', maj, true); window.removeEventListener('resize', maj);
      vv?.removeEventListener('resize', maj); vv?.removeEventListener('scroll', maj);
      document.removeEventListener('focusin', maj); document.removeEventListener('input', maj, true);
    };
  }, []);

  useEffect(() => () => { try { rec.current?.stop(); } catch {} }, []);

  // Le micro se coupe tout seul : question envoyée, champ vidé, 2,5 s de silence, ou 1 minute.
  const silence = useRef<ReturnType<typeof setTimeout> | null>(null);
  const plafond = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const stop = () => { if (ecouteRef.current) arreter(); };
    window.addEventListener('pq-mic-stop', stop);
    return () => window.removeEventListener('pq-mic-stop', stop);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!ecoute) return;
    let avaitTexte = false;
    const id = setInterval(() => {
      if (!ecoute.isConnected) { arreter(); return; }
      if (ecoute.value.trim()) avaitTexte = true;
      else if (avaitTexte) arreter(); // le texte est parti (question envoyée)
    }, 300);
    return () => clearInterval(id);
  }, [ecoute]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Arrêt en douceur : la reconnaissance rend ses derniers mots puis s'arrête. */
  function finir() {
    if (silence.current) clearTimeout(silence.current);
    if (plafond.current) clearTimeout(plafond.current);
    try { rec.current?.stop(); } catch {}
    setEcoute(null);
  }
  /** Arrêt net (question envoyée, champ vidé) : plus rien ne doit s'écrire dans le champ. */
  function arreter() {
    if (silence.current) clearTimeout(silence.current);
    if (plafond.current) clearTimeout(plafond.current);
    const r = rec.current; rec.current = null; ecrit.current = null;
    if (r) { r.onresult = null; r.onerror = null; r.onend = null; try { r.abort ? r.abort() : r.stop(); } catch {} }
    setEcoute(null);
  }

  function dicter(el: Champ) {
    if (ecouteRef.current) {
      const meme = ecouteRef.current === el;
      // Toucher le micro pour finir : on arrête proprement, les derniers mots sont gardés,
      // mais la question n'est pas envoyée toute seule (on peut la relire).
      if (meme) { manuel.current = true; finir(); return; }
      arreter();
    }
    const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setMsg({ el, t: 'La dictée n’est pas proposée ici : touche le micro de ton clavier.' }); setTimeout(() => setMsg(null), 4000); return; }
    const r = new SR();
    // Une phrase à la fois : le téléphone repère lui-même la fin de la phrase (silence) et rend le texte.
    // (Sur iPhone, le mode « continu » ne rend souvent le texte qu'à la toute fin.)
    r.lang = 'fr-FR'; r.continuous = false; r.interimResults = true; r.maxAlternatives = 1;
    const avant = el.value;
    const base = avant.trim() ? avant.trimEnd() + ' ' : '';
    let finals = '';
    manuel.current = false;
    r.onresult = (ev: any) => {
      if (ecrit.current !== r) return;
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const t = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) finals = colle(finals, t); else interim = colle(interim, t);
      }
      ecrire(el, colle(base + finals, interim).replace(/\s+/g, ' '));
      // On a entendu quelque chose : le délai « rien entendu » ne compte plus.
      if (silence.current) { clearTimeout(silence.current); silence.current = null; }
    };
    r.onerror = (er: any) => {
      if (er?.error === 'not-allowed' || er?.error === 'service-not-allowed') { setMsg({ el, t: 'Autorise le micro pour ce site (réglages du téléphone), puis réessaie.' }); setTimeout(() => setMsg(null), 5000); }
      else if (er?.error === 'no-speech') { setMsg({ el, t: 'Je n’ai rien entendu. Touche le micro et parle.' }); setTimeout(() => setMsg(null), 3500); }
    };
    r.onend = () => {
      if (silence.current) clearTimeout(silence.current);
      if (plafond.current) clearTimeout(plafond.current);
      const garde = ecrit.current === r;
      if (rec.current === r) rec.current = null;
      setEcoute(c => (c === el ? null : c));
      // Fin de phrase naturelle dans l'assistant : la question part toute seule.
      if (garde && !manuel.current && el.closest('[data-dictee-envoi]') && el.value.trim().length > 1)
        setTimeout(() => el.dispatchEvent(new CustomEvent('dictee-finie', { bubbles: true })), 120);
      setTimeout(() => { if (ecrit.current === r) ecrit.current = null; }, 300);
    };
    try {
      r.start(); rec.current = r; ecrit.current = r; setEcoute(el); setMsg(null);
      // Rien entendu du tout au bout de 8 s : on arrête ; et jamais plus d'une minute.
      silence.current = setTimeout(() => finir(), 8000);
      plafond.current = setTimeout(() => finir(), 60000);
    }
    catch { setMsg({ el, t: 'La dictée n’a pas pu démarrer : touche le micro de ton clavier.' }); setTimeout(() => setMsg(null), 4000); }
  }

  if (!monte || !places.length) return null;
  return createPortal(
    <>
      {places.map((p, i) => {
        const on = ecoute === p.el;
        const bulle = on ? (p.el.closest('[data-dictee-envoi]') ? 'Parle… j’envoie quand tu as fini' : 'Parle… je m’arrête quand tu as fini') : msg?.el === p.el ? msg.t : '';
        return (
          <Fragment key={i}>
            <button type="button" className={`mic-partout${on ? ' on' : ''}`} style={{ top: p.top, left: p.left }}
                    onPointerDown={e => e.preventDefault()} onMouseDown={e => e.preventDefault()}
                    onTouchEnd={e => { e.preventDefault(); dicter(p.el); }} onClick={() => dicter(p.el)}
                    aria-pressed={on} aria-label={on ? 'Arrêter la dictée' : 'Parler au lieu d’écrire'}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" />
              </svg>
            </button>
            {bulle && <div className="mic-partout-msg" style={{ top: Math.max(8, p.top - 40), left: Math.max(8, p.left - 150) }}>{bulle}</div>}
          </Fragment>
        );
      })}
    </>,
    document.body
  );
}
