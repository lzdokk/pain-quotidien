import Link from 'next/link';
import MesMeditations from '@/components/MesMeditations';

export const metadata = { title: 'Mes méditations' };

export default function Meditations() {
  return (
    <main className="wrap">
      <header className="hero">
        <div className="eyebrow">Mon carnet</div>
        <h1>Mes méditations</h1>
        <p className="lede">Tout ce que tu as médité : ton verset du jour, ce que tu as ressenti, ton pain du jour, et tes méditations de chapitre. Cherche par mot, verset, thème ou date.</p>
      </header>
      <Link href="/compte" className="back">‹ Retour au profil</Link>
      <MesMeditations />
    </main>
  );
}
