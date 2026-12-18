'use client';
import { useState } from 'react';
import { parseShortRef } from '@/lib/refs';

type Passage = { translation: string; verses: Array<{ verse: number; text: string }> };
const cache = new Map<string, Passage>();

/**
 * Références à croiser : un toucher affiche le passage SUR PLACE, juste en dessous
 * (on ne quitte pas la page). « Lire tout le chapitre » reste possible, au choix.
 */
export default function RefApercu({ refs, onGoto }: { refs: string[]; onGoto?: (r: string) => void }) {
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [p, setP] = useState<Passage | null>(null);
  const [err, setErr] = useState(false);

  const voir = async (r: string) => {
    if (ouvert === r) { setOuvert(null); return; }
    setOuvert(r); setErr(false);
    const c = cache.get(r); if (c) { setP(c); return; }
    setP(null);
    try {
      const res = await fetch(`/api/passage?ref=${encodeURIComponent(r)}`);
      if (!res.ok) throw new Error();
      const j = await res.json(); cache.set(r, j); setP(j);
    } catch { setErr(true); }
  };

  return (
    <div className="rap">
      <div className="vrefs">
        {refs.map(r => (
          <button key={r} className={ouvert === r ? 'on' : ''} aria-expanded={ouvert === r}
                  onClick={() => parseShortRef(r) ? voir(r) : onGoto?.(r)}>{r}</button>
        ))}
      </div>
      {ouvert && (
        <div className="rap-box">
          <div className="rap-h"><b>{ouvert}</b><button className="rap-x" onClick={() => setOuvert(null)} aria-label="Fermer">✕</button></div>
          {err ? <p className="empty">Passage indisponible pour le moment.</p>
            : !p ? <p className="empty">Chargement…</p>
            : <p className="rap-t">{p.verses.map(v => <span key={v.verse}><sup>{v.verse}</sup> {v.text} </span>)}</p>}
          <div className="rap-pied">
            {p && <span className="refsheet-tr">{p.translation === 'FRLSG' ? 'Segond 1910' : p.translation === 'S21' ? 'Segond 21' : p.translation}</span>}
            {onGoto && <button className="linkbtn" onClick={() => onGoto(ouvert)}>Lire tout le chapitre ›</button>}
          </div>
        </div>
      )}
    </div>
  );
}
