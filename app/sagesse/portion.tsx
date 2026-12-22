import Link from 'next/link';
import { unstable_cache } from 'next/cache';
import VerseActions from '@/components/VerseActions';
import SagesseFiche from '@/components/SagesseFiche';
import { admin } from '@/lib/supabase/admin';
import { contentDate } from '@/lib/date';
import { rich } from '@/lib/rich';
import { LIVRES_SAGESSE, portionsDe, indexDuJour, refPortion, idPortion } from '@/lib/sagesse';

const AVANT = [
  'Père, je viens devant toi avec un cœur ouvert.',
  'Ruah HaKodesh (Saint-Esprit), parle-moi par ce passage et grave-le en moi.'
];

const lirePortion = unstable_cache(async (book: number, c: number, v1: number, v2: number, id: number) => {
  let trName = 'Segond 21';
  let { data: vs } = await admin.from('verses').select('verse, text').eq('translation', 'S21')
    .eq('book', book).eq('chapter', c).gte('verse', v1).lte('verse', v2).order('verse');
  if (!vs?.length) {
    ({ data: vs } = await admin.from('verses').select('verse, text').eq('translation', 'FRLSG')
      .eq('book', book).eq('chapter', c).gte('verse', v1).lte('verse', v2).order('verse'));
    trName = 'Segond 1910';
  }
  const { data: f } = await admin.from('dictionnaire').select('texte').eq('source', 'sagesse').eq('id', id).maybeSingle();
  let fiche = null; try { fiche = f?.texte ? JSON.parse(f.texte) : null; } catch {}
  return { verses: (vs ?? []) as Array<{ verse: number; text: string }>, trName, fiche };
}, ['sagesse-portion-v1'], { revalidate: 3600, tags: ['sagesse'] });

/** Une portion (Psaume…) : prière, lecture, explication courte. Sert aussi à la Sagesse du jour. */
export async function PortionVue({ slug, i, duJour }: { slug: string; i: number; duJour: boolean }) {
  const l = LIVRES_SAGESSE.find(x => x.slug === slug)!;
  const parts = portionsDe(l.book);
  const p = parts[i];
  const { verses: vs, trName, fiche } = await lirePortion(l.book, p.c, p.v1, p.v2, idPortion(l.book, p));
  const verses = vs.map(v => [v.verse, v.text] as [number, string]);
  const ref = refPortion(l.ref, p, vs.length && p.v1 === 1 ? vs[vs.length - 1].verse : undefined);
  const lien = (k: number) => `/sagesse/l/${l.slug}?p=${k}`;

  return (
    <main className="wrap">
      <header className="hero">
        <div className="eyebrow">Sagesse du jour · {l.hebreu}</div>
        <div className="date">{duJour ? 'Le passage du jour' : 'Passage choisi'}</div>
        <h1>{ref}</h1>
        {p.t && <p className="lede">{p.t}</p>}
      </header>

      <div className="prayer pv-prayer">
        <span className="kicker">1 · Avant de lire</span>
        {AVANT.map((t, k) => <p key={k} dangerouslySetInnerHTML={{ __html: rich(t) }} />)}
      </div>

      <div className="card pad pv-read">
        <span className="kicker">2 · Lire {ref}</span>
        <p className="pv-hint">Touchez un verset pour le classer, le noter, le méditer, le lire mot à mot…</p>
        {verses.length
          ? <VerseActions book={l.book} chapter={p.c} bookName={l.nom} verses={verses} user={null} />
          : <p className="empty">Texte indisponible pour le moment.</p>}
        <span className="refsheet-tr">{trName}</span>
      </div>

      <SagesseFiche b={l.book} i={i} initial={fiche} refBase={`${l.ref} ${p.c}`} verses={verses} />

      <div className="pv-nav">
        {i > 0 && <Link className="btn sm" href={lien(i - 1)}>‹ Précédent</Link>}
        {!duJour && <Link className="btn sm primary" href="/sagesse">La sagesse du jour</Link>}
        {i < parts.length - 1 && <Link className="btn sm" href={lien(i + 1)}>Suivant ›</Link>}
      </div>
    </main>
  );
}
