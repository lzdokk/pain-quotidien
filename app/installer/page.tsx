import Link from 'next/link';
import InstallGuide from '@/components/InstallGuide';
import ShareButton from '@/components/ShareButton';

export const metadata = {
  title: 'Installer l\'app',
  description: 'Ajoute Pain de Vie à ton téléphone et active les rappels quotidiens.'
};

export default function InstallerPage() {
  return (
    <main className="wrap installer-page">
      <Link href="/" className="installer-back">‹ Retour</Link>

      <h1 className="installer-h1">Installer Pain de Vie</h1>
      <p className="installer-intro">
        La Parole chaque matin, la sagesse chaque soir, directement sur ton téléphone,
        avec un rappel doux le matin ☀️ et le soir 🌙. Ça marche avec Safari comme avec Chrome.
        Suis les étapes selon ton appareil :
      </p>

      <div className="installer-card">
        <InstallGuide />
      </div>

      <p style={{ textAlign: 'center', margin: '14px 0' }}><Link href="/aide" className="btn sm">▶ Tuto vidéo et guide PDF</Link></p>

      <div className="installer-share">
        <span>Partage l'app à un proche :</span>
        <ShareButton
          title="Pain de Vie"
          text="Je te partage Pain de Vie : la Bible, une méditation et une prière chaque jour. Voici comment l'installer :"
          label="Partager l'app"
          className="btn"
        />
      </div>
    </main>
  );
}
