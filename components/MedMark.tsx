'use client';
import { ouvrirMedite, type MedRef } from '@/lib/med-index';

/** Petit signe sur un verset que j'ai médité : un toucher ouvre ma méditation. */
export default function MedMark({ m }: { m: MedRef }) {
  return (
    <button className="vmed" title="Ma méditation de ce verset" aria-label="Ouvrir ma méditation de ce verset"
            onClick={e => { e.stopPropagation(); ouvrirMedite(m); }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="M14 6l4 4" />
      </svg>
    </button>
  );
}
