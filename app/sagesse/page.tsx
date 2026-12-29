import SagesseView from './view';
import { contentDate } from '@/lib/date';

export const metadata = { title: 'Sagesse du jour · Proverbes' };
export const revalidate = 3600; // rafraîchi aussi à la publication du jour (cron daily)

/** La sagesse du jour : un chapitre des Proverbes chaque jour. */
export default function Sagesse() {
  // Chaque jour, le chapitre des Proverbes du jour du mois (31 chapitres, 31 jours).
  const jour = Number(contentDate().split('-')[2]);
  return <SagesseView chapter={jour} duJour />;
}
