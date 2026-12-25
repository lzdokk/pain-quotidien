'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { aiFetch } from '@/lib/ai-key';
import { rich } from '@/lib/rich';
import NeedKey from './NeedKey';
import AiIcon from './AiIcon';
import StrongModal from './StrongModal';
import { searchBooks, bookName } from '@/lib/bible-books';
import { getStudyList, type StudyList } from '@/lib/study-client';

/**
 * L'ASSISTANT ✦ : une petite bulle présente partout. On lui parle comme à quelqu'un :
 * « trouve-moi le verset où il est dit de chercher d'abord le Royaume », « qui était Élie ? »…
 * Il répond, montre les versets (vérifiés, avec leur texte) et propose la suite.
 * La discussion reste ouverte tant qu'on ne la recommence pas (et se range dans « Mes discussions »).
 * Ouvrir d'ailleurs : évènement « pq-assistant » (detail : { question? }).
 */
type Verset = { ref: string; texte: string; pourquoi?: string; lien: string };
type Local = { titre: string; sous?: string; texte: string; lien?: string; lienTxt?: string };
type Msg = { q: string; r?: { reponse: string; versets: Verset[]; suites: string[]; cached?: boolean }; err?: string; attente?: boolean; local?: Local };
/** Ce que l'app connaît déjà (mots hébreux, Strong, dictionnaire, questions, histoires, fiches, livres). */
type Trouve = { type: string; id: string; titre: string; sous?: string; texte?: string };
const sansAcc = (x: string) => (x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const IC: Record<string, string> = { mot: 'א', strong: 'Σ', dico: 'D', question: '?', histoire: '❝', fiche: '§', livre: '¶' };
const texteDe = (html: string) => html.replace(/<br\s*\/?>|<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&apos;/g, '’').replace(/&quot;/g, '"').replace(/\n{3,}/g, '\n\n').trim();

const IDEES = [
  'Trouve-moi le verset qui dit de chercher d’abord le Royaume de Dieu',
  'Que dit la Bible sur la peur ?',
  'Qui était Élie ?',
  'Explique-moi la grâce simplement',
  'Un verset pour quelqu’un qui est triste',
  'Comment prier quand je ne sais pas quoi dire ?'
];
const CLE = 'pq-assistant-fil';
const echap = (x: string) => rich(x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));

export default function Assistant() {
  const [ouvert, setOuvert] = useState(false);
  const [fil, setFil] = useState<Msg[]>([]);
  const filRef = useRef(fil); filRef.current = fil;
  const discRef = useRef<number | null>(null);
  const [q, setQ] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [besoinCle, setBesoinCle] = useState(false);
  const [discId, setDiscId] = useState<number | null>(null);
  const [zone, setZone] = useState<{ top: number; h: number } | null>(null);
  const [monte, setMonte] = useState(false);
  const [trouve, setTrouve] = useState<{ q: string; items: Trouve[]; mots: string[] } | null>(null);
  const [strong, setStrong] = useState<string | null>(null);
  const etude = useRef<Promise<StudyList> | null>(null);
  const bas = useRef<HTMLDivElement>(null);
  const champ = useRef<HTMLTextAreaElement>(null);

  // La discussion en cours survit à un changement de page.
  useEffect(() => {
    setMonte(true);
    try { const s = JSON.parse(sessionStorage.getItem(CLE) ?? 'null'); if (s?.fil) { setFil(s.fil.filter((m: Msg) => m.r || m.err || m.local)); setDiscId(s.id ?? null); discRef.current = s.id ?? null; } } catch {}
    const ouvrir = (ev: Event) => {
      setOuvert(true);
      const question = (ev as CustomEvent).detail?.question;
      if (question) setTimeout(() => envoyer(question), 50);
    };
    window.addEventListener('pq-assistant', ouvrir);
    return () => window.removeEventListener('pq-assistant', ouvrir);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { sessionStorage.setItem(CLE, JSON.stringify({ fil: fil.filter(m => m.r || m.err || m.local), id: discId })); } catch {} }, [fil, discId]);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('asst-on', ouvert);
    return () => html.classList.remove('asst-on');
  }, [ouvert]);

  // Clavier (iPhone) : la fenêtre reste fixe et se cale sur la zone visible au-dessus du clavier.
  useEffect(() => {
    if (!ouvert) return;
    const vv = window.visualViewport;
    const maj = () => {
      const actif = document.activeElement === champ.current;
      setZone(vv && actif ? { top: Math.max(0, Math.round(vv.offsetTop)), h: Math.round(vv.height) } : null);
    };
    const tard = () => [120, 350, 700].forEach(ms => setTimeout(() => { maj(); bas.current?.scrollIntoView({ block: 'end' }); }, ms));
    const f = champ.current;
    f?.addEventListener('focus', tard); f?.addEventListener('blur', () => setTimeout(maj, 150));
    vv?.addEventListener('resize', maj); vv?.addEventListener('scroll', maj);
    return () => { f?.removeEventListener('focus', tard); vv?.removeEventListener('resize', maj); vv?.removeEventListener('scroll', maj); };
  }, [ouvert]);

  useEffect(() => { if (ouvert) requestAnimationFrame(() => bas.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })); }, [fil, ouvert]);

  // Pendant la frappe : d'abord ce que l'app contient déjà (sans IA).
  useEffect(() => {
    const t = q.trim();
    if (!ouvert || t.length < 3) { setTrouve(null); return; }
    let fini = false;
    const id = setTimeout(async () => {
      const items: Trouve[] = [];
      // « Jean 3 », « psaume 23.4 » : le livre ou le chapitre, tout de suite.
      if (t.split(/\s+/).length <= 4) {
        const m = t.match(/^(.*?[A-Za-zÀ-ÿ].*?)\s*(\d+)(?:\s*[.:,]\s*(\d+))?$/);
        const r = searchBooks(m ? `${m[1]} ${m[2]}` : t);
        const v = m?.[3] ? +m[3] : null;
        for (const b of r.ids.slice(0, 2)) {
          const ref = `${bookName(b)}${r.chapter ? ` ${r.chapter}${v ? `.${v}` : ''}` : ''}`;
          items.push({ type: 'livre', id: ref, titre: r.chapter ? `Lire ${ref}` : `Le livre ${/^[AEIOUYÉÈÊÂÎÔH]/i.test(bookName(b)) ? 'd’' : 'de '}${bookName(b)}`, sous: 'Bible' });
        }
      }
      let mots: string[] = [];
      try {
        const j = await (await fetch(`/api/trouver?q=${encodeURIComponent(t)}`)).json();
        mots = j.mots ?? []; items.push(...(j.items ?? []));
      } catch {}
      // Les fiches de la Bible d'étude (thèmes, personnes, lieux, mots) dont le titre est dans la question.
      try {
        if (!etude.current) etude.current = getStudyList();
        const l = await etude.current;
        const ms = mots.map(sansAcc).filter(x => x.length >= 4);
        const fiches = l.plan.filter(e => l.ready[e.slug] !== undefined)
          .map(e => ({ e, n: ms.filter(x => sansAcc(e.title).split(/[\s'’-]+/).includes(x)).length }))
          .filter(x => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 2);
        items.splice(items.findIndex(x => x.type !== 'livre') < 0 ? items.length : items.findIndex(x => x.type !== 'livre'), 0,
          ...fiches.map(({ e }) => ({ type: 'fiche', id: e.slug, titre: e.title, sous: 'Fiche de la Bible d’étude' })));
      } catch {}
      if (!fini) setTrouve({ q: t, items: items.slice(0, 7), mots });
    }, 280);
    return () => { fini = true; clearTimeout(id); };
  }, [q, ouvert]);

  const aller = (lien: string) => { setOuvert(false); location.href = lien; };
  const montrer = (local: Local) => { setFil(f => [...f, { q: q.trim() || local.titre, local }]); setQ(''); setTrouve(null); };
  async function ouvrirTrouve(x: Trouve) {
    if (x.type === 'livre') return aller(`/lire?ref=${encodeURIComponent(x.id)}`);
    if (x.type === 'fiche') return aller(`/lire?fiche=${encodeURIComponent(x.id)}`);
    if (x.type === 'histoire') return aller(`/paraboles/${encodeURIComponent(x.id)}`);
    if (x.type === 'strong') { setStrong(x.id); return; }
    if (x.type === 'mot') return montrer({ titre: x.titre, sous: x.sous, texte: x.texte || '', lien: `/lire?tab=recherche&lexique=${encodeURIComponent(x.id)}`, lienTxt: 'Ouvrir dans le lexique' });
    if (x.type === 'question') return montrer({ titre: x.titre, texte: x.texte || '', lien: `/questions/${x.id}`, lienTxt: 'Lire la réponse complète' });
    if (x.type === 'dico') {
      try {
        const j = await (await fetch(`/api/dict?id=${x.id}`)).json();
        montrer({ titre: j.titre ?? x.titre, sous: 'Dictionnaire biblique (Westphal)', texte: texteDe(j.html ?? '') });
      } catch { montrer({ titre: x.titre, sous: 'Dictionnaire biblique', texte: 'L’article n’a pas pu s’ouvrir. Réessaie.' }); }
    }
  }

  const contexte = () => {
    try {
      const u = new URL(location.href);
      if (u.pathname.startsWith('/lire') && u.searchParams.get('ref')) return u.searchParams.get('ref') ?? '';
    } catch {}
    return '';
  };

  async function envoyer(question?: string) {
    const texte = (question ?? q).trim();
    if (!texte || enCours) return;
    setQ(''); setTrouve(null); setBesoinCle(false); setEnCours(true);
    const historique = filRef.current.filter(m => m.r).slice(-6).map(m => ({ q: m.q, a: m.r!.reponse }));
    setFil(f => [...f, { q: texte, attente: true }]);
    const poser = (m: Partial<Msg>) => setFil(f => f.map((x, i) => (i === f.length - 1 ? { ...x, ...m, attente: false } : x)));
    try {
      const r = await aiFetch('/api/assistant', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question: texte, historique, discussionId: discRef.current, contexte: historique.length ? '' : contexte() })
      });
      const j = await r.json().catch(() => ({}));
      if (j?.needKey) { setBesoinCle(true); setFil(f => f.slice(0, -1)); setQ(texte); }
      else if (!r.ok) poser({ err: j?.error ?? 'La réponse a échoué. Réessaie.' });
      else { if (j.discussionId) { setDiscId(j.discussionId); discRef.current = j.discussionId; } poser({ r: { reponse: j.reponse, versets: j.versets ?? [], suites: j.suites ?? [], cached: j.cached } }); }
    } catch { poser({ err: 'Pas de connexion ? Réessaie dans un instant.' }); }
    setEnCours(false);
  }

  const reformuler = () => { const d = fil[fil.length - 1]; if (!d || enCours) return; setFil(f => f.slice(0, -1)); setQ(d.q); setTimeout(() => champ.current?.focus(), 30); };
  const nouvelle = () => { setFil([]); setDiscId(null); discRef.current = null; setQ(''); setBesoinCle(false); };
  const copier = (v: Verset) => navigator.clipboard?.writeText(`« ${v.texte} » ${v.ref}`).catch(() => {});

  if (!monte) return null;
  return (
    <>
      {ouvert && createPortal(
        <div className="asst" role="dialog" aria-modal="true" aria-label="Assistant"
             style={zone ? { top: zone.top, height: zone.h, bottom: 'auto' } : undefined}>
          <div className="asst-tete">
            <span className="asst-ic"><AiIcon size={21} /></span>
            <div className="asst-titre"><b>Assistant</b><small>Cherche dans l’app, puis demande à l’IA</small></div>
            {fil.length > 0 && <button className="asst-lien" onClick={nouvelle} disabled={enCours}>Nouvelle</button>}
            <button className="asst-x" onClick={() => setOuvert(false)} aria-label="Fermer">✕</button>
          </div>

          <div className="asst-fil" aria-live="polite">
            {fil.length === 0 && (
              <div className="asst-accueil">
                <p>Bonjour. Pose-moi ta question, ou demande-moi de <b>trouver un verset</b> en le décrivant avec tes mots.</p>
                <div className="asst-idees">{IDEES.map(x => <button key={x} className="chip" onClick={() => envoyer(x)}>{x}</button>)}</div>
              </div>
            )}
            {fil.map((m, i) => (
              <div key={i} className="ex-msg">
                <p className="ex-moi">{m.q}</p>
                {m.attente && <div className="ex-rep"><p className="ex-attente"><span /><span /><span /></p></div>}
                {m.err && <div className="ex-rep err"><p>{m.err}</p></div>}
                {m.local && (
                  <div className="ex-rep asst-rep asst-local">
                    <p className="ex-dejarep">Dans l’app · sans IA</p>
                    <p className="asst-local-t"><b>{m.local.titre}</b></p>
                    {m.local.sous && <p className="asst-local-s">{m.local.sous}</p>}
                    {m.local.texte.split(/\n+/).filter(Boolean).slice(0, 14).map((p, k) => <p key={k}>{p}</p>)}
                    <div className="asst-local-b">
                      {m.local.lien && <a className="asst-mini" href={m.local.lien} onClick={() => setOuvert(false)}>{m.local.lienTxt ?? 'Ouvrir'} ›</a>}
                      <button className="asst-mini" onClick={() => envoyer(`Explique-moi simplement : ${m.local!.titre}`)} disabled={enCours}>Demander à l’IA</button>
                    </div>
                  </div>
                )}
                {m.r && (
                  <div className="ex-rep asst-rep">
                    {m.r.cached && <p className="ex-dejarep">✓ Déjà répondu à quelqu’un : sans appeler l’IA.</p>}
                    {m.r.reponse.split(/\n+/).filter(Boolean).map((p, k) => <p key={k} dangerouslySetInnerHTML={{ __html: echap(p) }} />)}
                    {m.r.versets.map(v => (
                      <div key={v.ref} className="asst-v">
                        <div className="asst-v-h"><b>{v.ref}</b>
                          <span>
                            <button className="asst-mini" onClick={() => copier(v)} aria-label={`Copier ${v.ref}`}>Copier</button>
                            <a className="asst-mini" href={v.lien} onClick={() => setOuvert(false)}>Lire ›</a>
                          </span>
                        </div>
                        <p className="asst-v-t">« {v.texte} »</p>
                        {v.pourquoi && <p className="asst-v-p">{v.pourquoi}</p>}
                      </div>
                    ))}
                  </div>
                )}
                {i === fil.length - 1 && m.r?.suites?.length ? (
                  <div className="asst-suites">{m.r.suites.map(s => <button key={s} className="chip" onClick={() => envoyer(s)} disabled={enCours}>{s}</button>)}</div>
                ) : null}
              </div>
            ))}
            {besoinCle && <NeedKey what="une réponse de l’assistant" />}
            <div ref={bas} />
          </div>

          {trouve && trouve.q === q.trim() && !enCours && (
            <div className="asst-trouve" onMouseDown={e => e.preventDefault()}>
              {trouve.items.length > 0 && <div className="asst-trouve-k">Dans l’app</div>}
              {trouve.items.map(x => (
                <button key={`${x.type}-${x.id}`} className="ss-item" onClick={() => ouvrirTrouve(x)}>
                  <span className={`ss-ic asst-tic t-${x.type}`} aria-hidden="true">{IC[x.type] ?? '·'}</span>
                  <span className="ss-txt"><b>{x.titre}</b>{x.sous && <small>{x.sous}</small>}</span>
                  <span className="ss-go" aria-hidden="true">›</span>
                </button>
              ))}
              {trouve.mots.length > 0 && trouve.mots.length <= 3 && (
                <button className="ss-item" onClick={() => aller(`/lire?tab=recherche&go=1&q=${encodeURIComponent(trouve.mots[0])}`)}>
                  <span className="ss-ic asst-tic" aria-hidden="true">⌕</span>
                  <span className="ss-txt"><b>Chercher « {trouve.mots[0]} » dans la Bible</b><small>Tous les versets qui contiennent ce mot</small></span>
                </button>
              )}
              <button className="ss-item asst-trouve-ia" onClick={() => envoyer()}>
                <span className="ss-ic asst-tic"><AiIcon size={17} /></span>
                <span className="ss-txt"><b>Demander à l’IA</b><small>Une réponse avec les versets</small></span>
                <span className="ss-go" aria-hidden="true">↑</span>
              </button>
            </div>
          )}

          <div className="asst-saisie">
            {fil.length > 0 && !enCours && <button className="asst-retour" onClick={reformuler} aria-label="Reprendre ma dernière question" title="Reprendre ma dernière question">↺</button>}
            <textarea ref={champ} className="field" rows={1} value={q} onChange={e => setQ(e.target.value)} enterKeyHint="send"
                      placeholder={fil.length ? 'Une autre question…' : 'Pose ta question…'}
                      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); envoyer(); } }} />
            <button className="ex-envoi" onClick={() => envoyer()} disabled={enCours || !q.trim()} aria-label="Envoyer">↑</button>
          </div>
        </div>,
        document.body
      )}
      {strong && <div className="asst-strong"><StrongModal code={strong} onClose={() => setStrong(null)} /></div>}
    </>
  );
}
