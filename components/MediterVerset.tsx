'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getRemote, putRemote, delRemote } from '@/lib/etude-sync';
import { SITE_URL } from '@/lib/site';
import { CHEMIN_PRIERE } from '@/lib/reading-guide';
import { noterMedite, oublierMedite } from '@/lib/med-index';
import type { MonPainEtat } from '@/lib/mes-meditations';
import { composerPriere } from './Mediter';
import PriereComposee, { priereFinale } from './PriereComposee';
import VerseShareButton from './VerseShareButton';
import Explain from './Explain';
import Pli from './Pli';
import BookLoader from './BookLoader';
import PartageParabole from './PartageParabole';
import { aiFetch, openAiSetup } from '@/lib/ai-key';
import { rich } from '@/lib/rich';
import { plainText } from '@/lib/meditation-text';
import { parisDate } from '@/lib/date';

/** Texte de l'IA affiché proprement : HTML échappé, seuls gras et italique gardés. */
const joli = (s?: string | null) => rich(String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/&lt;(\/?)(b|strong|i|em)&gt;/gi, (_m, sl, t) => `<${sl}${/^(b|strong)$/i.test(t) ? 'strong' : 'em'}>`));

/**
 * MÉDITER CE VERSET : le même chemin que « Ma méditation du jour », mais pour n'importe quel verset,
 * depuis la bulle du verset, partout dans l'appli.
 * 1. ce que Dieu me dit · 2. le verset pour moi (proclamé) · 3. pour ma prière (×4 → ma prière) · 4. aujourd'hui.
 * Gardé sur l'appareil et sur le compte (clé « medv:<livre>-<chapitre>-<verset> »), et retrouvé dans « Mes méditations ».
 * On l'ouvre avec l'événement « pq-mediter-verset » { book, chapter, verse, bookName, text }.
 */
export type VersetCible = { book: number; chapter: number; verse: number; bookName: string; text: string };
export const cleVerset = (b: number, c: number, v: number) => `medv:${b}-${c}-${v}`;
export const ouvrirMediterVerset = (d: VersetCible) => window.dispatchEvent(new CustomEvent('pq-mediter-verset', { detail: d }));

type Etat = MonPainEtat;
const vide = (): Etat => ({ ri: null, v: null, note: '' });

function Fenetre({ cible, onClose }: { cible: VersetCible; onClose: () => void }) {
  const { book, chapter, verse, bookName, text } = cible;
  const key = cleVerset(book, chapter, verse);
  const refLabel = `${bookName} ${chapter}.${verse}`;
  const [e, setE] = useState<Etat>(vide);
  const eRef = useRef(e); eRef.current = e;
  const [saved, setSaved] = useState(false);
  const [voirMed, setVoirMed] = useState(false);
  const [etat, setEtat] = useState<'' | 'prep' | 'cle' | 'err'>('');
  const [msg, setMsg] = useState('');

  // Reprise : appareil d'abord, puis compte s'il est plus récent.
  useEffect(() => {
    let loc: Etat | null = null;
    try { loc = JSON.parse(localStorage.getItem('pq-' + key) || 'null'); } catch {}
    setE(loc ?? vide());
    setPas(premierVide(loc ?? vide())); // la discussion reprend à la première question sans réponse
    getRemote(key).then(r => {
      if (!r) return;
      try {
        const rem = JSON.parse(r.body) as Etat;
        if (!loc || (rem.t ?? 0) > (loc.t ?? 0)) { setE(rem); localStorage.setItem('pq-' + key, r.body); setPas(p => (p === null || p === 0 ? premierVide(rem) : p)); }
      } catch {}
    });
  }, [key]);

  const garder = (n: Etat, sync = true) => {
    const x: Etat = { ...n, v: verse, ref: refLabel, vt: text, book, chapter, t: Date.now() };
    const ecrit = !!(x.note?.trim() || x.per?.trim() || x.pra?.trim() || Object.values(x.r ?? {}).some(t => t?.trim()));
    setE(x);
    if (!ecrit) return;
    try { localStorage.setItem('pq-' + key, JSON.stringify(x)); } catch {}
    if (sync) { putRemote(key, JSON.stringify(x)); noterMedite(book, chapter, [verse], { id: 'verset:' + key.slice(5), kind: 'verset' }); }
  };

  // Les champs : note (ce que Dieu me dit), per (le verset pour moi), r.* (pour ma prière), pra (aujourd'hui).
  const lire = (x: Etat, k: string) => k.startsWith('r:') ? (x.r?.[k.slice(2)] ?? '') : String((x as any)[k] ?? '');
  const avec = (x: Etat, k: string, v: string): Etat => k.startsWith('r:') ? { ...x, r: { ...(x.r ?? {}), [k.slice(2)]: v } } : { ...x, [k]: v };
  const changer = (k: string, v: string) => { setE(x => avec(x, k, v)); setSaved(false); };

  // Dictée au micro, champ par champ (reconnaissance vocale du navigateur).
  const recRef = useRef<any>(null);
  const [ecoute, setEcoute] = useState<string | null>(null);
  const [micMsg, setMicMsg] = useState('');
  const SR: any = typeof window !== 'undefined' ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : null;
  const colle = (a: string, b: string) => {
    const t = b.trim(); if (!t) return a;
    if (!a.trim()) return t.charAt(0).toUpperCase() + t.slice(1);
    return /[\s(«'’-]$/.test(a) ? a + t : `${a} ${t}`;
  };
  const dicter = (champ: string) => {
    if (ecoute) { recRef.current?.stop(); if (ecoute === champ) return; }
    if (!SR) { setMicMsg('Ton navigateur ne propose pas la dictée ici : touche le micro de ton clavier pour parler.'); return; }
    const rec = new SR();
    rec.lang = 'fr-FR'; rec.continuous = true; rec.interimResults = true;
    const avant = lire(eRef.current, champ);
    const base = avant.trim() ? avant.trimEnd() + ' ' : '';
    let finals = '';
    rec.onresult = (ev: any) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const t = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) finals = colle(finals, t); else interim = colle(interim, t);
      }
      setE(x => avec(x, champ, colle(base + finals, interim).replace(/\s+/g, ' ')));
    };
    rec.onerror = (er: any) => {
      setEcoute(null);
      if (er?.error === 'not-allowed' || er?.error === 'service-not-allowed') setMicMsg('Autorise le micro pour ce site, puis réessaie.');
    };
    rec.onend = () => { setEcoute(c => (c === champ ? null : c)); garder(eRef.current); };
    try { rec.start(); recRef.current = rec; setEcoute(champ); setMicMsg(''); setSaved(false); }
    catch { setMicMsg('La dictée n’a pas pu démarrer : touche le micro de ton clavier pour parler.'); }
  };
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; try { recRef.current?.stop(); } catch {} };
  }, []);

  const champ = ({ k, n, label, ph }: { k: string; n: number; label: JSX.Element; ph?: string }) => (
    <div className="md-champ" key={k}>
      <div className="md-l"><span className="md-n">{n}</span><span className="md-lt">{label}</span>
        <button type="button" className={`mp-mic sm${ecoute === k ? ' on' : ''}`} onClick={() => dicter(k)} aria-pressed={ecoute === k}
                aria-label={ecoute === k ? 'Arrêter la dictée' : 'Parler au lieu d’écrire'}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" />
          </svg>
          {ecoute === k && <span>J’écoute…</span>}
        </button>
      </div>
      <textarea className="md-ta" rows={3} value={lire(e, k)} placeholder={ph ?? 'Ma réponse…'}
                ref={el => { if (el) { el.style.height = 'auto'; el.style.height = Math.max(88, el.scrollHeight + 2) + 'px'; } }}
                onChange={ev => changer(k, ev.target.value)} onBlur={() => garder(eRef.current)} />
    </div>
  );

  const priere = composerPriere(e.r ?? {}, e.per ?? '');
  const rempli = !!(e.note?.trim() || e.per?.trim() || e.pra?.trim() || Object.values(e.r ?? {}).some(x => x?.trim()));
  const lien = `${SITE_URL}/lire?ref=${encodeURIComponent(`${bookName} ${chapter}`)}`;
  /** Annuler : j'ai ouvert ce verset par erreur → tout ce qui a été écrit est effacé. */
  const annuler = () => {
    if (rempli || e.res) { try { if (!window.confirm('Annuler cette méditation ? Ce que tu as écrit sur ce verset sera effacé.')) return; } catch {} }
    try { recRef.current?.stop(); } catch {}
    try { localStorage.removeItem('pq-' + key); } catch {}
    delRemote(key);
    oublierMedite(book, chapter, [verse], 'verset:' + key.slice(5));
    setE(vide());
    onClose();
  };
  // Le pain du jour personnalisé : il suffit de l'étape 1 (ce que je ressens).
  const peutGenerer = !!e.note?.trim();
  const date = parisDate();
  const toutEcrit = (x: Etat) => [
    x.note?.trim() && `Ce que Dieu me dit à travers ce verset : ${x.note.trim()}`,
    x.per?.trim() && `Le verset pour moi : ${x.per.trim()}${x.confesse ? ' (proclamé à haute voix)' : ''}`,
    ...CHEMIN_PRIERE.map(([k, q]) => x.r?.[k]?.trim() && `${q} : ${x.r[k].trim()}`),
    x.pra?.trim() && `Aujourd'hui : ${x.pra.trim()}`
  ].filter(Boolean).join('\n');
  const lancer = async () => {
    if (!peutGenerer) return;
    garder(eRef.current);
    setEtat('prep'); setMsg('');
    try {
      const r = await aiFetch('/api/pain-perso', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ date, ref: refLabel, verse: text, note: toutEcrit(eRef.current) })
      });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.titre) { garder({ ...eRef.current, res: j }); setEtat(''); return; }
      if (j?.needKey) { setEtat('cle'); setMsg(j.error ?? ''); return; }
      setEtat('err'); setMsg(j?.error ?? 'La préparation a échoué, réessaie dans un instant.');
    } catch { setEtat('err'); setMsg('La préparation a échoué, réessaie dans un instant.'); }
  };
  const partage = e.res ? [
    `✍️ ${plainText(e.res.titre)}`,
    ...e.res.pour_toi.map(plainText),
    `À RETENIR AUJOURD’HUI\n${plainText(e.res.a_retenir)}`,
    `MA PRIÈRE\n${plainText(e.res.priere)}`,
    `📖 ${lien}`
  ].join('\n\n') : '';

  // ── Vue « discussion » (par défaut) ou « par étapes » ──
  const [vue, setVue] = useState<'chat' | 'etapes'>('chat');
  useEffect(() => { try { if (localStorage.getItem('pq-med-vue') === 'etapes') setVue('etapes'); } catch {} }, []);
  const choisirVue = (v: 'chat' | 'etapes') => { setVue(v); try { localStorage.setItem('pq-med-vue', v); } catch {} };
  const ETAPES: Array<{ k: string; t: string; q: string; ph: string }> = [
    { k: 'note', t: 'Ce que Dieu me dit', q: 'Qu’est-ce que ce verset te dit aujourd’hui ? Ce qui te touche, ce qui te bouscule…', ph: 'Écris ou parle simplement…' },
    { k: 'per', t: 'Le verset pour moi', q: 'Redis-le pour toi, à la première personne, comme une parole que Dieu t’adresse.', ph: 'Seigneur, tu es… / Tu me dis que…' },
    ...CHEMIN_PRIERE.map(([k, q, ph]) => ({ k: `r:${k}`, t: 'Pour ma prière', q: `Dans ce verset, Dieu te montre-t-il quelque chose ${q.charAt(0).toLowerCase()}${q.slice(1)} ?`, ph })),
    { k: 'pra', t: 'Aujourd’hui', q: 'Comment vas-tu le vivre aujourd’hui ? À qui vas-tu le redire ?', ph: 'Aujourd’hui, je… / Je le redirai à…' }
  ];
  const premierVide = (x: Etat) => { const i = ETAPES.findIndex(st => !lire(x, st.k).trim()); return i < 0 ? ETAPES.length : i; };
  const [pas, setPas] = useState<number | null>(null);
  const ici = pas ?? 0;
  const finChat = useRef<HTMLDivElement>(null);
  const allerA = (n: number) => { setPas(Math.max(0, Math.min(ETAPES.length, n))); setTimeout(() => finChat.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }), 80); };
  const valider = () => { garder(eRef.current); const suite = ETAPES.findIndex((st, i) => i > ici && !lire(eRef.current, st.k).trim()); allerA(suite < 0 ? ETAPES.length : suite); };
  const [voirPartage, setVoirPartage] = useState(false);

  // Une étape à la fois : ouvrir la 2 referme la 1, et l'étape vient sous le verset (resté en haut).
  const [etape, setEtape] = useState<number | null>(1);
  const etapeDe = (n: number) => ({ actif: etape === n, onBascule: () => setEtape(x => (x === n ? null : n)) });
  const feuille = useRef<HTMLDivElement>(null);
  const bandeau = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = bandeau.current, f = feuille.current;
    if (!c || !f || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => f.style.setProperty('--md-colle', `${Math.round(c.getBoundingClientRect().height) + 10}px`));
    ro.observe(c); return () => ro.disconnect();
  }, []);

  return createPortal(
    <div className="rsheet-back" onClick={onClose}>
      <div ref={feuille} className="rsheet md-sheet mp-sheet" onClick={ev => ev.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="mv-t">
        <div className="rsheet-grip" />
        <div className="md-top">
          <span className="kicker">Méditer ce verset</span>
          <a className="mp-toutes" href="/meditations">Mes méditations ›</a>
          <button className="vbar-x" onClick={onClose} aria-label="Fermer">✕</button>
        </div>
        {/* Le verset reste collé en haut pendant qu'on avance d'une étape à l'autre. */}
        <div className="mp-colle" ref={bandeau}>
          <h3 id="mv-t" style={{ margin: '4px 0 0' }}>{refLabel}</h3>
          <blockquote className="mp-quote">« {text} »<cite>{refLabel}</cite></blockquote>
        </div>

        <div className="mp-vmed">
          <button className="linkbtn mp-vmed-b" onClick={() => setVoirMed(x => !x)} aria-expanded={voirMed}>
            {voirMed ? 'Masquer l’explication de ce verset' : '✦ L’explication de ce verset : le mot, ce que dit le texte…'}
          </button>
          {voirMed && (
            <Explain inline book={book} chapter={chapter} verse={verse} bookName={bookName} text={text}
                     onClose={() => setVoirMed(false)} onGoto={(r: string) => { location.href = `/lire?ref=${encodeURIComponent(r)}`; }} />
          )}
        </div>

        <div className="seg mg-vue" role="tablist" aria-label="Façon de méditer">
          <button role="tab" aria-selected={vue === 'chat'} className={vue === 'chat' ? 'on' : ''} onClick={() => choisirVue('chat')}>💬 En discussion</button>
          <button role="tab" aria-selected={vue === 'etapes'} className={vue === 'etapes' ? 'on' : ''} onClick={() => choisirVue('etapes')}>☰ Par étapes</button>
        </div>

        {vue === 'chat' && (
          <div className="mg">
            <div className="mg-g"><p>On médite ensemble 🙏 Lis le verset lentement, deux fois. Puis réponds avec tes mots, ou à la voix : il n’y a pas de mauvaise réponse.</p></div>
            {ETAPES.slice(0, Math.min(ici, ETAPES.length)).map((st, i) => {
              const rep = lire(e, st.k).trim();
              return (
                <div key={st.k} className="mg-pas">
                  <div className="mg-g"><span className="mg-k">{st.t}</span><p>{st.q}</p></div>
                  <div className="mg-moi-l">
                    <p className={`mg-moi${rep ? '' : ' vide'}`}>{rep || 'Passé'}{st.k === 'per' && e.confesse ? ' · proclamé à haute voix ✓' : ''}</p>
                    <button className="mg-mod" onClick={() => allerA(i)}>Modifier</button>
                  </div>
                </div>
              );
            })}

            {ici < ETAPES.length ? (() => {
              const st = ETAPES[ici];
              return (
                <div className="mg-pas mg-ici">
                  <div className="mg-g"><span className="mg-k">{st.t} · {ici + 1}/{ETAPES.length}</span><p>{st.q}</p></div>
                  <div className="mg-saisie">
                    <textarea className="md-ta" rows={3} value={lire(e, st.k)} placeholder={st.ph} autoFocus={pas !== null && ici > 0}
                              ref={el => { if (el) { el.style.height = 'auto'; el.style.height = Math.max(76, el.scrollHeight + 2) + 'px'; } }}
                              onChange={ev => changer(st.k, ev.target.value)} onBlur={() => garder(eRef.current)} />
                    <button type="button" className={`mp-mic sm${ecoute === st.k ? ' on' : ''}`} onClick={() => dicter(st.k)} aria-pressed={ecoute === st.k}
                            aria-label={ecoute === st.k ? 'Arrêter la dictée' : 'Parler au lieu d’écrire'}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" />
                      </svg>
                      {ecoute === st.k && <span>J’écoute…</span>}
                    </button>
                  </div>
                  {st.k === 'per' && (
                    <label className="md-check">
                      <input type="checkbox" checked={!!e.confesse} onChange={ev => garder({ ...eRef.current, confesse: ev.target.checked })} />
                      <span>Je l&rsquo;ai proclamé à haute voix</span>
                    </label>
                  )}
                  <div className="mg-nav">
                    <button className="btn sm" disabled={ici === 0} onClick={() => allerA(ici - 1)}>‹ Retour</button>
                    <button className="btn sm" onClick={() => { garder(eRef.current); allerA(ici + 1); }}>Passer</button>
                    <button className="btn sm primary" disabled={!lire(e, st.k).trim()} onClick={valider}>Valider ›</button>
                  </div>
                  <button className="mg-fin-l" onClick={() => { garder(eRef.current); allerA(ETAPES.length); }}>Aller directement à ma méditation ›</button>
                </div>
              );
            })() : (
              <div className="mg-pas">
                <div className="mg-g">
                  <span className="mg-k">Ma méditation</span>
                  <p>{rempli ? 'Merci 🙏 Voici ce que tu as reçu aujourd’hui. Tu peux la garder, en faire ton pain du jour, ou partager ce verset.' : 'Tu n’as encore rien écrit : reviens à la première question quand tu veux.'}</p>
                </div>
                {rempli && (
                  <div className="mg-bilan">
                    {ETAPES.filter(st => lire(e, st.k).trim()).map(st => (
                      <p key={st.k}><b>{st.t}</b>{lire(e, st.k).trim()}</p>
                    ))}
                    {priere && (
                      <>
                        <p><b>Ma prière</b>{priereFinale(priere, e.priereIA)}</p>
                        <PriereComposee brouillon={priere} propre={e.priereIA} onPropre={pp => garder({ ...eRef.current, priereIA: pp })}
                                        refLabel={refLabel} verset={text} />
                      </>
                    )}
                  </div>
                )}
                <div className="mg-nav">
                  <button className="btn sm" onClick={() => allerA(ETAPES.length - 1)}>‹ Retour</button>
                  <button className="btn sm" onClick={() => allerA(0)}>Reprendre du début</button>
                  <button className="btn sm" onClick={() => setVoirPartage(x => !x)} aria-expanded={voirPartage}>Partager ce verset</button>
                </div>
                {voirPartage && (
                  <div className="mg-partage">
                    <PartageParabole cle={key} refLabel={refLabel} texte={text}
                                     notes={[e.note, e.per, e.pra].map(x => String(x ?? '').trim()).filter(Boolean).join('\n')} />
                  </div>
                )}
              </div>
            )}
            <div ref={finChat} />
          </div>
        )}

        {vue === 'etapes' && (<>
        <Pli {...etapeDe(1)} className="md-card mp-card" n={1} fait={!!(e.note ?? '').trim()} titre="Ce que Dieu me dit à travers ce verset" apercu={(e.note ?? '').trim() || 'Ce que je ressens, ce qui me touche'}>
          {champ({ k: 'note', n: 1, label: <><b>Ce que je ressens</b>, ce que ce verset me dit pour aujourd’hui</>, ph: 'Écris ou parle simplement : ce qui te touche, ce qui te bouscule…' })}
          <button className="btn sm mp-suite" onClick={() => setEtape(2)}>Étape suivante ›</button>
        </Pli>
        <Pli {...etapeDe(2)} className="md-card mp-card" n={2} fait={!!(e.per ?? '').trim()} titre="Le verset pour moi" apercu={(e.per ?? '').trim() || 'Je le redis à la première personne'}>
          {champ({ k: 'per', n: 1, label: <><b>Je le redis pour moi</b>, à la première personne</>, ph: 'Seigneur, tu es… / Tu me dis que…' })}
          <label className="md-check">
            <input type="checkbox" checked={!!e.confesse} onChange={ev => garder({ ...eRef.current, confesse: ev.target.checked })} />
            <span>Je l&rsquo;ai proclamé à haute voix</span>
          </label>
          <button className="btn sm mp-suite" onClick={() => setEtape(3)}>Étape suivante ›</button>
        </Pli>
        <Pli {...etapeDe(3)} className="md-card mp-card" n={3} fait={!!priere} titre="Pour ma prière, Dieu me montre quelque chose…" apercu="Ma prière avec mes mots">
          {CHEMIN_PRIERE.map(([k, q, ph], i) => champ({ k: `r:${k}`, n: i + 1, label: <b>{q}</b>, ph }))}
          <PriereComposee brouillon={priere} propre={e.priereIA} onPropre={pp => garder({ ...eRef.current, priereIA: pp })}
                          refLabel={refLabel} verset={text} />
          {priere && (
            <div className="mp-share">
              <VerseShareButton text={text} refLabel={refLabel}
                                message={`🙏 MA PRIÈRE\n${priereFinale(priere, e.priereIA)}\n\n📖 ${refLabel} · ${lien}`}
                                label="Partager ma prière avec ce verset" className="btn sm" />
            </div>
          )}
          <button className="btn sm mp-suite" onClick={() => setEtape(4)}>Étape suivante ›</button>
        </Pli>
        <Pli {...etapeDe(4)} className="md-card mp-card" n={4} fait={!!(e.pra ?? '').trim()} titre="Aujourd’hui" apercu={(e.pra ?? '').trim() || 'Je le vis et je le redis à quelqu’un'}>
          {champ({ k: 'pra', n: 1, label: <><b>J&rsquo;y pense pendant la journée</b>, je le redis à quelqu&rsquo;un et j&rsquo;obéis</>, ph: 'Aujourd’hui, je… / Je le redirai à…' })}
          <button className="btn sm mp-suite" onClick={() => setEtape(5)}>Partager ce verset ›</button>
        </Pli>
        <Pli {...etapeDe(5)} className="md-card mp-card" titre="Partager ce verset" apercu="Une petite parabole et un court message, selon la personne">
          <PartageParabole cle={key} refLabel={refLabel} texte={text}
                           notes={[e.note, e.per, e.pra].map(x => String(x ?? '').trim()).filter(Boolean).join('\n')} />
        </Pli>
        </>)}
        {micMsg && <p className="ix-meta" style={{ marginTop: 6 }}>{micMsg}</p>}

        <div className="share-grid" style={{ marginTop: 12 }}>
          <button className="btn" disabled={!rempli} onClick={() => { garder(eRef.current); setSaved(true); }}>
            {saved ? '✓ Méditation gardée' : 'Garder ma méditation'}
          </button>
          <button className="btn primary" disabled={!peutGenerer || etat === 'prep'} onClick={lancer}>
            {e.res ? '✦ Refaire mon pain du jour' : '✦ Mon pain du jour avec ce verset'}
          </button>
        </div>
        {!peutGenerer && <p className="ix-meta" style={{ marginTop: 8, textAlign: 'center' }}>Écris juste ce que tu ressens (étape 1) pour préparer ton pain du jour.</p>}
        <button className="mv-annuler" onClick={annuler}>✕ Annuler cette méditation</button>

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
            <span className="kicker">Mon pain du jour · {refLabel}</span>
            <h3 dangerouslySetInnerHTML={{ __html: joli(e.res.titre) }} />
            <h4>Ce que dit ce verset</h4>
            <p dangerouslySetInnerHTML={{ __html: joli(e.res.verset_dit) }} />
            <h4>Le lien avec le pain du jour</h4>
            <p dangerouslySetInnerHTML={{ __html: joli(e.res.lien) }} />
            <h4>Pour toi, aujourd’hui</h4>
            {e.res.pour_toi.map((p, i) => <p key={i} dangerouslySetInnerHTML={{ __html: joli(p) }} />)}
            <div className="mp-retenir"><span className="kicker">À retenir</span><p dangerouslySetInnerHTML={{ __html: joli(e.res.a_retenir) }} /></div>
            <div className="mp-priere"><span className="kicker">Ma prière</span><p dangerouslySetInnerHTML={{ __html: joli(e.res.priere) }} /></div>
            <div className="mp-share">
              <VerseShareButton text={text} refLabel={refLabel} message={partage}
                                label="Partager mon pain du jour · image + méditation" className="btn primary sm" />
              <VerseShareButton text={text} refLabel={refLabel}
                                message={`🙏 MA PRIÈRE\n${plainText(e.res.priere)}\n\n📖 ${refLabel} · ${lien}`}
                                label="Partager ma prière avec ce verset" className="btn sm" />
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

/** Monté une fois dans la page : ouvre la fenêtre depuis n'importe quelle bulle de verset ou depuis le petit crayon. */
export default function MediterVersetHost() {
  const [cible, setCible] = useState<VersetCible | null>(null);
  useEffect(() => {
    const ouvrir = (ev: Event) => { const d = (ev as CustomEvent).detail as VersetCible; if (d?.book && d.chapter && d.verse) setCible(d); };
    // Le petit crayon d'un verset médité ici : « verset:<livre>-<chapitre>-<verset> ».
    const rouvrir = (ev: Event) => {
      const d = (ev as CustomEvent).detail;
      const m = String(d?.id ?? '').match(/^verset:(\d+)-(\d+)-(\d+)$/);
      if (!m) return;
      try {
        const x = JSON.parse(localStorage.getItem(`pq-medv:${m[1]}-${m[2]}-${m[3]}`) || 'null') as Etat | null;
        if (!x?.vt || !x.ref) return;
        d.pris = true;
        setCible({ book: +m[1], chapter: +m[2], verse: +m[3], bookName: x.ref.replace(/\s+\d+\.\d+$/, ''), text: x.vt });
      } catch {}
    };
    window.addEventListener('pq-mediter-verset', ouvrir);
    window.addEventListener('pq-ouvrir-med', rouvrir);
    return () => { window.removeEventListener('pq-mediter-verset', ouvrir); window.removeEventListener('pq-ouvrir-med', rouvrir); };
  }, []);
  if (!cible) return null;
  return <Fenetre key={`${cible.book}-${cible.chapter}-${cible.verse}`} cible={cible} onClose={() => setCible(null)} />;
}
