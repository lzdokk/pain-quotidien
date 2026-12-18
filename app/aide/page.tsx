import Link from 'next/link';
import TutoVideo from '@/components/TutoVideo';
import { TutoActions } from '@/components/TutoVideo';

export const metadata = {
  title: 'Tuto · bien démarrer',
  description: 'Installer Pain de Vie, créer ton compte et activer ton assistant IA gratuit : la vidéo et le guide PDF.'
};

export default function AidePage() {
  return (
    <main className="wrap aide">
      <Link href="/" className="installer-back">‹ Retour</Link>
      <span className="kicker">Tuto</span>
      <h1 className="aide-h1">Bien démarrer, en 3 étapes</h1>
      <p className="aide-intro">Installer l’app, créer ton compte, activer ton assistant IA gratuit. Regarde la vidéo (1 min 20), ou garde le guide PDF sous la main.</p>

      <TutoVideo />

      <section id="installer" className="card pad aide-s">
        <h2 className="aide-h2"><span className="aide-n">1</span>Installer l’app</h2>
        <h3>Sur iPhone (Safari)</h3>
        <ol>
          <li>Touche le bouton <b>Partager</b> ⬆︎ (en bas de l’écran).</li>
          <li>Fais défiler et touche <b>« Sur l’écran d’accueil »</b>.</li>
          <li>Touche <b>Ajouter</b>, puis ouvre l’app depuis sa nouvelle icône.</li>
        </ol>
        <h3>Sur Android (Chrome)</h3>
        <ol>
          <li>Touche le menu <b>⋮</b> en haut à droite.</li>
          <li>Choisis <b>« Installer l’application »</b>, puis <b>Installer</b>.</li>
        </ol>
        <div className="aide-box warn">
          <p><b>Ton téléphone dit que c’est « dangereux » ?</b> C’est normal, et ce n’est pas un virus.</p>
          <p>Pain de Vie n’est pas (encore) sur le Play Store ni sur l’App Store. Pour toute app qui ne vient pas de son magasin, Google affiche un avertissement automatique (Play Protect). Cela veut seulement dire que l’app <b>n’a pas été validée par Google</b>, pas qu’elle est dangereuse.</p>
          <p>Touche <b>« Plus de détails »</b>, puis <b>« Installer quand même »</b>. Aucune publicité, aucun traceur publicitaire, aucune donnée revendue.</p>
        </div>
        <p className="aide-fine">Lien ouvert depuis Instagram, Facebook ou Messenger ? Touche les <b>⋯</b> puis « Ouvrir dans le navigateur ».</p>
      </section>

      <section id="compte" className="card pad aide-s">
        <h2 className="aide-h2"><span className="aide-n">2</span>Créer ton compte</h2>
        <p><b>Pourquoi ?</b> Pour que rien ne se perde : tes couleurs, tes notes, tes méditations et tes messages sont sauvegardés et retrouvés sur tous tes appareils, même si tu changes de téléphone.</p>
        <ol>
          <li>Ouvre <b>Profil</b>.</li>
          <li>Écris ton <b>e-mail</b> et choisis un <b>mot de passe</b> (6 caractères minimum).</li>
          <li>Touche <b>« Créer mon compte »</b>. C’est gratuit.</li>
        </ol>
        <Link href="/compte" className="btn sm primary">Ouvrir mon profil ›</Link>
      </section>

      <section id="cle" className="card pad aide-s">
        <h2 className="aide-h2"><span className="aide-n">3</span>Activer ton assistant IA</h2>
        <p><b>Pourquoi ?</b> Pour <b>Expliquer</b> un verset, <b>méditer</b>, <b>poser tes questions</b> et <b>préparer un message</b>. Ces fonctions utilisent Gemini, l’IA gratuite de Google. Chacun crée sa propre clé : gratuit pour toi, et l’app reste gratuite pour tous.</p>
        <ol>
          <li>Ouvre <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer"><b>aistudio.google.com/apikey</b></a>.</li>
          <li><b>Connecte-toi</b> avec ton compte Google (Gmail).</li>
          <li>Touche <b>« Create API key »</b> (créer une clé). Accepte les conditions si elles s’affichent.</li>
          <li><b>Copie la clé</b> : elle commence par <b>AIza</b> (ou <b>AQ.</b>).</li>
          <li>Dans Pain de Vie : <b>Profil › Mon assistant IA</b>, colle la clé, puis <b>Enregistrer ma clé</b>.</li>
        </ol>
        <p className="aide-fine">Ta clé reste sur ton téléphone : elle n’est jamais enregistrée chez nous. Aucune carte bancaire n’est demandée.</p>
        <TutoActions />
      </section>
    </main>
  );
}
