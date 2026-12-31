import Link from 'next/link';
import TutoVideo from '@/components/TutoVideo';
import { TutoActions } from '@/components/TutoVideo';
import { CINQ_SOLAS } from '@/lib/prompts/doctrine';

export const metadata = {
  title: 'Tuto · bien démarrer',
  description: 'Installer Pain de Vie, créer ton compte et activer ton assistant IA gratuit : la vidéo et le guide PDF.'
};

export default function AidePage() {
  return (
    <main className="wrap aide">
      <Link href="/" className="installer-back">‹ Retour</Link>
      <span className="kicker">Tuto</span>
      <h1 className="aide-h1">Les tutos de Pain de Vie</h1>
      <p className="aide-intro">Une vidéo pour présenter l’app à ton Église, puis deux tutos courts et leurs guides PDF : pour bien démarrer et pour l’utiliser au quotidien.</p>
      <nav className="seg aide-seg" aria-label="Choisir une vidéo">
        <a href="#presentation">Présentation</a>
        <a href="#demarrer">1. Bien démarrer</a>
        <a href="#utiliser">2. Utiliser l’app</a>
      </nav>

      <h2 id="presentation" className="aide-titre">Présenter Pain de Vie</h2>
      <p className="aide-intro">À montrer à l’Église ou à envoyer à un proche : ce que fait l’app, l’assistant pour discuter avec la Bible, et nos garde-fous.</p>
      <TutoVideo quel="presentation" />

      <section className="card pad aide-s" id="gardefous">
        <h2 className="aide-h2">Nos garde-fous</h2>
        <p>L’assistant répond dans le cadre de la foi chrétienne évangélique, fondée sur les <b>cinq piliers de la Réforme</b> :</p>
        <ul className="aide-l">
          {CINQ_SOLAS.map(s => <li key={s.latin}><b>{s.latin}</b>, {s.fr.startsWith('Christ') ? s.fr : s.fr.charAt(0).toLowerCase() + s.fr.slice(1)} : {/^(La|Le|On|Tout) /.test(s.sens) ? s.sens.charAt(0).toLowerCase() + s.sens.slice(1) : s.sens}</li>)}
        </ul>
        <p>Il <b>n’invente pas de références</b> (chaque verset est vérifié dans la Bible), présente avec respect les sujets débattus entre chrétiens, ne relaie ni voyance ni « messages d’anges », et <b>ne remplace pas l’Église</b> : pour une situation grave, il invite à parler à un pasteur.</p>
      </section>

      <h2 id="demarrer" className="aide-titre">Bien démarrer, en 3 étapes</h2>
      <p className="aide-intro">Installer l’app, créer ton compte, activer ton assistant IA gratuit.</p>
      <TutoVideo quel="demarrer" />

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

      <h2 id="utiliser" className="aide-titre">Utiliser l’app, fonction par fonction</h2>
      <p className="aide-intro">Le tour de l’app en moins de 2 minutes : l’accueil, le Pain du jour, la prière, la sagesse, la Bible, méditer, préparer un message, et l’assistant.</p>
      <TutoVideo quel="utiliser" />

      <section className="card pad aide-s">
        <h2 className="aide-h2"><span className="aide-n">1</span>Au quotidien</h2>
        <ul className="aide-l">
          <li><b>Accueil</b> : le verset du jour. La barre du bas te suit partout : Accueil · Pain · Prière · Sagesse · Lire.</li>
          <li><b>Pain du jour</b> : le passage, son cœur, une courte parabole et une méditation. Le calendrier garde les jours passés.</li>
          <li><b>Prière</b> : 6 moments (adorer, confesser, remercier, demander, invoquer l’Esprit, écouter).</li>
          <li><b>Sagesse</b> : chaque jour le chapitre des Proverbes du jour du mois, avec une explication courte et une prière.</li>
        </ul>
      </section>
      <section className="card pad aide-s">
        <h2 className="aide-h2"><span className="aide-n">2</span>Lire la Bible</h2>
        <ul className="aide-l">
          <li>Touche le <b>nom du livre</b> en haut pour changer de chapitre ; <b>« vers. »</b> change la version.</li>
          <li><b>Touche un verset</b> : Expliquer, Classer (une couleur par thème), Comparer, Strong (le texte original mot à mot), et <b>+</b> pour plus.</li>
          <li><b>Plusieurs versets</b> : + › Choisir plusieurs versets, touche-les, puis Valider. Ensuite : Image, Partager, Copier ou Méditer…</li>
          <li><b>Méditer</b> : coche tes versets, écris ce que Dieu te dit ; tout va dans <b>Mes méditations</b> (modifiable).</li>
        </ul>
      </section>
      <section className="card pad aide-s">
        <h2 className="aide-h2"><span className="aide-n">3</span>Préparer un message</h2>
        <ul className="aide-l">
          <li>Onglet <b>Message</b> (dans Lire) : tape un thème, un livre, un chapitre ou des versets ; l’app propose dès les premières lettres.</li>
          <li>Choisis le <b>public</b> et la <b>durée</b> : titre, thème, points, parabole, conclusion et conseils pour tenir le temps.</li>
          <li>Mode <b>Pour le présenter</b> ou <b>Pour partager</b> ; export <b>PDF</b> ou <b>Word</b> ; historique dans ton profil.</li>
        </ul>
      </section>
      <section className="card pad aide-s">
        <h2 className="aide-h2"><span className="aide-n">4</span>L’assistant</h2>
        <ul className="aide-l">
          <li>Le bouton rond <b>Demander</b>, au centre de la barre du bas : pose ta question, ou demande un verset avec tes mots.</li>
          <li>Pendant que tu écris, il propose d’abord <b>ce que l’app contient déjà</b> (fiches, mots hébreux, histoires), puis répond avec des <b>versets vérifiés</b>.</li>
          <li>Le <b>micro</b> : parle, prends ton temps, puis envoie. Continue la discussion question après question.</li>
          <li>Fais de la discussion <b>un message</b> ou <b>un pain du jour</b> pour quelqu’un. L’<b>horloge</b> garde tes discussions par thème.</li>
        </ul>
        <p className="aide-fine">Ses garde-fous : voir <a href="#gardefous">Nos garde-fous</a>, plus haut.</p>
      </section>
    </main>
  );
}
