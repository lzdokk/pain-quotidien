'use client';
import { useEffect, useState } from 'react';

/**
 * Repère des versets que j'ai médités (Ma méditation du jour, Méditer le chapitre) :
 * « livre:chapitre:verset » → la méditation. Gardé sur l'appareil pour s'afficher tout de suite,
 * reconstruit une fois par visite à partir de « Mes méditations » (appareil + compte).
 */
export type MedRef = { id: string; kind: 'jour' | 'chapitre' | 'verset'; date?: string };
type Index = Record<string, MedRef>;
const KEY = 'pq-med-index';
const cle = (b: number, c: number, v: number) => `${b}:${c}:${v}`;
const lire = (): Index => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const ecrire = (x: Index) => { try { localStorage.setItem(KEY, JSON.stringify(x)); } catch {} window.dispatchEvent(new Event('pq-med-index')); };

/** Ajoute tout de suite des versets médités (sans attendre la reconstruction). */
export function noterMedite(book: number, chapter: number, verses: number[], m: MedRef) {
  if (!book || !chapter) return;
  const x = lire();
  for (const v of verses) x[cle(book, chapter, v)] = m;
  ecrire(x);
}

/** Retire une méditation annulée de ses versets (le petit crayon disparaît). */
export function oublierMedite(book: number, chapter: number, verses: number[], id: string) {
  const x = lire();
  for (const v of verses) { const k = cle(book, chapter, v); if (x[k]?.id === id) delete x[k]; }
  ecrire(x);
}

let fait = false;
async function reconstruire() {
  if (fait) return; fait = true;
  try {
    const { toutesMesMeditations } = await import('./mes-meditations');
    const list = await toutesMesMeditations();
    const x: Index = {};
    // Les plus anciennes d'abord : la plus récente l'emporte sur un même verset.
    for (const m of [...list].reverse()) {
      if (m.jour?.book && m.jour.chapter && m.jour.v) x[cle(m.jour.book, m.jour.chapter, m.jour.v)] = m.kind === 'verset' ? { id: m.id, kind: 'verset' } : { id: m.id, kind: 'jour', date: m.date };
      if (m.chap) for (const [v] of m.chap.versets ?? []) x[cle(m.chap.book, m.chap.chapter, v)] = { id: m.id, kind: 'chapitre' };
    }
    ecrire(x);
  } catch { fait = false; }
}

/** Les versets médités d'un chapitre : { verset: méditation }. */
export function useMedites(book?: number | null, chapter?: number | null): Record<number, MedRef> {
  const [m, setM] = useState<Record<number, MedRef>>({});
  useEffect(() => {
    if (!book || !chapter) { setM({}); return; }
    const calc = () => {
      const x = lire(), out: Record<number, MedRef> = {};
      const p = `${book}:${chapter}:`;
      for (const k in x) if (k.startsWith(p)) out[+k.slice(p.length)] = x[k];
      setM(out);
    };
    calc(); window.addEventListener('pq-med-index', calc);
    reconstruire();
    return () => window.removeEventListener('pq-med-index', calc);
  }, [book, chapter]);
  return m;
}

/** Ouvre la méditation : la fenêtre « Ma méditation » si elle est sur la page, sinon « Mes méditations ». */
export function ouvrirMedite(m: MedRef) {
  const ev = new CustomEvent('pq-ouvrir-med', { detail: { id: m.id, pris: false } });
  window.dispatchEvent(ev);
  if (!(ev.detail as any).pris) location.href = `/meditations?id=${encodeURIComponent(m.id)}`;
}
