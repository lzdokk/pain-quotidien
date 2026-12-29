'use client';
import { useEffect, useMemo, useState } from 'react';
import Glisser from './Glisser';
import { supabase } from '@/lib/supabase/client';
import SurlignesView from './SurlignesView';
import R from '@/components/R';
import { useTroisProg } from './TroisLectures';
import { TROIS_ID, TROIS_PLAN } from '@/lib/trois-plan';
import { useSuivi } from './EtudierProgress';
import { parcoursById } from '@/lib/parcours';
import { getRemote } from '@/lib/etude-sync';
import MesMessages from './MesMessages';
import { listerMessages } from '@/lib/message-archive';

/** Le parcours réellement suivi, comme dans Lire › Parcours (« Les 3 lectures » peut être gardé sur l'appareil). */
function useParcoursActuel(plan: any) {
  const [local, setLocal] = useState<string | null>(null);
  const [trois] = useTroisProg();
  const { actif } = useSuivi();
  useEffect(() => {
    let loc: any = null;
    try { loc = JSON.parse(localStorage.getItem('pq-plan-local') || 'null'); } catch {}
    setLocal(loc?.id ?? null);
    getRemote('plan-local').then(r => { try { const rp = r && JSON.parse(r.body); if (rp && (rp.t ?? 0) > (loc?.t ?? 0)) setLocal(rp.id ?? null); } catch {} });
  }, []);
  const troisDb = plan?.plan_id === TROIS_ID;
  const enTrois = troisDb || local === TROIS_ID;
  return {
    nom: enTrois ? TROIS_PLAN.name : (plan?.reading_plans?.name ?? null),
    jour: enTrois ? (troisDb ? plan?.current_day ?? 1 : trois.day) : (plan?.current_day ?? 1),
    total: enTrois ? TROIS_PLAN.days : null,
    etude: actif ? parcoursById(actif)?.titre ?? null : null,
  };
}

function answerText(content: string) {
  try {
    const f = JSON.parse(content);
    return f.short_answer ?? content;
  } catch {
    return content;
  }
}

const norm = (s: string) => (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Un volet qui se déplie : titre, petite phrase, compteur. */
function Volet({ title, sub, count, children, defaultOpen = false }: {
  title: string; sub: string; count?: number; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={`card volet${open ? ' open' : ''}`}>
      <button className="volet-h" onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <span className="volet-t"><b>{title}</b><small>{sub}</small></span>
        {count !== undefined && <span className="volet-n">{count}</span>}
        <span className="volet-chev">{open ? '▾' : '▸'}</span>
      </button>
      {open && <div className="volet-b">{children}</div>}
    </section>
  );
}

export default function Profile({ user, profile, plan, notes, highlights, conversations, reglages, progression, partage }: any) {
  const [nbMsg, setNbMsg] = useState<number | undefined>(undefined);
  useEffect(() => { listerMessages().then(l => setNbMsg(l.length)).catch(() => {}); }, []);
  const [search, setSearch] = useState('');
  const [qSearch, setQSearch] = useState('');
  const [voirQ, setVoirQ] = useState(30);
  const [openQ, setOpenQ] = useState<string | null>(null);
  const [myNotes, setMyNotes] = useState(notes);
  const [reminder, setReminder] = useState(Boolean(profile?.wants_reading_reminder));
  const [hour, setHour] = useState<number>(profile?.reminder_hour ?? 18);
  const pa = useParcoursActuel(plan);

  const toggleReminder = async () => {
    const next = !reminder;
    setReminder(next);
    await supabase.from('profiles').update({ wants_reading_reminder: next }).eq('id', user.id);
  };

  const changeHour = async (h: number) => {
    setHour(h);
    await supabase.from('profiles').update({ reminder_hour: h }).eq('id', user.id);
  };

  const filtered = useMemo(() => {
    const q = norm(search.trim());
    if (!q) return myNotes;
    return myNotes.filter((n: any) =>
      norm(n.reference).includes(q) || norm(n.body).includes(q) || norm(n.verse_text).includes(q));
  }, [myNotes, search]);

  // Mes discussions : une discussion complète avec l'assistant (Expliquer › Poser ma question)
  // est gardée d'un bloc ; les anciennes questions (question + réponse) restent chacune une discussion.
  const questions = useMemo(() => {
    const out: Array<{ id: string; q: string; a: string; at: string; ref?: string; fil: Array<{ q: string; a: string }> }> = [];
    const parId = new Map<number, any>(conversations.map((c: any) => [Number(c.id), c]));
    for (const c of conversations as any[]) {
      if (c.role === 'discussion') {
        let d: any = {}; try { d = JSON.parse(c.content); } catch {}
        const fil = (Array.isArray(d.fil) ? d.fil : []).filter((x: any) => x?.q);
        if (!fil.length) continue;
        out.push({ id: String(c.id), q: fil[0].q, a: fil.map((x: any) => x.a).join(' '), at: c.created_at, ref: d.ref ?? c.context_ref, fil });
      } else if (c.role === 'user') {
        // La réponse a été enregistrée juste après la question (id suivant) : on la retrouve sûrement.
        const rep = parId.get(Number(c.id) + 1);
        const a = rep?.role === 'assistant' ? answerText(rep.content) : '';
        out.push({ id: String(c.id), q: c.content, a, at: c.created_at, ref: c.context_ref ?? undefined, fil: [{ q: c.content, a }] });
      }
    }
    return out.sort((x, y) => new Date(y.at).getTime() - new Date(x.at).getTime());
  }, [conversations]);
  const qFiltered = useMemo(() => {
    const q = norm(qSearch.trim());
    return q ? questions.filter((x: any) => norm(`${x.ref ?? ''} ${x.fil.map((m: any) => `${m.q} ${m.a}`).join(' ')}`).includes(q)) : questions;
  }, [questions, qSearch]);
  const fdate = (d: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d));

  return (
    <main className="wrap">
      <header className="hero">
        <div className="eyebrow">Mon profil</div>
        <h1>{profile?.display_name || user.email}</h1>
        <p className="lede">{user.email}</p>
      </header>

      <div className="volets">
        <h2 className="prof-groupe">Mon activité</h2>
        <Volet title="Mes messages" sub="Mes messages et partages préparés" count={nbMsg}>
          <MesMessages onCount={setNbMsg} />
        </Volet>

        <Volet title="Mes méditations" sub="Pain du jour, versets et chapitres médités">
          <p className="empty" style={{ marginTop: 0 }}>Toutes tes méditations, rangées par date et par livre, avec une recherche.</p>
          <a className="btn sm" href="/meditations">Ouvrir mes méditations ›</a>
        </Volet>

        <Volet title="Mon carnet de bord" sub="Mes notes, par référence ou par mot" count={myNotes.length}>
          <input className="field" type="search" value={search}
                 onChange={e => setSearch(e.target.value)}
                 placeholder="Rechercher : grâce, Jean 3, pardon…" />
          <div className="volet-list">
            {filtered.length === 0 ? (
              <p className="empty">
                {search ? 'Aucune note ne correspond à cette recherche.' : 'Rien pour l’instant. Ouvre la Bible et note ce qui te parle.'}
              </p>
            ) : filtered.map((n: any) => (
              <Glisser key={n.id} quoi="Note supprimée" onSupprimer={async () => {
                await supabase.from('notes').delete().eq('id', n.id);
                setMyNotes((l: any[]) => l.filter(x => x.id !== n.id));
              }}>
              <div className="entry">
                <div className="eref">{n.reference}</div>
                <div className="etext">{n.verse_text}</div>
                <div className="enote">{<R t={n.body} />}</div>
                <button className="edel" onClick={async () => {
                  await supabase.from('notes').delete().eq('id', n.id);
                  setMyNotes((l: any[]) => l.filter(x => x.id !== n.id));
                }}>Supprimer</button>
              </div>
              </Glisser>
            ))}
          </div>
        </Volet>

        <Volet title="Mes versets coloriés" sub="Par catégorie, par livre ou par mot" count={highlights.length}>
          <SurlignesView items={highlights} userId={user.id} compact />
          <a className="btn sm" href="/surlignes" style={{ marginTop: 14 }}>Ouvrir en pleine page ›</a>
        </Volet>

        <Volet title="Mes discussions" sub="Toutes mes questions à l’assistant, discussion par discussion" count={questions.length}>
          <input className="field" type="search" value={qSearch}
                 onChange={e => setQSearch(e.target.value)}
                 placeholder="Chercher dans mes discussions (un mot, un verset…)" />
          <div className="volet-list">
            {qFiltered.length === 0 ? (
              <p className="empty">{qSearch ? 'Aucune discussion ne correspond.' : 'Aucune question pour l’instant.'}</p>
            ) : qFiltered.slice(0, voirQ).map((x: any) => (
              <div key={x.id} className={`qa${openQ === x.id ? ' open' : ''}`}>
                <button className="qa-q" onClick={() => setOpenQ(openQ === x.id ? null : x.id)}>
                  <span>{x.q}</span>
                  <small>{[x.ref, x.fil.length > 1 ? `${x.fil.length} questions` : null, fdate(x.at)].filter(Boolean).join(' · ')}</small>
                </button>
                {openQ === x.id && (
                  <div className="qa-fil">
                    {x.fil.map((m: any, i: number) => (
                      <div key={i} className="ex-msg">
                        {(i > 0 || x.fil.length > 1) && <p className="ex-moi">{m.q}</p>}
                        {m.a && <div className="ex-rep">{String(m.a).split('\n').filter(Boolean).map((p: string, k: number) => <p key={k}>{p}</p>)}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {qFiltered.length > voirQ && (
              <button className="btn sm" style={{ marginTop: 10 }} onClick={() => setVoirQ(v => v + 30)}>Voir plus ({qFiltered.length - voirQ} autres)</button>
            )}
          </div>
        </Volet>

        <h2 className="prof-groupe">Ma lecture</h2>
        <Volet title="Ma progression" sub={pa.nom ? `${pa.nom} · jour ${pa.jour}${pa.total ? ` sur ${pa.total}` : ''}` : 'Chapitres lus, parcours, jours d’affilée'}>
          <div className="mini"><strong>Parcours de lecture</strong><span>{pa.nom ?? 'Aucun parcours choisi'}</span></div>
          {pa.nom && <div className="mini" style={{ marginTop: 10 }}><strong>Jour</strong><span>{pa.jour}{pa.total ? ` sur ${pa.total}` : ''}</span></div>}
          {pa.etude && <div className="mini" style={{ marginTop: 10 }}><strong>Parcours d&rsquo;étude</strong><span>{pa.etude}</span></div>}
          <div className="mini" style={{ marginTop: 10 }}><strong>Jours d&rsquo;affilée</strong><span>{plan?.streak ?? 0}</span></div>
          <a className="linkbtn" href="/lire?tab=parcours" style={{ display: 'inline-block', marginTop: 8, fontSize: 14 }}>Voir ou changer mes parcours ›</a>
          <div style={{ marginTop: 14 }}>{progression}</div>
        </Volet>

        <h2 className="prof-groupe">Réglages</h2>
        <Volet title="Mon compte et l’app" sub="Notifications, assistant IA, apparence, rappel">
          <div className="prof-reglages">{reglages}</div>
          <div className="mini" style={{ marginTop: 18, alignItems: 'center' }}>
            <strong>Rappel quotidien par email</strong>
            <button className="btn sm" onClick={toggleReminder}
                    style={{ background: reminder ? 'var(--accent)' : 'transparent',
                             color: reminder ? '#fff' : 'var(--ink-2)',
                             borderColor: reminder ? 'var(--accent)' : 'var(--line-2)' }}>
              {reminder ? 'Activé' : 'Désactivé'}
            </button>
          </div>
          {reminder && (
            <div className="mini" style={{ marginTop: 12, alignItems: 'center' }}>
              <strong>Heure du rappel</strong>
              <select className="field" style={{ width: 'auto', padding: '6px 10px' }}
                      value={hour} onChange={e => changeHour(Number(e.target.value))}>
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>{String(h).padStart(2, '0')} h 00</option>
                ))}
              </select>
            </div>
          )}
          <p className="fine" style={{ marginTop: 6 }}>
            Un message à l&rsquo;heure choisie si tu n&rsquo;as pas encore lu, pour tenir ta série. Heure de Paris.
          </p>
          <button className="btn" style={{ marginTop: 16 }}
                  onClick={async () => { await supabase.auth.signOut(); location.href = '/'; }}>
            Se déconnecter
          </button>
        </Volet>

        <h2 className="prof-groupe">Partager</h2>
        <Volet title="Partager Pain de Vie" sub="Envoyer l’app à un proche">
          {partage}
        </Volet>
      </div>
    </main>
  );
}
