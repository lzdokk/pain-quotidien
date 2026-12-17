'use client';
import { useEffect, useState } from 'react';
import { aiFetch, openAiSetup } from '@/lib/ai-key';
import { rich } from '@/lib/rich';

type F = { title: string; key_verse: number; explication: string[]; image?: string; retenir: string; priere: string[] };

/** Explication courte d'une portion (rédigée une fois à la première lecture, puis gardée pour tous). */
export default function SagesseFiche({ b, i, initial, refBase, verses }: {
  b: number; i: number; initial: F | null; refBase: string; verses: [number, string][];
}) {
  const [f, setF] = useState<F | null>(initial);
  const [etat, setEtat] = useState<'' | 'prep' | 'cle' | 'err'>('');
  const preparer = async () => {
    setEtat('prep');
    try {
      const r = await aiFetch('/api/sagesse', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ b, i }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.explication) { setF(j); setEtat(''); } else setEtat(j?.needKey ? 'cle' : 'err');
    } catch { setEtat('err'); }
  };
  useEffect(() => { setF(initial); if (!initial) preparer(); }, [b, i]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!f) return (
    <div className="card pad pq">
      <span className="kicker">3 · Comprendre</span>
      {etat === 'cle'
        ? <p className="ix-meta">Pour l’explication de ce passage, ajoute ta clé Gemini gratuite. <button className="linkbtn" onClick={openAiSetup}>Configurer</button></p>
        : etat === 'err'
          ? <p className="ix-meta">L’explication n’a pas pu se préparer. <button className="linkbtn" onClick={preparer}>Réessayer</button></p>
          : <p className="ix-meta">Préparation d’une courte explication… (la première fois, quelques secondes)</p>}
    </div>
  );
  const key = verses.find(([n]) => n === f.key_verse);
  return (
    <>
      <div className="card pad pq">
        <span className="kicker">3 · Comprendre</span>
        <h3 className="sg-titre">{f.title}</h3>
        {key && <div className="keyv" style={{ marginTop: 6 }}><p>{key[1]}<br /><span className="ref-inline">{refBase}.{key[0]}</span></p></div>}
        {f.explication.map((p, k) => <p key={k} className={k === 0 ? 'lead' : ''} dangerouslySetInnerHTML={{ __html: rich(p) }} />)}
        {f.image && <p className="at-msg-img" dangerouslySetInnerHTML={{ __html: rich(f.image) }} />}
        {f.retenir && <div className="pv-retenir"><span>À garder aujourd&rsquo;hui</span><b dangerouslySetInnerHTML={{ __html: rich(f.retenir) }} /></div>}
      </div>
      <div className="prayer pv-prayer">
        <span className="kicker">4 · Prier</span>
        {f.priere.map((l, k) => <p key={k} dangerouslySetInnerHTML={{ __html: rich(l) }} />)}
      </div>
    </>
  );
}
