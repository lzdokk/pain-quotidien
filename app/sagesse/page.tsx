import SagesseView from './view';
import { PortionVue } from './portion';
import { contentDate } from '@/lib/date';
import { sagesseDuJour } from '@/lib/sagesse';

export const metadata = { title: 'Sagesse du jour' };
export const revalidate = 3600; // rafraîchi aussi à la publication du jour (cron daily)

/** Un seul texte par jour : un jour les Proverbes, le lendemain un Psaume. */
export default function Sagesse() {
  const s = sagesseDuJour(contentDate());
  return s.type === 'proverbes' ? <SagesseView chapter={s.ch} duJour /> : <PortionVue slug="psaumes" i={s.i} duJour />;
}
