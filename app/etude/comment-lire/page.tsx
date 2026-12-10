import Link from 'next/link';
import { supabasePublic } from '@/lib/supabase/public';
import RefChip from '@/components/RefChip';
import { METHODE, QUESTIONS, POUR_PRIER } from '@/lib/reading-guide';
import Pli from '@/components/Pli';

export const revalidate = 300;
export const metadata = { title: 'Comment lire la Bible chaque jour' };

export default async function CommentLire() {
  const sb = await supabasePublic();
  const user: any = null; // lu dans le navigateur (useUser)

  return (
    <>
      <main className="wrap">
        <Link href="/lire?tab=etude" className="back-parable">‹ Bible d&rsquo;étude</Link>
        <header className="hero">
          <div className="eyebrow">Guide</div>
          <h1>Comment lire<br />la Bible chaque jour ?</h1>
          <p className="lede">Le plus important n&rsquo;est pas de lire beaucoup, mais de lire chaque jour, avec un cœur ouvert.</p>
        </header>

        <Pli className="card pad" titre={<>La méthode</>}>
          <ol className="guide-steps">
            {METHODE.map((m, i) => (
              <li key={i}>
                <b>{m.t}</b>
                <span>{m.d}{m.ref && <> <RefChip r={m.ref} /></>}</span>
              </li>
            ))}
          </ol>
        </Pli>

        <Pli className="card pad" titre={<>Questions à se poser</>}>
          <p className="guide-sub">Réponds au moins à une d&rsquo;entre elles.</p>
          <ul className="guide-q">{QUESTIONS.map((q, i) => <li key={i}>{q}</li>)}</ul>
        </Pli>

        <Pli className="card pad" titre={<>Chaque jour, pour ta prière</>}>
          <ul className="guide-pray">
            {POUR_PRIER.map((p, i) => <li key={i}><b>{p.t}</b><span>{p.q}</span></li>)}
          </ul>
        </Pli>

        <div className="share-grid" style={{ marginTop: 18 }}>
          <Link href="/lire" className="btn primary">Ouvrir la Bible ›</Link>
          <Link href="/lire?tab=etude" className="btn">Ouvrir la Bible d’étude ›</Link>
          <Link href="/lire?tab=parcours&vue=livres" className="btn">Étude des livres ›</Link>
        </div>
      </main>
    </>
  );
}
