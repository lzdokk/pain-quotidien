'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { aiFetch } from '@/lib/ai-key';
import { rich } from '@/lib/rich';
import NeedKey from './NeedKey';
import AiIcon from './AiIcon';
import Glisser from './Glisser';
import { supabase } from '@/lib/supabase/client';
import StrongModal from './StrongModal';
import VerseImage from './VerseImage';
import { passageDe } from '@/lib/message';
import { putRemote } from '@/lib/etude-sync';
import { searchBooks, bookName } from '@/lib/bible-books';
import { getStudyList, type StudyList } from '@/lib/study-client';

/**
 * L'ASSISTANT ✦ : une petite bulle présente partout. On lui parle comme à quelqu'un :
 * « trouve-moi le verset où il est dit de chercher d'abord le Royaume », « qui était Élie ? »…
 * Il répond, montre les versets (vérifiés, avec leur texte) et propose la suite.
 * La discussion reste ouverte tant qu'on ne la recommence pas (et se range dans « Mes discussions »).
 * Ouvrir d'ailleurs : évènement « pq-assistant » (detail : { question? }).
 */
type Verset = { ref: string; texte: string; pourquoi?: string; lien: string };
type Local = { titre: string; sous?: string; texte: string; lien?: string; lienTxt?: string };
type Pain = { titre: string; verset: { ref: string; texte: string } | null; message: string; priere: string; pas: string; prenom?: string };
type Msg = { q: string; r?: { reponse: string; versets: Verset[]; suites: string[]; cached?: boolean }; err?: string; attente?: boolean; local?: Local; pain?: Pain };
/** Le pain du jour personnalisé, prêt à envoyer (WhatsApp : *gras*). */
const textePain = (p: Pain) => [
  `*${p.titre}*`,
  p.verset ? `« ${p.verset.texte} »\n${p.verset.ref}` : '',
  p.message,
  `Une prière pour toi :\n${p.priere}`,
  p.pas ? `Pour aujourd’hui : ${p.pas}` : '',
  'Pain de Vie · https://paindevie.vercel.app'
].filter(Boolean).join('\n\n');
// « Bascule ça en message », « fais-en un pain du jour pour elle »…
const veutMessage = (t: string) => /\b(bascul|transform|convert|chang|fais|faire|mets|met|passe|cree|creer|prepare|preparer)\w*\b.*\bmessage\b|^(en )?message$/.test(sansA(t)) && !/\?$/.test(t.trim());
const veutPain = (t: string) => /\bpain (du jour|quotidien|de vie)\b/.test(sansA(t)) && /\b(bascul|transform|convert|fais|faire|cree|creer|ecri|prepare|envoy|pour (lui|elle))/.test(sansA(t));
/** Ce que l'app connaît déjà (mots hébreux, Strong, dictionnaire, questions, histoires, fiches, livres). */
type Trouve = { type: string; id: string; titre: string; sous?: string; texte?: string };
const sansAcc = (x: string) => (x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const IC: Record<string, string> = { mot: 'א', strong: 'Σ', dico: 'D', question: '?', histoire: '❝', fiche: '§', livre: '¶' };
const texteDe = (html: string) => html.replace(/<br\s*\/?>|<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&apos;/g, '’').replace(/&quot;/g, '"').replace(/\n{3,}/g, '\n\n').trim();

const IDEES = [
  'Trouve-moi le verset qui dit de chercher d’abord le Royaume de Dieu',
  'Que dit la Bible sur la peur ?',
  'Qui était Élie ?',
  'Explique-moi la grâce simplement',
  'Un verset pour quelqu’un qui est triste',
  'Comment prier quand je ne sais pas quoi dire ?'
];
const CLE = 'pq-assistant-fil';

/* ── HISTORIQUE : mes discussions, rangées par thème ─────────────────────────── */
const CLE_HIST = 'pq-asst-hist';
/** Après 2 h sans échange, l'assistant repart sur une nouvelle discussion (l'ancienne reste dans l'historique). */
const PAUSE_MAX = 2 * 3600_000;
type Hist = { k: string; id: number | null; at: string; fil: Array<{ q: string; r: NonNullable<Msg['r']> }> };
const lireHist = (): Hist[] => { try { return JSON.parse(localStorage.getItem(CLE_HIST) ?? '[]'); } catch { return []; } };
const nouvelleCle = () => `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const THEMES: Array<[string, RegExp]> = [
  ['Prière', /\bpri(er|e|es|ons|ere|eres)\b|intercession|adorer|adoration|louange|jeune\b/],
  ['Personnages', /qui (etait|est|sont|etaient)\b|\b(elie|elisee|moise|david|abraham|isaac|jacob|joseph|noe|adam|eve|salomon|daniel|esther|ruth|jonas|samuel|sara|rebecca|rachel|lea|marie|pierre|paul|jean|judas|thomas|lazare|marthe|nicodeme|zachee|job|josue|gedeon|samson|debora|nehemie|esdras|ezechiel|esaie|jeremie|etienne|timothee|barnabas)\b/],
  ['Noms de Dieu et mots', /hebreu|grec|araméen|arameen|nom de dieu|noms de dieu|yhwh|yahweh|adonai|elohim|el shaddai|strong|que (signifie|veut dire)|sens du mot|traduction/],
  ['Trouver un verset', /verset|passage|ou (la bible|dans la bible|est-ce)|trouve|chapitre/],
  ['Foi et doctrine', /grace|salut|sauve|peche|pardon de dieu|trinite|saint-esprit|esprit saint|ruah|bapteme|croix|resurrection|\bfoi\b|enfer|paradis|ciel|royaume|alliance|\bloi\b|jugement|apocalypse|eglise|sainte cene|repentance|sanctification|ange|demon|satan/],
  ['Vie et émotions', /peur|triste|tristesse|angoisse|anxi|colere|souffr|deuil|mort de|malad|couple|mariage|enfant|famille|travail|argent|pardonner|solitude|seul|doute|decourag|depress|stress|tentation|addiction|conflit|amitie|amour/]
];
const sansA = (x: string) => (x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const themeDe = (h: Hist) => {
  const t = sansA(h.fil.map(x => x.q).join(' '));
  return THEMES.find(([, re]) => re.test(t))?.[0] ?? 'Autres';
};
const quand = (iso: string) => {
  const d = new Date(iso), auj = new Date(); auj.setHours(0, 0, 0, 0);
  const j = Math.round((auj.getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  if (j <= 0) return 'aujourd’hui';
  if (j === 1) return 'hier';
  if (j < 7) return `il y a ${j} jours`;
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};
const echap = (x: string) => rich(x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));

export default function Assistant() {
  const [ouvert, setOuvert] = useState(false);
  const [fil, setFil] = useState<Msg[]>([]);
  const filRef = useRef(fil); filRef.current = fil;
  const discRef = useRef<number | null>(null);
  const [q, setQ] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [besoinCle, setBesoinCle] = useState(false);
  const [discId, setDiscId] = useState<number | null>(null);
  const [zone, setZone] = useState<{ top: number; h: number } | null>(null);
  const [monte, setMonte] = useState(false);
  const [trouve, setTrouve] = useState<{ q: string; items: Trouve[]; mots: string[] } | null>(null);
  const [strong, setStrong] = useState<string | null>(null);
  const [vue, setVue] = useState<'fil' | 'hist'>('fil');
  const [hist, setHist] = useState<Hist[]>([]);
  const [histQ, setHistQ] = useState('');
  const [histTheme, setHistTheme] = useState<string | null>(null);
  const cleRef = useRef<string>('');
  const activite = useRef<number>(0);
  const [transfo, setTransfo] = useState<null | 'pain'>(null);
  const [prenom, setPrenom] = useState('');
  const [enTransfo, setEnTransfo] = useState<'' | 'message' | 'pain'>('');
  const [image, setImage] = useState<Pain | null>(null);
  const etude = useRef<Promise<StudyList> | null>(null);
  const bas = useRef<HTMLDivElement>(null);
  const champ = useRef<HTMLTextAreaElement>(null);

  // La discussion en cours survit à un changement de page.
  useEffect(() => {
    setMonte(true);
    try { const s = JSON.parse(sessionStorage.getItem(CLE) ?? 'null'); if (s?.fil && Date.now() - (s.at ?? 0) < PAUSE_MAX) { activite.current = s.at; setFil(s.fil.filter((m: Msg) => m.r || m.err || m.local || m.pain)); setDiscId(s.id ?? null); discRef.current = s.id ?? null; cleRef.current = s.cle ?? ''; } } catch {}
    setHist(lireHist());
    const ouvrir = (ev: Event) => {
      setOuvert(true);
      const question = (ev as CustomEvent).detail?.question;
      if (question) setTimeout(() => envoyer(question), 50);
    };
    window.addEventListener('pq-assistant', ouvrir);
    return () => window.removeEventListener('pq-assistant', ouvrir);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (fil.length) activite.current = Date.now();
    try { sessionStorage.setItem(CLE, JSON.stringify({ fil: fil.filter(m => m.r || m.err || m.local || m.pain), id: discId, cle: cleRef.current, at: activite.current })); } catch {}
  }, [fil, discId]);
  // On rouvre l'assistant longtemps après : nouvelle discussion (l'ancienne est dans l'historique).
  useEffect(() => {
    if (ouvert && filRef.current.length && !enCours && Date.now() - activite.current > PAUSE_MAX) nouvelle();
  }, [ouvert]); // eslint-disable-line react-hooks/exhaustive-deps

  // Chaque discussion répondue entre dans l'historique (sur ce téléphone).
  useEffect(() => {
    const faits = fil.filter(m => m.r).map(m => ({ q: m.q, r: m.r! }));
    if (!faits.length) return;
    if (!cleRef.current) cleRef.current = nouvelleCle();
    const k = cleRef.current;
    const l = lireHist().filter(h => h.k !== k && !(discId && h.id === discId));
    const ancien = lireHist().find(h => h.k === k);
    const suite = [{ k, id: discId, at: ancien?.at ?? new Date().toISOString(), fil: faits }, ...l].slice(0, 120);
    try { localStorage.setItem(CLE_HIST, JSON.stringify(suite)); } catch {}
    setHist(suite);
  }, [fil, discId]);

  // Connecté : on ajoute les discussions gardées sur le compte (autres appareils, Expliquer…).
  useEffect(() => {
    if (vue !== 'hist') return;
    let fini = false;
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
        const { data } = await supabase.from('conversations').select('id, content, created_at')
          .eq('user_id', user.id).eq('role', 'discussion').order('created_at', { ascending: false }).limit(150);
        if (fini || !data) return;
        const locaux = lireHist();
        const ids = new Set(locaux.map(h => h.id).filter(Boolean));
        const distants: Hist[] = [];
        for (const c of data as any[]) {
          if (ids.has(Number(c.id))) continue;
          let d: any = {}; try { d = JSON.parse(c.content); } catch {}
          const f = (Array.isArray(d.fil) ? d.fil : []).filter((x: any) => x?.q);
          if (f.length) distants.push({ k: `s${c.id}`, id: Number(c.id), at: c.created_at, fil: f.map((x: any) => ({ q: x.q, r: { reponse: String(x.a ?? ''), versets: [], suites: [] } })) });
        }
        setHist([...locaux, ...distants].sort((a, b) => b.at.localeCompare(a.at)));
      } catch {}
    })();
    return () => { fini = true; };
  }, [vue]);

  const filPourIA = () => filRef.current.filter(m => m.r).map(m => ({
    q: m.q, a: [m.r!.reponse, ...m.r!.versets.map(v => `${v.ref} : « ${v.texte} »`)].join('\n')
  }));

  /** La discussion → l'onglet Message, prérempli (thème, public, passages, premières idées). */
  async function enMessage() {
    if (enTransfo) return;
    setEnTransfo('message'); setTransfo(null);
    try {
      const r = await aiFetch('/api/assistant/transformer', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'message', fil: filPourIA() }) });
      const j = await r.json().catch(() => ({}));
      if (j?.needKey) { setBesoinCle(true); return; }
      if (!r.ok || !j.theme) { setFil(f => [...f, { q: 'Préparer un message', err: j?.error ?? 'La préparation a échoué. Réessaie.' }]); return; }
      const refs = (j.passages ?? []).map((x: string) => passageDe(x)).filter(Boolean);
      const etat = {
        phase: refs.length ? 'atelier' : 'theme', theme: j.theme, passages: null, refs, lu: false,
        n: { observer: '', profondeur: '', echos: '', idee: j.idee ?? '', constat: j.constat ?? '', eclairage: j.eclairage ?? '', esperance: j.esperance ?? '', illustration: '' },
        public: j.public ?? '', res: null, t: Date.now(), duree: 10
      };
      try {
        const avant = localStorage.getItem('pq-atelier'); if (avant) localStorage.setItem('pq-atelier-avant', avant);
        localStorage.setItem('pq-atelier', JSON.stringify(etat));
        localStorage.setItem('pq-msg-mode', 'partager');
      } catch {}
      await Promise.race([putRemote('atelier', JSON.stringify(etat)), new Promise(ok => setTimeout(ok, 2500))]);
      setOuvert(false);
      location.href = '/lire?tab=atelier';
    } catch { setFil(f => [...f, { q: 'Préparer un message', err: 'Pas de connexion ? Réessaie dans un instant.' }]); }
    finally { setEnTransfo(''); }
  }

  /** La discussion → un pain du jour personnalisé pour la personne, prêt à envoyer. */
  async function enPain() {
    if (enTransfo) return;
    setEnTransfo('pain');
    const p = prenom.trim();
    try {
      const r = await aiFetch('/api/assistant/transformer', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'pain', fil: filPourIA(), prenom: p }) });
      const j = await r.json().catch(() => ({}));
      if (j?.needKey) { setBesoinCle(true); return; }
      if (!r.ok || !j.message) { setFil(f => [...f, { q: 'Un pain du jour pour quelqu’un', err: j?.error ?? 'L’écriture a échoué. Réessaie.' }]); return; }
      setFil(f => [...f, { q: p ? `Un pain du jour pour ${p}` : 'Un pain du jour pour cette personne', pain: { titre: j.titre, verset: j.verset, message: j.message, priere: j.priere, pas: j.pas, prenom: p } }]);
      setTransfo(null);
    } catch { setFil(f => [...f, { q: 'Un pain du jour pour quelqu’un', err: 'Pas de connexion ? Réessaie dans un instant.' }]); }
    finally { setEnTransfo(''); }
  }

  /** Effacer une discussion de l'historique (et du compte si elle y est gardée). */
  const effacer = async (h: Hist) => {
    const reste = lireHist().filter(x => x.k !== h.k && !(h.id && x.id === h.id));
    try { localStorage.setItem(CLE_HIST, JSON.stringify(reste)); } catch {}
    setHist(l => l.filter(x => x.k !== h.k && !(h.id && x.id === h.id)));
    if (cleRef.current === h.k || (h.id && discRef.current === h.id)) nouvelle();
    if (h.id) { try { await supabase.from('conversations').delete().eq('id', h.id); } catch {} }
  };

  const reprendre = (h: Hist) => {
    setFil(h.fil.map(x => ({ q: x.q, r: x.r })));
    setDiscId(h.id); discRef.current = h.id; cleRef.current = h.k.startsWith('s') ? nouvelleCle() : h.k;
    setVue('fil'); setQ(''); setBesoinCle(false);
  };

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('asst-on', ouvert);
    return () => html.classList.remove('asst-on');
  }, [ouvert]);

  // Clavier (iPhone) : la fenêtre reste fixe et se cale sur la zone visible au-dessus du clavier.
  useEffect(() => {
    if (!ouvert) return;
    const vv = window.visualViewport;
    const maj = () => {
      const actif = document.activeElement === champ.current;
      setZone(vv && actif ? { top: Math.max(0, Math.round(vv.offsetTop)), h: Math.round(vv.height) } : null);
    };
    const tard = () => [120, 350, 700].forEach(ms => setTimeout(() => { maj(); }, ms));
    const f = champ.current;
    f?.addEventListener('focus', tard); f?.addEventListener('blur', () => setTimeout(maj, 150));
    vv?.addEventListener('resize', maj); vv?.addEventListener('scroll', maj);
    return () => { f?.removeEventListener('focus', tard); vv?.removeEventListener('resize', maj); vv?.removeEventListener('scroll', maj); };
  }, [ouvert]);

  // Une nouvelle question : on la place en haut de l'écran et la réponse se lit dessous, à son
  // rythme (on ne saute plus tout en bas). Discussion vide : l'accueil depuis le haut.
  const versQuestion = (doux = true) => {
    const z = bas.current?.parentElement; if (!z) return;
    const n = filRef.current.length;
    if (!n) { z.scrollTop = 0; return; }
    const q = z.querySelector<HTMLElement>(`[data-q="${n - 1}"]`); if (!q) return;
    const haut = q.getBoundingClientRect().top - z.getBoundingClientRect().top + z.scrollTop - 10;
    z.scrollTo({ top: Math.max(0, haut), behavior: doux ? 'smooth' : 'auto' });
  };
  const nbQ = fil.length;
  useEffect(() => {
    if (!ouvert) return;
    requestAnimationFrame(() => versQuestion());
  }, [nbQ, ouvert, vue]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pendant la frappe : d'abord ce que l'app contient déjà (sans IA).
  useEffect(() => {
    const t = q.trim();
    if (!ouvert || t.length < 3) { setTrouve(null); return; }
    let fini = false;
    const id = setTimeout(async () => {
      const items: Trouve[] = [];
      // « Jean 3 », « psaume 23.4 » : le livre ou le chapitre, tout de suite.
      if (t.split(/\s+/).length <= 4) {
        const m = t.match(/^(.*?[A-Za-zÀ-ÿ].*?)\s*(\d+)(?:\s*[.:,]\s*(\d+))?$/);
        const r = searchBooks(m ? `${m[1]} ${m[2]}` : t);
        const v = m?.[3] ? +m[3] : null;
        for (const b of r.ids.slice(0, 2)) {
          const ref = `${bookName(b)}${r.chapter ? ` ${r.chapter}${v ? `.${v}` : ''}` : ''}`;
          items.push({ type: 'livre', id: ref, titre: r.chapter ? `Lire ${ref}` : `Le livre ${/^[AEIOUYÉÈÊÂÎÔH]/i.test(bookName(b)) ? 'd’' : 'de '}${bookName(b)}`, sous: 'Bible' });
        }
      }
      let mots: string[] = [];
      try {
        const j = await (await fetch(`/api/trouver?q=${encodeURIComponent(t)}`)).json();
        mots = j.mots ?? []; items.push(...(j.items ?? []));
      } catch {}
      // Les fiches de la Bible d'étude (thèmes, personnes, lieux, mots) dont le titre est dans la question.
      try {
        if (!etude.current) etude.current = getStudyList();
        const l = await etude.current;
        const ms = mots.map(sansAcc).filter(x => x.length >= 4);
        const fiches = l.plan.filter(e => l.ready[e.slug] !== undefined)
          .map(e => ({ e, n: ms.filter(x => sansAcc(e.title).split(/[\s'’-]+/).includes(x)).length }))
          .filter(x => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 2);
        items.splice(items.findIndex(x => x.type !== 'livre') < 0 ? items.length : items.findIndex(x => x.type !== 'livre'), 0,
          ...fiches.map(({ e }) => ({ type: 'fiche', id: e.slug, titre: e.title, sous: 'Fiche de la Bible d’étude' })));
      } catch {}
      if (!fini) setTrouve({ q: t, items: items.slice(0, 7), mots });
    }, 280);
    return () => { fini = true; clearTimeout(id); };
  }, [q, ouvert]);

  const aller = (lien: string) => { setOuvert(false); location.href = lien; };
  const montrer = (local: Local) => { setFil(f => [...f, { q: q.trim() || local.titre, local }]); setQ(''); setTrouve(null); };
  async function ouvrirTrouve(x: Trouve) {
    if (x.type === 'livre') return aller(`/lire?ref=${encodeURIComponent(x.id)}`);
    if (x.type === 'fiche') return aller(`/lire?fiche=${encodeURIComponent(x.id)}`);
    if (x.type === 'histoire') return aller(`/paraboles/${encodeURIComponent(x.id)}`);
    if (x.type === 'strong') { setStrong(x.id); return; }
    if (x.type === 'mot') return montrer({ titre: x.titre, sous: x.sous, texte: x.texte || '', lien: `/lire?tab=recherche&lexique=${encodeURIComponent(x.id)}`, lienTxt: 'Ouvrir dans le lexique' });
    if (x.type === 'question') return montrer({ titre: x.titre, texte: x.texte || '', lien: `/questions/${x.id}`, lienTxt: 'Lire la réponse complète' });
    if (x.type === 'dico') {
      try {
        const j = await (await fetch(`/api/dict?id=${x.id}`)).json();
        montrer({ titre: j.titre ?? x.titre, sous: 'Dictionnaire biblique (Westphal)', texte: texteDe(j.html ?? '') });
      } catch { montrer({ titre: x.titre, sous: 'Dictionnaire biblique', texte: 'L’article n’a pas pu s’ouvrir. Réessaie.' }); }
    }
  }

  const contexte = () => {
    try {
      const u = new URL(location.href);
      if (u.pathname.startsWith('/lire') && u.searchParams.get('ref')) return u.searchParams.get('ref') ?? '';
    } catch {}
    return '';
  };

  async function envoyer(question?: string) {
    const texte = (question ?? q).trim();
    if (!texte || enCours) return;
    if (filRef.current.some(m => m.r)) {
      if (veutPain(texte)) { setQ(''); setTrouve(null); setTransfo('pain'); return; }
      if (veutMessage(texte)) { setQ(''); setTrouve(null); enMessage(); return; }
    }
    window.dispatchEvent(new CustomEvent('pq-mic-stop'));
    setQ(''); setTrouve(null); setBesoinCle(false); setEnCours(true); setVue('fil');
    const historique = filRef.current.filter(m => m.r).slice(-6).map(m => ({ q: m.q, a: m.r!.reponse }));
    setFil(f => [...f, { q: texte, attente: true }]);
    const poser = (m: Partial<Msg>) => setFil(f => f.map((x, i) => (i === f.length - 1 ? { ...x, ...m, attente: false } : x)));
    try {
      const r = await aiFetch('/api/assistant', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question: texte, historique, discussionId: discRef.current, contexte: historique.length ? '' : contexte() })
      });
      const j = await r.json().catch(() => ({}));
      if (j?.needKey) { setBesoinCle(true); setFil(f => f.slice(0, -1)); setQ(texte); }
      else if (!r.ok) poser({ err: j?.error ?? 'La réponse a échoué. Réessaie.' });
      else { if (j.discussionId) { setDiscId(j.discussionId); discRef.current = j.discussionId; } poser({ r: { reponse: j.reponse, versets: j.versets ?? [], suites: j.suites ?? [], cached: j.cached } }); }
    } catch { poser({ err: 'Pas de connexion ? Réessaie dans un instant.' }); }
    setEnCours(false);
  }

  const reformuler = () => { const d = fil[fil.length - 1]; if (!d || enCours) return; setFil(f => f.slice(0, -1)); setQ(d.q); setTimeout(() => champ.current?.focus(), 30); };
  const nouvelle = () => { setFil([]); setDiscId(null); discRef.current = null; cleRef.current = ''; setQ(''); setBesoinCle(false); setVue('fil'); };
  const copier = (v: Verset) => navigator.clipboard?.writeText(`« ${v.texte} » ${v.ref}`).catch(() => {});

  if (!monte) return null;
  return (
    <>
      {ouvert && createPortal(<>
        {/* Un voile léger derrière : on voit encore la page, et le toucher referme l'assistant. */}
        <div className="asst-voile" onClick={() => setOuvert(false)} aria-hidden="true" />
        <div className="asst" role="dialog" aria-modal="true" aria-label="Assistant"
             style={zone ? { top: zone.top + 8, height: zone.h - 16, bottom: 'auto' } : undefined}>
          <div className="asst-tete">
            <span className="asst-ic"><AiIcon size={21} /></span>
            <div className="asst-titre"><b>{vue === 'hist' ? 'Mes discussions' : 'Assistant'}</b><small>{vue === 'hist' ? 'Rangées par thème' : 'L’app d’abord, puis l’IA'}</small></div>
            {vue === 'fil' && fil.length > 0 && (
              <button className="asst-hist-b" onClick={nouvelle} disabled={enCours} aria-label="Nouvelle discussion" title="Nouvelle discussion">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 20h8" /><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" />
                </svg>
              </button>
            )}
            <button className={`asst-hist-b${vue === 'hist' ? ' on' : ''}`} onClick={() => { setVue(v => (v === 'hist' ? 'fil' : 'hist')); setHistQ(''); setHistTheme(null); }}
                    aria-label={vue === 'hist' ? 'Revenir à la discussion' : 'Mes discussions passées'} aria-pressed={vue === 'hist'}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3.5 12a8.5 8.5 0 102.5-6" /><path d="M3 4v4.5h4.5" /><path d="M12 7.5V12l3 2" />
              </svg>
            </button>
            <button className="asst-x" onClick={() => setOuvert(false)} aria-label="Fermer">✕</button>
          </div>

          {vue === 'hist' && (() => {
            const n = sansA(histQ.trim());
            const avecTheme = hist.map(h => ({ h, t: themeDe(h) }));
            const trouves = avecTheme.filter(({ h }) => !n || sansA(h.fil.map(x => `${x.q} ${x.r.reponse}`).join(' ')).includes(n));
            const comptes = new Map<string, number>();
            trouves.forEach(({ t }) => comptes.set(t, (comptes.get(t) ?? 0) + 1));
            const ordre = [...THEMES.map(([t]) => t), 'Autres'].filter(t => comptes.get(t));
            const vus = histTheme ? [histTheme] : ordre;
            return (
              <div className="asst-fil asst-hist">
                <input className="field asst-hist-q" type="search" value={histQ} onChange={e => setHistQ(e.target.value)}
                       placeholder="Chercher un mot, un nom…" />
                {ordre.length > 0 && (
                  <div className="asst-hist-themes">
                    <button className={`chip${!histTheme ? ' on' : ''}`} onClick={() => setHistTheme(null)}>Tout · {trouves.length}</button>
                    {ordre.map(t => <button key={t} className={`chip${histTheme === t ? ' on' : ''}`} onClick={() => setHistTheme(histTheme === t ? null : t)}>{t} · {comptes.get(t)}</button>)}
                  </div>
                )}
                {!hist.length && <p className="asst-hist-vide">Pas encore de discussion. Tes questions à l’assistant viendront se ranger ici, par thème.</p>}
                {hist.length > 0 && <p className="asst-hist-aide">Glisse une discussion vers la gauche pour la supprimer.</p>}
                {hist.length > 0 && !trouves.length && <p className="asst-hist-vide">Rien trouvé pour « {histQ} ».</p>}
                {vus.map(t => {
                  const l = trouves.filter(x => x.t === t);
                  if (!l.length) return null;
                  return (
                    <section key={t} className="asst-hist-g">
                      <h3>{t}</h3>
                      {l.map(({ h }) => (
                        <Glisser key={h.k} className="gl-hist" quoi="Discussion supprimée" onSupprimer={() => effacer(h)}>
                        <button className="asst-hist-i" onClick={() => reprendre(h)}>
                          <b>{h.fil[0].q}</b>
                          <small>{quand(h.at)}{h.fil.length > 1 ? ` · ${h.fil.length} questions` : ''}{h.fil.length > 1 ? ` · dernière : ${h.fil[h.fil.length - 1].q.slice(0, 50)}${h.fil[h.fil.length - 1].q.length > 50 ? '…' : ''}` : ''}</small>
                        </button>
                        </Glisser>
                      ))}
                    </section>
                  );
                })}
              </div>
            );
          })()}

          {vue === 'fil' && <div className="asst-fil" aria-live="polite">
            {fil.length === 0 && (
              <div className="asst-accueil">
                <p>Bonjour. Pose-moi ta question, ou demande-moi de <b>trouver un verset</b> en le décrivant avec tes mots.</p>
                {hist.length > 0 && (
                  <div className="asst-recents">
                    <div className="asst-trouve-k">Mes dernières questions <button className="asst-lien" onClick={() => setVue('hist')}>Tout voir ›</button></div>
                    {hist.slice(0, 3).map(h => (
                      <Glisser key={h.k} className="gl-hist" quoi="Discussion supprimée" onSupprimer={() => effacer(h)}>
                        <button className="asst-hist-i" onClick={() => reprendre(h)}>
                          <b>{h.fil[0].q}</b><small>{themeDe(h)} · {quand(h.at)}</small>
                        </button>
                      </Glisser>
                    ))}
                  </div>
                )}
                <div className="asst-idees">{IDEES.map(x => <button key={x} className="chip" onClick={() => envoyer(x)}>{x}</button>)}</div>
              </div>
            )}
            {fil.map((m, i) => (
              <div key={i} className={`ex-msg${i === fil.length - 1 ? ' dernier' : ''}`}>
                <p className="ex-moi" data-q={i}>{m.q}</p>
                {m.attente && <div className="ex-rep"><p className="ex-attente"><span /><span /><span /></p></div>}
                {m.err && <div className="ex-rep err"><p>{m.err}</p></div>}
                {m.local && (
                  <div className="ex-rep asst-rep asst-local">
                    <p className="ex-dejarep">Dans l’app · sans IA</p>
                    <p className="asst-local-t"><b>{m.local.titre}</b></p>
                    {m.local.sous && <p className="asst-local-s">{m.local.sous}</p>}
                    {m.local.texte.split(/\n+/).filter(Boolean).slice(0, 14).map((p, k) => <p key={k}>{p}</p>)}
                    <div className="asst-local-b">
                      {m.local.lien && <a className="asst-mini" href={m.local.lien} onClick={() => setOuvert(false)}>{m.local.lienTxt ?? 'Ouvrir'} ›</a>}
                      <button className="asst-mini" onClick={() => envoyer(`Explique-moi simplement : ${m.local!.titre}`)} disabled={enCours}>Demander à l’IA</button>
                    </div>
                  </div>
                )}
                {m.r && (
                  <div className="ex-rep asst-rep">
                    {m.r.cached && <p className="ex-dejarep">✓ Déjà répondu à quelqu’un : sans appeler l’IA.</p>}
                    {m.r.reponse.split(/\n+/).filter(Boolean).map((p, k) => <p key={k} dangerouslySetInnerHTML={{ __html: echap(p) }} />)}
                    {m.r.versets.map(v => (
                      <div key={v.ref} className="asst-v">
                        <div className="asst-v-h"><b>{v.ref}</b>
                          <span>
                            <button className="asst-mini" onClick={() => copier(v)} aria-label={`Copier ${v.ref}`}>Copier</button>
                            <a className="asst-mini" href={v.lien} onClick={() => setOuvert(false)}>Lire ›</a>
                          </span>
                        </div>
                        <p className="asst-v-t">« {v.texte} »</p>
                        {v.pourquoi && <p className="asst-v-p">{v.pourquoi}</p>}
                      </div>
                    ))}
                  </div>
                )}
                {m.pain && (
                  <div className="ex-rep asst-rep asst-pain">
                    <p className="ex-dejarep">Pain du jour personnalisé</p>
                    <h4 className="asst-pain-t">{m.pain.titre}</h4>
                    {m.pain.verset && <blockquote className="asst-pain-v">« {m.pain.verset.texte} »<cite>{m.pain.verset.ref}</cite></blockquote>}
                    {m.pain.message.split(/\n+/).filter(Boolean).map((p, k) => <p key={k}>{p}</p>)}
                    <p className="asst-pain-k">Une prière pour toi</p>
                    <p className="asst-pain-pr">{m.pain.priere}</p>
                    {m.pain.pas && <p className="asst-pain-pas"><b>Pour aujourd’hui :</b> {m.pain.pas}</p>}
                    <div className="asst-local-b">
                      {m.pain.verset && <button className="asst-mini on" onClick={() => setImage(m.pain!)}>Partager (image + texte)</button>}
                      <button className="asst-mini" onClick={() => { const nav: any = navigator; const t = textePain(m.pain!); if (nav.share) nav.share({ text: t }).catch(() => {}); else navigator.clipboard?.writeText(t).catch(() => {}); }}>Envoyer le texte</button>
                      <button className="asst-mini" onClick={() => navigator.clipboard?.writeText(textePain(m.pain!)).catch(() => {})}>Copier</button>
                      <button className="asst-mini" onClick={() => { setPrenom(m.pain!.prenom ?? ''); setTransfo('pain'); }} disabled={!!enTransfo}>Réécrire</button>
                    </div>
                  </div>
                )}
                {i === fil.length - 1 && !enCours && fil.some(x => x.r) && (m.r || m.pain) && (
                  <div className="asst-transfo">
                    {transfo !== 'pain' ? (
                      <>
                        <span className="asst-transfo-k">Faire de cette discussion :</span>
                        <button className="asst-mini" onClick={enMessage} disabled={!!enTransfo}>{enTransfo === 'message' ? 'Préparation du message…' : 'Un message ›'}</button>
                        <button className="asst-mini" onClick={() => setTransfo('pain')} disabled={!!enTransfo}>Un pain du jour pour quelqu’un ›</button>
                      </>
                    ) : (
                      <div className="asst-transfo-f">
                        <span className="asst-transfo-k">Un pain du jour personnalisé, à envoyer à la personne</span>
                        <input className="field" value={prenom} onChange={e => setPrenom(e.target.value)} placeholder="Son prénom (facultatif)" data-nomic=""
                               onKeyDown={e => { if (e.key === 'Enter') enPain(); }} />
                        <div className="asst-local-b">
                          <button className="asst-mini on" onClick={enPain} disabled={!!enTransfo}>{enTransfo === 'pain' ? 'Écriture…' : 'Écrire le pain du jour'}</button>
                          <button className="asst-mini" onClick={() => setTransfo(null)} disabled={!!enTransfo}>Annuler</button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {i === fil.length - 1 && m.r?.suites?.length ? (
                  <div className="asst-suites">{m.r.suites.map(s => <button key={s} className="chip" onClick={() => envoyer(s)} disabled={enCours}>{s}</button>)}</div>
                ) : null}
              </div>
            ))}
            {besoinCle && <NeedKey what="une réponse de l’assistant" />}
            <div ref={bas} />
          </div>}

          {/* Ce que l'app connaît déjà : une seule ligne qui défile, pour garder la discussion visible. */}
          {trouve && trouve.q === q.trim() && !enCours && (trouve.items.length > 0 || (trouve.mots.length > 0 && trouve.mots.length <= 3)) && (
            <div className="asst-trouve" onMouseDown={e => e.preventDefault()}>
              <span className="asst-trouve-k">Dans l’app</span>
              <div className="asst-trouve-l">
                {trouve.items.map(x => (
                  <button key={`${x.type}-${x.id}`} className="asst-tr" onClick={() => ouvrirTrouve(x)} title={x.sous}>
                    <span className={`asst-tic t-${x.type}`} aria-hidden="true">{IC[x.type] ?? '·'}</span>
                    <span className="asst-tr-t"><b>{x.titre}</b>{x.sous && <small>{x.sous}</small>}</span>
                  </button>
                ))}
                {trouve.mots.length > 0 && trouve.mots.length <= 3 && (
                  <button className="asst-tr" onClick={() => aller(`/lire?tab=recherche&go=1&q=${encodeURIComponent(trouve.mots[0])}`)}>
                    <span className="asst-tic" aria-hidden="true">⌕</span>
                    <span className="asst-tr-t"><b>« {trouve.mots[0]} »</b><small>dans toute la Bible</small></span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="asst-saisie">
            {fil.length > 0 && !enCours && <button className="asst-retour" onClick={reformuler} aria-label="Reprendre ma dernière question" title="Reprendre ma dernière question">↺</button>}
            <textarea ref={champ} className="field" rows={1} value={q} onChange={e => setQ(e.target.value)} enterKeyHint="send"
                      placeholder={fil.length ? 'Une autre question…' : 'Pose ta question…'}
                      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); envoyer(); } }} />
            <button className="ex-envoi" onClick={() => envoyer()} disabled={enCours || !q.trim()} aria-label="Envoyer">↑</button>
          </div>
        </div></>,
        document.body
      )}
      {image?.verset && <div className="asst-img"><VerseImage text={image.verset.texte} refLabel={image.verset.ref} message={textePain(image)} onClose={() => setImage(null)} /></div>}
      {strong && <div className="asst-strong"><StrongModal code={strong} onClose={() => setStrong(null)} /></div>}
    </>
  );
}
