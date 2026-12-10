'use client';
import { useMemo, useState } from 'react';
import { useSuivi } from './EtudierProgress';
import { BOOK_GROUPS, ALLIANCES } from '@/lib/bible-books';
import { BOOKS } from '@/lib/refs';

/**
 * MA PROGRESSION DANS LA BIBLE : les chapitres lus (suivi du compte, synchronisé),
 * le total, l'Ancien et le Nouveau Testament, puis chaque livre. Touche un livre
 * pour voir ses chapitres : lus en couleur, à lire en clair ; un toucher coche ou décoche.
 */
const TOTAL = BOOKS.reduce((n, b) => n + b[2], 0);               // 1 189
const AT = BOOKS.slice(0, 39).reduce((n, b) => n + b[2], 0);     // 929
const NT = TOTAL - AT;                                            // 260

function Anneau({ pct }: { pct: number }) {
  const r = 46, c = 2 * Math.PI * r;
  return (
    <svg className="pb-ring" viewBox="0 0 120 120" aria-hidden>
      <circle cx="60" cy="60" r={r} className="pb-ring-bg" />
      <circle cx="60" cy="60" r={r} className="pb-ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, pct / 100))} />
    </svg>
  );
}
const fmt = (n: number) => n.toLocaleString('fr-FR');

export default function ProgressionBible({ onRead, compact }: { onRead?: (b: number, c: number) => void; compact?: boolean }) {
  const { lus, lire, livreLu, resetLivre } = useSuivi();
  const [ouvert, setOuvert] = useState<number | null>(null);
  const [sur, setSur] = useState<number | null>(null);
  const [rapide, setRapide] = useState(false); // « Je coche ce que j'ai déjà lu » : un toucher = tout le livre
  const lu = (b: number) => (lus[String(b)] ?? []).filter(c => c >= 1 && c <= BOOKS[b - 1][2]).length;
  const st = useMemo(() => {
    let at = 0, nt = 0, livres = 0;
    for (let b = 1; b <= 66; b++) { const n = lu(b); if (b <= 39) at += n; else nt += n; if (n === BOOKS[b - 1][2]) livres++; }
    return { at, nt, tot: at + nt, livres };
  }, [lus]); // eslint-disable-line react-hooks/exhaustive-deps
  const pct = st.tot / TOTAL * 100;
  const reste = TOTAL - st.tot;
  const jours = Math.ceil(reste / 3);
  const lire1 = (b: number, c: number) => onRead ? onRead(b, c) : (location.href = `/lire?ref=${encodeURIComponent(`${BOOKS[b - 1][1]} ${c}`)}`);

  return (
    <section className="card pad pb">
      <span className="kicker">Ma progression dans la Bible</span>
      <div className="pb-top">
        <div className="pb-ring-w">
          <Anneau pct={pct} />
          <div className="pb-ring-t"><b>{pct < 10 && pct > 0 ? pct.toFixed(1).replace('.', ',') : Math.round(pct)} %</b><small>lu</small></div>
        </div>
        <div className="pb-chiffres">
          <p><b>{fmt(st.tot)}</b> chapitre{st.tot > 1 ? 's' : ''} lu{st.tot > 1 ? 's' : ''} sur {fmt(TOTAL)}</p>
          <p className="pb-mute">Il en reste {fmt(reste)}{reste > 0 ? ` · à 3 chapitres par jour, environ ${jours > 60 ? `${Math.round(jours / 30)} mois` : `${jours} jours`}` : ''}</p>
          <p className="pb-mute">{st.livres} livre{st.livres > 1 ? 's' : ''} entièrement lu{st.livres > 1 ? 's' : ''} sur 66</p>
        </div>
      </div>
      <div className="pb-bars">
        {[[ALLIANCES[0].label, st.at, AT], [ALLIANCES[1].label, st.nt, NT]].map(([l, n, t]) => (
          <div className="pb-bar" key={l as string}>
            <div className="pb-bar-h"><span>{l}</span><span>{n as number} / {t as number}</span></div>
            <div className="bar"><i style={{ width: `${(n as number) / (t as number) * 100}%` }} /></div>
          </div>
        ))}
      </div>
      <div className={`pb-rapide${rapide ? ' on' : ''}`}>
        <button className={`btn${rapide ? ' primary' : ''}`} onClick={() => { setRapide(r => !r); setOuvert(null); }}>
          {rapide ? '✓ Terminé' : '✎ Indiquer ce que j’ai déjà lu'}
        </button>
        <p className="pb-mute">{rapide
          ? 'Touche un livre pour le marquer entièrement lu (ou le décocher). Pour un livre lu en partie, touche « Par chapitre ».'
          : 'Touche un livre pour cocher ses chapitres un par un, ou passe en mode rapide pour cocher des livres entiers.'}</p>
        {rapide && (
          <div className="pb-rapide-a">
            <button className="btn sm" onClick={() => { for (let b = 1; b <= 39; b++) livreLu(b, BOOKS[b - 1][2]); }}>Tout l’Ancien Testament</button>
            <button className="btn sm" onClick={() => { for (let b = 40; b <= 66; b++) livreLu(b, BOOKS[b - 1][2]); }}>Tout le Nouveau Testament</button>
          </div>
        )}
      </div>
      {!compact && !rapide && <p className="pb-mute pb-aide">Un chapitre compte aussi comme lu quand tu touches « J&rsquo;ai lu ce chapitre » en bas de la lecture ou quand tu valides une méditation.</p>}

      {BOOK_GROUPS.map(g => (
        <div className="pb-g" key={g.id}>
          <div className="pb-g-h">
            <span className="pb-g-t">{g.label}</span>
            {rapide && (() => {
              const ids = Array.from({ length: g.to - g.from + 1 }, (_, i) => g.from + i);
              const tout = ids.every(b => lu(b) === BOOKS[b - 1][2]);
              return <button className="linkbtn pb-g-all" onClick={() => ids.forEach(b => tout ? resetLivre(b) : livreLu(b, BOOKS[b - 1][2]))}>{tout ? 'Tout décocher' : 'Tout cocher'}</button>;
            })()}
          </div>
          <div className="pb-books">
            {Array.from({ length: g.to - g.from + 1 }, (_, i) => g.from + i).map(b => {
              const [, nom, n] = BOOKS[b - 1]; const l = lu(b);
              return (
                <button key={b} className={`pb-book${l === n ? ' fini' : l ? ' encours' : ''}${ouvert === b ? ' on' : ''}${rapide ? ' rapide' : ''}`}
                        onClick={() => { if (rapide) { l === n ? resetLivre(b) : livreLu(b, n); return; } setOuvert(ouvert === b ? null : b); setSur(null); }}>
                  {rapide && <span className={`pb-chk${l === n ? ' on' : ''}`} aria-hidden>{l === n ? '✓' : ''}</span>}
                  <span className="pb-bn">{nom}</span>
                  <span className="pb-bc">{l === n ? '✓' : `${l}/${n}`}</span>
                  <span className="pb-bb"><i style={{ width: `${l / n * 100}%` }} /></span>
                  {rapide && <span className="pb-par" role="button" onClick={e => { e.stopPropagation(); setOuvert(ouvert === b ? null : b); }}>Par chapitre</span>}
                </button>
              );
            })}
          </div>
          {ouvert !== null && ouvert >= g.from && ouvert <= g.to && (() => {
            const b = ouvert, [, nom, n] = BOOKS[b - 1];
            const set = new Set(lus[String(b)] ?? []);
            const suivant = Array.from({ length: n }, (_, i) => i + 1).find(c => !set.has(c));
            return (
              <div className="pb-det">
                <div className="pb-det-h"><b>{nom}</b><span>{lu(b)} / {n} chapitres</span></div>
                <div className="pb-chaps">
                  {Array.from({ length: n }, (_, i) => i + 1).map(c => (
                    <button key={c} className={`pb-c${set.has(c) ? ' lu' : ''}`} aria-pressed={set.has(c)} onClick={() => lire(b, c, !set.has(c), true)}>{c}</button>
                  ))}
                </div>
                <div className="pb-det-a">
                  {suivant && <button className="btn sm primary" onClick={() => lire1(b, suivant)}>Lire {nom} {suivant} ›</button>}
                  {lu(b) < n && <button className="btn sm" onClick={() => livreLu(b, n)}>Tout le livre est lu</button>}
                  {lu(b) > 0 && (sur === b
                    ? <><button className="btn sm cs-del" onClick={() => { resetLivre(b); setSur(null); }}>Oui, tout décocher</button><button className="btn sm" onClick={() => setSur(null)}>Annuler</button></>
                    : <button className="btn sm ghost" onClick={() => setSur(b)}>Remettre à zéro</button>)}
                </div>
              </div>
            );
          })()}
        </div>
      ))}
    </section>
  );
}
