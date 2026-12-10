'use client';
import { useEffect, useRef, useState } from 'react';
import { aiFetch, openAiSetup } from '@/lib/ai-key';
import { getRemote, putRemote } from '@/lib/etude-sync';
import { getChapterStudy } from '@/lib/study-client';
import { rich } from '@/lib/rich';
import { plainText } from '@/lib/meditation-text';
import BookLoader from './BookLoader';

/**
 * ATELIER HOMILÉTIQUE (onglet « Atelier » du lecteur)
 * Phase 1 : un thème → les chapitres entiers à lire et leurs versets clés (ou le chapitre en cours et ses thèmes).
 * Phase 2 : 5 étapes guidées (avec une aide « ? » propre au chapitre), le public, puis la rédaction
 * du partage avec une vérification doctrinale. Sauvegarde automatique (appareil + compte).
 */
type Passage = { book: number; chapter: number; label: string; pourquoi?: string; versets?: string[] };
type Notes = { observer: string; profondeur: string; echos: string; idee: string; constat: string; eclairage: string; esperance: string; illustration: string };
type Res = { solide: string[]; vigilance: string[]; partage: string };
type Etat = {
  phase: 'theme' | 'atelier'; theme: string; passages: Passage[] | null; ref: Passage | null;
  lu: boolean; n: Notes; public: string; res: Res | null; t?: number;
};
const NOTES0: Notes = { observer: '', profondeur: '', echos: '', idee: '', constat: '', eclairage: '', esperance: '', illustration: '' };
const ETAT0: Etat = { phase: 'theme', theme: '', passages: null, ref: null, lu: false, n: NOTES0, public: '', res: null };
const IDEES = ['Le couple et la responsabilité', 'La grâce et la honte', 'Le pardon', 'La confiance face à la peur', 'La sagesse', 'L’identité en Christ'];
const PUBLICS = ['Proche croyant (habitué à la Bible)', 'Ami curieux (peu familier avec la Bible)', 'Personne en difficulté ou couple en tension', 'Petit groupe de maison'];
const KEY = 'atelier';
const joli = (x: string) => rich(x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));

function Aide({ etape, ref, theme, notes }: { etape: string; ref: string; theme: string; notes: string }) {
  const [open, setOpen] = useState(false);
  const [pistes, setPistes] = useState<string[] | null>(null);
  const [etat, setEtat] = useState<'' | 'prep' | 'cle' | 'err'>('');
  const charger = async () => {
    setOpen(true);
    if (pistes || etat === 'prep') return;
    setEtat('prep');
    try {
      const r = await aiFetch('/api/atelier', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'aide', etape, ref, theme, notes }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.pistes) { setPistes(j.pistes); setEtat(''); return; }
      setEtat(j?.needKey ? 'cle' : 'err');
    } catch { setEtat('err'); }
  };
  return (
    <>
      <button className="at-q" onClick={() => (open ? setOpen(false) : charger())} aria-expanded={open} title="Une aide pour cette étape">?</button>
      {open && (
        <div className="at-aide">
          {etat === 'prep' && <p className="ix-meta">Je regarde ce chapitre…</p>}
          {etat === 'cle' && <p className="ix-meta">Ajoute ta clé Gemini gratuite pour l’aide. <button className="linkbtn" onClick={openAiSetup}>Configurer</button></p>}
          {etat === 'err' && <p className="ix-meta">L’aide n’a pas pu venir. <button className="linkbtn" onClick={() => { setEtat(''); setPistes(null); charger(); }}>Réessayer</button></p>}
          {pistes && <ul>{pistes.map((p, i) => <li key={i} dangerouslySetInnerHTML={{ __html: joli(p) }} />)}</ul>}
        </div>
      )}
    </>
  );
}

export default function Atelier({ book, chapter, bookName, onRead }: {
  book: number; chapter: number; bookName: string; onRead: (b: number, c: number) => void;
}) {
  const [e, setE] = useState<Etat>(ETAT0);
  const eRef = useRef(e); eRef.current = e;
  const [busy, setBusy] = useState<'' | 'themes' | 'partage'>('');
  const [err, setErr] = useState<'' | 'cle' | string>('');
  const [themesChap, setThemesChap] = useState<string[]>([]);
  const [copie, setCopie] = useState('');
  const sync = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let loc: Etat | null = null;
    try { loc = JSON.parse(localStorage.getItem('pq-' + KEY) || 'null'); } catch {}
    if (loc) setE({ ...ETAT0, ...loc, n: { ...NOTES0, ...loc.n } });
    getRemote(KEY).then(r => {
      if (!r) return;
      try { const rem = JSON.parse(r.body) as Etat; if (!loc || (rem.t ?? 0) > (loc.t ?? 0)) setE({ ...ETAT0, ...rem, n: { ...NOTES0, ...rem.n } }); } catch {}
    });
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
  const choisir = (p: Passage, theme?: string) => {
    garder({ phase: 'atelier', ref: p, lu: false, res: null, ...(theme !== undefined ? { theme } : {}) });
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  };
  const nouveau = () => garder({ ...ETAT0 });

  const remplis = [e.n.observer, e.n.profondeur || e.n.echos, e.n.idee, e.n.constat || e.n.eclairage || e.n.esperance, e.public && e.n.illustration].filter(x => (x ?? '').trim()).length;
  const generer = async () => {
    if (!e.ref) return;
    setBusy('partage'); setErr('');
    try {
      const r = await aiFetch('/api/atelier', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'partage', ref: e.ref.label, theme: e.theme, notes: e.n, public: e.public }) });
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
    if (nav.share) { try { await nav.share({ title: e.ref?.label, text: txt }); return; } catch (x: any) { if (x?.name === 'AbortError') return; } }
    copier(txt, 'partage');
  };
  const fiche = () => [
    `ATELIER · ${e.ref?.label ?? ''}${e.theme ? ` · ${e.theme}` : ''}`,
    e.ref?.versets?.length ? `Versets clés : ${e.ref.versets.join(', ')}` : '',
    `Chapitre lu en entier : ${e.lu ? 'oui' : 'pas encore'}`,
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
  const ref = e.ref?.label ?? '';

  return (
    <div className="atelier">
      <div className="card pad at-head">
        <span className="kicker">Atelier homilétique</span>
        <h2>Méditer, puis partager le message</h2>
        <p className="ix-meta">1. Explorer un thème dans la Bible · 2. Préparer un partage solide, fidèle au texte, pour tes proches ou tes frères et sœurs.</p>
        <div className="seg at-seg">
          <button className={e.phase === 'theme' ? 'on' : ''} onClick={() => garder({ phase: 'theme' })}>1. Thème</button>
          <button className={e.phase === 'atelier' ? 'on' : ''} disabled={!e.ref} onClick={() => garder({ phase: 'atelier' })}>2. Atelier</button>
          <button onClick={nouveau}>Nouveau</button>
        </div>
      </div>

      {err === 'cle' && (
        <div className="card pad"><p>Ajoute ta clé Gemini gratuite pour utiliser l’atelier.</p><button className="btn sm primary" onClick={openAiSetup}>Configurer mon assistant IA</button></div>
      )}
      {err && err !== 'cle' && <div className="card pad"><p className="md-err">{err}</p></div>}

      {e.phase === 'theme' && (
        <>
          <div className="card pad">
            <div className="md-k">Phase 1 · Recherche biblique</div>
            <h3 style={{ margin: '4px 0 6px' }}>Quel thème médites-tu ?</h3>
            <p className="ix-meta">Le couple, la responsabilité, le pardon, l’anxiété, la grâce… Je te donne les chapitres entiers à lire et leurs versets clés.</p>
            <form className="at-row" onSubmit={ev => { ev.preventDefault(); chercher(e.theme); }}>
              <input className="field" value={e.theme} onChange={ev => garder({ theme: ev.target.value })} placeholder="Mon thème…" />
              <button className="btn primary" disabled={!e.theme.trim() || busy === 'themes'}>Trouver</button>
            </form>
            <div className="at-chips">{IDEES.map(i => <button key={i} className="chip" onClick={() => chercher(i)}>{i}</button>)}</div>
          </div>

          <div className="card pad">
            <div className="md-k">Ou pars du chapitre que tu lis</div>
            <button className="btn" onClick={() => choisir({ book, chapter, label: `${bookName} ${chapter}` }, '')}>Travailler sur {bookName} {chapter} ›</button>
            {themesChap.length > 0 && (
              <>
                <p className="ix-meta" style={{ marginTop: 12 }}>Les thèmes de ce chapitre :</p>
                <div className="at-chips">
                  {themesChap.map(t => <button key={t} className="chip" onClick={() => choisir({ book, chapter, label: `${bookName} ${chapter}` }, t)}>{t}</button>)}
                </div>
              </>
            )}
          </div>

          {busy === 'themes' && <BookLoader label="Recherche des chapitres et des versets clés" />}
          {e.passages && busy !== 'themes' && (
            <div className="card pad">
              <div className="md-k">Passages recommandés · {e.theme}</div>
              <p className="ix-meta">Lis le chapitre entier avant de lancer l’atelier : le contexte protège le sens.</p>
              <div className="at-pass">
                {e.passages.map(p => (
                  <div className="at-p" key={`${p.book}-${p.chapter}`}>
                    <b>{p.label}</b>
                    {p.pourquoi && <p>{p.pourquoi}</p>}
                    {p.versets?.length ? <small>Versets clés : {p.versets.join(' · ')}</small> : null}
                    <div className="at-p-a">
                      <button className="btn sm" onClick={() => onRead(p.book, p.chapter)}>Lire le chapitre</button>
                      <button className="btn sm primary" onClick={() => choisir(p)}>Choisir pour l’atelier</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {e.phase === 'atelier' && e.ref && (
        <>
          <div className="card pad">
            <div className="md-k">Phase 2 · Atelier · {ref}{e.theme ? ` · ${e.theme}` : ''}</div>
            {e.ref.versets?.length ? <p className="ix-meta">Versets clés : {e.ref.versets.join(' · ')}</p> : null}
            <div className="at-row">
              <button className="btn sm" onClick={() => onRead(e.ref!.book, e.ref!.chapter)}>Lire {ref} ›</button>
              <button className="linkbtn" onClick={() => garder({ phase: 'theme' })}>‹ Changer de thème ou de passage</button>
            </div>
            <label className="md-check" style={{ marginTop: 10 }}>
              <input type="checkbox" checked={e.lu} onChange={ev => garder({ lu: ev.target.checked })} />
              <span><b>J’ai lu le chapitre en entier.</b> Indispensable pour saisir ce qui précède et ce qui suit, et ne pas sortir un verset de son contexte.</span>
            </label>
            <div className="at-prog"><span style={{ width: `${remplis * 20}%` }} /></div>
            <p className="ix-meta">{remplis} / 5 étapes remplies · sauvegarde automatique</p>
          </div>

          <div className="card pad at-step">
            <div className="at-sh"><span className="md-n">1</span><div><b>Ce qui est écrit</b><small>Observer le texte sans filtre</small></div><Aide etape="observer" ref={ref} theme={e.theme} notes={e.n.observer} /></div>
            <p className="ix-meta">Qui parle, qui agit ? Quels mots reviennent ? Quels contrastes (confiance / soupçon, se cacher / être cherché) ? Que se passe-t-il avant et après ?</p>
            {champ('observer', 'Les faits du texte', 'Je remarque que…', 4)}
          </div>

          <div className="card pad at-step">
            <div className="at-sh"><span className="md-n">2</span><div><b>Sens profond et discernement</b><small>Creuser et croiser les passages</small></div><Aide etape="profondeur" ref={ref} theme={e.theme} notes={`${e.n.observer}\n${e.n.profondeur}`} /></div>
            <p className="ix-meta">Que dévoile ce passage du cœur humain, des relations, de la grâce de Dieu ? Distingue ce que dit le texte de ton ressenti.</p>
            {champ('profondeur', 'Ce que le passage révèle en profondeur', 'Ce passage montre que…')}
            {champ('echos', 'Échos dans d’autres livres de la Bible', 'Ex. Romains 5.8, Psaume 32…', 2)}
          </div>

          <div className="card pad at-step">
            <div className="at-sh"><span className="md-n">3</span><div><b>L’idée centrale</b><small>Une seule phrase</small></div><Aide etape="idee" ref={ref} theme={e.theme} notes={`${e.n.observer}\n${e.n.profondeur}\n${e.n.idee}`} /></div>
            <p className="ix-meta">Le cœur du message en une phrase claire. Test : peux-tu la dire naturellement autour d’un café ?</p>
            {champ('idee', 'Mon idée centrale', 'En une phrase…', 2)}
          </div>

          <div className="card pad at-step">
            <div className="at-sh"><span className="md-n">4</span><div><b>Le partage en 3 temps</b><small>Une progression naturelle</small></div><Aide etape="structure" ref={ref} theme={e.theme} notes={`Idée : ${e.n.idee}\n${e.n.constat}\n${e.n.eclairage}\n${e.n.esperance}`} /></div>
            {champ('constat', '1. Le constat humain (ce qu’on vit tous)', 'Nous connaissons tous…', 2)}
            {champ('eclairage', '2. L’éclairage du texte (ce que le passage dévoile)', 'Dans ce chapitre, Dieu…', 3)}
            {champ('esperance', '3. L’espérance et l’application (ce que ça change aujourd’hui)', 'En Yéshoua, nous pouvons…', 3)}
          </div>

          <div className="card pad at-step">
            <div className="at-sh"><span className="md-n">5</span><div><b>Une image concrète et le public</b><small>Clarté et proximité</small></div><Aide etape="image" ref={ref} theme={e.theme} notes={`Public : ${e.public}\nIdée : ${e.n.idee}\n${e.n.illustration}`} /></div>
            <p className="ix-meta">À qui vas-tu en parler ?</p>
            <div className="at-chips">{PUBLICS.map(p => <button key={p} className={`chip${e.public === p ? ' on' : ''}`} onClick={() => garder({ public: e.public === p ? '' : p })}>{p}</button>)}</div>
            {champ('illustration', 'Une illustration concrète', 'Une image du quotidien qui fait comprendre…', 2)}
          </div>

          <div className="at-go">
            <button className="btn primary" disabled={busy === 'partage' || remplis < 2} onClick={generer}>
              {e.res ? 'Refaire mon partage et la vérification' : 'Générer mon partage et vérifier la cohérence doctrinale'}
            </button>
            {remplis < 2 && <p className="ix-meta">Remplis au moins deux étapes pour lancer la rédaction.</p>}
          </div>
          {busy === 'partage' && <BookLoader label="Rédaction du partage et vérification doctrinale" />}

          {e.res && busy !== 'partage' && (
            <>
              <div className="card pad at-bilan">
                <div className="md-k">Bilan et cohérence doctrinale</div>
                <p className="ix-meta">Fidélité au texte, contexte du chapitre, grâce plutôt que moralisme, Christ au centre.</p>
                <h4>✓ Ce qui est solide</h4>
                <ul>{e.res.solide.map((x, i) => <li key={i} dangerouslySetInnerHTML={{ __html: joli(x) }} />)}</ul>
                {e.res.vigilance.length > 0 && (
                  <>
                    <h4 className="at-warn">! Points de vigilance à reprendre</h4>
                    <ul>{e.res.vigilance.map((x, i) => <li key={i} dangerouslySetInnerHTML={{ __html: joli(x) }} />)}</ul>
                  </>
                )}
              </div>
              <div className="card pad at-partage">
                <div className="md-k">Mon partage</div>
                {e.res.partage.split(/\n+/).filter(Boolean).map((p, i) => <p key={i} dangerouslySetInnerHTML={{ __html: joli(p) }} />)}
                <div className="share-grid" style={{ marginTop: 12 }}>
                  <button className="btn primary sm" onClick={() => partager(`${plainText(e.res!.partage)}\n\n📖 ${ref}`)}>{copie === 'partage' ? 'Copié ✓' : 'Partager ›'}</button>
                  <button className="btn sm" onClick={() => copier(fiche(), 'fiche')}>{copie === 'fiche' ? 'Copié ✓' : 'Copier la fiche complète (Notes)'}</button>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
