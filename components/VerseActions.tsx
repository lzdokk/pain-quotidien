'use client';
import { useUser } from '@/lib/useUser';
import { Fragment, useEffect, useId, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { themeOf, suggestTheme } from '@/lib/highlight-themes';
import Explain from './Explain';
import WordByWord from './WordByWord';
import VerseTools from './VerseTools';
import { garderVerset, versetsGardes, lienMediter } from '@/lib/med-pick';
import MedMark from './MedMark';
import BulleVerset from './BulleVerset';
import { useMedites } from '@/lib/med-index';
import Compare from './Compare';
import MultiBar from './MultiBar';

type Props = {
  book: number | null;
  chapter: number | null;
  bookName: string;
  verses: Array<[number, string, number?] | [number, string]>;
  user: any;
  /** Pain du jour : propose « Choisir pour ma méditation » sur chaque verset. */
  monPain?: boolean;
};

/**
 * Les MÊMES actions verset que dans /lire, mais directement dans les lectures
 * du jour : le volet s'ouvre juste SOUS le verset tapé, avec surlignage,
 * thème, note, explication, mot-à-mot, comparaison, partage et multi-sélection.
 */
export default function VerseActions({ book, chapter, bookName, verses, user: userProp, monPain }: Props) {
  const uid = 'va' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const user = useUser(userProp); // lu dans le navigateur
  const [sel, setSel] = useState<number | null>(null);
  // Pain du jour : le verset choisi pour « Ma méditation » (annoncé par MonPain).
  const [mp, setMp] = useState<{ book: number; chapter: number; verse: number } | null>(null);
  useEffect(() => {
    if (!monPain) return;
    setMp((window as any).__pqMonPain ?? null);
    const on = (e: Event) => setMp((e as CustomEvent).detail ?? null);
    window.addEventListener('pq-monpain-etat', on);
    return () => window.removeEventListener('pq-monpain-etat', on);
  }, [monPain]);
  const medites = useMedites(book, chapter);
  const [gardes, setGardes] = useState<number[]>([]);
  useEffect(() => {
    const lire = () => setGardes(book && chapter ? versetsGardes(book, chapter) : []);
    lire(); window.addEventListener('pq-med', lire);
    return () => window.removeEventListener('pq-med', lire);
  }, [book, chapter]);
  const [hl, setHl] = useState<Record<number, number>>({});
  const [myNotes, setMyNotes] = useState<any[]>([]);
  const [editing, setEditing] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [explain, setExplain] = useState<number | null>(null);
  const [wbw, setWbw] = useState<number | null>(null);
  const [cmp, setCmp] = useState<number | null>(null);
  const [multi, setMulti] = useState<Set<number>>(new Set());
  const [choix, setChoix] = useState(false);
  // Mode « Approfondir » (Strong), le meme que dans /lire.
  const [deep, setDeep] = useState(false);
  useEffect(() => {
    // ancien mode Strong permanent : retiré (le Strong s'ouvre par le bouton du verset)
    const on = (e: any) => setDeep(!!e.detail);
    window.addEventListener('pq-strong', on);
    return () => window.removeEventListener('pq-strong', on);
  }, []);
  const toggleDeep = () => {
    const next = !deep; setDeep(next);
    try { localStorage.setItem('pq-strong', next ? '1' : '0'); } catch {}
    window.dispatchEvent(new CustomEvent('pq-strong', { detail: next }));
  };

  useEffect(() => {
    if (!user || !book || !chapter) return;
    (async () => {
      const [{ data: h }, { data: n }] = await Promise.all([
        supabase.from('highlights').select('verse, color').eq('user_id', user.id).eq('book', book).eq('chapter', chapter),
        supabase.from('notes').select('*').eq('user_id', user.id).eq('book', book).eq('chapter', chapter)
      ]);
      setHl(Object.fromEntries((h ?? []).map((x: any) => [x.verse, x.color])));
      setMyNotes(n ?? []);
    })();
  }, [user, book, chapter]);

  if (!book || !chapter) return null;

  const textOf = (n: number) => verses.find(([m]) => m === n)?.[1] ?? '';
  const noteFor = (v: number) => myNotes.find(n => n.verse === v);

  const setColor = async (v: number, color: number, chap: number = chapter) => {
    if (chap === chapter) { const next = { ...hl }; color ? next[v] = color : delete next[v]; setHl(next); } // on garde le volet ouvert
    if (!user) return;
    if (color) await supabase.from('highlights').upsert({ user_id: user.id, book, chapter: chap, verse: v, color });
    else await supabase.from('highlights').delete().eq('user_id', user.id).eq('book', book).eq('chapter', chap).eq('verse', v);
  };

  const saveNote = async (v: number, chap: number = chapter) => {
    if (!user) return alert('Connectez-vous pour écrire dans votre carnet.');
    const reference = `${bookName} ${chap}.${v}`;
    const existing = noteFor(v);
    if (!noteText.trim()) {
      if (existing) { await supabase.from('notes').delete().eq('id', existing.id); setMyNotes(n => n.filter(x => x.id !== existing.id)); }
    } else if (existing) {
      await supabase.from('notes').update({ body: noteText, updated_at: new Date().toISOString() }).eq('id', existing.id);
      setMyNotes(n => n.map(x => x.id === existing.id ? { ...x, body: noteText } : x));
    } else {
      const { data } = await supabase.from('notes')
        .insert({ user_id: user.id, book, chapter: chap, verse: v, reference, verse_text: textOf(v), body: noteText })
        .select().single();
      if (data) setMyNotes(n => [data, ...n]);
    }
    setEditing(false); setNoteText('');
  };

  const shareText = async (txt: string) => {
    const nav: any = navigator;
    if (nav?.share) { try { await nav.share({ text: txt }); return; } catch { /* repli copie */ } }
    try { await nav?.clipboard?.writeText(txt); } catch {}
  };
  const shareOne = (n: number) => shareText(`« ${textOf(n)} » ${bookName} ${chapter}.${n}`);

  // ── Multi-sélection ────────────────────────────────────────────────
  const toggleMulti = (v: number) =>
    setMulti(prev => { const n = new Set(prev); n.has(v) ? n.delete(v) : n.add(v); return n; });
  const multiSorted = () => [...multi].sort((a, b) => a - b);
  const multiRefLabel = () => {
    const s = multiSorted(); if (!s.length) return '';
    // 3, 5, 6, 7 → « 3, 5-7 »
    const parts: string[] = [];
    for (let i = 0; i < s.length; i++) {
      let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
      parts.push(j > i ? `${s[i]}-${s[j]}` : `${s[i]}`); i = j;
    }
    return parts.join(', ');
  };
  const multiText = () =>
    `${multiSorted().map(n => `${n}. ${textOf(n)}`).join('\n')}\n— ${bookName} ${chapter}.${multiRefLabel()}`;

  return (
    <>
      {/* Le Strong s'ouvre depuis le volet du verset (bouton Strong) : plus de bouton en double ici. */}
      <div className="scripture">
        {verses.map(([n, t, ch]) => {
          const c = hl[n];
          // Une lecture peut couvrir deux chapitres (ex. Actes 6,8-10 ; 7,54-60) : chaque verset garde SON chapitre.
          const cv = (ch ?? chapter)!;
          const k = ch ? ch * 1000 + n : n;
          return (
            <Fragment key={`${ch ?? ''}-${n}`}>
              <span id={`${uid}-${ch ?? ''}-${n}`} className={`vs${c ? ` h${c}` : ''}${sel === k ? ' sel' : ''}${multi.has(n) ? ' multi' : ''}`}
                    onClick={() => {
                      if (choix) { toggleMulti(n); return; }
                      const opening = sel !== k;
                      setSel(opening ? k : null); setEditing(false); setNoteText(noteFor(n)?.body ?? '');
                      if (deep) setWbw(opening ? k : null);
                    }}>
                {!ch && medites[n] && <MedMark m={medites[n]} />}
                <span className="vn">{ch ? `${ch}.${n}` : n}</span>{t}
                {noteFor(n) && <span className="noteflag">note</span>}
              </span>

              {sel === k && (
                <BulleVerset anchor={`${uid}-${ch ?? ''}-${n}`} onClose={() => { setSel(null); setEditing(false); }}
                             plein={editing || wbw === k || cmp === k || explain === k}>
                  <VerseTools refLabel={`${bookName} ${cv}.${n}`} text={t} color={hl[n] ?? 0}
                              suggestion={suggestTheme(t)} hasNote={!!noteFor(n)} multiOn={multi.has(n)}
                              open={{ note: editing, strong: wbw === k, compare: cmp === k, explain: explain === k }}
                              onClose={() => { setSel(null); setEditing(false); }}
                              onColor={c => setColor(n, c, cv)}
                              onNote={() => setEditing(e => !e)}
                              onExplain={() => setExplain(explain === k ? null : k)}
                              onStrong={() => setWbw(wbw === k ? null : k)}
                              onCompare={() => setCmp(cmp === k ? null : k)}
                              onMulti={() => { if (multi.has(n)) { toggleMulti(n); return; } setMulti(prev => new Set(prev).add(n)); setChoix(true); setSel(null); setEditing(false); }}
                              kept={gardes.includes(n)}
                              medVerset={book && (ch ?? chapter) ? { book, chapter: (ch ?? chapter)!, verse: n, bookName, text: t } : null}
                              onKeep={book && chapter && !ch ? () => garderVerset(book, chapter, n, !gardes.includes(n)) : undefined}
                              onMediterChap={book && chapter && !ch && !monPain ? () => { garderVerset(book, chapter, n, true); location.href = lienMediter(bookName, chapter, n); } : undefined}
                              monPainOn={!!mp && mp.book === book && mp.chapter === (ch ?? chapter) && mp.verse === n}
                              onMonPain={monPain && book && chapter ? () => window.dispatchEvent(new CustomEvent('pq-monpain-choisir', { detail: { book, chapter: ch ?? chapter, verse: n, ouvrir: true } })) : undefined} />

                  {editing && (
                    <div>
                      <textarea className="field" style={{ marginTop: 12 }} autoFocus value={noteText}
                                onChange={e => setNoteText(e.target.value)}
                                placeholder="Ce que ce verset vous dit, une question, un lien avec votre vie…" />
                      <div className="share-grid" style={{ marginTop: 10 }}>
                        <button className="btn primary" onClick={() => saveNote(n, cv)}>Enregistrer dans mon carnet</button>
                      </div>
                    </div>
                  )}

                  {wbw === k && <WordByWord book={book} chapter={cv} verse={n} frText={t}
                                          prefer={deep ? 'grec' : undefined} onClose={() => setWbw(null)} />}
                  {cmp === k && (
                    <Compare book={book} chapter={cv} verse={n}
                             refLabel={`${bookName} ${cv}.${n}`} onClose={() => setCmp(null)} />
                  )}
                  {explain === k && (
                    <Explain book={book} chapter={cv} verse={n} bookName={bookName} text={t} inline
                             onClose={() => setExplain(null)}
                             onGoto={(ref) => { location.href = `/lire?ref=${encodeURIComponent(ref)}`; }} />
                  )}
                </BulleVerset>
              )}
            </Fragment>
          );
        })}
      </div>

      {(choix || multi.size > 0) && sel === null && (
        <MultiBar choix={choix} refLabel={`${bookName} ${chapter}.${multiRefLabel()}`} count={multi.size}
                  onValider={() => setChoix(false)} onModifier={() => setChoix(true)}
                  onAnnuler={() => { setChoix(false); setMulti(new Set()); }}>
          <button className="btn sm primary" onClick={() => shareText(multiText())}>Partager</button>
          <button className="btn sm" onClick={() => navigator.clipboard?.writeText(multiText())}>Copier</button>
        </MultiBar>
      )}
    </>
  );
}
