'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { aiFetch } from '@/lib/ai-key';
import { rich } from '@/lib/rich';
import NeedKey from './NeedKey';

/**
 * L'ASSISTANT ✦ : une petite bulle présente partout. On lui parle comme à quelqu'un :
 * « trouve-moi le verset où il est dit de chercher d'abord le Royaume », « qui était Élie ? »…
 * Il répond, montre les versets (vérifiés, avec leur texte) et propose la suite.
 * La discussion reste ouverte tant qu'on ne la recommence pas (et se range dans « Mes discussions »).
 * Ouvrir d'ailleurs : évènement « pq-assistant » (detail : { question? }).
 */
type Verset = { ref: string; texte: string; pourquoi?: string; lien: string };
type Msg = { q: string; r?: { reponse: string; versets: Verset[]; suites: string[]; cached?: boolean }; err?: string; attente?: boolean };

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
  const bas = useRef<HTMLDivElement>(null);
  const champ = useRef<HTMLTextAreaElement>(null);

  // La discussion en cours survit à un changement de page.
  useEffect(() => {
    setMonte(true);
    try { const s = JSON.parse(sessionStorage.getItem(CLE) ?? 'null'); if (s?.fil) { setFil(s.fil.filter((m: Msg) => m.r || m.err)); setDiscId(s.id ?? null); discRef.current = s.id ?? null; } } catch {}
    const ouvrir = (ev: Event) => {
      setOuvert(true);
      const question = (ev as CustomEvent).detail?.question;
      if (question) setTimeout(() => envoyer(question), 50);
    };
    window.addEventListener('pq-assistant', ouvrir);
    return () => window.removeEventListener('pq-assistant', ouvrir);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { sessionStorage.setItem(CLE, JSON.stringify({ fil: fil.filter(m => m.r || m.err), id: discId })); } catch {} }, [fil, discId]);

  // Sur l'accueil, tant que le grand verset est à l'écran, la bulle se range dans ses boutons.
  useEffect(() => {
    const html = document.documentElement;
    const maj = () => html.classList.toggle('asst-hero', location.pathname === '/' && window.scrollY < window.innerHeight * 0.6);
    maj();
    window.addEventListener('scroll', maj, { passive: true });
    window.addEventListener('popstate', maj);
    const id = setInterval(maj, 1500); // navigation interne sans évènement
    return () => { window.removeEventListener('scroll', maj); window.removeEventListener('popstate', maj); clearInterval(id); html.classList.remove('asst-hero'); };
  }, []);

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
    setQ(''); setBesoinCle(false); setEnCours(true);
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
      <button className="asst-fab" onClick={() => setOuvert(true)} aria-label="Ouvrir l’assistant : poser une question, trouver un verset">
        <span aria-hidden="true">✦</span><b>Demander</b>
      </button>

      {ouvert && createPortal(
        <div className="asst" role="dialog" aria-modal="true" aria-label="Assistant"
             style={zone ? { top: zone.top, height: zone.h, bottom: 'auto' } : undefined}>
          <div className="asst-tete">
            <span className="asst-ic" aria-hidden="true">✦</span>
            <div className="asst-titre"><b>Assistant</b><small>Trouver un verset · poser une question</small></div>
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
    </>
  );
}
