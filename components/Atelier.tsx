'use client';
import { useEffect, useRef, useState } from 'react';
import { aiFetch, openAiSetup } from '@/lib/ai-key';
import { getRemote, putRemote } from '@/lib/etude-sync';
import { getChapterStudy } from '@/lib/study-client';
import { rich } from '@/lib/rich';
import { plainText } from '@/lib/meditation-text';
import { passageDe, cleP, EVT_MESSAGE, type PassageMsg } from '@/lib/message';
import BookLoader from './BookLoader';
import Pli from '@/components/Pli';

/**
 * PRÉPARER UN MESSAGE (onglet « Message » du lecteur, ex « Atelier homilétique »)
 * Phase 1 : un thème → des chapitres à lire ; on en COCHE PLUSIEURS, de livres différents
 *           (ou on ajoute un passage précis, ou le chapitre en cours).
 * Phase 2 : 5 étapes repliées qu'on ouvre au fur et à mesure ; chaque étape a ses pistes « ? »
 *           et un BROUILLON proposé ; un plan complet peut aussi être proposé d'un coup.
 * Puis la rédaction du partage avec une vérification doctrinale. Sauvegarde automatique (appareil + compte).
 */
type Passage = PassageMsg;
type Notes = { observer: string; profondeur: string; echos: string; idee: string; constat: string; eclairage: string; esperance: string; illustration: string };
type Res = { solide: string[]; vigilance: string[]; partage: string };
type Etat = {
  phase: 'theme' | 'atelier'; theme: string; passages: Passage[] | null;
  /** Passages choisis pour la méditation (plusieurs livres possibles). */
  refs: Passage[];
  /** Ancien format : un seul passage. */
  ref?: Passage | null;
  lu: boolean; n: Notes; public: string; res: Res | null; t?: number;
};
const NOTES0: Notes = { observer: '', profondeur: '', echos: '', idee: '', constat: '', eclairage: '', esperance: '', illustration: '' };
const ETAT0: Etat = { phase: 'theme', theme: '', passages: null, refs: [], lu: false, n: NOTES0, public: '', res: null };
const IDEES = ['Le couple et la responsabilité', 'La grâce et la honte', 'Le pardon', 'La confiance face à la peur', 'La sagesse', 'L’identité en Christ'];
const PUBLICS = ['Proche croyant (habitué à la Bible)', 'Ami curieux (peu familier avec la Bible)', 'Personne en difficulté ou couple en tension', 'Petit groupe de maison'];
const KEY = 'atelier';
const joli = (x: string) => rich(x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
const lire0 = (x: any): Etat => {
  const e: Etat = { ...ETAT0, ...x, n: { ...NOTES0, ...(x?.n ?? {}) } };
  if (!Array.isArray(e.refs)) e.refs = [];
  if (!e.refs.length && x?.ref) e.refs = [x.ref];
  return e;
};

/** Les champs que remplit chaque étape. */
const CHAMPS: Record<string, Array<keyof Notes>> = {
  observer: ['observer'], profondeur: ['profondeur', 'echos'], idee: ['idee'],
  structure: ['constat', 'eclairage', 'esperance'], image: ['illustration']
};
const NOMS: Record<keyof Notes, string> = {
  observer: 'Les faits du texte', profondeur: 'En profondeur', echos: 'Échos bibliques', idee: 'Idée centrale',
  constat: 'Le constat', eclairage: 'L’éclairage', esperance: 'L’espérance', illustration: 'L’image'
};

/** Aide d'une étape : des pistes pour réfléchir, ou un brouillon à reprendre avec ses mots. */
function Aide({ etape, refs, theme, notes, toutes, publicC, onUse }: {
  etape: string; refs: string; theme: string; notes: string; toutes: Notes; publicC: string;
  onUse: (x: Partial<Notes>) => void;
}) {
  const [vue, setVue] = useState<'' | 'pistes' | 'brouillon'>('');
  const [pistes, setPistes] = useState<string[] | null>(null);
  const [brouillon, setBrouillon] = useState<Partial<Notes> | null>(null);
  const [etat, setEtat] = useState<'' | 'prep' | 'cle' | 'err'>('');
  const appel = async (body: object) => {
    setEtat('prep');
    try {
      const r = await aiFetch('/api/atelier', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => null);
      if (r.ok && j) { setEtat(''); return j; }
      setEtat(j?.needKey ? 'cle' : 'err');
    } catch { setEtat('err'); }
    return null;
  };
  const voirPistes = async () => {
    if (vue === 'pistes') { setVue(''); return; }
    setVue('pistes');
    if (pistes) return;
    const j = await appel({ mode: 'aide', etape, ref: refs, theme, notes });
    if (j?.pistes) setPistes(j.pistes);
  };
  const voirBrouillon = async (refaire = false) => {
    if (vue === 'brouillon' && !refaire) { setVue(''); return; }
    setVue('brouillon');
    if (brouillon && !refaire) return;
    const j = await appel({ mode: 'plan', etape, ref: refs, theme, notes: toutes, public: publicC });
    if (j?.plan) setBrouillon(Object.fromEntries(CHAMPS[etape].map(k => [k, j.plan[k] ?? ''])));
  };
  return (
    <div className="at-help">
      <div className="at-help-b">
        <button className={`chip${vue === 'pistes' ? ' on' : ''}`} onClick={voirPistes}>? Des pistes</button>
        <button className={`chip${vue === 'brouillon' ? ' on' : ''}`} onClick={() => voirBrouillon()}>✦ Proposer un brouillon</button>
      </div>
      {vue && (
        <div className="at-aide">
          {etat === 'prep' && <p className="ix-meta">{vue === 'pistes' ? 'Je regarde ces passages…' : 'Je prépare un brouillon…'}</p>}
          {etat === 'cle' && <p className="ix-meta">Ajoute ta clé Gemini gratuite pour l’aide. <button className="linkbtn" onClick={openAiSetup}>Configurer</button></p>}
          {etat === 'err' && <p className="ix-meta">L’aide n’a pas pu venir. <button className="linkbtn" onClick={() => (vue === 'pistes' ? (setPistes(null), setVue(''), setTimeout(voirPistes, 0)) : voirBrouillon(true))}>Réessayer</button></p>}
          {vue === 'pistes' && pistes && etat !== 'prep' && <ul>{pistes.map((p, i) => <li key={i} dangerouslySetInnerHTML={{ __html: joli(p) }} />)}</ul>}
          {vue === 'brouillon' && brouillon && etat !== 'prep' && (
            <>
              {Object.entries(brouillon).map(([k, v]) => (
                <div key={k} className="at-br"><small>{NOMS[k as keyof Notes]}</small><p dangerouslySetInnerHTML={{ __html: joli(String(v)) }} /></div>
              ))}
              <div className="at-p-a">
                <button className="btn sm primary" onClick={() => { onUse(brouillon); setVue(''); }}>Utiliser ce brouillon</button>
                <button className="btn sm" onClick={() => voirBrouillon(true)}>Un autre</button>
              </div>
              <p className="ix-meta" style={{ marginTop: 8 }}>Il remplace ce que tu as écrit dans cette étape : reprends-le ensuite avec tes mots.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function Atelier({ book, chapter, bookName, onRead }: {
  book: number; chapter: number; bookName: string; onRead: (b: number, c: number) => void;
}) {
  const [e, setE] = useState<Etat>(ETAT0);
  const eRef = useRef(e); eRef.current = e;
  const [busy, setBusy] = useState<'' | 'themes' | 'partage' | 'plan'>('');
  const [err, setErr] = useState<'' | 'cle' | string>('');
  const [themesChap, setThemesChap] = useState<string[]>([]);
  const [copie, setCopie] = useState('');
  const [ajout, setAjout] = useState('');
  const [ajoutErr, setAjoutErr] = useState('');
  const [planMsg, setPlanMsg] = useState('');
  const sync = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let loc: Etat | null = null;
    try { const x = JSON.parse(localStorage.getItem('pq-' + KEY) || 'null'); if (x) loc = lire0(x); } catch {}
    if (loc) setE(loc);
    getRemote(KEY).then(r => {
      if (!r) return;
      try { const rem = lire0(JSON.parse(r.body)); if (!loc || (rem.t ?? 0) > (loc.t ?? 0)) setE(rem); } catch {}
    });
  }, []);
  // Un verset ajouté depuis la Bible (bulle d'un verset) : on relit la sélection.
  useEffect(() => {
    const maj = () => { try { const x = JSON.parse(localStorage.getItem('pq-' + KEY) || 'null'); if (x) setE(lire0(x)); } catch {} };
    window.addEventListener(EVT_MESSAGE, maj);
    return () => window.removeEventListener(EVT_MESSAGE, maj);
  }, []);
  useEffect(() => {
    let ok = true;
    getChapterStudy(book, chapter).then(l => { if (ok) setThemesChap((l ?? []).filter((x: any) => x.kind === 'theme').map((x: any) => x.title).slice(0, 8)); }).catch(() => {});
    return () => { ok = false; };
  }, [book, chapter]);

  const garder = (n: Partial<Etat>) => {
    const x = { ...eRef.current, ...n, t: Date.now() };
    setE(x);
    try { localStorage.setItem('pq-' + KEY, JSON.stringify(x)); } catch {}
    if (sync.current) clearTimeout(sync.current);
    sync.current = setTimeout(() => putRemote(KEY, JSON.stringify(x)), 1200);
  };
  const setN = (k: keyof Notes, v: string) => garder({ n: { ...eRef.current.n, [k]: v }, res: eRef.current.res });
  const utiliser = (x: Partial<Notes>) => garder({ n: { ...eRef.current.n, ...x } });

  const chercher = async (theme: string) => {
    const t = theme.trim(); if (!t) return;
    garder({ theme: t, passages: null });
    setBusy('themes'); setErr('');
    try {
      const r = await aiFetch('/api/atelier', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'themes', theme: t }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.passages) garder({ passages: j.passages });
      else setErr(j?.needKey ? 'cle' : (j?.error ?? 'La recherche a échoué, réessaie.'));
    } catch { setErr('La recherche a échoué, réessaie.'); }
    setBusy('');
  };
  const estChoisi = (p: Passage) => e.refs.some(r => cleP(r) === cleP(p));
  const basculer = (p: Passage) => garder({ refs: estChoisi(p) ? e.refs.filter(r => cleP(r) !== cleP(p)) : [...e.refs, p] });
  const mediter = (refs?: Passage[], theme?: string) => {
    garder({ phase: 'atelier', lu: false, res: null, ...(refs ? { refs } : {}), ...(theme !== undefined ? { theme } : {}) });
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  };
  /** « Romains 8.28-39 », « Jean 3 » : un passage précis ajouté à la main. */
  const ajouter = () => {
    const p = passageDe(ajout);
    if (!p) { setAjoutErr('Écris une référence, par exemple « Romains 8.28-39 » ou « Jean 15 ».'); return; }
    if (!estChoisi(p)) garder({ refs: [...e.refs, p] });
    setAjout(''); setAjoutErr('');
  };
  const nouveau = () => garder({ ...ETAT0 });

  const refs = e.refs.map(r => r.label + (r.versets?.length ? ` (versets clés : ${r.versets.join(', ')})` : '')).join(' ; ');
  const titreRefs = e.refs.map(r => r.label).join(' · ');
  const remplis = [e.n.observer, e.n.profondeur || e.n.echos, e.n.idee, e.n.constat || e.n.eclairage || e.n.esperance, e.public && e.n.illustration].filter(x => (x ?? '').trim()).length;

  /** Un plan complet proposé d'un coup : il ne remplit QUE les champs encore vides. */
  const proposerPlan = async () => {
    if (!e.refs.length) return;
    setBusy('plan'); setErr(''); setPlanMsg('');
    try {
      const r = await aiFetch('/api/atelier', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'plan', ref: refs, theme: e.theme, notes: e.n, public: e.public }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.plan) {
        const cur = eRef.current.n; const n = { ...cur }; let k = 0;
        (Object.keys(NOTES0) as Array<keyof Notes>).forEach(f => { if (!cur[f].trim() && j.plan[f]) { n[f] = j.plan[f]; k++; } });
        garder({ n });
        setPlanMsg(k ? `Brouillon proposé dans ${k} champ${k > 1 ? 's' : ''} vide${k > 1 ? 's' : ''}. Ouvre chaque étape pour le relire et le dire avec tes mots.` : 'Tout est déjà rempli : utilise « Proposer un brouillon » dans une étape pour la refaire.');
      } else setErr(j?.needKey ? 'cle' : (j?.error ?? 'La proposition a échoué, réessaie.'));
    } catch { setErr('La proposition a échoué, réessaie.'); }
    setBusy('');
  };
  const generer = async () => {
    if (!e.refs.length) return;
    setBusy('partage'); setErr('');
    try {
      const r = await aiFetch('/api/atelier', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'partage', ref: refs, theme: e.theme, notes: e.n, public: e.public }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.partage) garder({ res: j });
      else setErr(j?.needKey ? 'cle' : (j?.error ?? 'La rédaction a échoué, réessaie.'));
    } catch { setErr('La rédaction a échoué, réessaie.'); }
    setBusy('');
  };
  const copier = async (txt: string, k: string) => {
    try { await navigator.clipboard.writeText(txt); setCopie(k); setTimeout(() => setCopie(''), 1600); } catch {}
  };
  const partager = async (txt: string) => {
    const nav: any = navigator;
    if (nav.share) { try { await nav.share({ title: titreRefs, text: txt }); return; } catch (x: any) { if (x?.name === 'AbortError') return; } }
    copier(txt, 'partage');
  };
  const fiche = () => [
    `MON MESSAGE · ${titreRefs}${e.theme ? ` · ${e.theme}` : ''}`,
    `Passages lus en entier : ${e.lu ? 'oui' : 'pas encore'}`,
    e.n.observer && `1. CE QUI EST ÉCRIT\n${e.n.observer}`,
    (e.n.profondeur || e.n.echos) && `2. SENS PROFOND\n${e.n.profondeur}${e.n.echos ? `\nÉchos : ${e.n.echos}` : ''}`,
    e.n.idee && `3. IDÉE CENTRALE\n${e.n.idee}`,
    (e.n.constat || e.n.eclairage || e.n.esperance) && `4. LE PARTAGE EN 3 TEMPS\n• Constat : ${e.n.constat}\n• Éclairage : ${e.n.eclairage}\n• Espérance : ${e.n.esperance}`,
    (e.public || e.n.illustration) && `5. PUBLIC ET IMAGE\n${e.public}${e.n.illustration ? `\n${e.n.illustration}` : ''}`,
    e.res && `VÉRIFICATION\n✓ ${e.res.solide.join('\n✓ ')}${e.res.vigilance.length ? `\n! ${e.res.vigilance.join('\n! ')}` : ''}`,
    e.res && `MON PARTAGE\n${plainText(e.res.partage)}`
  ].filter(Boolean).join('\n\n');

  const champ = (k: keyof Notes, label: string, ph: string, rows = 3) => (
    <label className="at-f">
      <span>{label}</span>
      <textarea className="field" rows={rows} value={e.n[k]} placeholder={ph} onChange={ev => setN(k, ev.target.value)} />
    </label>
  );
  const aide = (etape: string, notes: string) => (
    <Aide etape={etape} refs={refs} theme={e.theme} notes={notes} toutes={e.n} publicC={e.public} onUse={utiliser} />
  );

  return (
    <div className="atelier">
      <div className="card pad at-top">
        <h2>Préparer un message</h2>
        <p className="ix-meta">Méditer un thème à travers plusieurs passages, puis préparer une prédication ou un partage fidèle au texte.</p>
        <div className="seg at-seg">
          <button className={e.phase === 'theme' ? 'on' : ''} onClick={() => garder({ phase: 'theme' })}>1. Thème et passages</button>
          <button className={e.phase === 'atelier' ? 'on' : ''} disabled={!e.refs.length} onClick={() => garder({ phase: 'atelier' })}>2. Méditer et préparer</button>
          <button onClick={nouveau}>Nouveau</button>
        </div>
      </div>

      {err === 'cle' && (
        <div className="card pad"><p>Ajoute ta clé Gemini gratuite pour préparer ton message.</p><button className="btn sm primary" onClick={openAiSetup}>Configurer mon assistant IA</button></div>
      )}
      {err && err !== 'cle' && <div className="card pad"><p className="md-err">{err}</p></div>}

      {e.phase === 'theme' && (
        <>
          <Pli className="card pad" ouvert={false} titre={<>Quel thème médites-tu ?</>} apercu={e.theme || 'Le couple, le pardon, la confiance face à la peur…'}>
            <p className="ix-meta">Je te propose des chapitres de toute la Bible. Coche ceux que tu veux méditer ensemble.</p>
            <form className="at-row" onSubmit={ev => { ev.preventDefault(); chercher(e.theme); }}>
              <input className="field" value={e.theme} onChange={ev => garder({ theme: ev.target.value })} placeholder="Mon thème…" />
              <button className="btn primary" disabled={!e.theme.trim() || busy === 'themes'}>Trouver</button>
            </form>
            <div className="at-chips">{IDEES.map(i => <button key={i} className="chip" onClick={() => chercher(i)}>{i}</button>)}</div>
          </Pli>

          <Pli className="card pad" ouvert={false} titre={<>Ajouter un passage précis</>} apercu="Un verset, un chapitre ou le chapitre que tu lis">
            <form className="at-row" onSubmit={ev => { ev.preventDefault(); ajouter(); }}>
              <input className="field" value={ajout} onChange={ev => { setAjout(ev.target.value); setAjoutErr(''); }} placeholder="Ex. Romains 8.28-39" />
              <button className="btn" disabled={!ajout.trim()}>Ajouter</button>
            </form>
            {ajoutErr && <p className="md-err" style={{ marginTop: 6 }}>{ajoutErr}</p>}
            <button className={`btn sm${estChoisi({ book, chapter, label: `${bookName} ${chapter}` }) ? ' on' : ''}`} style={{ marginTop: 10 }}
                    onClick={() => basculer({ book, chapter, label: `${bookName} ${chapter}` })}>
              {estChoisi({ book, chapter, label: `${bookName} ${chapter}` }) ? '✓' : '＋'} {bookName} {chapter} (le chapitre que tu lis)
            </button>
            {themesChap.length > 0 && (
              <>
                <p className="ix-meta" style={{ marginTop: 12 }}>Ou un thème de ce chapitre :</p>
                <div className="at-chips">
                  {themesChap.map(t => <button key={t} className="chip" onClick={() => mediter([{ book, chapter, label: `${bookName} ${chapter}` }], t)}>{t}</button>)}
                </div>
              </>
            )}
          </Pli>

          {busy === 'themes' && <BookLoader label="Recherche des passages et des versets clés" />}
          {e.passages && busy !== 'themes' && (
            <Pli className="card pad" titre={<>Passages pour méditer · {e.theme}</>} apercu={`${e.passages.length} chapitres proposés`}>
              <p className="ix-meta">Choisis des versets clés ou des chapitres entiers, de plusieurs livres. Lis chaque chapitre en entier : le contexte protège le sens.</p>
              <div className="at-pass">
                {e.passages.map(p => (
                  <div className={`at-p${estChoisi(p) ? ' on' : ''}`} key={`${p.book}-${p.chapter}`}>
                    <b>{p.label}</b>
                    {p.pourquoi && <p>{p.pourquoi}</p>}
                    {p.versets?.length ? (
                      <div className="at-vk">
                        <small>Versets clés · touche pour les choisir</small>
                        <div className="at-chips">
                          {p.versets.map(v => { const pv = passageDe(v); if (!pv) return <span key={v} className="chip">{v}</span>;
                            const on = estChoisi(pv);
                            return <button key={v} className={`chip${on ? ' on' : ''}`} onClick={() => basculer(pv)}>{on ? '✓' : '＋'} {pv.label}</button>; })}
                        </div>
                      </div>
                    ) : null}
                    <div className="at-p-a">
                      <button className="btn sm" onClick={() => onRead(p.book, p.chapter)}>Lire le chapitre</button>
                      <button className={`btn sm${estChoisi(p) ? ' primary' : ''}`} onClick={() => basculer(p)}>{estChoisi(p) ? '✓ Chapitre choisi' : '＋ Tout le chapitre'}</button>
                    </div>
                  </div>
                ))}
              </div>
            </Pli>
          )}

          {e.refs.length > 0 && (
            <div className="card pad at-sel">
              <span className="kicker">Ma méditation · {e.refs.length} passage{e.refs.length > 1 ? 's' : ''}</span>
              <div className="at-chips">
                {e.refs.map(r => <button key={cleP(r)} className="chip on" onClick={() => basculer(r)} aria-label={`Retirer ${r.label}`}>{r.label} ✕</button>)}
              </div>
              <button className="btn primary" style={{ marginTop: 12, width: '100%' }} onClick={() => mediter()}>Méditer {e.refs.length > 1 ? 'ces passages' : 'ce passage'} ›</button>
            </div>
          )}
        </>
      )}

      {e.phase === 'atelier' && e.refs.length > 0 && (
        <>
          <Pli className="card pad" ouvert={false} titre={<>Mes passages{e.theme ? ` · ${e.theme}` : ''}</>} apercu={titreRefs}>
            <div className="at-pass">
              {e.refs.map(r => (
                <div className="at-p" key={cleP(r)}>
                  <b>{r.label}</b>
                  {r.versets?.length ? <small>Versets clés : {r.versets.join(' · ')}</small> : null}
                  <div className="at-p-a"><button className="btn sm" onClick={() => onRead(r.book, r.chapter)}>Lire {r.label} ›</button></div>
                </div>
              ))}
            </div>
            <button className="linkbtn" style={{ marginTop: 8 }} onClick={() => garder({ phase: 'theme' })}>‹ Changer de thème ou de passages</button>
            <label className="md-check" style={{ marginTop: 10 }}>
              <input type="checkbox" checked={e.lu} onChange={ev => garder({ lu: ev.target.checked })} />
              <span><b>J’ai lu les passages en entier.</b> Indispensable pour saisir ce qui précède et ce qui suit, et ne pas sortir un verset de son contexte.</span>
            </label>
          </Pli>

          <div className="card pad at-plan">
            <div className="at-prog"><span style={{ width: `${remplis * 20}%` }} /></div>
            <p className="ix-meta">{remplis} / 5 étapes remplies · sauvegarde automatique</p>
            <button className="btn" disabled={busy === 'plan'} onClick={proposerPlan}>✦ Proposer un plan pour mon message</button>
            {busy === 'plan' && <BookLoader label="Préparation d’un plan à partir de tes passages" />}
            {planMsg && busy !== 'plan' && <p className="ix-meta" style={{ marginTop: 8 }}>{planMsg}</p>}
          </div>

          <Pli className="card pad at-step" ouvert={false} n={1} fait={!!e.n.observer.trim()} titre="Ce qui est écrit" apercu="Observer le texte sans filtre">
            <p className="ix-meta">Qui parle, qui agit ? Quels mots reviennent ? Quels contrastes (confiance / soupçon, se cacher / être cherché) ? Que se passe-t-il avant et après ?</p>
            {aide('observer', e.n.observer)}
            {champ('observer', 'Les faits du texte', 'Je remarque que…', 4)}
          </Pli>

          <Pli className="card pad at-step" ouvert={false} n={2} fait={!!(e.n.profondeur || e.n.echos).trim()} titre="Sens profond et discernement" apercu="Creuser et relier les passages">
            <p className="ix-meta">Que dévoilent ces passages du cœur humain, des relations, de la grâce de Dieu ? Quel fil les relie ? Distingue ce que dit le texte de ton ressenti.</p>
            {aide('profondeur', `${e.n.observer}\n${e.n.profondeur}`)}
            {champ('profondeur', 'Ce que les passages révèlent en profondeur', 'Ces passages montrent que…')}
            {champ('echos', 'Échos dans d’autres livres de la Bible', 'Ex. Romains 5.8, Psaume 32…', 2)}
          </Pli>

          <Pli className="card pad at-step" ouvert={false} n={3} fait={!!e.n.idee.trim()} titre="L’idée centrale" apercu="Une seule phrase">
            <p className="ix-meta">Le cœur du message en une phrase claire. Test : peux-tu la dire naturellement autour d’un café ?</p>
            {aide('idee', `${e.n.observer}\n${e.n.profondeur}\n${e.n.idee}`)}
            {champ('idee', 'Mon idée centrale', 'En une phrase…', 2)}
          </Pli>

          <Pli className="card pad at-step" ouvert={false} n={4} fait={!!(e.n.constat || e.n.eclairage || e.n.esperance).trim()} titre="Le partage en 3 temps" apercu="Constat, éclairage, espérance">
            {aide('structure', `Idée : ${e.n.idee}\n${e.n.constat}\n${e.n.eclairage}\n${e.n.esperance}`)}
            {champ('constat', '1. Le constat humain (ce qu’on vit tous)', 'Nous connaissons tous…', 2)}
            {champ('eclairage', '2. L’éclairage des passages (ce qu’ils dévoilent)', 'Dans ces passages, Dieu…', 3)}
            {champ('esperance', '3. L’espérance et l’application (ce que ça change aujourd’hui)', 'En Yéshoua, nous pouvons…', 3)}
          </Pli>

          <Pli className="card pad at-step" ouvert={false} n={5} fait={!!(e.public && e.n.illustration.trim())} titre="Une image concrète et le public" apercu={e.public || 'Clarté et proximité'}>
            <p className="ix-meta">À qui vas-tu en parler ?</p>
            <div className="at-chips">{PUBLICS.map(p => <button key={p} className={`chip${e.public === p ? ' on' : ''}`} onClick={() => garder({ public: e.public === p ? '' : p })}>{p}</button>)}</div>
            {aide('image', `Public : ${e.public}\nIdée : ${e.n.idee}\n${e.n.illustration}`)}
            {champ('illustration', 'Une illustration concrète', 'Une image du quotidien qui fait comprendre…', 2)}
          </Pli>

          <div className="at-go">
            <button className="btn primary" disabled={busy === 'partage' || remplis < 2} onClick={generer}>
              {e.res ? 'Refaire mon message et la vérification' : 'Rédiger mon message et vérifier la cohérence doctrinale'}
            </button>
            {remplis < 2 && <p className="ix-meta">Remplis au moins deux étapes (ou propose un plan) pour lancer la rédaction.</p>}
          </div>
          {busy === 'partage' && <BookLoader label="Rédaction du message et vérification doctrinale" />}

          {e.res && busy !== 'partage' && (
            <>
              <Pli className="card pad at-bilan" titre={<>Bilan et cohérence doctrinale</>} apercu={`${e.res.solide.length} point${e.res.solide.length > 1 ? 's' : ''} solide${e.res.solide.length > 1 ? 's' : ''}${e.res.vigilance.length ? ` · ${e.res.vigilance.length} à reprendre` : ''}`}>
                <p className="ix-meta">Fidélité au texte, contexte des passages, grâce plutôt que moralisme, Christ au centre.</p>
                <h4>✓ Ce qui est solide</h4>
                <ul>{e.res.solide.map((x, i) => <li key={i} dangerouslySetInnerHTML={{ __html: joli(x) }} />)}</ul>
                {e.res.vigilance.length > 0 && (
                  <>
                    <h4 className="at-warn">! Points de vigilance à reprendre</h4>
                    <ul>{e.res.vigilance.map((x, i) => <li key={i} dangerouslySetInnerHTML={{ __html: joli(x) }} />)}</ul>
                  </>
                )}
              </Pli>
              <Pli className="card pad at-partage" titre={<>Mon message</>}>
                {e.res.partage.split(/\n+/).filter(Boolean).map((p, i) => <p key={i} dangerouslySetInnerHTML={{ __html: joli(p) }} />)}
                <div className="share-grid" style={{ marginTop: 12 }}>
                  <button className="btn primary sm" onClick={() => partager(`${plainText(e.res!.partage)}\n\n📖 ${titreRefs}`)}>{copie === 'partage' ? 'Copié ✓' : 'Partager ›'}</button>
                  <button className="btn sm" onClick={() => copier(fiche(), 'fiche')}>{copie === 'fiche' ? 'Copié ✓' : 'Copier la fiche complète (Notes)'}</button>
                </div>
              </Pli>
            </>
          )}
        </>
      )}
    </div>
  );
}
