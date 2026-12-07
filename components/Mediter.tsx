'use client';
import BookLoader from './BookLoader';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CHEMIN_COMPRENDRE, CHEMIN_TROUVER, CHEMIN_PRIERE } from '@/lib/reading-guide';
import { ficheChapitre } from '@/lib/fiches-chapitres';
import { aiFetch } from '@/lib/ai-key';
import { ajouter, entrees, abonner, etiquetteVersets, type EntreeSuivi } from '@/lib/suivi-carnet';
import NeedKey from './NeedKey';
import R from './R';
import { useSuivi } from './EtudierProgress';

/**
 * MÉDITER UN CHAPITRE, en suivant le chemin « Comment lire la Bible chaque jour ? » :
 * 1. comprendre (2 questions) ; 2. ce que dit le texte (exemple, ordre, promesse, avertissement…) ;
 * 3. le verset qui me frappe ; 4. pour ma prière (me repentir, remercier, croire et obéir, demander),
 * qui compose MA prière ; 5. aujourd'hui. « Valider » l'ajoute au carnet de suivi.
 * Le brouillon reste sur l'appareil tant qu'il n'est pas validé.
 */
export type Contexte = { id: string; label: string };
type Aide = {
  title?: string; dating?: string; resume: string;
  blocs: Array<[string, string]>; questions: string[]; jesus: string[]; etapes: string[];
  parler?: { phrase: string; question: string };
};
type Brouillon = {
  sel: number[]; per: string; confesse: boolean; pra: string; ctx?: string;
  r: Record<string, string>;        // réponses du chemin (sujet, dieu, exemple…, repentir…)
  ouverts: string[];                // ce que j'ai trouvé dans le texte (cases touchées)
};
const VIDE: Brouillon = { sel: [], per: '', confesse: false, pra: '', r: {}, ouverts: [] };

/** MA prière, composée à partir de mes réponses (sans IA) : adorer, confesser, remercier, croire, demander. */
export function composerPriere(r: Record<string, string>, per: string) {
  const t = (k: string) => (r[k] ?? '').trim().replace(/[.\s]+$/, '');
  const l: string[] = ['Seigneur, je t’adore.'];
  if (per.trim()) l.push(per.trim().replace(/\s+$/, ''));
  if (t('repentir')) l.push(`Je te confesse : ${t('repentir')}. Merci de me pardonner et de me relever.`);
  if (t('remercier')) l.push(`Merci pour ${t('remercier').replace(/^merci (pour|de)\s*/i, '')}.`);
  if (t('croire')) l.push(`Je crois ta Parole et je veux t’obéir : ${t('croire')}.`);
  if (t('demander')) {
    const d = t('demander').replace(/^je te demande\s*:?\s*/i, '');
    l.push(/^(de |d’|d'|que |qu’|qu')/i.test(d) ? `Je te demande ${d}.` : `Je te demande : ${d}.`);
  }
  if (l.length === 1) return '';
  l.push('Au nom de Yéshoua (Jésus), amen.');
  return l.join('\n');
}

/** L'aide d'un chapitre : la fiche écrite à la main si elle existe, sinon celle préparée à la demande. */
function useAide(book: number, chapter: number) {
  const fixe = ficheChapitre(book, chapter);
  const [aide, setAide] = useState<Aide | null | undefined>(undefined);
  const [etat, setEtat] = useState<'' | 'prep' | 'cle' | 'err'>('');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let vivant = true;
    setEtat(''); setMsg('');
    if (fixe) { setAide({ ...fixe }); return; }
    setAide(undefined);
    fetch(`/api/chapitre?b=${book}&c=${chapter}`).then(r => r.ok ? r.json() : null)
      .then(j => { if (vivant) setAide(j ? norm(j) : null); }).catch(() => vivant && setAide(null));
    return () => { vivant = false; };
  }, [book, chapter]); // eslint-disable-line react-hooks/exhaustive-deps
  const preparer = async () => {
    setEtat('prep');
    try {
      const r = await aiFetch('/api/chapitre', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ book, chapter }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j) { setAide(norm(j)); setEtat(''); return; }
      if (j?.needKey) { setEtat('cle'); setMsg(j.error ?? ''); return; }
      setEtat('err'); setMsg(j?.error ?? 'La préparation a échoué, réessaie.');
    } catch { setEtat('err'); setMsg('La préparation a échoué, réessaie.'); }
  };
  useEffect(() => {
    const on = () => { if (etat === 'cle') preparer(); };
    window.addEventListener('pq-ai-key', on);
    return () => window.removeEventListener('pq-ai-key', on);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  return { aide, etat, msg, preparer };
}
const norm = (j: any): Aide => ({
  title: j.title, dating: j.dating, resume: j.resume ?? '',
  blocs: (j.blocs ?? []).map((b: any) => Array.isArray(b) ? b : [b.v, b.idee]),
  questions: j.questions ?? [], jesus: j.jesus ?? [],
  // « 1. Choisir : … » → « … » (le numéro et le nom de l'étape sont déjà affichés)
  etapes: (j.etapes ?? []).map((x: string) => String(x).replace(/^\s*\d+\s*[.)]\s*[^:]{2,24}:\s*/, '')), parler: j.parler
});

function Champ({ label, n, aide, value, onChange, ph }: {
  label: JSX.Element; n: number; aide?: string; value: string; onChange: (v: string) => void; ph?: string;
}) {
  const [voir, setVoir] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const t = ref.current; if (t) { t.style.height = 'auto'; t.style.height = Math.max(54, t.scrollHeight) + 'px'; } }, [value]);
  return (
    <div className="md-champ">
      <div className="md-l"><span className="md-n">{n}</span><span className="md-lt">{label}</span>
        {aide && <button type="button" className={`md-aide-b${voir ? ' on' : ''}`} onClick={() => setVoir(v => !v)}>{voir ? 'Masquer l’aide' : 'Aide'}</button>}
      </div>
      {voir && aide && <div className="md-aide"><R t={aide} /></div>}
      <textarea ref={ref} className="md-ta" rows={2} value={value} placeholder={ph ?? 'Ma réponse…'} onChange={e => onChange(e.target.value)} />
    </div>
  );
}

export default function Mediter({ book, chapter, bookName, verses, initialSel, contextes, defaut, onClose, onCarnet }: {
  book: number; chapter: number; bookName: string;
  verses: Array<{ verse: number; text: string }>;
  initialSel: number[];
  contextes: Contexte[];
  defaut: string;
  onClose: () => void;
  onCarnet: () => void;
}) {
  const cle = `pq-med-${book}-${chapter}`;
  const [b, setB] = useState<Brouillon>(VIDE);
  const [fait, setFait] = useState<EntreeSuivi | null>(null);
  const [aideOuverte, setAideOuverte] = useState(false);
  const [nb, setNb] = useState(0);
  const { aide, etat, msg, preparer } = useAide(book, chapter);
  const { lire } = useSuivi();
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let d: Brouillon = { ...VIDE };
    try { const j = JSON.parse(localStorage.getItem(cle) || 'null'); if (j) d = { ...VIDE, ...j, r: { ...(j.r ?? {}) }, ouverts: j.ouverts ?? [] }; } catch {}
    if (initialSel.length) d.sel = [...new Set([...d.sel, ...initialSel])].sort((x, y) => x - y);
    setB(d); setFait(null);
  }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const f = () => setNb(entrees().length); f(); return abonner(f); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  const maj = (n: Partial<Brouillon>) => {
    setB(prev => {
      const v = { ...prev, ...n };
      try { localStorage.setItem(cle, JSON.stringify(v)); window.dispatchEvent(new Event('pq-med')); } catch {}
      return v;
    });
  };
  const ctx = contextes.find(c => c.id === (b.ctx ?? defaut)) ?? contextes[0];
  const choisis = useMemo(() => b.sel.map(n => [n, verses.find(v => v.verse === n)?.text ?? ''] as [number, string]), [b.sel, verses]);
  const rempli = b.sel.length > 0 || Object.values(b.r).some(x => x.trim()) || !!b.per.trim() || !!b.pra.trim() || b.confesse;
  const priere = composerPriere(b.r, b.per);
  const setR = (k: string, v: string) => maj({ r: { ...b.r, [k]: v } });
  const [copiee, setCopiee] = useState(false);

  const valider = () => {
    const e: EntreeSuivi = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      t: Date.now(),
      parcours: { id: ctx.id, label: ctx.label },
      book, chapter, ref: `${bookName} ${chapter}`,
      versets: choisis,
      questions: [],
      etapes: { paraphraser: '', personnaliser: b.per.trim(), confesser: '', confesse: b.confesse, examiner: '', pratiquer: b.pra.trim() },
      reponses: [
        ...CHEMIN_COMPRENDRE.map(([k, q]) => [q, b.r[k] ?? ''] as [string, string]),
        ...CHEMIN_TROUVER.map(([k, t, d]) => [`${t} ${d}`, b.r[k] ?? ''] as [string, string]),
        ['Le verset pour moi', b.per],
        ...CHEMIN_PRIERE.map(([k, q]) => [`Ce que Dieu me montre ${q.charAt(0).toLowerCase()}${q.slice(1)}`, b.r[k] ?? ''] as [string, string]),
        ['Aujourd’hui', b.pra]
      ].map(([q, a]) => [q, a.trim()] as [string, string]).filter(([, a]) => a),
      priere: priere || undefined
    };
    ajouter(e);
    lire(book, chapter); // méditer un chapitre le compte comme lu
    try { localStorage.removeItem(cle); window.dispatchEvent(new Event('pq-med')); } catch {}
    setB({ ...VIDE, ctx: b.ctx });
    setFait(e);
    requestAnimationFrame(() => document.querySelector('.md-sheet')?.scrollTo({ top: 0, behavior: 'smooth' }));
  };

  const toggle = (n: number) => maj({ sel: b.sel.includes(n) ? b.sel.filter(x => x !== n) : [...b.sel, n].sort((x, y) => x - y) });

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="rsheet-back" onClick={onClose}>
      <div className="rsheet md-sheet" onClick={e => e.stopPropagation()} role="dialog" aria-label={`Méditer ${bookName} ${chapter}`}>
        <div className="rsheet-grip" />
        <div className="md-top">
          <div>
            <span className="kicker">Méditer</span>
            <h2 className="md-title">{bookName} {chapter}</h2>
          </div>
          <button className="vbar-x" onClick={onClose} aria-label="Fermer">✕</button>
        </div>

        {fait ? (
          <div className="md-ok">
            <div className="md-ok-i">✓</div>
            <h3>Ajouté à ton carnet de suivi</h3>
            <p>{fait.ref}{fait.versets.length ? ` · v. ${etiquetteVersets(fait.versets)}` : ''} · {fait.parcours.label}</p>
            <div className="share-grid">
              <button className="btn primary" onClick={onCarnet}>Voir mon carnet ›</button>
              <button className="btn" onClick={onClose}>Fermer</button>
            </div>
          </div>
        ) : (
          <>
            <div className="md-ctx">
              <span className="md-ctx-l">Dans le cadre de</span>
              <div className="md-ctx-chips">
                {contextes.map(c => (
                  <button key={c.id} className={`ix-chip${c.id === ctx.id ? ' on' : ''}`} onClick={() => maj({ ctx: c.id })}>{c.label}</button>
                ))}
              </div>
            </div>

            {/* ── Les versets, tout de suite : on les touche puis on reprend la lecture ── */}
            <section className="md-card md-pick">
              <div className="md-k">Mes versets</div>
              <p className="md-mute">Touche les versets qui te parlent, puis continue ta lecture : ta méditation t&rsquo;attend.</p>
              <div className="md-vgrid md-vgrid-top">
                {verses.map(v => (
                  <button key={v.verse} className={`md-v${b.sel.includes(v.verse) ? ' on' : ''}`} onClick={() => toggle(v.verse)}
                          aria-pressed={b.sel.includes(v.verse)} title={v.text.slice(0, 80)}>{v.verse}</button>
                ))}
              </div>
              <div className="md-pick-a">
                <span>{b.sel.length ? `${b.sel.length} verset${b.sel.length > 1 ? 's' : ''} : v. ${etiquetteVersets(choisis)}` : 'Aucun verset choisi'}</span>
                <button className="btn sm primary" onClick={onClose}>Continuer ma lecture ›</button>
              </div>
            </section>

            {/* ── L'aide du chapitre ── */}
            <section className="md-card md-help">
              <div className="md-help-h">
                <span className="kicker">Comprendre ce chapitre</span>
                {aide?.dating && <span className="md-dating">{aide.dating}</span>}
              </div>
              {aide === undefined && <BookLoader />}
              {aide === null && etat !== 'cle' && (
                <>
                  <p className="md-mute">L&rsquo;aide de ce chapitre n&rsquo;est pas encore écrite. Elle se prépare une seule fois, puis elle reste là pour tout le monde.</p>
                  <button className="btn sm primary" disabled={etat === 'prep'} onClick={preparer}>
                    {etat === 'prep' ? 'Préparation… (30 s environ)' : '✦ Préparer l’aide de ce chapitre'}
                  </button>
                  {etat === 'err' && <p className="md-err">{msg}</p>}
                </>
              )}
              {aide === null && etat === 'cle' && <NeedKey what="l’aide de ce chapitre" msg={msg || undefined} />}
              {aide && (
                <>
                  {aide.title && <h3 className="md-help-t">{aide.title}</h3>}
                  <p className="md-resume"><R t={aide.resume} /></p>
                  {aideOuverte && (
                    <>
                      {aide.blocs.length > 0 && (
                        <dl className="pe-dl md-blocs">{aide.blocs.map(([v, i]) => <div className="pe-row" key={v}><dt>v. {v}</dt><dd>{i}</dd></div>)}</dl>
                      )}
                      {aide.jesus.length > 0 && <ul className="pe-q md-jesus">{aide.jesus.map((x, i) => <li key={i}><R t={x} /></li>)}</ul>}
                      {aide.parler?.phrase && (
                        <p className="md-parler"><b>Pour en parler :</b> {aide.parler.phrase}{aide.parler.question ? <><br /><b>Question à poser :</b> {aide.parler.question}</> : null}</p>
                      )}
                    </>
                  )}
                  <button className="linkbtn md-more" onClick={() => setAideOuverte(o => !o)}>
                    {aideOuverte ? 'Réduire ‹' : 'Le découpage, où est Jésus, pour en parler ›'}
                  </button>
                </>
              )}
            </section>

            <p className="md-esprit">D&rsquo;abord, prie : demande à l&rsquo;Esprit de t&rsquo;aider à comprendre sa Parole. Puis lis le passage avec soin.</p>

            {/* ── 1. Comprendre ── */}
            <section className="md-card">
              <div className="md-k">1 · Comprendre le passage</div>
              {CHEMIN_COMPRENDRE.map(([k, q], i) => (
                <Champ key={k} n={i + 1} label={<b>{q}</b>} value={b.r[k] ?? ''} onChange={v => setR(k, v)} />
              ))}
            </section>

            {/* ── 2. Ce que dit le texte ── */}
            <section className="md-card">
              <div className="md-k">2 · Ce que le texte me dit</div>
              <p className="md-mute">Touche ce que tu trouves dans le passage, puis écris-le. Un seul suffit.</p>
              <div className="md-find">
                {CHEMIN_TROUVER.map(([k, t, d]) => {
                  const on = b.ouverts.includes(k) || !!(b.r[k] ?? '').trim();
                  return (
                    <button key={k} className={`md-find-b${on ? ' on' : ''}`} aria-pressed={on}
                            onClick={() => maj({ ouverts: on && !(b.r[k] ?? '').trim() ? b.ouverts.filter(x => x !== k) : [...new Set([...b.ouverts, k])] })}>
                      <b>{t}</b><span>{d}</span>
                    </button>
                  );
                })}
              </div>
              {CHEMIN_TROUVER.filter(([k]) => b.ouverts.includes(k) || (b.r[k] ?? '').trim()).map(([k, t, d]) => (
                <div className="md-champ" key={k}>
                  <div className="md-l"><span className="md-lt"><b>{t}</b> {d}</span></div>
                  <textarea className="md-ta" rows={2} value={b.r[k] ?? ''} placeholder={k === 'echos' ? 'Ex. Jean 3.16, Psaume 23…' : 'Ce que je trouve…'}
                            onChange={e => setR(k, e.target.value)} />
                </div>
              ))}
            </section>

            {/* ── 3. Le verset qui me frappe ── */}
            <section className="md-card">
              <div className="md-k">3 · Le verset qui me frappe le plus</div>
              {!choisis.length && (
                <p className="md-mute">Choisis-le dans <button className="linkbtn" onClick={() => document.querySelector('.md-sheet')?.scrollTo({ top: 0, behavior: 'smooth' })}>« Mes versets »</button>, en haut.</p>
              )}
              {choisis.length > 0 && (
                <div className="md-quote">
                  {choisis.map(([n, txt]) => <p key={n}><sup>{n}</sup> {txt}</p>)}
                  <span>{bookName} {chapter}.{etiquetteVersets(choisis)}</span>
                </div>
              )}
              <Champ n={1} label={<><b>Je le redis pour moi</b>, à la première personne</>} value={b.per} ph="Seigneur, tu es… / Tu me dis que…" onChange={v => maj({ per: v })} />
              <label className="md-check">
                <input type="checkbox" checked={b.confesse} onChange={e => maj({ confesse: e.target.checked })} />
                <span>Je l&rsquo;ai proclamé à haute voix</span>
              </label>
            </section>

            {/* ── 4. Pour ma prière ── */}
            <section className="md-card">
              <div className="md-k">4 · Pour ma prière, Dieu me montre quelque chose…</div>
              {CHEMIN_PRIERE.map(([k, q, ph], i) => (
                <Champ key={k} n={i + 1} label={<b>{q}</b>} value={b.r[k] ?? ''} ph={ph} onChange={v => setR(k, v)} />
              ))}
              {priere && (
                <div className="md-priere">
                  <div className="md-k">Ma prière</div>
                  {priere.split('\n').map((l, i) => <p key={i}>{l}</p>)}
                  <button className="btn sm" onClick={() => { navigator.clipboard?.writeText(priere); setCopiee(true); setTimeout(() => setCopiee(false), 1500); }}>
                    {copiee ? 'Copiée ✓' : 'Copier ma prière'}
                  </button>
                </div>
              )}
            </section>

            {/* ── 5. Aujourd'hui ── */}
            <section className="md-card">
              <div className="md-k">5 · Aujourd&rsquo;hui</div>
              <Champ n={1} label={<><b>J&rsquo;y pense pendant la journée</b>, je le redis à quelqu&rsquo;un et j&rsquo;obéis</>} value={b.pra}
                     ph="Aujourd’hui, je… / Je le redirai à…" onChange={v => maj({ pra: v })} />
            </section>

            <p className="md-priv">Brouillon gardé sur cet appareil jusqu&rsquo;à la validation. Le carnet est privé et synchronisé avec ton compte.</p>
            <div className="md-foot">
              <button className="btn primary md-valider" disabled={!rempli} onClick={valider}>Valider · ajouter au carnet</button>
              <button className="linkbtn" onClick={onCarnet}>Mon carnet{nb ? ` (${nb})` : ''} ›</button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
