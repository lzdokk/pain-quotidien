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

  useEffect(() => () => { try { rec.current?.abort(); } catch {} }, []);

  // Le micro se coupe : quand on le touche, quand la question part (champ vidé), ou après 3 min / 30 s sans un mot.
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

  /*
   * UNE SEULE reconnaissance, réutilisée (sur iPhone, en créer une nouvelle à chaque fois
   * finit par bloquer le micro au bout de quelques essais).
   * Le micro écoute jusqu'à ce qu'on le touche ou qu'on envoie : si le téléphone s'arrête
   * pendant un silence (on cherche ses mots), on relance aussitôt, sans couper la phrase.
   */
  type Session = { el: Champ; base: string; finals: string; actif: boolean; muet: boolean; debut: number; dernier: number };
  const session = useRef<Session | null>(null);
  const relance = useRef<ReturnType<typeof setTimeout> | null>(null);

  function moteur(): any {
    if (rec.current) return rec.current;
    const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return null;
    const r = new SR();
    r.lang = 'fr-FR'; r.continuous = false; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = (ev: any) => {
      const se = session.current; if (!se || se.muet) return;
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const t = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) se.finals = colle(se.finals, t); else interim = colle(interim, t);
      }
      se.dernier = Date.now();
      // Suite d'une phrase déjà commencée (après une pause) : pas de majuscule au milieu.
      let seg = colle(se.finals, interim);
      if (se.base.trim() && !/[.!?…:]\s*$/.test(se.base)) seg = seg.charAt(0).toLowerCase() + seg.slice(1);
      ecrire(se.el, (se.base + seg).replace(/\s+/g, ' '));
    };
    r.onerror = (er: any) => {
      const se = session.current;
      if (er?.error === 'not-allowed' || er?.error === 'service-not-allowed') {
        if (se) { se.actif = false; setMsg({ el: se.el, t: 'Autorise le micro pour ce site (Réglages › Safari › Micro), puis réessaie.' }); setTimeout(() => setMsg(null), 5000); }
      }
    };
    r.onend = () => {
      const se = session.current;
      if (!se) { setEcoute(null); return; }
      const maintenant = Date.now();
      // Toujours à l'écoute : on relance (phrase suivante), sauf après 3 min, ou 30 s sans un mot.
      if (se.actif && !se.muet && se.el.isConnected && maintenant - se.debut < 180_000 && maintenant - se.dernier < 30_000) {
        se.base = se.el.value.trim() ? se.el.value.trimEnd() + ' ' : '';
        se.finals = '';
        relance.current = setTimeout(() => { try { r.start(); } catch { fin(); } }, 120);
        return;
      }
      fin();
    };
    rec.current = r;
    return r;
  }
  function fin() {
    if (relance.current) { clearTimeout(relance.current); relance.current = null; }
    session.current = null;
    setEcoute(null);
  }
  /** Arrêt quand on touche le micro : les derniers mots sont gardés. */
  function finir() {
    const se = session.current; if (se) se.actif = false;
    if (relance.current) { clearTimeout(relance.current); relance.current = null; setEcoute(null); session.current = null; return; }
    try { rec.current?.stop(); } catch { fin(); }
    setEcoute(null);
  }
  /** Arrêt net (question envoyée, champ vidé) : plus rien ne doit s'écrire dans le champ. */
  function arreter() {
    const se = session.current; if (se) { se.actif = false; se.muet = true; }
    if (relance.current) { clearTimeout(relance.current); relance.current = null; }
    try { rec.current?.abort ? rec.current.abort() : rec.current?.stop(); } catch {}
    session.current = null;
    setEcoute(null);
  }

  function dicter(el: Champ) {
    if (ecouteRef.current) {
      const meme = ecouteRef.current === el;
      finir();
      if (meme) return;
    }
    const r = moteur();
    if (!r) { setMsg({ el, t: 'La dictée n’est pas proposée ici : touche le micro de ton clavier.' }); setTimeout(() => setMsg(null), 4000); return; }
    const t = Date.now();
    session.current = { el, base: el.value.trim() ? el.value.trimEnd() + ' ' : '', finals: '', actif: true, muet: false, debut: t, dernier: t };
    const lancer = (essai: number) => {
      try { r.start(); setEcoute(el); setMsg(null); }
      catch {
        // Encore occupée par la fois d'avant : on l'arrête et on réessaie une fois.
        if (essai === 0) { try { r.abort(); } catch {} setTimeout(() => lancer(1), 250); }
        else { session.current = null; setEcoute(null); setMsg({ el, t: 'Le micro n’a pas pu démarrer. Réessaie, ou touche le micro de ton clavier.' }); setTimeout(() => setMsg(null), 4000); }
      }
    };
    lancer(0);
  }

  if (!monte || !places.length) return null;
  return createPortal(
    <>
      {places.map((p, i) => {
        const on = ecoute === p.el;
        const bulle = on ? 'J’écoute… prends ton temps. Touche le micro pour finir.' : msg?.el === p.el ? msg.t : '';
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
