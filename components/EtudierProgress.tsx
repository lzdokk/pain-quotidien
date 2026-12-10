'use client';
import { useCallback, useEffect, useState } from 'react';
import { getRemote, putRemote } from '@/lib/etude-sync';
import { chapitresEtape, parcoursById, resoudreEtape, type Parcours } from '@/lib/parcours';

/**
 * SUIVI UNIQUE (gardé sur l'appareil, aucune base) :
 *  - actif : le parcours d'étude suivi (affiché en haut de Lire > Parcours)
 *  - lus   : chapitres lus par livre   { "43": [1,2,3] }  (toute la Bible, pour la progression générale)
 *  - pl    : chapitres lus DANS CHAQUE PARCOURS { "abraham": { "1": [12,15] } }
 *            → un parcours démarre toujours à 0 %, même si le chapitre a déjà été lu ailleurs
 *  - done  : étapes cochées à la main  { "premiers-pas": [0,2] }
 */
type Lus = Record<string, number[]>;
type S = { actif: string | null; done: Record<string, number[]>; lus: Lus; pl?: Record<string, Lus>; t?: number };
const KEY = 'pq-suivi', OLD = 'pq-etudier';
const VIDE: S = { actif: null, done: {}, lus: {} };
let cache: S | null = null;
const subs = new Set<() => void>();

/** Ancien suivi (sans `pl`) : seul le parcours en cours garde ce qui avait été lu ; les autres repartent de 0. */
function migrer(raw: any): Record<string, Lus> {
  const pl: Record<string, Lus> = {};
  const id = raw?.actif, p = id ? parcoursById(id) : undefined;
  if (!p || !raw?.lus) return pl;
  const m: Lus = {};
  p.etapes.forEach(label => {
    const r = resoudreEtape(label); if (!r) return;
    const ci = chapitresEtape(label);
    const chs = ci && ci.chapters.length ? ci.chapters : [r.chapter ?? 1];
    const deja = new Set<number>(raw.lus[String(r.book)] ?? []);
    const k = String(r.book);
    m[k] = [...new Set([...(m[k] ?? []), ...chs.filter(c => deja.has(c))])].sort((a, b) => a - b);
  });
  pl[id] = m;
  return pl;
}
/** Chapitres (livre → chapitres) que contient un parcours. */
function chapitresDe(p: Parcours): Map<number, Set<number>> {
  const m = new Map<number, Set<number>>();
  p.etapes.forEach(label => {
    const r = resoudreEtape(label); if (!r) return;
    const ci = chapitresEtape(label);
    const chs = ci && ci.chapters.length ? ci.chapters : [r.chapter ?? 1];
    const set = m.get(r.book) ?? new Set<number>();
    chs.forEach(c => set.add(c)); m.set(r.book, set);
  });
  return m;
}

function load(): S {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    const old = JSON.parse(localStorage.getItem(OLD) ?? '{}');
    cache = { actif: raw?.actif ?? null, done: raw?.done ?? old, lus: raw?.lus ?? {}, pl: raw?.pl ?? migrer(raw), t: raw?.t ?? 0 };
  } catch { cache = { ...VIDE }; }
  return cache!;
}
let pushTimer: ReturnType<typeof setTimeout> | null = null;
const persist = (n: S) => { try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} };
const vide = (n: S) => !n.actif && !Object.values(n.done).some(a => a.length) && !Object.values(n.lus).some(a => a.length) && !Object.keys(n.pl ?? {}).length;

function save(n: S) {
  cache = { ...n, t: Date.now() };
  persist(cache);
  subs.forEach(f => f());
  // envoi groupé vers le compte (synchro entre appareils)
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { if (cache) putRemote('suivi', JSON.stringify(cache)); }, 700);
}

let lastSync = 0;
/** Récupère le suivi du compte : le plus récent gagne (appareil ou serveur). */
export async function syncSuivi(force = false) {
  if (!force && Date.now() - lastSync < 15000) return;
  lastSync = Date.now();
  const r = await getRemote('suivi');
  const cur = load();
  if (r) {
    try {
      const rs = JSON.parse(r.body) as S;
      const rt = rs.t ?? r.t;
      if (rt > (cur.t ?? 0)) {
        cache = { actif: rs.actif ?? null, done: rs.done ?? {}, lus: rs.lus ?? {}, pl: rs.pl ?? migrer(rs), t: rt };
        persist(cache);
        subs.forEach(f => f());
        return;
      }
      if ((cur.t ?? 0) > rt) putRemote('suivi', JSON.stringify(cur));
    } catch {}
  } else if (!vide(cur)) {
    putRemote('suivi', JSON.stringify({ ...cur, t: cur.t || Date.now() }));
  }
}

/** Ce chapitre fait-il partie du parcours ? */
export function dansParcours(id: string | null | undefined, book: number, ch: number) {
  const p = id ? parcoursById(id) : undefined;
  return !!p && !!chapitresDe(p).get(book)?.has(ch);
}

export type EtapeEtat = {
  i: number; label: string; book: number; chapters: number[];
  lus: number; complete: boolean; prochain: number;
};

/** État des étapes d'un parcours d'étude d'après les chapitres lus et les cases cochées. */
export function etatParcours(p: Parcours, s: S): { etapes: EtapeEtat[]; courant: number; faites: number } {
  const etapes: EtapeEtat[] = [];
  p.etapes.forEach((label, i) => {
    const r = resoudreEtape(label);
    if (!r) return;
    const ci = chapitresEtape(label);
    const chapters = ci && ci.chapters.length ? ci.chapters : [r.chapter ?? 1];
    const lusLivre = new Set(s.pl?.[p.id]?.[String(r.book)] ?? []);
    const lus = chapters.filter(c => lusLivre.has(c)).length;
    const manuel = (s.done[p.id] ?? []).includes(i);
    const complete = manuel || lus === chapters.length;
    const prochain = chapters.find(c => !lusLivre.has(c)) ?? chapters[0];
    etapes.push({ i, label, book: r.book, chapters, lus, complete, prochain });
  });
  const courant = etapes.findIndex(e => !e.complete);
  return { etapes, courant, faites: etapes.filter(e => e.complete).length };
}

export function useSuivi() {
  const [s, setS] = useState<S>(VIDE);
  useEffect(() => {
    const f = () => setS(load());
    f();
    subs.add(f);
    syncSuivi();
    const vis = () => { if (document.visibilityState === 'visible') syncSuivi(); };
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('focus', vis);
    const st = (e: StorageEvent) => { if (e.key === KEY) { cache = null; f(); } };
    window.addEventListener('storage', st);
    return () => { subs.delete(f); window.removeEventListener('storage', st); document.removeEventListener('visibilitychange', vis); window.removeEventListener('focus', vis); };
  }, []);

  const setActif = useCallback((id: string | null) => save({ ...load(), actif: id }), []);
  /**
   * Marque un chapitre lu. Il compte aussi pour le parcours en cours s'il en fait partie
   * (sauf `horsParcours` : cocher d'anciennes lectures dans la progression de la Bible).
   */
  const lire = useCallback((book: number, ch: number, lu = true, horsParcours = false) => {
    const cur = load(); const k = String(book);
    const set = new Set(cur.lus[k] ?? []);
    lu ? set.add(ch) : set.delete(ch);
    let pl = cur.pl ?? {};
    const p = !horsParcours && cur.actif ? parcoursById(cur.actif) : undefined;
    if (p && chapitresDe(p).get(book)?.has(ch)) {
      const mp = { ...(pl[p.id] ?? {}) };
      const s2 = new Set(mp[k] ?? []);
      lu ? s2.add(ch) : s2.delete(ch);
      mp[k] = [...s2].sort((a, b) => a - b);
      pl = { ...pl, [p.id]: mp };
    }
    save({ ...cur, lus: { ...cur.lus, [k]: [...set].sort((a, b) => a - b) }, pl });
  }, []);
  /** Lu dans CE parcours (bouton « J'ai lu » de la carte du parcours). */
  const lireParcours = useCallback((id: string, book: number, ch: number) => {
    const cur = load(); const k = String(book);
    const mp = { ...(cur.pl?.[id] ?? {}) };
    mp[k] = [...new Set([...(mp[k] ?? []), ch])].sort((a, b) => a - b);
    const glob = [...new Set([...(cur.lus[k] ?? []), ch])].sort((a, b) => a - b);
    save({ ...cur, lus: { ...cur.lus, [k]: glob }, pl: { ...(cur.pl ?? {}), [id]: mp } });
  }, []);
  const toggleEtape = useCallback((id: string, i: number) => {
    const cur = load(); const p = parcoursById(id);
    const set = new Set(cur.done[id] ?? []);
    const e = p ? etatParcours(p, cur).etapes.find(x => x.i === i) : undefined;
    if (e?.complete) {
      // décocher : on retire aussi les chapitres lus de cette étape (dans ce parcours seulement)
      set.delete(i);
      const k = String(e.book);
      const mp = { ...(cur.pl?.[id] ?? {}) };
      const lus = new Set(mp[k] ?? []);
      e.chapters.forEach(c => lus.delete(c));
      mp[k] = [...lus].sort((a, b) => a - b);
      save({ ...cur, done: { ...cur.done, [id]: [...set] }, pl: { ...(cur.pl ?? {}), [id]: mp } });
    } else {
      set.add(i);
      save({ ...cur, done: { ...cur.done, [id]: [...set].sort((a, b) => a - b) } });
    }
  }, []);
  /** Remet à zéro les étapes d'un parcours à partir de l'étape `from` (0 = tout le parcours). */
  const reprendre = useCallback((id: string, from = 0) => {
    const cur = load(); const p = parcoursById(id);
    if (!p) return;
    const { etapes } = etatParcours(p, cur);
    const aReset = etapes.filter(e => e.i >= from);
    const done = new Set((cur.done[id] ?? []).filter(i => i < from));
    const mp = { ...(cur.pl?.[id] ?? {}) };
    aReset.forEach(e => {
      const k = String(e.book);
      const set = new Set(mp[k] ?? []);
      e.chapters.forEach(c => set.delete(c));
      mp[k] = [...set].sort((a, b) => a - b);
    });
    // Les lectures de la Bible (progression générale) ne sont pas touchées.
    save({ ...cur, done: { ...cur.done, [id]: [...done].sort((a, b) => a - b) }, pl: { ...(cur.pl ?? {}), [id]: mp } });
  }, []);
  /** Remet un livre à zéro : plus aucun chapitre lu. */
  const resetLivre = useCallback((book: number) => {
    const cur = load();
    save({ ...cur, lus: { ...cur.lus, [String(book)]: [] } });
  }, []);
  /** Marque tout un livre comme lu (n = nombre de chapitres). */
  const livreLu = useCallback((book: number, n: number) => {
    const cur = load();
    save({ ...cur, lus: { ...cur.lus, [String(book)]: Array.from({ length: n }, (_, i) => i + 1) } });
  }, []);
  const estLu = useCallback((book: number, ch: number) => (s.lus[String(book)] ?? []).includes(ch), [s]);
  return { ...s, setActif, lire, lireParcours, toggleEtape, reprendre, resetLivre, livreLu, estLu };
}
