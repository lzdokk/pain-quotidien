'use client';
import { listRemote } from '@/lib/etude-sync';
import { entrees, synchroniser, etiquetteVersets, type EntreeSuivi } from '@/lib/suivi-carnet';
import { BOOKS } from '@/lib/refs';

/**
 * MES MÉDITATIONS : tout ce que le lecteur a écrit, réuni et cherchable.
 * - « Ma méditation du jour » (Pain du jour, clé monpain:<date>) : verset, ce que je ressens,
 *   mon pain du jour s'il a été préparé ;
 * - « Méditer le chapitre » (carnet de suivi) : versets, réponses du chemin, ma prière.
 * Lu sur l'appareil, complété par le compte (synchronisé).
 */
export type MonPainRes = { titre: string; verset_dit: string; lien: string; pour_toi: string[]; a_retenir: string; priere: string };
export type MonPainEtat = {
  ri: number | null; v: number | null; ch?: number | null; note: string; res?: MonPainRes | null; t?: number;
  /** Ajoutés à l'enregistrement (déc. 2026) pour retrouver la méditation partout. */
  ref?: string; vt?: string; theme?: string; book?: number; chapter?: number;
  /** Chemin de méditation du verset : le verset pour moi, proclamé, pour ma prière, aujourd'hui. */
  per?: string; confesse?: boolean; r?: Record<string, string>; pra?: string;
  /** Ma prière mise au propre (IA), avec le brouillon dont elle vient. */
  priereIA?: { pour: string; texte: string } | null;
};

export type Meditation = {
  id: string; kind: 'jour' | 'chapitre' | 'verset'; t: number; date?: string;
  ref: string; titre: string; verset?: string; note?: string;
  jour?: MonPainEtat; chap?: EntreeSuivi;
  href: string; texte: string;                // texte complet, pour la recherche
};

const sans = (s: string) => String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/\*+/g, '');
export const norm = (s: string) => sans(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'");
const jourFr = (d: string) => { try { return new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } catch { return d; } };
export const dateFr = jourFr;

function deJour(date: string, e: MonPainEtat): Meditation | null {
  if (!e || (!e.note?.trim() && !e.per?.trim() && !e.res && e.v == null)) return null;
  const r = e.res;
  const titre = r?.titre ? sans(r.titre) : e.theme || 'Ma méditation du jour';
  const texte = [jourFr(date), date, e.ref, e.vt, e.theme, e.note, e.per, ...Object.values(e.r ?? {}), e.pra, e.priereIA?.texte, r?.titre, r?.verset_dit, r?.lien, ...(r?.pour_toi ?? []), r?.a_retenir, r?.priere].filter(Boolean).join(' \n ');
  return { id: `jour:${date}`, kind: 'jour', t: e.t ?? Date.parse(date), date, ref: e.ref ?? '', titre, verset: e.vt, note: e.note, jour: e, href: `/jour/${date}`, texte };
}

function deChapitre(c: EntreeSuivi): Meditation {
  const ref = c.versets?.length ? `${c.ref}.${etiquetteVersets(c.versets)}` : c.ref;
  const rep = (c.reponses ?? []).map(([q, a]) => `${q} ${a}`);
  const anciens = [...(c.questions ?? []), ...Object.values(c.etapes ?? {}).filter(x => typeof x === 'string')];
  const texte = [jourFr(new Date(c.t).toISOString().slice(0, 10)), c.ref, ref, c.parcours?.label, ...(c.versets ?? []).map(v => v[1]), ...rep, ...anciens, c.priere].filter(Boolean).join(' \n ');
  const bookName = BOOKS[c.book - 1]?.[1] ?? c.ref;
  return {
    id: `chap:${c.id}`, kind: 'chapitre', t: c.t, ref, titre: `Méditer ${c.ref}`,
    verset: c.versets?.[0]?.[1], note: c.priere || rep[0], chap: c,
    href: `/lire?ref=${encodeURIComponent(`${bookName} ${c.chapter}`)}`, texte
  };
}

/** « Méditer ce verset » (bulle d'un verset, clé medv:<livre>-<chapitre>-<verset>). */
function deVerset(k: string, e: MonPainEtat): Meditation | null {
  if (!e || (!e.note?.trim() && !e.per?.trim() && !e.pra?.trim() && !Object.values(e.r ?? {}).some(x => x?.trim()))) return null;
  const t = e.t ?? Date.now();
  const texte = [jourFr(new Date(t).toISOString().slice(0, 10)), e.ref, e.vt, e.note, e.per, ...Object.values(e.r ?? {}), e.pra, e.priereIA?.texte].filter(Boolean).join(' \n ');
  const livre = (e.ref ?? '').replace(/\s+\d+\.\d+$/, '');
  return {
    id: `verset:${k}`, kind: 'verset', t, ref: e.ref ?? '', titre: `Méditer ${e.ref ?? 'un verset'}`, verset: e.vt, note: e.note || e.per, jour: e,
    href: `/lire?ref=${encodeURIComponent(`${livre} ${e.chapter ?? ''}`.trim())}`, texte
  };
}

/** Toutes mes méditations, de la plus récente à la plus ancienne. */
export async function toutesMesMeditations(): Promise<Meditation[]> {
  const jours = new Map<string, MonPainEtat>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) ?? '';
      const m = k.match(/^pq-monpain:(\d{4}-\d{2}-\d{2})$/);
      if (m) { try { jours.set(m[1], JSON.parse(localStorage.getItem(k) || 'null')); } catch {} }
    }
  } catch {}
  const versets = new Map<string, MonPainEtat>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) ?? '';
      const m = k.match(/^pq-medv:(\d+-\d+-\d+)$/);
      if (m) { try { versets.set(m[1], JSON.parse(localStorage.getItem(k) || 'null')); } catch {} }
    }
  } catch {}
  const [dist, distV] = await Promise.all([listRemote('monpain:'), listRemote('medv:').catch(() => []), synchroniser().catch(() => {})]);
  for (const r of distV ?? []) {
    const k = r.key.replace(/^medv:/, '');
    try {
      const e = JSON.parse(r.body) as MonPainEtat;
      const loc = versets.get(k);
      if (!loc || (e.t ?? 0) > (loc.t ?? 0)) versets.set(k, e);
    } catch {}
  }
  for (const r of dist) {
    const d = r.key.replace(/^monpain:/, '');
    try {
      const e = JSON.parse(r.body) as MonPainEtat;
      const loc = jours.get(d);
      if (!loc || (e.t ?? 0) > (loc.t ?? 0)) jours.set(d, e);
    } catch {}
  }
  const out: Meditation[] = [];
  for (const [d, e] of jours) { const m = deJour(d, e); if (m) out.push(m); }
  for (const [k, e] of versets) { const m = deVerset(k, e); if (m) out.push(m); }
  for (const c of entrees()) out.push(deChapitre(c));
  return out.sort((a, b) => b.t - a.t);
}

/** Recherche par mots, verset, thème ou date ; tous les mots doivent être présents. */
export function chercher(list: Meditation[], q: string): Meditation[] {
  const mots = norm(q).split(/\s+/).filter(m => m.length > 1);
  if (!mots.length) return list;
  return list.filter(m => { const t = norm(m.texte); return mots.every(w => t.includes(w)); });
}

/** Supprime une méditation, sur l'appareil et sur le compte (et sa marque dans la Bible). */
export async function supprimerMeditation(m: Meditation) {
  const [{ delRemote }, { oublierMedite }, { supprimer }] = await Promise.all([
    import('@/lib/etude-sync'), import('@/lib/med-index'), import('@/lib/suivi-carnet')
  ]);
  if (m.kind === 'chapitre' && m.chap) {
    supprimer(m.chap.id);
    oublierMedite(m.chap.book, m.chap.chapter, (m.chap.versets ?? []).map(v => v[0]), m.id);
    return;
  }
  if (m.kind === 'verset') {
    const k = m.id.replace(/^verset:/, '');
    try { localStorage.removeItem('pq-medv:' + k); } catch {}
    delRemote('medv:' + k);
    const [b, c, v] = k.split('-').map(Number);
    if (b && c && v) oublierMedite(b, c, [v], m.id);
    return;
  }
  if (m.kind === 'jour' && m.date) {
    try { localStorage.removeItem('pq-monpain:' + m.date); } catch {}
    delRemote('monpain:' + m.date);
    const e = m.jour;
    if (e?.book && (e.ch ?? e.chapter) && e.v) oublierMedite(e.book, (e.ch ?? e.chapter)!, [e.v], m.id);
  }
}

/** Enregistre les réponses et la prière retouchées d'une méditation de chapitre. */
export async function modifierChapitre(c: EntreeSuivi, reponses: Array<[string, string]>, priere: string) {
  const { ajouter } = await import('@/lib/suivi-carnet');
  ajouter({ ...c, reponses, priere });
}
