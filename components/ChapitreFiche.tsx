'use client';
import BookLoader from './BookLoader';
import NeedKey from './NeedKey';
import RefChip from './RefChip';
import R from './R';
import './etudier.css';
import { useAide, type Aide } from '@/lib/chapitre-aide';
import { CHEMIN_COMPRENDRE, CHEMIN_TROUVER } from '@/lib/reading-guide';
import Pli from './Pli';

/**
 * LA FICHE D'UN CHAPITRE : contexte du chapitre, en bref, découpage, pour bien
 * comprendre, ce que dit le texte, le verset à garder, où est Jésus, pour en parler.
 * mode « etude » : page Parcours (cartes séparées) ; mode « carte » : dans le
 * lecteur, en haut du chapitre (compact, sans « ce que dit le texte »).
 */
export default function ChapitreFiche({ book, chapter, mode = 'etude', onMediter }: {
  book: number; chapter: number; mode?: 'etude' | 'carte'; onMediter?: () => void;
}) {
  const st = useAide(book, chapter);
  return <FicheVue st={st} mode={mode} onMediter={onMediter} />;
}

type St = ReturnType<typeof useAide>;

/** Dans le lecteur, en haut d'un chapitre : la carte repliable « Le chapitre en bref ». */
export function ChapitreCarte({ book, chapter, bookName, onMediter, livre }: {
  book: number; chapter: number; bookName: string; onMediter?: () => void;
  livre?: { titre: string; situ?: string } | null;
}) {
  const st = useAide(book, chapter);
  return (
    <details className="bookintro chapintro" key={`${book}-${chapter}`}>
      <summary>
        <span className="bi-sec">{bookName} {chapter} · le chapitre</span>
        <span className="bi-title">{st.aide?.title ?? 'Le chapitre en bref'}</span>
        <span className="bi-hint">Contexte, résumé, plan, où est Jésus&nbsp;?</span>
      </summary>
      <div className="bi-body">
        <FicheVue st={st} mode="carte" onMediter={onMediter} />
        {livre && (
          <details className="cf-livre">
            <summary>Le livre en bref : {livre.titre} ›</summary>
            {livre.situ && <p className="cf-p"><R t={livre.situ} /></p>}
          </details>
        )}
      </div>
    </details>
  );
}

/** Un bloc de la fiche : volet qui se déplie (page d'étude) ou simple bloc (carte du lecteur). */
function Bloc({ k, etude, children }: { k: string; etude: boolean; children: React.ReactNode }) {
  return etude ? <Pli className="card pad" titre={k}>{children}</Pli>
               : <div className="cf-bloc"><span className="kicker">{k}</span>{children}</div>;
}

function FicheVue({ st, mode, onMediter }: { st: St; mode: 'etude' | 'carte'; onMediter?: () => void }) {
  const { aide, etat, msg, preparer } = st;
  const etude = mode === 'etude';

  if (aide === undefined) return etude ? <section className="card pad"><BookLoader /></section> : <BookLoader />;
  if (aide === null) {
    const inner = etat === 'cle' ? <NeedKey what="la fiche de ce chapitre" msg={msg || undefined} /> : (
      <>
        <p className="cf-mute">La fiche de ce chapitre (contexte, résumé, découpage, où est Jésus) n&rsquo;est pas encore écrite. Elle se prépare une seule fois, puis elle reste là pour tout le monde.</p>
        <button className="btn sm primary" disabled={etat === 'prep'} onClick={() => preparer()}>
          {etat === 'prep' ? 'Préparation… (30 s environ)' : '✦ Préparer la fiche de ce chapitre'}
        </button>
        {etat === 'err' && <p className="md-err">{msg}</p>}
      </>
    );
    return etude ? <section className="card pad"><span className="kicker">Le chapitre</span>{inner}</section> : <div className="cf-bloc">{inner}</div>;
  }
  return <Fiche a={aide} etude={etude} etat={etat} msg={msg} maj={() => preparer(true)} onMediter={onMediter} />;
}

function Fiche({ a, etude, etat, msg, maj, onMediter }: {
  a: Aide; etude: boolean;
  etat: string; msg: string; maj: () => void; onMediter?: () => void;
}) {
  const trouves = CHEMIN_TROUVER.filter(([k]) => a.trouver[k]);
  const refVerset = a.verset?.ref?.replace(/(\d+):(\d+)/, '$1.$2');
  return (
    <>
      {((a.title && etude) || a.dating) && (
        <div className={etude ? 'cf-head card pad' : 'cf-head'}>
          {a.title && etude && <h3 className="cf-title">{a.title}</h3>}
          {a.dating && <p className="cf-dating">{a.dating}</p>}
        </div>
      )}
      {a.contexte && <Bloc etude={etude} k="Le contexte du chapitre"><p className="cf-p"><R t={a.contexte} /></p></Bloc>}
      <Bloc etude={etude} k="Le chapitre en bref">
        <p className="cf-p"><R t={a.resume} /></p>
        {a.blocs.length > 0 && <dl className="pe-dl" style={{ marginTop: 8 }}>{a.blocs.map(([v, i]) => <div className="pe-row" key={v}><dt>v. {v}</dt><dd>{i}</dd></div>)}</dl>}
      </Bloc>
      {(a.v === 3 ? Object.keys(a.comprendre).length > 0 : !!(a.quiParle || a.aQui)) && (
        <Bloc etude={etude} k="Pour bien comprendre">
          <dl className="pe-dl">
            {a.v === 3
              ? CHEMIN_COMPRENDRE.filter(([k]) => a.comprendre[k]).map(([k, q]) => <div className="pe-row" key={k}><dt>{q}</dt><dd><R t={a.comprendre[k]} /></dd></div>)
              : <>
                  {a.quiParle && <div className="pe-row"><dt>Qui parle ?</dt><dd><R t={a.quiParle} /></dd></div>}
                  {a.aQui && <div className="pe-row"><dt>À qui s&rsquo;adresse ce passage ?</dt><dd><R t={a.aQui} /></dd></div>}
                </>}
          </dl>
        </Bloc>
      )}
      {etude && trouves.length > 0 && (
        <Bloc etude={etude} k="Ce que dit le texte">
          <dl className="pe-dl">{trouves.map(([k, t, d]) => <div className="pe-row" key={k}><dt>{t} <span className="cf-d">{d}</span></dt><dd><R t={a.trouver[k]} /></dd></div>)}</dl>
        </Bloc>
      )}
      {a.verset && etude && (
        <Bloc etude={etude} k="Le verset à garder">
          <div className="ix-chips">{refVerset && <RefChip r={refVerset} />}</div>
          {a.verset.pourquoi && <p className="cf-p" style={{ marginTop: 6 }}><R t={a.verset.pourquoi} /></p>}
        </Bloc>
      )}
      {a.jesus.length > 0 && (
        <Bloc etude={etude} k="Où est Jésus ? Comment Dieu me parle ?">
          <ul className="pe-q">{a.jesus.map((x, i) => <li key={i}><R t={x} /></li>)}</ul>
        </Bloc>
      )}
      {a.parler?.phrase && (
        <Bloc etude={etude} k="Pour en parler autour de moi">
          <p className="cf-p">{a.parler.phrase}</p>
          {a.parler.question && <p className="cf-p"><b>Question à poser :</b> {a.parler.question}</p>}
        </Bloc>
      )}
      {(onMediter || a.v === 2) && (
        <div className="cf-acts">
          {onMediter && <button className="btn sm primary" onClick={onMediter}>Méditer ce chapitre ›</button>}
          {a.v === 2 && (
            <button className="btn sm" disabled={etat === 'prep'} onClick={maj}>
              {etat === 'prep' ? 'Mise à jour… (30 s environ)' : '✦ Mettre la fiche à jour (nouvelle méthode)'}
            </button>
          )}
        </div>
      )}
      {etat === 'cle' && <NeedKey what="la fiche de ce chapitre" msg={msg || undefined} />}
      {etat === 'err' && <p className="md-err">{msg}</p>}
    </>
  );
}
