'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import VerseActions from './VerseActions';
import { BOOKS } from '@/lib/refs';

/** Les lectures du jour. Un seul volet ouvert a la fois. */
export default function Readings({ readings, user, translationName, monPain }:
  { readings: any[]; user?: any; translationName?: string; monPain?: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  // La lecture touchée reste à sa place à l'écran, même si celle du dessus se referme.
  const anchor = useRef<{ el: HTMLElement; top: number } | null>(null);
  const toggle = (i: number, on: boolean, el: HTMLElement) => {
    anchor.current = { el, top: el.getBoundingClientRect().top };
    setOpen(on ? null : i);
  };
  useLayoutEffect(() => {
    const a = anchor.current; anchor.current = null;
    if (!a) return;
    const d = a.el.getBoundingClientRect().top - a.top;
    if (Math.abs(d) > 1) window.scrollBy({ top: d, behavior: 'instant' as ScrollBehavior });
  }, [open]);

  return (
    <div className="card" style={{ overflowAnchor: 'none' }}>
      {readings.map((r, i) => {
        const verses = (r.verses ?? []) as Array<[number, string, number?]>;
        const on = open === i;
        return (
          <article className={`rd${on ? ' open' : ''}`} key={r.id ?? i}>
            <div className="rd-head">
              <button className="rd-toggle" onClick={e => toggle(i, on, e.currentTarget)}>
                <span className="num">{i + 1}</span>
                <span>
                  <span className="rd-ref">{r.reference.toUpperCase()}</span>
                  <span className="rd-title">{r.title}</span>
                  <span className="rd-teaser">{r.tag} · {verses.length} versets</span>
                </span>
                <svg className="chev" width="15" height="15" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 9l6 6 6-6" /></svg>
              </button>
              <Link className="rd-open" href={`/lire?ref=${encodeURIComponent(r.book && r.chapter && BOOKS[r.book - 1] ? `${BOOKS[r.book - 1][1]} ${r.chapter}` : r.reference)}&from=/pain`}
                    title="Ouvrir dans le lecteur">
                Lire ›
              </Link>
            </div>

            <div className="rd-body">
              {verses.length > 0 && (
                <div className="rd-trad">{r.reference.toUpperCase()} · {translationName ?? 'Bible du Semeur'}</div>
              )}
              {/* On ne monte VerseActions que pour la lecture ouverte : ouvrir
                  une autre lecture referme donc le volet de la précédente. */}
              {on && (
                <VerseActions book={r.book ?? null} chapter={r.chapter ?? null}
                              bookName={(r.reference.match(/^(.*?)\s+\d+/) ?? [null, r.reference])[1]}
                              verses={verses} user={user} monPain={monPain} />
              )}

              {r.canon_note && (
                <div className="note-canon">
                  <b>Note de canon.</b> Le calendrier de lectures proposait ici un texte
                  deutérocanonique, absent du canon protestant de 66 livres. Il a été
                  remplacé par un passage de même thème.
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
