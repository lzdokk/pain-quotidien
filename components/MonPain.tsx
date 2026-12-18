'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BOOKS } from '@/lib/refs';
import { aiFetch, openAiSetup } from '@/lib/ai-key';
import { getRemote, putRemote } from '@/lib/etude-sync';
import { rich } from '@/lib/rich';
import { plainText } from '@/lib/meditation-text';
import { SITE_URL } from '@/lib/site';
import BookLoader from './BookLoader';
import VerseShareButton from './VerseShareButton';
import Explain from './Explain';
import { CHEMIN_PRIERE } from '@/lib/reading-guide';
import { composerPriere } from './Mediter';
import PriereComposee, { priereFinale } from './PriereComposee';
import { noterMedite } from '@/lib/med-index';

/**
 * MA MÉDITATION DU JOUR (sous le Pain du jour) : un simple bouton qui ouvre une fenêtre.
 * 1. je choisis le verset des lectures qui m'a le plus parlé ;
 * 2. j'écris (ou je dicte au micro) ce que je ressens, ce qu'il me dit pour aujourd'hui (sans IA) ;
 * 3. si je veux, « Mon pain du jour » : le pain refait autour de MON verset (1 appel IA), à partager en image.
 * Gardé sur l'appareil et sur le compte (clé « monpain:<date> »), donc l'IA ne tourne qu'une fois.
 */
import type { MonPainEtat as Etat } from '@/lib/mes-meditations';
import Pli from './Pli';
type Lecture = { reference: string; title?: string; book?: number; chapter?: number; verses?: Array<[number, string, number?]> };

/** Texte de l'IA affiché proprement : HTML échappé, seuls gras et italique gardés (balises ou **markdown**). */
const joli = (s?: string | null) => rich(String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/&lt;(\/?)(b|strong|i|em)&gt;/gi, (_m, sl, t) => `<${sl}${/^(b|strong)$/i.test(t) ? 'strong' : 'em'}>`));

export default function MonPain({ date, readings, theme }: { date: string; readings: Lecture[]; theme?: string }) {
  const key = `monpain:${date}`;
  const [open, setOpen] = useState(false);
  // « Modifier » depuis Mes méditations : /jour/<date>?medit=1 ouvre directement ma méditation.
  useEffect(() => { try { if (new URLSearchParams(location.search).get('medit') === '1') setOpen(true); } catch {} }, []);
  const [e, setE] = useState<Etat>({ ri: null, v: null, note: '' });
  const eRef = useRef(e); eRef.current = e;
  const [ri, setRi] = useState(0);
  const [etat, setEtat] = useState<'' | 'prep' | 'cle' | 'err'>('');
  const [msg, setMsg] = useState('');
  const [saved, setSaved] = useState(false);

  // Reprise : appareil d'abord, puis compte s'il est plus récent.
  useEffect(() => {
    let loc: Etat | null = null;
    try { loc = JSON.parse(localStorage.getItem('pq-' + key) || 'null'); } catch {}
    if (loc) { setE(loc); if (loc.ri !== null) setRi(loc.ri); }
    getRemote(key).then(r => {
      if (!r) return;
      try {
        const rem = JSON.parse(r.body) as Etat;
        if (!loc || (rem.t ?? 0) > (loc.t ?? 0)) { setE(rem); if (rem.ri !== null) setRi(rem.ri); localStorage.setItem('pq-' + key, r.body); }
      } catch {}
    });
  }, [key]);

  const garder = (n: Etat, sync = true) => {
    // On garde aussi la référence, le texte du verset et le thème : la méditation se retrouve ensuite
    // dans « Mes méditations » et dans la recherche.
    const L = n.ri !== null ? lecturesRef.current[n.ri] : undefined;
    const V = L?.verses?.find(([k, , c]) => k === n.v && (c ?? null) === (n.ch ?? null));
    const meta = L && V ? { ref: `${nomRef.current(L)} ${V[2] ?? L.chapter}.${V[0]}`, vt: V[1], book: L.book, chapter: V[2] ?? L.chapter } : {};
    const x = { ...n, ...meta, theme: theme ?? n.theme, t: Date.now() };
    // Le verset médité porte ensuite un petit signe partout dans l'appli.
    const ecrit = !!(x.note?.trim() || x.per?.trim() || x.pra?.trim() || x.res || Object.values(x.r ?? {}).some(t => t?.trim()));
    if (sync && ecrit && L?.book && V) noterMedite(L.book, V[2] ?? L.chapter!, [V[0]], { id: `jour:${date}`, kind: 'jour', date });
    setE(x);
    try { localStorage.setItem('pq-' + key, JSON.stringify(x)); } catch {}
    if (sync) putRemote(key, JSON.stringify(x));
  };

  const lectures = useMemo(() => (readings ?? []).filter(r => r.verses?.length), [readings]);
  const nom = (r: Lecture) => (r.book && BOOKS[r.book - 1] ? BOOKS[r.book - 1][1] : r.reference.replace(/\s+\d.*$/, ''));
  const lecturesRef = useRef(lectures); lecturesRef.current = lectures;
  const nomRef = useRef(nom); nomRef.current = nom;
  const [voirMed, setVoirMed] = useState(false);
  const lec = lectures[ri];
  const choisie = e.ri !== null ? lectures[e.ri] : undefined;
  const vChoisi = choisie?.verses?.find(([n, , ch]) => n === e.v && (ch ?? null) === (e.ch ?? null));
  const refChoisie = choisie && vChoisi ? `${nom(choisie)} ${vChoisi[2] ?? choisie.chapter}.${vChoisi[0]}` : '';

  const choisir = (n: number, ch?: number, i = ri) => {
    const cur = eRef.current;
    garder({ ...cur, ri: i, v: n, ch: ch ?? null, res: cur.res && cur.ri === i && cur.v === n ? cur.res : null }, true);
    setSaved(false); setVoirMed(false);
  };

  // Depuis le texte des lectures : « Choisir pour ma méditation » sur un verset.
  useEffect(() => {
    const on = (ev: Event) => {
      const d = (ev as CustomEvent).detail ?? {};
      const i = lecturesRef.current.findIndex(L => L.book === d.book && L.verses?.some(([k, , c]) => k === d.verse && (c ?? L.chapter) === d.chapter));
      if (i < 0) return;
      const L = lecturesRef.current[i];
      const V = L.verses!.find(([k, , c]) => k === d.verse && (c ?? L.chapter) === d.chapter)!;
      setRi(i); choisir(V[0], V[2], i);
      if (d.ouvrir) setOpen(true);
    };
    const ouvrir = (ev: Event) => { const d = (ev as CustomEvent).detail; if (d?.id === key.replace('monpain:', 'jour:')) { d.pris = true; setOpen(true); } };
    window.addEventListener('pq-monpain-choisir', on);
    window.addEventListener('pq-ouvrir-med', ouvrir);
    return () => { window.removeEventListener('pq-monpain-choisir', on); window.removeEventListener('pq-ouvrir-med', ouvrir); };
  }); // eslint-disable-line react-hooks/exhaustive-deps
  // Le verset choisi est annoncé au texte des lectures (coche « Mon verset du jour »).
  useEffect(() => {
    const L = e.ri !== null ? lectures[e.ri] : undefined;
    const V = L?.verses?.find(([k, , c]) => k === e.v && (c ?? null) === (e.ch ?? null));
    const d = L && V ? { book: L.book, chapter: V[2] ?? L.chapter, verse: V[0] } : null;
    (window as any).__pqMonPain = d;
    window.dispatchEvent(new CustomEvent('pq-monpain-etat', { detail: d }));
  }, [e.ri, e.v, e.ch, lectures]);

  // ── Les champs de la méditation du verset (même chemin que « Méditer le chapitre ») ──
  // note : ce que Dieu me dit ; per : le verset pour moi ; r.* : pour ma prière ; pra : aujourd'hui.
  const lireChamp = (x: Etat, k: string) => k.startsWith('r:') ? (x.r?.[k.slice(2)] ?? '') : String((x as any)[k] ?? '');
  const avecChamp = (x: Etat, k: string, v: string): Etat => k.startsWith('r:') ? { ...x, r: { ...(x.r ?? {}), [k.slice(2)]: v } } : { ...x, [k]: v };
  const changer = (k: string, v: string) => { setE(x => avecChamp(x, k, v)); setSaved(false); };

  // ── Dictée au micro (reconnaissance vocale du navigateur, gratuite), champ par champ ──
  const recRef = useRef<any>(null);
  const [ecoute, setEcoute] = useState<string | null>(null);
  const [micMsg, setMicMsg] = useState('');
  const SR: any = typeof window !== 'undefined' ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : null;
  // iPhone renvoie chaque phrase dictée sans espace devant : on recolle les morceaux avec un espace.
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
    const avant = lireChamp(eRef.current, champ);
    const base = avant.trim() ? avant.trimEnd() + ' ' : '';
    let finals = '';
    rec.onresult = (ev: any) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const t = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) finals = colle(finals, t); else interim = colle(interim, t);
      }
      setE(x => avecChamp(x, champ, colle(base + finals, interim).replace(/\s+/g, ' ')));
    };
    rec.onerror = (er: any) => {
      setEcoute(null);
      if (er?.error === 'not-allowed' || er?.error === 'service-not-allowed') setMicMsg('Autorise le micro pour ce site, puis réessaie.');
    };
    rec.onend = () => { setEcoute(c => (c === champ ? null : c)); garder(eRef.current); };
    try { rec.start(); recRef.current = rec; setEcoute(champ); setMicMsg(''); setSaved(false); }
    catch { setMicMsg('La dictée n’a pas pu démarrer : touche le micro de ton clavier pour parler.'); }
  };
  useEffect(() => () => { try { recRef.current?.stop(); } catch {} }, []);
  useEffect(() => { if (!open) { try { recRef.current?.stop(); } catch {} } }, [open]);
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const priere = composerPriere(e.r ?? {}, e.per ?? '');
  const rempli = !!(e.note?.trim() || e.per?.trim() || e.pra?.trim() || Object.values(e.r ?? {}).some(x => x?.trim()));
  /** Toute ma méditation, en clair (pour l'IA et pour la recherche). */
  const toutEcrit = (x: Etat) => [
    x.note?.trim() && `Ce que Dieu me dit à travers ce verset : ${x.note.trim()}`,
    x.per?.trim() && `Le verset pour moi : ${x.per.trim()}${x.confesse ? ' (proclamé à haute voix)' : ''}`,
    ...CHEMIN_PRIERE.map(([k, q]) => x.r?.[k]?.trim() && `${q} : ${x.r[k].trim()}`),
    x.pra?.trim() && `Aujourd'hui : ${x.pra.trim()}`
  ].filter(Boolean).join('\n');

  const lancer = async () => {
    if (!vChoisi) return;
    setEtat('prep'); setMsg('');
    try {
      const r = await aiFetch('/api/pain-perso', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ date, ref: refChoisie, verse: vChoisi[1], note: toutEcrit(eRef.current) })
      });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.titre) { garder({ ...eRef.current, res: j }); setEtat(''); return; }
      if (j?.needKey) { setEtat('cle'); setMsg(j.error ?? ''); return; }
      setEtat('err'); setMsg(j?.error ?? 'La préparation a échoué, réessaie dans un instant.');
    } catch { setEtat('err'); setMsg('La préparation a échoué, réessaie dans un instant.'); }
  };

  // Le texte qui part sous l'image (le verset est déjà sur l'image).
  const partage = e.res ? [
    `✍️ ${plainText(e.res.titre)}`,
    ...e.res.pour_toi.map(plainText),
    `À RETENIR AUJOURD’HUI\n${plainText(e.res.a_retenir)}`,
    `MA PRIÈRE\n${plainText(e.res.priere)}`,
    `📖 Le pain du jour en entier :\n${SITE_URL}/jour/${date}`
  ].join('\n\n') : '';

  // Un champ de la méditation, avec son micro.
  // (fonction simple, pas un composant : le champ garde le focus pendant la saisie)
  const mpChamp = ({ k, n, label, ph }: { k: string; n: number; label: JSX.Element; ph?: string }) => {
    const v = lireChamp(e, k);
    return (
      <div className="md-champ" key={k}>
        <div className="md-l"><span className="md-n">{n}</span><span className="md-lt">{label}</span>
          <button type="button" className={`mp-mic sm${ecoute === k ? ' on' : ''}`} onClick={() => dicter(k)} aria-pressed={ecoute === k}
                  aria-label={ecoute === k ? 'Arrêter la dictée' : 'Parler au lieu d’écrire'} title={ecoute === k ? 'Arrêter la dictée' : 'Parler'}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" />
            </svg>
            {ecoute === k && <span>J’écoute…</span>}
          </button>
        </div>
        <textarea className="md-ta" rows={3} value={v} placeholder={ph ?? 'Ma réponse…'}
                  ref={el => { if (el) { el.style.height = 'auto'; el.style.height = Math.max(88, el.scrollHeight + 2) + 'px'; } }}
                  onChange={ev => changer(k, ev.target.value)} onBlur={() => garder(eRef.current)} />
      </div>
    );
  };

  if (!lectures.length) return null;

  const fenetre = open && createPortal(
    <div className="rsheet-back" onClick={() => setOpen(false)}>
      <div className="rsheet md-sheet mp-sheet" onClick={ev => ev.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="mp-t">
        <div className="rsheet-grip" />
        <div className="md-top">
          <span className="kicker">Ma méditation du jour</span>
          <a className="mp-toutes" href="/meditations">Mes méditations ›</a>
          <button className="vbar-x" onClick={() => setOpen(false)} aria-label="Fermer">✕</button>
        </div>
        <h3 id="mp-t" style={{ margin: '4px 0 0' }}>Quel verset t’a le plus parlé ?</h3>

        <div className="mp-tabs" role="tablist">
          {lectures.map((r, i) => (
            <button key={i} role="tab" aria-selected={ri === i} className={`chip${ri === i ? ' on' : ''}`} onClick={() => setRi(i)}>
              {nom(r)} {r.chapter}
            </button>
          ))}
        </div>
        <div className="mp-grid">
          {lec?.verses?.map(([n, , ch]) => {
            const on = e.ri === ri && e.v === n && (e.ch ?? null) === (ch ?? null);
            return (
              <button key={`${ch ?? ''}-${n}`} className={`mp-v${on ? ' on' : ''}`} onClick={() => choisir(n, ch)}
                      aria-pressed={on} title={`${nom(lec)} ${ch ?? lec.chapter}.${n}`}>{ch ? `${ch}.${n}` : n}</button>
            );
          })}
        </div>

        {vChoisi
          ? <blockquote className="mp-quote">« {vChoisi[1]} »<cite>{refChoisie}</cite></blockquote>
          : <p className="ix-meta" style={{ marginTop: 10 }}>Touche un numéro pour choisir ton verset, ou, dans le texte des lectures, touche le verset puis « Choisir pour ma méditation ».</p>}

        {vChoisi && choisie?.book && (
          <div className="mp-vmed">
            <button className="linkbtn mp-vmed-b" onClick={() => setVoirMed(x => !x)} aria-expanded={voirMed}>
              {voirMed ? 'Masquer la méditation de ce verset' : '✦ La méditation de ce verset : le mot, ce que dit le texte…'}
            </button>
            {voirMed && (
              <Explain inline book={choisie.book} chapter={vChoisi[2] ?? choisie.chapter!} verse={vChoisi[0]}
                       bookName={nom(choisie)} text={vChoisi[1]} onClose={() => setVoirMed(false)}
                       onGoto={(r: string) => { location.href = `/lire?ref=${encodeURIComponent(r)}`; }} />
            )}
          </div>
        )}

        {vChoisi && (
          <>
            <Pli className="md-card mp-card" n={1} fait={!!(e.note ?? '').trim()} titre="Ce que Dieu me dit à travers ce verset" apercu={(e.note ?? '').trim() || 'Ce que je ressens, ce qui me touche'}>
              {mpChamp({ k: 'note', n: 1, label: <><b>Ce que je ressens</b>, ce que ce verset me dit pour aujourd’hui</>, ph: 'Écris ou parle simplement : ce qui te touche, ce qui te bouscule…' })}
            </Pli>
            <Pli ouvert={false} className="md-card mp-card" n={2} fait={!!(e.per ?? '').trim()} titre="Le verset pour moi" apercu={(e.per ?? '').trim() || 'Je le redis à la première personne'}>
              {mpChamp({ k: 'per', n: 1, label: <><b>Je le redis pour moi</b>, à la première personne</>, ph: 'Seigneur, tu es… / Tu me dis que…' })}
              <label className="md-check">
                <input type="checkbox" checked={!!e.confesse} onChange={ev => garder({ ...eRef.current, confesse: ev.target.checked })} />
                <span>Je l&rsquo;ai proclamé à haute voix</span>
              </label>
            </Pli>
            <Pli ouvert={false} className="md-card mp-card" n={3} fait={!!priere} titre="Pour ma prière, Dieu me montre quelque chose…" apercu="Ma prière avec mes mots">
              {CHEMIN_PRIERE.map(([k, q, ph], i) => mpChamp({ k: `r:${k}`, n: i + 1, label: <b>{q}</b>, ph }))}
              <PriereComposee brouillon={priere} propre={e.priereIA} onPropre={pp => garder({ ...eRef.current, priereIA: pp })}
                              refLabel={refChoisie} verset={vChoisi?.[1]} />
              {priere && vChoisi && (
                <div className="mp-share">
                  <VerseShareButton text={vChoisi[1]} refLabel={refChoisie}
                                    message={`🙏 MA PRIÈRE\n${priereFinale(priere, e.priereIA)}\n\n📖 ${refChoisie} · ${SITE_URL}/jour/${date}`}
                                    label="Partager ma prière avec ce verset" className="btn sm" />
                </div>
              )}
            </Pli>
            <Pli ouvert={false} className="md-card mp-card" n={4} fait={!!(e.pra ?? '').trim()} titre="Aujourd’hui" apercu={(e.pra ?? '').trim() || 'Je le vis et je le redis à quelqu’un'}>
              {mpChamp({ k: 'pra', n: 1, label: <><b>J&rsquo;y pense pendant la journée</b>, je le redis à quelqu&rsquo;un et j&rsquo;obéis</>, ph: 'Aujourd’hui, je… / Je le redirai à…' })}
            </Pli>
            {micMsg && <p className="ix-meta" style={{ marginTop: 6 }}>{micMsg}</p>}
          </>
        )}

        <div className="share-grid" style={{ marginTop: 12 }}>
          <button className="btn" disabled={!vChoisi && !rempli} onClick={() => { garder(eRef.current); setSaved(true); }}>
            {saved ? '✓ Méditation gardée' : 'Garder ma méditation'}
          </button>
          <button className="btn primary" disabled={!vChoisi || etat === 'prep'} onClick={lancer}>
            {e.res ? '✦ Refaire mon pain du jour' : '✦ Mon pain du jour avec ce verset'}
          </button>
        </div>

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
            <span className="kicker">Mon pain du jour · {refChoisie}</span>
            <h3 dangerouslySetInnerHTML={{ __html: joli(e.res.titre) }} />
            <h4>Ce que dit ce verset</h4>
            <p dangerouslySetInnerHTML={{ __html: joli(e.res.verset_dit) }} />
            <h4>Le lien avec le pain du jour</h4>
            <p dangerouslySetInnerHTML={{ __html: joli(e.res.lien) }} />
            <h4>Pour toi, aujourd’hui</h4>
            {e.res.pour_toi.map((p, i) => <p key={i} dangerouslySetInnerHTML={{ __html: joli(p) }} />)}
            <div className="mp-retenir"><span className="kicker">À retenir</span><p dangerouslySetInnerHTML={{ __html: joli(e.res.a_retenir) }} /></div>
            <div className="mp-priere"><span className="kicker">Ma prière</span><p dangerouslySetInnerHTML={{ __html: joli(e.res.priere) }} /></div>
            {vChoisi && (
              <div className="mp-share">
                <VerseShareButton text={vChoisi[1]} refLabel={refChoisie} message={partage}
                                  label="Partager mon pain du jour · image + méditation" className="btn primary sm" />
                <VerseShareButton text={vChoisi[1]} refLabel={refChoisie}
                                  message={`🙏 MA PRIÈRE\n${plainText(e.res.priere)}\n\n📖 ${refChoisie} · ${SITE_URL}/jour/${date}`}
                                  label="Partager ma prière avec ce verset" className="btn sm" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );

  return (
    <div className="mp-entry">
      <button className="btn mp-open" onClick={() => setOpen(true)}>
        Ma méditation
      </button>
      <p className="mp-hint">
        {e.res && refChoisie
          ? <>Ton pain du jour : <b dangerouslySetInnerHTML={{ __html: joli(e.res.titre) }} /> ({refChoisie})</>
          : refChoisie ? <>Ton verset du jour : {refChoisie}</> : 'Choisis le verset des lectures qui t’a le plus parlé, puis écris ou dis ce que tu ressens.'}
      </p>
      {fenetre}
    </div>
  );
}
