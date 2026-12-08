'use client';
import { useEffect, useState } from 'react';
import { ficheChapitre } from '@/lib/fiches-chapitres';
import { aiFetch } from '@/lib/ai-key';

/**
 * LA FICHE D'UN CHAPITRE, partagée par le lecteur (carte en haut du chapitre),
 * les Parcours (étude du chapitre) et « Méditer le chapitre ».
 * Source : la fiche écrite à la main (lib/fiches-chapitres.ts) si elle existe,
 * sinon celle préparée une seule fois puis gardée en base (/api/chapitre).
 *
 * Deux formats en base : v2 (ancienne méthode : 6 questions + 6 étapes) et
 * v3 (le chemin « Comment lire la Bible chaque jour ? » : contexte du chapitre,
 * comprendre, ce que dit le texte, le verset, pour ma prière). On lit les deux.
 */
export type Aide = {
  v: 2 | 3;
  title?: string; dating?: string; resume: string;
  contexte?: string;                                  // ce qui se passe avant, où l'on est dans l'histoire
  blocs: Array<[string, string]>;
  comprendre: Record<string, string>;                 // sujet, dieu
  trouver: Record<string, string>;                    // exemple, ordre, promesse, avertissement, verite, echos
  verset?: { ref: string; pourquoi: string };
  priere: Record<string, string>;                     // repentir, remercier, croire, demander
  jesus: string[];
  parler?: { phrase: string; question: string };
  /** Ancien format : qui parle, à qui. */
  quiParle?: string; aQui?: string;
};

const propre = (o: any): Record<string, string> => {
  const r: Record<string, string> = {};
  for (const [k, v] of Object.entries(o ?? {})) if (typeof v === 'string' && v.trim() && !/^(aucun|néant|-)\.?$/i.test(v.trim())) r[k] = v.trim();
  return r;
};

export const normAide = (j: any): Aide => {
  const blocs = (j.blocs ?? []).map((b: any) => Array.isArray(b) ? b : [b.v, b.idee]) as Array<[string, string]>;
  if (j.v === 3 || j.comprendre) {
    return {
      v: 3, title: j.title, dating: j.dating, resume: j.resume ?? '', contexte: j.contexte, blocs,
      comprendre: propre(j.comprendre), trouver: propre(j.trouver), priere: propre(j.priere),
      verset: j.verset?.ref ? j.verset : undefined, jesus: j.jesus ?? [], parler: j.parler
    };
  }
  // v2 : la 3e question (« Que se passe-t-il ? Quel est le contexte ? ») EST le contexte du chapitre.
  const q: string[] = j.questions ?? [];
  const choisir = String(j.etapes?.[0] ?? '').replace(/^\s*\d+\s*[.)]\s*[^:]{2,24}:\s*/, '');
  const m = choisir.match(/^((?:[123]\s)?[A-Za-zÀ-ÿ]+\.?\s+\d+[.:]\d+(?:-\d+)?)\s*[,:;.—–-]?\s*(.*)$/);
  return {
    v: 2, title: j.title, dating: j.dating, resume: j.resume ?? '', contexte: q[2], blocs,
    comprendre: {}, trouver: {}, priere: {},
    verset: m ? { ref: m[1], pourquoi: m[2] } : undefined,
    jesus: j.jesus ?? [], parler: j.parler, quiParle: q[0], aQui: q[1]
  };
};

/** La fiche d'un chapitre, avec la préparation à la demande (clé IA du lecteur). */
export function useAide(book: number, chapter: number) {
  const fixe = ficheChapitre(book, chapter);
  const [aide, setAide] = useState<Aide | null | undefined>(undefined);
  const [etat, setEtat] = useState<'' | 'prep' | 'cle' | 'err'>('');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let vivant = true;
    setEtat(''); setMsg('');
    if (fixe) { setAide(normAide(fixe)); return; }
    setAide(undefined);
    fetch(`/api/chapitre?b=${book}&c=${chapter}&f=3`).then(r => r.ok ? r.json() : null)
      .then(j => { if (vivant) setAide(j ? normAide(j) : null); }).catch(() => vivant && setAide(null));
    return () => { vivant = false; };
  }, [book, chapter]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Écrit la fiche (ou la remet à jour au nouveau format avec maj = true). */
  const preparer = async (maj = false) => {
    setEtat('prep');
    try {
      const r = await aiFetch('/api/chapitre', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ book, chapter, maj }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j) { setAide(normAide(j)); setEtat(''); window.dispatchEvent(new CustomEvent('pq-chapitre-pret', { detail: { book, chapter } })); return; }
      if (j?.needKey) { setEtat('cle'); setMsg(j.error ?? ''); return; }
      setEtat('err'); setMsg(j?.error ?? 'La préparation a échoué, réessaie.');
    } catch { setEtat('err'); setMsg('La préparation a échoué, réessaie.'); }
  };
  useEffect(() => {
    const on = () => { if (etat === 'cle') preparer(); };
    // Une autre vue vient d'écrire la fiche de ce chapitre : on la reprend.
    const pret = (e: Event) => {
      const d = (e as CustomEvent).detail;
      if (d?.book === book && d?.chapter === chapter && etat !== 'prep')
        fetch(`/api/chapitre?b=${book}&c=${chapter}&t=${Date.now()}`).then(r => r.ok ? r.json() : null).then(j => j && setAide(normAide(j))).catch(() => {});
    };
    window.addEventListener('pq-ai-key', on);
    window.addEventListener('pq-chapitre-pret', pret);
    return () => { window.removeEventListener('pq-ai-key', on); window.removeEventListener('pq-chapitre-pret', pret); };
  }); // eslint-disable-line react-hooks/exhaustive-deps
  return { aide, etat, msg, preparer };
}
