'use client';
import { useEffect, useState } from 'react';
import SignIn from './SignIn';
import Pli from './Pli';
import { supabase } from '@/lib/supabase/client';
import { hasAiKey, openAiSetup } from '@/lib/ai-key';

/**
 * ACCUEIL D'UN NOUVEAU VENU, en une seule suite (jamais deux fenêtres en même temps) :
 *   1. Installer l'app (dès l'ouverture du lien, sur téléphone, dans le navigateur),
 *      avec l'explication si le téléphone parle de « danger ».
 *   2. La visite de l'app.
 *   3. Créer un compte (et pourquoi).
 *   4. La clé Gemini gratuite (et pourquoi), avec le tuto vidéo et le PDF.
 * Drapeaux : « pq-onboarded-2 » (visite faite), « pq-install-dismissed » (installation écartée).
 * Rouvrir la visite : évènement « pq-open-tour ».
 */
type Phase = 'install' | 'tour' | 'compte' | 'cle';
type OS = 'ios' | 'android' | 'desktop';
type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const OB = 'pq-onboarded-2';
const ID = 'pq-install-dismissed';
const lire = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const noter = (k: string) => { try { localStorage.setItem(k, '1'); } catch {} };

const TOUR: Array<{ ic: string; k: string; t: string; p: React.ReactNode }> = [
  { ic: '☀︎', k: 'Bienvenue', t: 'La Parole, chaque jour',
    p: <><p><b>Pain de Vie</b> te met devant la Parole chaque jour, simplement, avec de quoi la <b>comprendre</b>, la <b>prier</b> et la <b>partager</b>.</p>
      <p>Tout part de l’<b>Accueil</b>. La barre du bas te suit partout : Accueil · Pain · Prière · Sagesse · Lire.</p></> },
  { ic: '✦', k: 'Pain du jour', t: 'Ton rendez-vous du matin',
    p: <><p>Chaque jour, <b>un passage</b>, son cœur en quelques lignes, une courte parabole de la vie de tous les jours et une <b>méditation</b> guidée.</p>
      <p>Tu peux noter ce que Dieu te dit : tout se range dans <b>Mes méditations</b>.</p></> },
  { ic: '◌', k: 'Prière', t: 'Prier pas à pas',
    p: <><p>Six moments pour prier : <b>adorer</b>, <b>confesser</b>, <b>louer</b>, <b>demander</b> et intercéder, <b>invoquer le Ruah HaKodesh</b> (l’Esprit Saint), puis <b>écouter</b> dans le silence.</p></> },
  { ic: '❦', k: 'Sagesse', t: 'Proverbes, Psaumes, Job…',
    p: <><p>Chaque jour une <b>portion courte</b> des livres de sagesse et de poésie, avec une explication simple et une prière.</p></> },
  { ic: '❡', k: 'Lire', t: 'Touche un verset',
    p: <><p>Une bulle s’ouvre : <b>Expliquer</b>, <b>Classer</b> par couleur, <b>Comparer</b> les versions, <b>Strong</b> (l’hébreu ou le grec mot à mot), <b>Méditer</b>.</p>
      <p>Le <b>+</b> permet de <b>choisir plusieurs versets</b> pour les partager, les méditer ou en faire un message.</p></> },
  { ic: '✎', k: 'Message', t: 'Préparer une prédication',
    p: <><p>Choisis un thème ou des passages : l’app t’aide à bâtir un <b>message clair</b> (titre, thème, points, parabole, conclusion), adapté à ton public et au temps dont tu disposes.</p>
      <p>Export en <b>PDF</b> ou <b>Word</b>, et historique dans ton profil.</p></> }
];

function detecter() {
  const ua = navigator.userAgent || '';
  const ios = /iphone|ipad|ipod/i.test(ua) || (/mac/i.test(ua) && 'ontouchend' in document);
  const android = /android/i.test(ua);
  const os: OS = ios ? 'ios' : android ? 'android' : 'desktop';
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  // Navigateurs intégrés (Instagram, Facebook, Messenger, TikTok…) : on ne peut pas installer depuis eux.
  const integre = /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|TikTok|Snapchat|Pinterest|LinkedInApp/i.test(ua);
  const nonSafari = ios && /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  return { os, standalone, integre, nonSafari };
}

export default function Bienvenue() {
  const [phase, setPhase] = useState<Phase | null>(null);
  const [env, setEnv] = useState<ReturnType<typeof detecter> | null>(null);
  const [i, setI] = useState(0);
  const [bip, setBip] = useState<BIP | null>(null);
  const [installe, setInstalle] = useState(false);
  const [connecte, setConnecte] = useState(false);

  useEffect(() => {
    const e = detecter(); setEnv(e);
    const w = window as unknown as { __pqBip?: BIP };
    if (w.__pqBip) setBip(w.__pqBip);
    const onBip = (ev: Event) => { ev.preventDefault(); w.__pqBip = ev as BIP; setBip(ev as BIP); };
    const onInst = () => { setInstalle(true); noter(ID); };
    window.addEventListener('beforeinstallprompt', onBip);
    window.addEventListener('appinstalled', onInst);
    supabase.auth.getSession().then(({ data }) => setConnecte(!!data.session)).catch(() => {});

    const surAide = location.pathname.startsWith('/aide'); // le tuto se lit tranquillement
    const mobileNav = e.os !== 'desktop' && !e.standalone;
    if (surAide) { /* rien */ }
    else if (mobileNav && !lire(ID)) setPhase('install');   // dès l'ouverture du lien
    else if (!lire(OB)) setPhase('tour');

    const rouvrir = () => { setI(0); setPhase('tour'); };
    window.addEventListener('pq-open-tour', rouvrir);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBip);
      window.removeEventListener('appinstalled', onInst);
      window.removeEventListener('pq-open-tour', rouvrir);
    };
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('bv-on', !!phase);
    return () => html.classList.remove('bv-on');
  }, [phase]);

  if (!phase || !env) return null;

  const finir = () => { noter(OB); setPhase(null); };
  const apresInstall = () => { noter(ID); if (!lire(OB)) { setI(0); setPhase('tour'); } else setPhase(null); };
  const apresTour = () => { noter(OB); setPhase(connecte ? (hasAiKey() ? null : 'cle') : 'compte'); };
  const apresCompte = () => { setPhase(hasAiKey() ? null : 'cle'); };
  const installerAndroid = async () => {
    if (!bip) return;
    try { await bip.prompt(); const r = await bip.userChoice; if (r.outcome === 'accepted') { setInstalle(true); noter(ID); } } catch {}
    setBip(null);
  };

  // ── 1. INSTALLER ──────────────────────────────────────────────
  if (phase === 'install') return (
    <div className="bv" role="dialog" aria-modal="true" aria-label="Installer Pain de Vie">
      <div className="bv-card">
        <div className="bv-hero">
          <img src="/icon.svg" alt="" className="bv-app" />
          <div>
            <span className="kicker">Application gratuite</span>
            <h2 className="bv-h">Installe Pain de Vie sur ton téléphone</h2>
          </div>
        </div>
        <ul className="bv-plus">
          <li>Une <b>icône</b> sur ton écran d’accueil, comme une vraie app</li>
          <li>En <b>plein écran</b>, sans la barre du navigateur</li>
          <li>Les <b>rappels</b> du Pain du jour et de la prière</li>
        </ul>

        {installe ? (
          <div className="bv-ok"><b>✓ C’est installé !</b> Ouvre <b>Pain de Vie</b> depuis la nouvelle icône sur ton écran d’accueil.</div>
        ) : env.integre ? (
          <div className="bv-etapes">
            <p className="bv-alerte">Tu es dans le navigateur d’une autre app (Instagram, Facebook…). Pour installer, ouvre d’abord le lien dans {env.os === 'ios' ? 'Safari' : 'Chrome'} :</p>
            <ol>
              <li>Touche les <b>⋯</b> (en haut ou en bas à droite).</li>
              <li>Choisis <b>« Ouvrir dans le navigateur »</b> ({env.os === 'ios' ? '« Ouvrir dans Safari »' : '« Ouvrir dans Chrome »'}).</li>
              <li>Cette fenêtre réapparaît : suis les étapes.</li>
            </ol>
          </div>
        ) : env.os === 'ios' ? (
          <div className="bv-etapes">
            <ol>
              <li><span className="bv-n">1</span><span>Touche le bouton <b>Partager</b> <span className="bv-ic">⬆︎</span> {env.nonSafari ? '(à droite de l’adresse)' : '(en bas de l’écran, ou ⋯ puis Partager)'}.</span></li>
              <li><span className="bv-n">2</span><span>Fais défiler et touche <b>« Sur l’écran d’accueil »</b> <span className="bv-ic">⊞</span>.</span></li>
              <li><span className="bv-n">3</span><span>Touche <b>Ajouter</b>, puis ouvre l’app depuis sa nouvelle icône.</span></li>
            </ol>
          </div>
        ) : bip ? (
          <div className="bv-etapes">
            <button className="btn primary bv-grand" onClick={installerAndroid}>⬇︎ Installer l’application</button>
            <p className="bv-fin">Puis touche <b>Installer</b> dans la fenêtre qui s’ouvre.</p>
          </div>
        ) : (
          <div className="bv-etapes">
            <ol>
              <li><span className="bv-n">1</span><span>Ouvre ce lien dans <b>Chrome</b>.</span></li>
              <li><span className="bv-n">2</span><span>Touche le menu <b>⋮</b> en haut à droite.</span></li>
              <li><span className="bv-n">3</span><span>Choisis <b>« Installer l’application »</b> (ou « Ajouter à l’écran d’accueil »), puis <b>Installer</b>.</span></li>
            </ol>
          </div>
        )}

        <Pli className="bv-pli" ouvert={false} titre={<>Ton téléphone dit que c’est « dangereux » ?</>} apercu="Pas d’inquiétude, voici pourquoi">
          <div className="bv-danger">
            <p><b>C’est normal, et ce n’est pas un virus.</b> Pain de Vie n’est pas (encore) sur le Play Store ni sur l’App Store : c’est une application web, installée directement depuis son site.</p>
            <p>Pour toute app qui ne vient pas de son magasin, Google affiche un avertissement automatique (« Play Protect »). Cela veut seulement dire que l’app <b>n’a pas été validée par Google</b>, pas qu’elle est dangereuse.</p>
            {env.os === 'android' && (
              <ol>
                <li>Touche <b>« Plus de détails »</b> (ou la petite flèche).</li>
                <li>Puis <b>« Installer quand même »</b>.</li>
              </ol>
            )}
            <p className="bv-fin">Aucune publicité, aucun traceur publicitaire, aucune donnée revendue. Les notifications, tu peux les refuser.</p>
          </div>
        </Pli>

        <div className="bv-nav">
          {installe
            ? <button className="btn primary" onClick={apresInstall}>Continuer ›</button>
            : <>
                <button className="btn" onClick={apresInstall}>Continuer sans installer</button>
                {env.os === 'ios' && <button className="btn primary" onClick={() => { noter(ID); setInstalle(true); }}>C’est fait ✓</button>}
              </>}
        </div>
        <a className="bv-tuto" href="/aide#installer" onClick={() => noter(ID)}>▶ Voir le tuto vidéo</a>
      </div>
    </div>
  );

  // ── 2. VISITE ─────────────────────────────────────────────────
  if (phase === 'tour') {
    const s = TOUR[i]; const der = i === TOUR.length - 1;
    return (
      <div className="bv" role="dialog" aria-modal="true" aria-label="Visite de l’app">
        <div className="bv-card">
          <button className="bv-passer" onClick={apresTour}>Passer</button>
          <div className="bv-slide" key={i}>
            <span className="bv-rond" aria-hidden="true">{s.ic}</span>
            <span className="kicker">{s.k}</span>
            <h2 className="bv-h">{s.t}</h2>
            <div className="bv-txt">{s.p}</div>
          </div>
          <div className="bv-dots" aria-label={`Étape ${i + 1} sur ${TOUR.length + 2}`}>
            {[...TOUR, 0, 0].map((_, k) => <span key={k} className={`bv-dot${k === i ? ' on' : ''}${k >= TOUR.length ? ' fin' : ''}`} />)}
          </div>
          <div className="bv-nav">
            {i > 0 ? <button className="btn" onClick={() => setI(i - 1)}>‹ Précédent</button> : <span />}
            <button className="btn primary" onClick={() => (der ? apresTour() : setI(i + 1))}>{der ? 'Continuer ›' : 'Suivant ›'}</button>
          </div>
        </div>
      </div>
    );
  }

  // ── 3. COMPTE ─────────────────────────────────────────────────
  if (phase === 'compte') return (
    <div className="bv" role="dialog" aria-modal="true" aria-label="Créer mon compte">
      <div className="bv-card">
        <button className="bv-passer" onClick={apresCompte}>Plus tard</button>
        <span className="bv-rond" aria-hidden="true">☁︎</span>
        <span className="kicker">Étape 1 sur 2 · gratuit</span>
        <h2 className="bv-h">Crée ton compte</h2>
        <p className="bv-lead">Pourquoi ? Pour que rien ne se perde.</p>
        <ul className="bv-plus">
          <li>Tes <b>couleurs</b>, tes <b>notes</b>, tes <b>méditations</b> et tes <b>messages</b> sauvegardés</li>
          <li>Tout retrouvé sur ton <b>autre téléphone</b>, ta tablette ou ton ordinateur</li>
          <li>Rien de perdu si tu <b>changes de téléphone</b></li>
        </ul>
        <div className="bv-signin"><SignIn debutInscription onDone={apresCompte} /></div>
      </div>
    </div>
  );

  // ── 4. CLÉ GEMINI ─────────────────────────────────────────────
  return (
    <div className="bv" role="dialog" aria-modal="true" aria-label="Mon assistant IA">
      <div className="bv-card">
        <button className="bv-passer" onClick={finir}>Plus tard</button>
        <span className="bv-rond" aria-hidden="true">✦</span>
        <span className="kicker">Dernière étape · gratuit · 2 minutes</span>
        <h2 className="bv-h">Active ton assistant IA</h2>
        <p className="bv-lead">Pourquoi ? Pour <b>Expliquer</b> un verset, <b>méditer</b>, <b>poser tes questions</b> et <b>préparer un message</b>.</p>
        <ul className="bv-plus">
          <li>Ces fonctions utilisent <b>Gemini</b>, l’IA de Google, <b>gratuite</b></li>
          <li>Chacun crée <b>sa propre clé</b> : gratuit pour toi, et l’app reste gratuite pour tous</li>
          <li>Ta clé reste <b>sur ton téléphone</b>, jamais chez nous</li>
        </ul>
        <div className="bv-cle">
          <button className="btn primary bv-grand" onClick={() => { finir(); setTimeout(openAiSetup, 60); }}>Ajouter ma clé maintenant ›</button>
          <div className="bv-tutos">
            <a className="btn sm" href="/aide#cle" onClick={finir}>▶ Tuto vidéo</a>
            <a className="btn sm" href="/tuto/pain-de-vie-guide.pdf" target="_blank" rel="noopener">⬇︎ Guide PDF</a>
          </div>
        </div>
      </div>
    </div>
  );
}
