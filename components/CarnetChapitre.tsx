'use client';
import { useEffect, useRef, useState } from 'react';
import { getRemote, putRemote } from '@/lib/etude-sync';

/**
 * Carnet de méditation d'un chapitre, sur le chemin « Comment lire la Bible chaque jour ? » :
 * ce que le chapitre m'apprend sur Dieu, ce que le texte me dit, le verset qui me frappe,
 * ma prière, aujourd'hui + notes libres. Privé, gardé sur l'appareil et synchronisé.
 * Anciens formats repris : v2 (six étapes) réparti dans les nouvelles zones, texte simple → notes libres.
 */
const CHAMPS = [
  ['dieu', 'Ce que ce chapitre m’apprend sur Dieu', ''],
  ['texte', 'Ce que le texte me dit', 'un exemple, un ordre, une promesse, un avertissement, une vérité'],
  ['verset', 'Le verset qui me frappe', 'et je le redis pour moi, à la première personne'],
  ['priere', 'Ma prière', 'me repentir, remercier, croire et obéir, demander'],
  ['vivre', 'Aujourd’hui', 'ce que je vais vivre, à qui je vais le redire']
] as const;
type Carnet = Record<(typeof CHAMPS)[number][0] | 'libre', string>;
const VIDE: Carnet = { dieu: '', texte: '', verset: '', priere: '', vivre: '', libre: '' };

function lire(raw: string): Carnet {
  if (!raw) return { ...VIDE };
  try {
    const j = JSON.parse(raw);
    if (j && j.v === 3) return { ...VIDE, ...j };
    if (j && j.v === 2) {
      const join = (...x: string[]) => x.map(t => (t ?? '').trim()).filter(Boolean).join('\n');
      return {
        ...VIDE,
        verset: join(j.choisir, j.paraphraser, j.personnaliser),
        priere: join(j.confesser, j.examiner),
        vivre: join(j.pratiquer),
        libre: j.libre ?? ''
      };
    }
  } catch {}
  return { ...VIDE, libre: raw };
}
const ecrire = (c: Carnet) => JSON.stringify({ v: 3, ...c });
const vide = (c: Carnet) => Object.values(c).every(x => !x);

export default function CarnetChapitre({ cle }: { cle: string; placeholder?: string }) {
  const k = `pq-carnet-${cle}`, kt = `pq-carnet-t-${cle}`;
  const [v, setV] = useState<Carnet>({ ...VIDE });
  const [ok, setOk] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    let alive = true;
    try { setV(lire(localStorage.getItem(k) ?? '')); } catch {}
    (async () => {
      const r = await getRemote('carnet:' + cle);
      if (!alive || !r) return;
      let local = 0, cur = '';
      try { local = +(localStorage.getItem(kt) ?? 0); cur = localStorage.getItem(k) ?? ''; } catch {}
      if (r.t > local && r.body !== cur) {
        setV(lire(r.body));
        try { localStorage.setItem(k, r.body); localStorage.setItem(kt, String(r.t)); } catch {}
      } else if (local > r.t && cur) putRemote('carnet:' + cle, cur);
    })();
    return () => { alive = false; };
  }, [k, kt, cle]);
  const change = (champ: keyof Carnet, val: string) => {
    const n = { ...v, [champ]: val };
    setV(n); setOk(false);
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => {
      const body = vide(n) ? '' : ecrire(n);
      try { localStorage.setItem(k, body); localStorage.setItem(kt, String(Date.now())); setOk(true); } catch {}
      putRemote('carnet:' + cle, body);
    }, 600);
  };
  return (
    <>
      {CHAMPS.map(([champ, titre, desc], i) => (
        <label key={champ} className="pe-champ">
          <span><b>{i + 1}. {titre}</b>{desc ? ` ${desc}` : ''}</span>
          <textarea className="pe-note" rows={2} value={v[champ]} onChange={e => change(champ, e.target.value)} />
        </label>
      ))}
      <label className="pe-champ">
        <span><b>Notes libres</b> à qui j&rsquo;en parle, ce que je veux retenir</span>
        <textarea className="pe-note" rows={2} value={v.libre} onChange={e => change('libre', e.target.value)} />
      </label>
      <div className="pe-saved">{ok ? 'Enregistré (synchronisé avec ton compte)' : 'Privé : synchronisé avec ton compte'}</div>
    </>
  );
}
