'use client';
import { putRemote, listRemote, delRemote } from './etude-sync';

/**
 * HISTORIQUE DE MES MESSAGES (onglet « Message »).
 * Chaque message rédigé est gardé ici, avec tout son état (thème, passages, notes,
 * public, durée, message), pour le relire, l'exporter ou le rouvrir depuis le profil.
 * Appareil (« pq-messages ») + compte (« ~etude:msg:<id> »).
 */
export type MessageArchive = {
  id: string; t: number; titre: string; theme: string; passages: string[];
  public?: string; duree?: number; etat: any;
};
const K = 'pq-messages';
const MAX = 60;

export const nouvelId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function lireLocal(): Record<string, MessageArchive> {
  try { return JSON.parse(localStorage.getItem(K) || '{}') ?? {}; } catch { return {}; }
}
function ecrireLocal(m: Record<string, MessageArchive>) {
  const garder = Object.values(m).sort((a, b) => b.t - a.t).slice(0, MAX);
  try { localStorage.setItem(K, JSON.stringify(Object.fromEntries(garder.map(x => [x.id, x])))); } catch {}
}

/** Range (ou met à jour) un message rédigé. L'état doit avoir un id. */
export function archiverMessage(etat: any) {
  const m = etat?.res?.message; if (!m || !etat?.id) return;
  const a: MessageArchive = {
    id: etat.id, t: Date.now(), titre: m.titre, theme: etat.theme || m.theme,
    passages: (etat.refs ?? []).map((r: any) => r.label), public: etat.public, duree: etat.duree, etat
  };
  const l = lireLocal(); l[a.id] = a; ecrireLocal(l);
  putRemote(`msg:${a.id}`, JSON.stringify(a));
}

/** Tous mes messages, du plus récent au plus ancien (appareil + compte). */
export async function listerMessages(): Promise<MessageArchive[]> {
  const l = lireLocal();
  for (const r of await listRemote('msg:')) {
    try { const a = JSON.parse(r.body) as MessageArchive; if (a?.id && (!l[a.id] || a.t > l[a.id].t)) l[a.id] = a; } catch {}
  }
  ecrireLocal(l);
  return Object.values(l).sort((a, b) => b.t - a.t);
}

export function supprimerMessage(id: string) {
  const l = lireLocal(); delete l[id]; ecrireLocal(l);
  delRemote(`msg:${id}`);
}

/** Rouvre un message dans l'onglet « Message » de la Bible. */
export function rouvrirMessage(a: MessageArchive) {
  const etat = { ...a.etat, id: a.id, t: Date.now() };
  try { localStorage.setItem('pq-atelier', JSON.stringify(etat)); } catch {}
  putRemote('atelier', JSON.stringify(etat));
  location.href = '/lire?tab=atelier';
}
