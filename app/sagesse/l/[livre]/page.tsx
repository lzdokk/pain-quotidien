import { notFound } from 'next/navigation';
import { contentDate } from '@/lib/date';
import { LIVRES_SAGESSE, portionsDe, indexDuJour } from '@/lib/sagesse';
import { PortionVue } from '../../portion';

export const revalidate = 3600;
export const generateStaticParams = () => LIVRES_SAGESSE.map(l => ({ livre: l.slug }));
export async function generateMetadata({ params }: { params: Promise<{ livre: string }> }) {
  const { livre } = await params;
  const l = LIVRES_SAGESSE.find(x => x.slug === livre);
  return { title: l ? `${l.nom} · Sagesse du jour` : 'Sagesse du jour' };
}

export default async function SagesseLivre({ params, searchParams }: {
  params: Promise<{ livre: string }>; searchParams: Promise<{ p?: string }>;
}) {
  const { livre } = await params;
  const { p: ps } = await searchParams;
  const l = LIVRES_SAGESSE.find(x => x.slug === livre);
  if (!l) notFound();
  const parts = portionsDe(l.book);
  const iJour = indexDuJour(l.book, contentDate());
  const i = ps !== undefined && Number.isInteger(Number(ps)) && Number(ps) >= 0 && Number(ps) < parts.length ? Number(ps) : iJour;
  return <PortionVue slug={l.slug} i={i} duJour={false} />;
}

