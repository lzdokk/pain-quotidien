'use client';
import BookLoader from './BookLoader';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CHEMIN_COMPRENDRE, CHEMIN_TROUVER, CHEMIN_PRIERE } from '@/lib/reading-guide';
import { useAide } from '@/lib/chapitre-aide';
import PriereComposee, { priereFinale } from './PriereComposee';
import { noterMedite } from '@/lib/med-index';
import { ajouter, entrees, abonner, etiquetteVersets, type EntreeSuivi } from '@/lib/suivi-carnet';
import NeedKey from './NeedKey';
import R from './R';
import PartageParabole from './PartageParabole';
import Pli from './Pli';
import { brut } from '@/lib/brut';
import { useSuivi } from './EtudierProgress';

/**
 * MÉDITER UN CHAPITRE, en suivant le chemin « Comment lire la Bible chaque jour ? » :
 * 1. comprendre (2 questions) ; 2. ce que dit le texte (exemple, ordre, promesse, avertissement…) ;
 * 3. le verset qui me frappe ; 4. pour ma prière (me repentir, remercier, croire et obéir, demander),
 * qui compose MA prière ; 5. aujourd'hui. « Valider » l'ajoute au carnet de suivi.
 * Le brouillon reste sur l'appareil tant qu'il n'est pas validé.
 */
export type Contexte = { id: string; label: string };
type Brouillon = {
  sel: number[]; per: string; confesse: boolean; pra: string; ctx?: string;
  priereIA?: { pour: string; texte: string } | null;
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

function Champ({ label, n, aide, value, onChange, ph }: {
  label: JSX.Element; n: number; aide?: string; value: string; onChange: (v: string) => void; ph?: string;
}) {
  const [voir, setVoir] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const t = ref.current; if (t) { t.style.height = 'auto'; t.style.height = Math.max(70, t.scrollHeight + 2) + 'px'; } }, [value]);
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

export default function Mediter({ book, chapter, bookName, verses, initialSel, contextes, defaut, onClose, onCarnet, onMessage }: {
  book: number; chapter: number; bookName: string;
  verses: Array<{ verse: number; text: string }>;
  initialSel: number[];
  contextes: Contexte[];
  defaut: string;
  onClose: () => void;
  onCarnet: () => void;
  /** Préparer un message de prêche (homilétique) avec les versets choisis. */
  onMessage?: (vs: number[]) => void;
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
      priere: priereFinale(priere, b.priereIA) || undefined
    };
    ajouter(e);
    noterMedite(book, chapter, b.sel, { id: `chap:${e.id}`, kind: 'chapitre' });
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
            <Pli className="md-card md-pick" ouvert titre="Mes versets"
                 apercu={b.sel.length ? `${b.sel.length} verset${b.sel.length > 1 ? 's' : ''} choisi${b.sel.length > 1 ? 's' : ''}` : 'Touche les versets qui te parlent'}>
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
              {onMessage && (
                <button className="md-msg" disabled={!b.sel.length} onClick={() => onMessage([...b.sel].sort((x, y) => x - y))}>
                  <span className="md-msg-ic">✎</span>
                  <span className="md-msg-t"><b>Préparer mon message de prêche</b>
                    <small>{b.sel.length ? `Avec ${b.sel.length > 1 ? 'ces versets' : 'ce verset'} : titre, thème, points, parabole…` : 'Choisis d’abord un ou plusieurs versets'}</small></span>
                  <span className="md-msg-go">›</span>
                </button>
              )}
            </Pli>

            {/* ── L'aide du chapitre ── */}
            <Pli className="md-card md-help" titre="Comprendre ce chapitre"
                 apercu={aide ? (aide.title || brut(aide.resume, 90)) : 'Le contexte, le résumé, où est Jésus'}>
              {aide?.dating && <div className="md-help-h"><span className="md-dating">{aide.dating}</span></div>}
              {aide === undefined && <BookLoader />}
              {aide === null && etat !== 'cle' && (
                <>
                  <p className="md-mute">L&rsquo;aide de ce chapitre n&rsquo;est pas encore écrite. Elle se prépare une seule fois, puis elle reste là pour tout le monde.</p>
                  <button className="btn sm primary" disabled={etat === 'prep'} onClick={() => preparer()}>
                    {etat === 'prep' ? 'Préparation… (30 s environ)' : '✦ Préparer l’aide de ce chapitre'}
                  </button>
                  {etat === 'err' && <p className="md-err">{msg}</p>}
                </>
              )}
              {aide === null && etat === 'cle' && <NeedKey what="l’aide de ce chapitre" msg={msg || undefined} />}
              {aide && (
                <>
                  {aide.title && <h3 className="md-help-t">{aide.title}</h3>}
                  {aide.contexte && <p className="md-resume"><b>Le contexte : </b><R t={aide.contexte} /></p>}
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
            </Pli>

            <p className="md-esprit">D&rsquo;abord, prie : demande à l&rsquo;Esprit de t&rsquo;aider à comprendre sa Parole. Puis lis le passage avec soin.</p>

            {/* ── 1. Comprendre ── */}
            <Pli className="md-card" n={1} fait={CHEMIN_COMPRENDRE.some(([k]) => !!(b.r[k] ?? '').trim())} titre="Comprendre le passage" apercu={'Les questions pour bien saisir le texte'}>
              {CHEMIN_COMPRENDRE.map(([k, q], i) => (
                <Champ key={k} n={i + 1} label={<b>{q}</b>} aide={aide?.comprendre?.[k]} value={b.r[k] ?? ''} onChange={v => setR(k, v)} />
              ))}
            </Pli>

            {/* ── 2. Ce que dit le texte ── */}
            <Pli className="md-card" n={2} fait={CHEMIN_TROUVER.some(([k]) => !!(b.r[k] ?? '').trim())} titre="Ce que le texte me dit" apercu={'Un exemple, un ordre, une promesse, une vérité…'}>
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
                  {aide?.trouver?.[k] && <div className="md-aide md-piste"><b>Piste :</b> <R t={aide.trouver[k]} /></div>}
                  <textarea className="md-ta" rows={2} value={b.r[k] ?? ''} placeholder={k === 'echos' ? 'Ex. Jean 3.16, Psaume 23…' : 'Ce que je trouve…'}
                            onChange={e => setR(k, e.target.value)} />
                </div>
              ))}
            </Pli>

            {/* ── 3. Le verset qui me frappe ── */}
            <Pli className="md-card" n={3} fait={!!b.per.trim()} titre="Le verset qui me frappe le plus" apercu={choisis.length ? `${bookName} ${chapter}.${etiquetteVersets(choisis)}` : 'Je le redis pour moi et je le proclame'}>
              {!choisis.length && aide?.verset?.ref && (
                <p className="md-mute">Suggestion : <b>{aide.verset.ref}</b>{aide.verset.pourquoi ? ` — ${aide.verset.pourquoi}` : ''}</p>
              )}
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
            </Pli>

            {/* ── 4. Pour ma prière ── */}
            <Pli className="md-card" n={4} fait={CHEMIN_PRIERE.some(([k]) => !!(b.r[k] ?? '').trim())} titre="Pour ma prière, Dieu me montre quelque chose…" apercu={'Ma prière avec mes mots, tirée du passage'}>
              {CHEMIN_PRIERE.map(([k, q, ph], i) => (
                <Champ key={k} n={i + 1} label={<b>{q}</b>} aide={aide?.priere?.[k]} value={b.r[k] ?? ''} ph={ph} onChange={v => setR(k, v)} />
              ))}
              <PriereComposee brouillon={priere} propre={b.priereIA} onPropre={pp => maj({ priereIA: pp })}
                              refLabel={choisis.length ? `${bookName} ${chapter}.${etiquetteVersets(choisis)}` : undefined}
                              verset={choisis.map(([, t]) => t).join(' ') || undefined} />
            </Pli>

            {/* ── 5. Aujourd'hui ── */}
            <Pli className="md-card" n={5} fait={!!b.pra.trim()} titre="Aujourd’hui" apercu={'Je le vis et je le redis à quelqu’un'}>
              <Champ n={1} label={<><b>J&rsquo;y pense pendant la journée</b>, je le redis à quelqu&rsquo;un et j&rsquo;obéis</>} value={b.pra}
                     ph="Aujourd’hui, je… / Je le redirai à…" onChange={v => maj({ pra: v })} />
            </Pli>

            <Pli className="md-card" ouvert={false} titre="Partager ce chapitre" apercu="Une petite parabole et un court message, selon la personne">
              <PartageParabole cle={`chap-${book}-${chapter}`}
                               refLabel={choisis.length ? `${bookName} ${chapter}.${etiquetteVersets(choisis)}` : `${bookName} ${chapter}`}
                               chapitre={!choisis.length}
                               texte={choisis.length ? choisis.map(([, t]) => t).join(' ') : verses.map(v => `${v.verse} ${v.text}`).join(' ')}
                               notes={[b.per, b.pra, ...Object.values(b.r)].map(x => String(x ?? '').trim()).filter(Boolean).join('\n')} />
            </Pli>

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
