'use client';
import { useEffect, useMemo, useState } from 'react';
import { ouvrirMediterVerset } from './MediterVerset';
import { toutesMesMeditations, chercher, dateFr, type Meditation } from '@/lib/mes-meditations';
import { rich } from '@/lib/rich';
import BookLoader from './BookLoader';
import { composerPriere } from './Mediter';
import { priereFinale } from './PriereComposee';

const joli = (s?: string | null) => rich(String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/&lt;(\/?)(b|strong|i|em)&gt;/gi, (_m, sl, t) => `<${sl}${/^(b|strong)$/i.test(t) ? 'strong' : 'em'}>`));

/** La liste cherchable de mes méditations (page /meditations). */
export default function MesMeditations() {
  const [list, setList] = useState<Meditation[] | null>(null);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<'tout' | 'jour' | 'verset' | 'chapitre'>('tout');
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    try { const p = new URLSearchParams(location.search); if (p.get('q')) setQ(p.get('q')!); if (p.get('id')) setOpen(p.get('id')); } catch {}
    toutesMesMeditations().then(setList).catch(() => setList([]));
  }, []);
  useEffect(() => {
    if (!open || !list) return;
    const t = setTimeout(() => document.querySelector(`[data-med="${CSS.escape(open)}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 150);
    return () => clearTimeout(t);
  }, [list]); // eslint-disable-line react-hooks/exhaustive-deps
  const vus = useMemo(() => list ? chercher(list.filter(m => kind === 'tout' || m.kind === kind), q) : [], [list, q, kind]);

  if (!list) return <BookLoader label="Ouverture de tes méditations" />;
  return (
    <>
      <div className="card pad">
        <input className="field" type="search" value={q} onChange={e => setQ(e.target.value)}
               placeholder="Chercher : repos, Matthieu 11, grâce, décembre…" aria-label="Chercher dans mes méditations" />
        <div className="chips" style={{ marginTop: 12 }}>
          {([['tout', 'Tout'], ['jour', 'Ma méditation du jour'], ['verset', 'Méditer un verset'], ['chapitre', 'Méditer le chapitre']] as const).map(([k, l]) => (
            <button key={k} className="chip" aria-selected={kind === k} onClick={() => setKind(k)}>{l}</button>
          ))}
        </div>
      </div>
      <p className="sub" style={{ marginTop: 16 }}>{vus.length} méditation{vus.length > 1 ? 's' : ''}{q ? ` pour « ${q} »` : ''}</p>
      {list.length === 0 && (
        <div className="card pad"><p className="empty">Pas encore de méditation. Dans le Pain du jour, touche « Ma méditation » : choisis ton verset, écris ou dis ce que tu ressens, et garde-la.</p></div>
      )}
      <div className="mm-list">
        {vus.map(m => {
          const on = open === m.id;
          const d = m.date ? dateFr(m.date) : new Date(m.t).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
          return (
            <article key={m.id} data-med={m.id} className={`card mm-it${on ? ' open' : ''}`}>
              <button className="mm-head" onClick={() => setOpen(on ? null : m.id)} aria-expanded={on}>
                <span className="mm-k">{m.kind === 'jour' ? 'Ma méditation du jour' : m.kind === 'verset' ? 'Méditer un verset' : 'Méditer le chapitre'} · {d}</span>
                <span className="mm-t" dangerouslySetInnerHTML={{ __html: joli(m.titre) }} />
                {m.ref && <span className="mm-ref">{m.ref}</span>}
                {!on && m.note && <span className="mm-ex">{m.note.length > 140 ? m.note.slice(0, 140) + '…' : m.note}</span>}
              </button>
              {on && (
                <div className="mm-body">
                  {m.verset && <blockquote className="mp-quote">« {m.verset} »{m.ref && <cite>{m.ref}</cite>}</blockquote>}
                  {m.jour && <>
                    {m.jour.theme && <p className="mm-meta">Thème du jour : {m.jour.theme}</p>}
                    {m.jour.note && <><h4>Ce que Dieu m’a dit</h4><p className="mm-note">{m.jour.note}</p></>}
                    {m.jour.per && <><h4>Le verset pour moi</h4><p className="mm-note">{m.jour.per}</p></>}
                    {composerPriere(m.jour.r ?? {}, '') && <div className="mp-priere"><span className="kicker">Ma prière</span><p className="mm-note">{priereFinale(composerPriere(m.jour.r ?? {}, m.jour.per ?? ''), m.jour.priereIA)}</p></div>}
                    {m.jour.pra && <><h4>Aujourd’hui</h4><p className="mm-note">{m.jour.pra}</p></>}
                    {m.jour.res && <>
                      <h4>Mon pain du jour</h4>
                      <p dangerouslySetInnerHTML={{ __html: joli(m.jour.res.verset_dit) }} />
                      {m.jour.res.pour_toi.map((p, i) => <p key={i} dangerouslySetInnerHTML={{ __html: joli(p) }} />)}
                      <div className="mp-retenir"><span className="kicker">À retenir</span><p dangerouslySetInnerHTML={{ __html: joli(m.jour.res.a_retenir) }} /></div>
                      <div className="mp-priere"><span className="kicker">Ma prière</span><p dangerouslySetInnerHTML={{ __html: joli(m.jour.res.priere) }} /></div>
                    </>}
                  </>}
                  {m.chap && <>
                    {m.chap.versets?.length > 0 && m.chap.versets.slice(1).map(([n, t]) => <blockquote key={n} className="mp-quote">« {t} »<cite>v. {n}</cite></blockquote>)}
                    {(m.chap.reponses ?? []).map(([q2, a], i) => <div key={i} className="mm-qa"><b>{q2}</b><p className="mm-note">{a}</p></div>)}
                    {m.chap.priere && <div className="mp-priere"><span className="kicker">Ma prière</span><p className="mm-note">{m.chap.priere}</p></div>}
                  </>}
                  <div className="share-grid" style={{ marginTop: 12 }}>
                    {m.kind === 'verset' && m.jour?.book && m.jour.chapter && m.jour.v && (
                      <button className="btn sm primary" onClick={() => ouvrirMediterVerset({ book: m.jour!.book!, chapter: m.jour!.chapter!, verse: m.jour!.v!, bookName: m.ref.replace(/\s+\d+\.\d+$/, ''), text: m.verset ?? '' })}>Reprendre ma méditation</button>
                    )}
                    <a className="btn sm" href={m.href}>{m.kind === 'jour' ? 'Revoir le pain de ce jour ›' : 'Relire le chapitre ›'}</a>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
