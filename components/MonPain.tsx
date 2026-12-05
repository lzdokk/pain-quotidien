'use client';
import { useEffect, useMemo, useState } from 'react';
import { BOOKS } from '@/lib/refs';
import { aiFetch, openAiSetup } from '@/lib/ai-key';
import { getRemote, putRemote } from '@/lib/etude-sync';
import BookLoader from './BookLoader';

/**
 * MA MÉDITATION DU JOUR (sous le Pain du jour) :
 * 1. je choisis le verset des lectures qui m'a le plus parlé ;
 * 2. j'écris ce que je ressens, ce qu'il me dit pour aujourd'hui (gratuit, sans IA) ;
 * 3. si je veux, « Mon pain du jour » : le pain refait autour de MON verset (1 appel IA).
 * Gardé sur l'appareil et sur le compte (clé « monpain:<date> »), donc l'IA ne tourne qu'une fois.
 */
type Res = { titre: string; verset_dit: string; lien: string; pour_toi: string[]; a_retenir: string; priere: string };
type Etat = { ri: number | null; v: number | null; ch?: number | null; note: string; res?: Res | null; t?: number };
type Lecture = { reference: string; title?: string; book?: number; chapter?: number; verses?: Array<[number, string, number?]> };

const vide: Etat = { ri: null, v: null, note: '' };

export default function MonPain({ date, readings }: { date: string; readings: Lecture[] }) {
  const key = `monpain:${date}`;
  const [e, setE] = useState<Etat>(vide);
  const [ri, setRi] = useState(0);
  const [etat, setEtat] = useState<'' | 'prep' | 'cle' | 'err'>('');
  const [msg, setMsg] = useState('');
  const [saved, setSaved] = useState(false);

  // Reprise : appareil d'abord, puis compte s'il est plus récent.
  useEffect(() => {
    let loc: Etat | null = null;
    try { loc = JSON.parse(localStorage.getItem('pq-' + key) || 'null'); } catch {}
    if (loc) { setE(loc); if (loc.ri !== null) setRi(loc.ri); }
    getRemote(key).then(r => {
      if (!r) return;
      try {
        const rem = JSON.parse(r.body) as Etat;
        if (!loc || (rem.t ?? 0) > (loc.t ?? 0)) { setE(rem); if (rem.ri !== null) setRi(rem.ri); localStorage.setItem('pq-' + key, r.body); }
      } catch {}
    });
  }, [key]);

  const garder = (n: Etat, sync = true) => {
    const x = { ...n, t: Date.now() };
    setE(x);
    try { localStorage.setItem('pq-' + key, JSON.stringify(x)); } catch {}
    if (sync) putRemote(key, JSON.stringify(x));
  };

  const lectures = useMemo(() => (readings ?? []).filter(r => r.verses?.length), [readings]);
  const nom = (r: Lecture) => (r.book && BOOKS[r.book - 1] ? BOOKS[r.book - 1][1] : r.reference.replace(/\s+\d.*$/, ''));
  const lec = lectures[ri];
  const choisie = e.ri !== null ? lectures[e.ri] : undefined;
  const vChoisi = choisie?.verses?.find(([n, , ch]) => n === e.v && (ch ?? null) === (e.ch ?? null));
  const refChoisie = choisie && vChoisi ? `${nom(choisie)} ${vChoisi[2] ?? choisie.chapter}.${vChoisi[0]}` : '';

  const choisir = (n: number, ch?: number) => { garder({ ...e, ri, v: n, ch: ch ?? null, res: e.res && e.ri === ri && e.v === n ? e.res : null }, false); setSaved(false); };

  const lancer = async () => {
    if (!vChoisi) return;
    setEtat('prep'); setMsg('');
    try {
      const r = await aiFetch('/api/pain-perso', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ date, ref: refChoisie, verse: vChoisi[1], note: e.note })
      });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.titre) { garder({ ...e, res: j }); setEtat(''); return; }
      if (j?.needKey) { setEtat('cle'); setMsg(j.error ?? ''); return; }
      setEtat('err'); setMsg(j?.error ?? 'La préparation a échoué, réessaie dans un instant.');
    } catch { setEtat('err'); setMsg('La préparation a échoué, réessaie dans un instant.'); }
  };

  if (!lectures.length) return null;

  return (
    <section className="card pad monpain" aria-labelledby="monpain-t">
      <span className="kicker">Ma méditation du jour</span>
      <h3 id="monpain-t" style={{ marginTop: 6 }}>Quel verset t’a le plus parlé ?</h3>

      <div className="mp-tabs" role="tablist">
        {lectures.map((r, i) => (
          <button key={i} role="tab" aria-selected={ri === i} className={`chip${ri === i ? ' on' : ''}`} onClick={() => setRi(i)}>
            {nom(r)} {r.chapter}
          </button>
        ))}
      </div>
      <div className="mp-grid">
        {lec?.verses?.map(([n, , ch]) => {
          const on = e.ri === ri && e.v === n && (e.ch ?? null) === (ch ?? null);
          return (
            <button key={`${ch ?? ''}-${n}`} className={`mp-v${on ? ' on' : ''}`} onClick={() => choisir(n, ch)}
                    aria-pressed={on} title={`${nom(lec)} ${ch ?? lec.chapter}.${n}`}>{ch ? `${ch}.${n}` : n}</button>
          );
        })}
      </div>

      {vChoisi && (
        <blockquote className="mp-quote">
          « {vChoisi[1]} »
          <cite>{refChoisie}</cite>
        </blockquote>
      )}

      <label className="mp-l" htmlFor="mp-note">Ce que je ressens, ce que ce verset me dit pour aujourd’hui</label>
      <textarea id="mp-note" className="field" rows={4} value={e.note}
                placeholder="Écris simplement, comme dans un carnet : ce qui te touche, ce qui te bouscule, ce que tu veux vivre aujourd’hui…"
                onChange={ev => { setE({ ...e, note: ev.target.value }); setSaved(false); }}
                onBlur={() => garder(e)} />

      <div className="share-grid" style={{ marginTop: 12 }}>
        <button className="btn" disabled={!vChoisi && !e.note.trim()} onClick={() => { garder(e); setSaved(true); }}>
          {saved ? '✓ Méditation gardée' : 'Garder ma méditation'}
        </button>
        <button className="btn primary" disabled={!vChoisi || etat === 'prep'} onClick={lancer}>
          {e.res ? '✦ Refaire mon pain du jour' : '✦ Mon pain du jour avec ce verset'}
        </button>
      </div>
      {!vChoisi && <p className="ix-meta" style={{ marginTop: 8 }}>Touche un numéro de verset pour le choisir.</p>}

      {etat === 'prep' && <BookLoader label="Préparation de ton pain du jour" />}
      {etat === 'cle' && (
        <div className="mp-msg">
          <p>{msg || 'Ajoute ta clé Gemini gratuite pour préparer ton pain du jour.'}</p>
          <button className="btn sm primary" onClick={openAiSetup}>Configurer mon assistant IA</button>
        </div>
      )}
      {etat === 'err' && <div className="mp-msg"><p>{msg}</p><button className="btn sm" onClick={lancer}>Réessayer</button></div>}

      {e.res && etat !== 'prep' && (
        <div className="mp-res">
          <span className="kicker">Mon pain du jour · {refChoisie}</span>
          <h3>{e.res.titre}</h3>
          <h4>Ce que dit ce verset</h4>
          <p>{e.res.verset_dit}</p>
          <h4>Le lien avec le pain du jour</h4>
          <p>{e.res.lien}</p>
          <h4>Pour toi, aujourd’hui</h4>
          {e.res.pour_toi.map((p, i) => <p key={i}>{p}</p>)}
          <div className="mp-retenir"><span className="kicker">À retenir</span><p>{e.res.a_retenir}</p></div>
          <div className="mp-priere"><span className="kicker">Ma prière</span><p>{e.res.priere}</p></div>
        </div>
      )}
    </section>
  );
}
