import Link from 'next/link';
import VerseActions from '@/components/VerseActions';
import { contentDate } from '@/lib/date';
import { rich } from '@/lib/rich';
import { polishDeep } from '@/lib/accents';
import { getProverbe } from '@/lib/cache';
import R from '@/components/R';


// Si la fiche du chapitre n'est pas encore redigee : prieres simples.
const BEFORE = [
  'Père, je viens devant toi avec un cœur ouvert.',
  'Toi qui donnes la sagesse à celui qui la demande, parle-moi par ta Parole.',
  'Ruah HaKodesh (Saint-Esprit), éclaire ce que je vais lire et grave-le en moi.'
];
const AFTER = [
  'Merci, Seigneur, pour ta Parole qui éclaire mon chemin.',
  'Donne-moi de vivre aujourd’hui ce que j’ai lu, dans mes paroles et dans mes choix.',
  'Que ta sagesse guide mon travail, ma famille et mes relations.',
  'Au nom de Yéshoua (Jésus), amen.'
];

const fdate = (d: string) => {
  const [y, m, j] = d.split('-').map(Number);
  const s = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
    .format(new Date(y, m - 1, j));
  return s[0].toUpperCase() + s.slice(1);
};

export default async function SagesseView({ chapter, duJour = false }: { chapter?: number; duJour?: boolean }) {
  const today = contentDate();
  const ch = chapter && chapter >= 1 && chapter <= 31 ? chapter : 1;
  const user: any = null; // lu dans le navigateur
  const pv = await getProverbe(ch);
  const { verses: vs, trName, fiche: rawFiche } = pv;
  const f: any = rawFiche ? polishDeep(rawFiche) : null;

  const verses = (vs ?? []).map((v: any) => [v.verse, v.text] as [number, string]);
  const key = f ? verses.find(([n]) => n === f.key_verse) : null;
  const before: string[] = f?.prayer_before?.length ? f.prayer_before : BEFORE;
  const after: string[] = f?.prayer_after?.length ? f.prayer_after : AFTER;

  return (
    <>
      <main className="wrap">
        <header className="hero">
          <div className="eyebrow">Sagesse du jour · Michlé (Proverbes)</div>
          <div className="date">{duJour ? fdate(today) : 'Chapitre choisi'}</div>
          <h1>Proverbes {ch}</h1>
          <p className="lede">{f?.title ?? 'Prier, lire, méditer, prier.'}</p>
        </header>

        <div className="prayer pv-prayer">
          <span className="kicker">1 · Avant de lire</span>
          {before.map((l, i) => <p key={i} dangerouslySetInnerHTML={{ __html: rich(l) }} />)}
        </div>

        <div className="card pad pv-read">
          <span className="kicker">2 · Lire Proverbes {ch}</span>
          <p className="pv-hint">Touchez un verset pour le classer, le noter, le méditer, le lire mot à mot…</p>
          {verses.length
            ? <VerseActions book={20} chapter={ch} bookName="Proverbes" verses={verses} user={user} />
            : <p className="empty">Texte indisponible pour le moment.</p>}
          <span className="refsheet-tr">{trName}</span>
        </div>

        {f && (
          <div className="card pad pq">
            <span className="kicker">3 · Méditer</span>
            {key && (
              <div className="keyv" style={{ marginTop: 6 }}>
                <p>{key[1]}<br /><span className="ref-inline">Proverbes {ch}.{key[0]}</span></p>
              </div>
            )}
            {/* Court : le cœur en un paragraphe ; le reste seulement si on veut aller plus loin. */}
            {(f.meditation as string[]).slice(0, 1).map((p, i) =>
              <p key={i} className="lead" dangerouslySetInnerHTML={{ __html: rich(p) }} />)}
            {f.retenir && (
              <div className="pv-retenir">
                <span>À garder aujourd&rsquo;hui</span>
                <b dangerouslySetInnerHTML={{ __html: rich(f.retenir) }} />
              </div>
            )}
            {(f.meditation as string[]).length > 1 && (
              <details className="pv-suite">
                <summary>Aller plus loin</summary>
                {(f.meditation as string[]).slice(1).map((p, i) => <p key={i} dangerouslySetInnerHTML={{ __html: rich(p) }} />)}
              </details>
            )}
          </div>
        )}

        <div className="prayer pv-prayer">
          <span className="kicker">{f ? '4' : '3'} · Après la lecture</span>
          {after.map((l, i) => <p key={i} dangerouslySetInnerHTML={{ __html: rich(l) }} />)}
        </div>

        <div className="pv-nav">
          {ch > 1 && <Link className="btn sm" href={`/sagesse/${ch - 1}`}>‹ Proverbes {ch - 1}</Link>}
          {!duJour && <Link className="btn sm primary" href="/sagesse">La sagesse du jour</Link>}
          {ch < 31 && <Link className="btn sm" href={`/sagesse/${ch + 1}`}>Proverbes {ch + 1} ›</Link>}
        </div>
      </main>
    </>
  );
}
