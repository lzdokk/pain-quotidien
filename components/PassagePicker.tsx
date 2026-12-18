'use client';
import { useEffect, useRef, useState } from 'react';
import { searchBooks } from '@/lib/bible-books';
import { BOOKS } from '@/lib/refs';
import { passageDe, passageVersets, plage, type PassageMsg } from '@/lib/message';

type Theme = { t: string; k: string };
type Trouve = { book: number; chapter: number; verse: number; text: string };

const sansAccent = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const court = (t: string, n = 90) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t);

/**
 * Chercher et ajouter des passages au message, dès les premières lettres :
 * livres → chapitres → versets (plusieurs), thèmes de la bibliothèque, et versets contenant un mot.
 */
export default function PassagePicker({ choisis, onAdd, onRemove, themes, onTheme, depart }: {
  choisis: PassageMsg[];
  onAdd: (p: PassageMsg) => void;
  onRemove: (p: PassageMsg) => void;
  themes: (q: string) => Theme[];
  onTheme: (t: string) => void;
  /** Le chapitre que l'on lit (raccourci). */
  depart?: { book: number; chapter: number };
}) {
  const [q, setQ] = useState('');
  const [livre, setLivre] = useState<number | null>(null);
  const [chap, setChap] = useState<number | null>(null);
  const [vs, setVs] = useState<Array<{ verse: number; text: string }> | null>(null);
  const [vsErr, setVsErr] = useState(false);
  const [pick, setPick] = useState<Set<number>>(new Set());
  const [mots, setMots] = useState<Trouve[] | null>(null);
  const [fait, setFait] = useState('');
  const haut = useRef<HTMLDivElement>(null);

  const dejaChap = (b: number, c: number) => choisis.some(p => p.book === b && p.chapter === c);
  const chapEntier = (b: number, c: number) => choisis.find(p => p.book === b && p.chapter === c && !p.vs);
  const confirmer = (label: string) => { setFait(label); setTimeout(() => setFait(f => (f === label ? '' : f)), 2200); };
  const ajouter = (p: PassageMsg) => { onAdd(p); confirmer(p.label); };

  // Le chapitre ouvert : ses versets, pour en choisir plusieurs.
  useEffect(() => {
    setPick(new Set()); setVs(null); setVsErr(false);
    if (!livre || !chap) return;
    let ok = true;
    fetch(`/api/passage?ref=${encodeURIComponent(`${BOOKS[livre - 1][1]} ${chap}`)}`)
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(j => { if (ok) setVs(j.verses ?? []); })
      .catch(() => { if (ok) setVsErr(true); });
    return () => { ok = false; };
  }, [livre, chap]);

  // Un mot (sans chiffre) : les versets qui le contiennent, après une courte pause de frappe.
  const qq = q.trim();
  const motSeul = qq.length >= 3 && !/\d/.test(qq);
  useEffect(() => {
    setMots(null);
    if (!motSeul) return;
    let ok = true;
    const id = setTimeout(() => {
      fetch(`/api/bible/find?t=FRLSG&q=${encodeURIComponent(qq)}`).then(r => r.json())
        .then(j => { if (ok) setMots((j.results ?? []).slice(0, 6)); }).catch(() => { if (ok) setMots([]); });
    }, 380);
    return () => { ok = false; clearTimeout(id); };
  }, [qq, motSeul]);

  const ouvrirLivre = (b: number, c: number | null = null) => {
    setLivre(b); setChap(c); setQ('');
    requestAnimationFrame(() => haut.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };
  const fermer = () => { setLivre(null); setChap(null); };

  // ── Suggestions pendant la frappe ──
  const ref = qq ? passageDe(qq) : null;
  const sb = qq ? searchBooks(qq) : { ids: [], chapter: null };
  const livres = sb.ids.slice(0, 4);
  const th = qq.length >= 2 ? themes(qq).slice(0, 5) : [];
  const nomExact = th.some(t => sansAccent(t.t) === sansAccent(qq));

  return (
    <div className="pp" ref={haut}>
      {!livre && (
        <>
          <div className="pp-champ">
            <span className="pp-loupe" aria-hidden="true">⌕</span>
            <input className="field" value={q} onChange={ev => setQ(ev.target.value)} autoComplete="off" enterKeyHint="search"
                   onKeyDown={ev => { if (ev.key === 'Enter' && ref) { ev.preventDefault(); ajouter(ref); setQ(''); } }}
                   placeholder="Un livre, un chapitre, un verset, un thème, un mot…" aria-label="Chercher un passage" />
            {q && <button className="pp-eff" onClick={() => setQ('')} aria-label="Effacer">×</button>}
          </div>

          {qq && (
            <div className="pp-sug">
              {ref && (
                <button className="pp-i pp-ref" onClick={() => { ajouter(ref); setQ(''); }}>
                  <span className="pp-ic">＋</span><span className="pp-t"><b>Ajouter {ref.label}</b><small>{ref.vs ? 'ces versets' : 'tout le chapitre'}</small></span>
                </button>
              )}
              {livres.map(b => (
                <button key={b} className="pp-i" onClick={() => ouvrirLivre(b, sb.chapter && sb.chapter <= BOOKS[b - 1][2] ? sb.chapter : null)}>
                  <span className="pp-ic pp-ic-l">📖</span>
                  <span className="pp-t"><b>{BOOKS[b - 1][1]}{sb.chapter && sb.chapter <= BOOKS[b - 1][2] ? ` ${sb.chapter}` : ''}</b>
                    <small>{sb.chapter && sb.chapter <= BOOKS[b - 1][2] ? 'choisir des versets ou tout le chapitre' : `${BOOKS[b - 1][2]} chapitre${BOOKS[b - 1][2] > 1 ? 's' : ''} · choisir`}</small></span>
                  <span className="pp-go">›</span>
                </button>
              ))}
              {th.map(t => (
                <button key={t.t} className="pp-i" onClick={() => { onTheme(t.t); setQ(''); }}>
                  <span className="pp-ic pp-ic-t">✦</span><span className="pp-t"><b>{t.t}</b><small>{t.k} · passages de toute la Bible</small></span><span className="pp-go">›</span>
                </button>
              ))}
              {qq.length >= 3 && !ref && !nomExact && !/\d/.test(qq) && (
                <button className="pp-i" onClick={() => { onTheme(qq); setQ(''); }}>
                  <span className="pp-ic pp-ic-t">✦</span><span className="pp-t"><b>Thème « {qq} »</b><small>nouveau · je cherche les passages</small></span><span className="pp-go">›</span>
                </button>
              )}
              {motSeul && (
                <>
                  <div className="pp-k">Versets avec « {qq} »</div>
                  {mots === null && <p className="pp-vide">Recherche…</p>}
                  {mots?.length === 0 && <p className="pp-vide">Aucun verset trouvé.</p>}
                  {mots?.map(m => {
                    const p = passageVersets(m.book, m.chapter, [m.verse]);
                    const on = choisis.some(x => x.book === m.book && x.chapter === m.chapter && x.vs?.includes(m.verse));
                    return (
                      <button key={`${m.book}-${m.chapter}-${m.verse}`} className={`pp-i pp-v${on ? ' on' : ''}`} onClick={() => (on ? null : ajouter(p))} disabled={on}>
                        <span className="pp-ic">{on ? '✓' : '＋'}</span>
                        <span className="pp-t"><b>{p.label}</b><small>{court(m.text)}</small></span>
                      </button>
                    );
                  })}
                </>
              )}
              {!ref && !livres.length && !th.length && !motSeul && <p className="pp-vide">Écris un livre (Jean), un chapitre (Jean 15), des versets (Romains 8.28-39) ou un thème.</p>}
            </div>
          )}

          {!qq && depart && (
            <button className={`btn sm${chapEntier(depart.book, depart.chapter) ? ' on' : ''}`} style={{ marginTop: 10 }}
                    onClick={() => ouvrirLivre(depart.book, depart.chapter)}>
              📖 {BOOKS[depart.book - 1][1]} {depart.chapter} (le chapitre que tu lis) ›
            </button>
          )}
        </>
      )}

      {livre && (
        <div className="pp-livre">
          <div className="pp-tete">
            <button className="pp-ret" onClick={() => (chap ? setChap(null) : fermer())} aria-label="Retour">‹</button>
            <b>{BOOKS[livre - 1][1]}{chap ? ` ${chap}` : ''}</b>
            <button className="pp-fin" onClick={fermer}>Terminé</button>
          </div>

          {!chap && (
            <>
              <p className="pp-aide">Touche un chapitre pour choisir ses versets, ou l’ajouter en entier. Tu peux en choisir plusieurs.</p>
              <div className="pp-grille">
                {Array.from({ length: BOOKS[livre - 1][2] }, (_, i) => i + 1).map(c => (
                  <button key={c} className={`pp-n${dejaChap(livre, c) ? ' on' : ''}`} onClick={() => setChap(c)}>{c}</button>
                ))}
              </div>
            </>
          )}

          {chap && (
            <>
              {(() => {
                const entier = chapEntier(livre, chap);
                return (
                  <button className={`pp-entier${entier ? ' on' : ''}`}
                          onClick={() => (entier ? onRemove(entier) : ajouter({ book: livre, chapter: chap, label: `${BOOKS[livre - 1][1]} ${chap}` }))}>
                    {entier ? '✓ Tout le chapitre est dans mon message' : `＋ Ajouter tout ${BOOKS[livre - 1][1]} ${chap}`}
                  </button>
                );
              })()}
              <p className="pp-aide">Ou touche les versets à garder :</p>
              {vsErr && <p className="pp-vide">Les versets n’ont pas pu être chargés (connexion ?).</p>}
              {!vs && !vsErr && <p className="pp-vide">Chargement des versets…</p>}
              {vs && (
                <div className="pp-grille">
                  {vs.map(v => {
                    const deja = choisis.some(p => p.book === livre && p.chapter === chap && p.vs?.includes(v.verse));
                    return (
                      <button key={v.verse} title={court(v.text, 80)} disabled={deja}
                              className={`pp-n${pick.has(v.verse) ? ' pick' : ''}${deja ? ' on' : ''}`}
                              onClick={() => setPick(s => { const n = new Set(s); n.has(v.verse) ? n.delete(v.verse) : n.add(v.verse); return n; })}>{v.verse}</button>
                    );
                  })}
                </div>
              )}
              {pick.size > 0 && vs && (
                <div className="pp-apercu">
                  {[...pick].sort((a, b) => a - b).slice(0, 3).map(n => <p key={n}><sup>{n}</sup> {court(vs.find(x => x.verse === n)?.text ?? '', 120)}</p>)}
                  {pick.size > 3 && <p className="pp-vide">… et {pick.size - 3} autre{pick.size - 3 > 1 ? 's' : ''}</p>}
                </div>
              )}
              <button className="btn primary pp-ajout" disabled={!pick.size}
                      onClick={() => { ajouter(passageVersets(livre, chap, [...pick])); setPick(new Set()); }}>
                {pick.size ? `＋ Ajouter ${BOOKS[livre - 1][1]} ${chap}.${plage([...pick])}` : 'Touche des versets'}
              </button>
              <div className="pp-suite">
                {chap > 1 && <button className="linkbtn" onClick={() => setChap(chap - 1)}>‹ Chapitre {chap - 1}</button>}
                <button className="linkbtn" onClick={() => setChap(null)}>Autre chapitre</button>
                {chap < BOOKS[livre - 1][2] && <button className="linkbtn" onClick={() => setChap(chap + 1)}>Chapitre {chap + 1} ›</button>}
              </div>
            </>
          )}
        </div>
      )}

      {fait && <p className="pp-ok" role="status">✓ {fait} ajouté à ton message</p>}
    </div>
  );
}
