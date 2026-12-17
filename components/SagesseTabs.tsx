import Link from 'next/link';
import { LIVRES_SAGESSE } from '@/lib/sagesse';

/** Les livres de « Poésie et sagesse » : une portion du jour dans chacun. */
export default function SagesseTabs({ actif }: { actif: string }) {
  const tabs = [{ slug: 'proverbes', nom: 'Proverbes', href: '/sagesse' },
    ...LIVRES_SAGESSE.map(l => ({ slug: l.slug, nom: l.slug === 'cantique' ? 'Cantique' : l.nom, href: `/sagesse/l/${l.slug}` }))];
  return (
    <nav className="sg-tabs" aria-label="Livres de sagesse">
      {tabs.map(t => <Link key={t.slug} href={t.href} className={`sg-tab${t.slug === actif ? ' on' : ''}`} aria-current={t.slug === actif ? 'page' : undefined}>{t.nom}</Link>)}
    </nav>
  );
}
