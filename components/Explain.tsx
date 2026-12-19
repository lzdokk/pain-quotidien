'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { aiFetch } from '@/lib/ai-key';
import NeedKey from './NeedKey';
import R from '@/components/R';
import { rich } from '@/lib/rich';
import { meditationText, plainText } from '@/lib/meditation-text';
import { SITE_URL } from '@/lib/site';
import dynamic from 'next/dynamic';
import RefApercu from './RefApercu';
import Pli from './Pli';
import { brut } from '@/lib/brut';
const VerseImage = dynamic(() => import('./VerseImage'), { ssr: false });

type P = {
  book: number; chapter: number; verse?: number; bookName: string; text: string;
  onClose: () => void; onGoto: (ref: string) => void;
  /** inline = volet affiché sous le verset (au lieu d'une fenêtre centrée) */
  inline?: boolean;
};

const stripTags = (s: string) => (s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

export default function Explain({ book, chapter, verse, bookName, text, onClose, onGoto, inline }: P) {
  const [data, setData] = useState<any>(undefined);
  const [q, setQ] = useState('');
  // La discussion avec l'assistant : chaque question garde le fil des précédentes.
  const [fil, setFil] = useState<Array<{ q: string; a: string | null; deja?: boolean; err?: boolean }>>([]);
  const dernier = fil.length ? fil[fil.length - 1] : null;
  const lastQ = dernier?.q ?? '';
  const answer = dernier?.a ?? null;
  const [discId, setDiscId] = useState<number | null>(null); // la discussion gardée dans « Mes discussions »
  const [asking, setAsking] = useState(false);
  const [shared, setShared] = useState(false);
  const [needKey, setNeedKey] = useState(false);   // explication à générer : clé requise
  const [askKey, setAskKey] = useState(false);     // question : clé requise
  const [keyTick, setKeyTick] = useState(0);       // relance après ajout de la clé
  useEffect(() => {
    const on = () => setKeyTick(t => t + 1);
    window.addEventListener('pq-ai-key', on);
    return () => window.removeEventListener('pq-ai-key', on);
  }, []);

  const reference = verse === undefined ? `${bookName} ${chapter}` : `${bookName} ${chapter}.${verse}`;

  // Partage : le verset ET toute la méditation (texte simple, sans balises ni astérisques).
  const [img, setImg] = useState(false);
  const fullText = () => meditationText({ reference, verseText: text, data, bookName, chapter, question: lastQ, answer });
  const shareExplanation = async () => {
    const body = fullText();
    const nav: any = typeof navigator !== 'undefined' ? navigator : null;
    if (nav?.share) { try { await nav.share({ title: reference, text: body }); return; } catch (e: any) { if (e?.name === 'AbortError') return; } }
    try { await nav?.clipboard?.writeText(body); setShared(true); setTimeout(() => setShared(false), 1800); } catch {}
  };

  // Ma question et la réponse de l'assistant, prêtes à partager (le verset est sur l'image, ou en tête du texte).
  const [imgQ, setImgQ] = useState(false);
  const [sharedQ, setSharedQ] = useState(false);
  const texteQR = (avecVerset: boolean) => [
    avecVerset && text ? `« ${plainText(text)} » — ${reference}` : `📖 ${reference}`,
    ...fil.filter(x => x.a && !x.err).flatMap(x => [`❓ ${x.q}`, plainText(x.a ?? '')]),
    `Médité avec Pain de Vie : ${SITE_URL}`
  ].filter(Boolean).join('\n\n');
  const partagerQR = async () => {
    const body = texteQR(true);
    const nav: any = typeof navigator !== 'undefined' ? navigator : null;
    if (nav?.share) { try { await nav.share({ title: reference, text: body }); return; } catch (e: any) { if (e?.name === 'AbortError') return; } }
    try { await nav?.clipboard?.writeText(body); setSharedQ(true); setTimeout(() => setSharedQ(false), 1800); } catch {}
  };
  const joli = (x: string) => rich(x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));

  // Questions déjà posées par d'autres sur ce passage : réponse immédiate, sans IA.
  const [dejaQ, setDejaQ] = useState<string[]>([]);
  useEffect(() => {
    let ok = true;
    fetch(`/api/verse-ask?ref=${encodeURIComponent(reference)}`).then(r => r.json()).then(j => { if (ok) setDejaQ(j.questions ?? []); }).catch(() => {});
    return () => { ok = false; };
  }, [reference]);

  const ask = async (question?: string) => {
    const qq = (question ?? q).trim();
    if (!qq || asking) return;
    const historique = fil.filter(x => x.a && !x.err).slice(-6).map(x => ({ q: x.q, a: x.a }));
    setFil(f => [...f, { q: qq, a: null }]); setQ('');
    setAsking(true); setAskKey(false);
    const poser = (a: string | null, extra: { deja?: boolean; err?: boolean } = {}) =>
      setFil(f => f.map((x, i) => (i === f.length - 1 ? { ...x, a, ...extra } : x)));
    try {
      const r = await aiFetch('/api/verse-ask', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ reference, text, question: qq, historique, discussionId: discId })
      });
      const j = await r.json();
      if (j?.needKey) { setAskKey(true); setFil(f => f.slice(0, -1)); setQ(qq); setAsking(false); return; }
      if (j?.discussionId) setDiscId(j.discussionId);
      if (r.ok) poser(j.answer, { deja: !!j?.cached }); else poser(j.error ?? 'La réponse a échoué.', { err: true });
    } catch {
      poser('La réponse a échoué, réessaie.', { err: true });
    }
    setAsking(false);
    requestAnimationFrame(() => document.querySelector('.ex-fil .ex-msg:last-child')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };

  useEffect(() => {
    (async () => {
      if (verse === undefined) {
        const { data } = await supabase.from('chapter_notes')
          .select('*').eq('book', book).eq('chapter', chapter).maybeSingle();
        setData(data ?? null);
      } else {
        // Déjà écrite : lue par le CDN (pas de Supabase).
        try {
          const g = await fetch(`/api/explain?b=${book}&c=${chapter}&v=${verse}`);
          if (g.ok) { setNeedKey(false); return setData(await g.json()); }
        } catch {}
        // Genere a la demande (cle Gemini du lecteur), une seule fois, puis mis en cache pour tous
        const r = await aiFetch('/api/explain', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ book, chapter, verse })
        });
        const j = await r.json().catch(() => null);
        setNeedKey(!!j?.needKey);
        setData(r.ok ? j : null);
      }
    })();
  }, [book, chapter, verse, keyTick]);

  const title = verse === undefined ? `${bookName} ${chapter}` : `${bookName} ${chapter}.${verse}`;

  const inner = (
    <div className={inline ? 'modal-in vexplain' : 'modal-in'}>
      <button className="mclose" onClick={onClose} aria-label="Fermer">✕</button>

      {data === undefined && <><h3>{title}</h3><p className="empty">Chargement…</p></>}

      {data === null && needKey && (
        <>
          <h3>{title}</h3>
          <div className="msub">Méditer ce verset</div>
          <NeedKey what="la méditation de ce verset" />
        </>
      )}

      {data === null && !needKey && (
        <>
          <h3>{title}</h3>
          <div className="msub">Fiche en préparation</div>
          <p>Cette fiche n&rsquo;est pas encore écrite. Les versets des lectures du jour
             sont préparés à l&rsquo;avance chaque nuit : réessayez demain, ou ouvrez un
             verset du pain quotidien, ils sont déjà prêts.</p>
        </>
      )}

      {data && verse === undefined && (
        <>
          <h3>{data.title}</h3>
          <div className="msub">{data.dating}</div>
          <Pli className="pli-lite" titre="Ce que fait ce chapitre" apercu={brut(data.summary, 80)}>
            <p dangerouslySetInnerHTML={{ __html: rich(data.summary) }} />
          </Pli>
          <Pli className="pli-lite" titre="Le découpage" apercu={`${(data.outline ?? []).length} parties`}>
            <ul className="mlist">{(data.outline as string[]).map((x, i) => <li key={i}>{x}</li>)}</ul>
          </Pli>
          <Pli className="pli-lite" titre="La clé de lecture" apercu={brut(data.reading_key, 80)}>
            <div className="par">{<R t={data.reading_key} />}</div>
          </Pli>
          <Pli className="pli-lite" titre="Pourquoi il est là" apercu={brut(data.why_here, 80)}>
            <p dangerouslySetInnerHTML={{ __html: rich(data.why_here) }} />
          </Pli>
        </>
      )}

      {data && verse !== undefined && (
        <>
          <h3>{title}</h3>
          <div className="msub">Méditer ce verset</div>
          <div className="quoted">{text}</div>
          {data.word_term && (
            <Pli className="pli-lite" titre="Le mot" apercu={`${data.word_term} · ${data.word_lang ?? ''}`}>
              <div className="wordbox">
                <span className="wt">{data.word_term}</span>
                <span className="wl">{data.word_lang}</span>
                <span className="ws">{<R t={data.word_sense} />}</span>
              </div>
            </Pli>
          )}
          <Pli className="pli-lite" titre="Ce que dit le texte" apercu={brut(data.says, 80)}>
            <p dangerouslySetInnerHTML={{ __html: rich(data.says) }} />
          </Pli>
          <Pli className="pli-lite" titre="Une image" apercu={brut(data.parable, 80)}>
            <div className="par">{<R t={data.parable} />}</div>
          </Pli>
          <Pli className="pli-lite" titre="Pour aller plus loin" apercu={brut(data.development, 80)}>
            <p dangerouslySetInnerHTML={{ __html: rich(data.development) }} />
          </Pli>
          <Pli className="pli-lite" titre="À croiser" apercu={(data.cross_refs as string[] ?? []).slice(0, 3).join(' · ')}>
            <RefApercu refs={data.cross_refs as string[]} onGoto={onGoto} />
          </Pli>
        </>
      )}

      {data && (
        <div className="ex-foot">
          <div className="share-grid" style={{ marginTop: 4 }}>
            {verse !== undefined && text && (
              <button className="btn sm primary" onClick={() => setImg(true)}>Image + méditation ›</button>
            )}
            <button className="btn sm" onClick={shareExplanation}>
              {shared ? 'Copié ✓' : 'Partager cette méditation ›'}
            </button>
          </div>

          <div className="ex-ask">
            <div className="ex-ask-tete">
              <span className="kicker">{fil.length ? 'Ma discussion avec l’assistant' : 'Poser ma question'}</span>
              {fil.length > 0 && !asking && <button className="ex-nouv" onClick={() => { setFil([]); setQ(''); setDiscId(null); }}>Nouvelle discussion</button>}
            </div>

            {fil.length > 0 && (
              <div className="ex-fil" aria-live="polite">
                {fil.map((m, i) => (
                  <div key={i} className="ex-msg">
                    <p className="ex-moi">{m.q}</p>
                    <div className={`ex-rep${m.err ? ' err' : ''}`}>
                      {m.a === null
                        ? <p className="ex-attente"><span /><span /><span /></p>
                        : <>
                            {m.deja && <p className="ex-dejarep">✓ Déjà répondu à quelqu’un : sans appeler l’IA.</p>}
                            {m.a.split('\n').filter(Boolean).map((p, k) => <p key={k} dangerouslySetInnerHTML={{ __html: joli(p) }} />)}
                          </>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {dejaQ.length > 0 && fil.length === 0 && (
              <div className="ex-deja">
                <small>Déjà demandé sur ce passage · réponse immédiate</small>
                <div className="at-chips">{dejaQ.map(x => <button key={x} className="chip" onClick={() => ask(x)}>{x}</button>)}</div>
              </div>
            )}

            <div className="ex-saisie">
              <textarea className="field" value={q} onChange={e => setQ(e.target.value)} rows={2}
                        placeholder={fil.length ? 'Une autre question, ou « explique-moi plus simplement »…' : 'Une question sur ce passage… (ex. « Pourquoi Jésus dit-il cela ? »)'}
                        onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) ask(); }} />
              <button className="ex-envoi" onClick={() => ask()} disabled={asking || !q.trim()} aria-label="Envoyer ma question">↑</button>
            </div>
            {askKey && <NeedKey what="une réponse" />}

            {answer && !asking && !dernier?.err && (
              <div className="share-grid" style={{ marginTop: 10 }}>
                {text && <button className="btn sm primary" onClick={() => setImgQ(true)}>Image + ma question ›</button>}
                <button className="btn sm" onClick={partagerQR}>{sharedQ ? 'Copié ✓' : fil.length > 1 ? 'Partager la discussion ›' : 'Partager ma question et la réponse ›'}</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  const imgSheet = img && text ? <VerseImage text={text} refLabel={reference} message={fullText()} legende={plainText(data?.development) || undefined} onClose={() => setImg(false)} />
    : imgQ && text ? <VerseImage text={text} refLabel={reference} message={texteQR(false)} onClose={() => setImgQ(false)} /> : null;
  // Volet sous le verset : pas d'overlay, le contenu se glisse dans le flux.
  if (inline) return <>{inner}{imgSheet}</>;

  // Chapitre : fenêtre centrée classique.
  return (
    <div className="modal on" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      {inner}
      {imgSheet}
    </div>
  );
}
