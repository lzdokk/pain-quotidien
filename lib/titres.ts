'use client';
import { useEffect, useState } from 'react';

/**
 * TITRES DES SECTIONS (comme dans une Bible papier) : rédigés pour Pain de Vie,
 * un fichier léger par livre (public/titres/<livre>.json), lu une seule fois
 * puis gardé en mémoire. Source modifiable : scripts/titres/*.txt
 * (puis `node scripts/build-titres.mjs`).
 */
type Livre = Record<string, Array<[number, string]>>;
const cache = new Map<number, Livre | null>();
const enCours = new Map<number, Promise<Livre | null>>();

function charger(book: number): Promise<Livre | null> {
  if (cache.has(book)) return Promise.resolve(cache.get(book)!);
  if (!enCours.has(book)) {
    enCours.set(book, fetch(`/titres/${book}.json`)
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null)
      .then(j => { cache.set(book, j); enCours.delete(book); return j; }));
  }
  return enCours.get(book)!;
}

/** Les titres du chapitre : [verset de départ, titre]. */
export function useTitres(book: number, chapter: number): Array<[number, string]> {
  const [livre, setLivre] = useState<Livre | null>(() => cache.get(book) ?? null);
  useEffect(() => {
    let vivant = true;
    setLivre(cache.get(book) ?? null);
    if (book > 0) charger(book).then(l => { if (vivant) setLivre(l); });
    return () => { vivant = false; };
  }, [book]);
  return livre?.[String(chapter)] ?? [];
}

/** Place chaque titre devant le premier verset présent à partir de son verset de départ. */
export function titresParVerset(titres: Array<[number, string]>, versets: number[]): Map<number, string[]> {
  const m = new Map<number, string[]>();
  if (!titres.length || !versets.length) return m;
  const tri = [...versets].sort((a, b) => a - b);
  for (const [v, t] of titres) {
    const cible = tri.find(x => x >= v);
    if (cible === undefined) continue;
    m.set(cible, [...(m.get(cible) ?? []), t]);
  }
  return m;
}

/** Tous les titres de la Bible [livre, chapitre, verset, titre] : pour les propositions de la recherche. */
let tousP: Promise<Array<[number, number, number, string]>> | null = null;
export function chargerTousTitres() {
  if (!tousP) tousP = fetch('/titres/tous.json').then(r => (r.ok ? r.json() : [])).catch(() => { tousP = null; return []; });
  return tousP;
}
