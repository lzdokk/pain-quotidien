'use client';
import { useEffect, useState } from 'react';
import Glisser from './Glisser';
import { listerMessages, supprimerMessage, rouvrirMessage, type MessageArchive } from '@/lib/message-archive';
import { exporterPdf, exporterWord, type ModeMsg } from '@/lib/message-export';

/** Profil › Mes messages : l'historique de ce que j'ai préparé dans l'onglet « Message ». */
export default function MesMessages({ onCount }: { onCount?: (n: number) => void }) {
  const [l, setL] = useState<MessageArchive[] | null>(null);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [exp, setExp] = useState('');
  const [q, setQ] = useState('');
  const [mode, setMode] = useState<ModeMsg>('precher');

  useEffect(() => { listerMessages().then(x => { setL(x); onCount?.(x.length); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fdate = (t: number) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(t));
  const norm = (s: string) => (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const liste = (l ?? []).filter(a => !q.trim() || norm(`${a.titre} ${a.theme} ${a.passages.join(' ')}`).includes(norm(q.trim())));

  const exporter = async (a: MessageArchive, k: 'pdf' | 'word') => {
    const m = a.etat?.res?.message; if (!m || exp) return;
    setExp(a.id + k);
    const meta = { passages: a.passages.join(' · '), public: a.public, duree: a.duree ?? 15 };
    try { await (k === 'pdf' ? exporterPdf(m, meta, mode) : exporterWord(m, meta, mode)); } catch {}
    setExp('');
  };
  const rouvrir = (a: MessageArchive) => {
    let cur: any = null;
    try { cur = JSON.parse(localStorage.getItem('pq-atelier') || 'null'); } catch {}
    const brouillon = cur && !cur.res?.message && (cur.theme || cur.refs?.length);
    if (brouillon && !confirm('Ton message en cours (pas encore rédigé) sera remplacé. Continuer ?')) return;
    rouvrirMessage(a);
  };
  const supprimer = (a: MessageArchive, demander = true) => {
    if (demander && !confirm(`Supprimer « ${a.titre} » de mes messages ?`)) return;
    supprimerMessage(a.id);
    setL(x => { const y = (x ?? []).filter(z => z.id !== a.id); onCount?.(y.length); return y; });
  };

  if (!l) return <p className="empty">Chargement…</p>;
  if (!l.length) return (
    <>
      <p className="empty">Aucun message pour l’instant. Prépare ton premier message ou ton premier partage dans Lire › Message.</p>
      <a className="btn sm" href="/lire?tab=atelier">Préparer un message ›</a>
    </>
  );
  return (
    <>
      {l.length > 4 && <input className="field" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Chercher un titre, un thème, un passage…" />}
      <div className="mm-liste">
        {liste.map(a => {
          const m = a.etat?.res?.message;
          const open = ouvert === a.id;
          return (
            <Glisser key={a.id} className="gl-carte" quoi="Message supprimé" onSupprimer={() => supprimer(a, false)}>
            <div className={`mm${open ? ' open' : ''}`}>
              <button className="mm-h" onClick={() => setOuvert(open ? null : a.id)} aria-expanded={open}>
                <span className="mm-t"><b>{a.titre}</b>
                  <small>{[fdate(a.t), a.public, a.duree ? `${a.duree} min` : ''].filter(Boolean).join(' · ')}</small></span>
                <span className="volet-chev">{open ? '▾' : '▸'}</span>
              </button>
              {open && (
                <div className="mm-b">
                  {m?.theme && <p className="mm-th">{m.theme}</p>}
                  {!!a.passages.length && <p className="mm-p">{a.passages.join(' · ')}</p>}
                  {m?.points?.length > 0 && (
                    <ol className="mm-pts">{m.points.map((p: any, i: number) => <li key={i}><span>{i + 1}</span>{p.titre}</li>)}</ol>
                  )}
                  <div className="seg at-seg mm-mode" role="radiogroup" aria-label="Version à exporter">
                    <button role="radio" aria-checked={mode === 'precher'} className={mode === 'precher' ? 'on' : ''} onClick={() => setMode('precher')}>Pour le présenter</button>
                    <button role="radio" aria-checked={mode === 'partager'} className={mode === 'partager' ? 'on' : ''} onClick={() => setMode('partager')}>Pour partager</button>
                  </div>
                  <div className="mm-act">
                    <button className="btn primary sm" onClick={() => rouvrir(a)}>Ouvrir ›</button>
                    <button className="at-exp" disabled={!!exp} onClick={() => exporter(a, 'pdf')}><span className="at-exp-ic at-exp-pdf">PDF</span>{exp === a.id + 'pdf' ? '…' : 'PDF'}</button>
                    <button className="at-exp" disabled={!!exp} onClick={() => exporter(a, 'word')}><span className="at-exp-ic at-exp-doc">W</span>{exp === a.id + 'word' ? '…' : 'Word'}</button>
                  </div>
                  <button className="edel" onClick={() => supprimer(a)}>Supprimer</button>
                </div>
              )}
            </div>
            </Glisser>
          );
        })}
      </div>
      <a className="btn sm" href="/lire?tab=atelier" style={{ marginTop: 12 }}>Aller à Lire › Message ›</a>
    </>
  );
}
