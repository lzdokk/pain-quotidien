'use client';
import { useEffect, useState } from 'react';
import { HL_THEMES, themeOf } from '@/lib/highlight-themes';
import { ouvrirMediterVerset, type VersetCible } from './MediterVerset';

type Props = {
  refLabel: string;
  text: string;
  color: number;                                   // couleur actuelle (0 = aucune)
  suggestion?: { color: number; label: string } | null;
  hasNote: boolean;
  multiOn: boolean;
  open?: { explain?: boolean; strong?: boolean; compare?: boolean; note?: boolean };
  onClose: () => void;
  onColor: (c: number) => void;
  onNote: () => void;
  onExplain: () => void;
  onStrong: () => void;
  onCompare: () => void;
  onMulti: () => void;
  onShare?: () => void;                            // ouvre l'image du verset (sinon partage du texte)
  kept?: boolean;                                  // verset gardé pour « Méditer le chapitre »
  onKeep?: () => void;
  onMediterChap?: () => void;                      // hors du lecteur : ouvre « Méditer le chapitre » avec ce verset
  monPainOn?: boolean;                             // Pain du jour : verset choisi pour « Ma méditation »
  onMonPain?: () => void;
  /** Préparer un message : ce verset (ou la sélection) est dans mon message. */
  messageOn?: boolean;
  onMessage?: () => void;
  /** Le verset, pour « Méditer » (ma méditation du verset, avec ma prière). */
  medVerset?: VersetCible | null;
  /** Outils en plus (ex. outils du chapitre), montrés en bas de la bulle. */
  extra?: React.ReactNode;
  children?: React.ReactNode;                      // note, explication, Strong, comparaison…
};

const Ic = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

/**
 * Le volet d'un verset : compact, des boutons rangés en grille (icône +
 * mot), et « Classer » qui se déplie pour montrer les couleurs AVEC leur
 * thème (sur mobile, on ne peut pas survoler).
 */
export default function VerseTools(p: Props) {
  const [classer, setClasser] = useState(false);
  const [plus, setPlus] = useState(false);
  const [med, setMed] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => { setClasser(false); setPlus(false); }, [p.refLabel]);
  // Un outil ouvert (explication, Strong, comparaison, note) : le menu « Plus » se referme.
  const ouvert = !!(p.open?.explain || p.open?.strong || p.open?.compare || p.open?.note);
  useEffect(() => { if (ouvert) setPlus(false); }, [ouvert]);

  const full = `« ${p.text} » ${p.refLabel}`;
  const share = async () => {
    const nav: any = navigator;
    if (nav?.share) { try { await nav.share({ text: full }); return; } catch { /* repli : copie */ } }
    copy();
  };
  const copy = async () => {
    try { await navigator.clipboard?.writeText(full); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {}
  };
  const cur = p.color ? themeOf(p.color) : null;

  const btn = (key: string, label: string, icon: React.ReactNode, onClick: () => void, on = false) => (
    <button key={key} className={`vt-btn${on ? ' on' : ''}`} onClick={onClick}>
      <span className="vt-ic">{icon}</span>
      <span className="vt-l">{label}</span>
    </button>
  );

  /** Une ligne du menu déroulant. */
  const ligne = (key: string, label: string, icon: React.ReactNode, onClick: () => void, on = false) => (
    <button key={key} className={`vt-li${on ? ' on' : ''}`} onClick={() => { onClick(); setPlus(false); }}>
      <span className="vt-li-ic">{icon}</span><span className="vt-li-t">{label}</span>{on && <span className="vt-li-ok">✓</span>}
    </button>
  );

  // Bulle compacte : 4 gestes principaux, puis « Plus d'options » qui déroule tout le reste.
  return (
    <>
      <div className="vt-bulle">
        <span className="vref">{p.refLabel}</span>
        <div className="vt-ronds">
          {btn('explain', 'Expliquer', <Ic d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" />, p.onExplain, !!p.open?.explain)}
          {btn('classer', cur ? 'Classé' : 'Classer', (p.color ? <span className={`vt-dot s${p.color}`} /> : <Ic d="M9 11l-5 5v4h4l5-5M14 4l6 6-7 7-6-6zM15 21h6" />), () => { setClasser(o => !o); setPlus(false); }, classer)}
          {btn('compare', 'Comparer', <Ic d="M7 7h13M16 3l4 4-4 4M17 17H4M8 13l-4 4 4 4" />, p.onCompare, !!p.open?.compare)}
          {btn('strong', 'Strong', <span className="vt-he">א</span>, p.onStrong, !!p.open?.strong)}
          <button className={`vt-btn vt-plusrond${plus ? ' on' : ''}`} onClick={() => { setPlus(o => !o); setClasser(false); }} aria-expanded={plus} aria-label="Plus d’options">
            <span className="vt-ic"><Ic d="M12 5v14M5 12h14" /></span>
            <span className="vt-l">{plus ? 'Moins' : 'Plus'}</span>
          </button>
        </div>
        <button className="vbar-x vt-x" onClick={p.onClose} aria-label="Fermer">✕</button>
      </div>

      {plus && (
        <div className="vt-menu">
          {/* Un seul « Méditer », puis le choix : ce verset, le chapitre, mon message de prêche… */}
          {(p.medVerset || p.onMediterChap || p.onKeep || p.onMessage || p.onMonPain) && (
            <button className={`vt-li vt-li-med${med ? ' on' : ''}`} onClick={() => setMed(o => !o)} aria-expanded={med}>
              <span className="vt-li-ic"><Ic d="M12 21s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 11c0 5.6-7 10-7 10z" /></span>
              <span className="vt-li-t">Méditer…</span><span className="vt-li-chev">{med ? '▾' : '▸'}</span>
            </button>
          )}
          {med && (
            <div className="vt-sub">
              {p.medVerset && ligne('mediter', 'Ce verset', <span className="vt-li-s">1</span>, () => { ouvrirMediterVerset(p.medVerset!); p.onClose(); })}
              {(p.onMediterChap || p.onKeep) && ligne('medchap', p.onMediterChap ? 'Le chapitre, avec ce verset' : (p.kept ? 'Le chapitre · verset gardé' : 'Le chapitre, avec ce verset'),
                <span className="vt-li-s">¶</span>, p.onMediterChap ?? p.onKeep!, !p.onMediterChap && !!p.kept)}
              {p.onMessage && ligne('message', p.messageOn ? 'Mon message de prêche · retirer' : (p.multiOn ? 'Ces versets pour mon message de prêche' : 'Pour mon message de prêche'),
                <span className="vt-li-s">✎</span>, p.onMessage, p.messageOn)}
              {p.onMonPain && ligne('monpain', p.monPainOn ? 'Mon verset du jour · ouvrir' : 'Pour ma méditation du jour', <span className="vt-li-s">✦</span>, p.onMonPain, p.monPainOn)}
            </div>
          )}
          {ligne('note', p.hasNote ? 'Ma note' : 'Écrire une note', <Ic d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" />, p.onNote, !!p.open?.note)}
          {ligne('share', 'Partager en image', <Ic d="M12 3v12M8 7l4-4 4 4M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6" />, p.onShare ?? share)}
          {ligne('copy', copied ? 'Copié ✓' : 'Copier le verset', <Ic d="M9 9h10v12H9zM5 15V3h10" />, copy)}
          <div className="vt-menu-sep" />
          {ligne('multi', p.multiOn ? 'Retirer de la sélection' : 'Choisir plusieurs versets', <span className="vt-li-s">{p.multiOn ? '−' : '＋'}</span>, p.onMulti, p.multiOn)}
          {p.extra && <div className="vt-menu-extra">{p.extra}</div>}
        </div>
      )}

      {classer && (
        <div className="vt-colors">
          {p.suggestion && p.suggestion.color !== p.color && (
            <p className="vt-sug">✨ Suggéré pour ce verset : <b>{p.suggestion.label}</b></p>
          )}
          {HL_THEMES.map(t => (
            <button key={t.color}
                    className={`vt-color${p.color === t.color ? ' on' : ''}${p.suggestion?.color === t.color ? ' sug' : ''}`}
                    onClick={() => { p.onColor(t.color); setClasser(false); }}>
              <span className={`swatch s${t.color}`} />
              <span className="vt-ct">{t.label}</span>
              {p.color === t.color && <span className="vt-check">✓</span>}
            </button>
          ))}
          {p.color > 0 && (
            <button className="vt-color vt-remove" onClick={() => { p.onColor(0); setClasser(false); }}>
              <span className="swatch s0" /><span className="vt-ct">Retirer la couleur</span>
            </button>
          )}
        </div>
      )}

      {p.children}
    </>
  );
}
