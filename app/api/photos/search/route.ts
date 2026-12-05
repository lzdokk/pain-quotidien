import { NextRequest, NextResponse } from 'next/server';
import { chercherPhotos, diag } from '@/lib/photo-search';

/** GET /api/photos/search?q=pain : photos libres de droits trouvées en ligne (Pexels, ou Openverse domaine public). */
export async function GET(req: NextRequest) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ photos: [] });
  try {
    const photos = await chercherPhotos(q);
    if (new URL(req.url).searchParams.get('diag')) return NextResponse.json({ n: photos.length, diag }, { headers: { 'Cache-Control': 'no-store' } });
    return NextResponse.json({ photos, source: process.env.PEXELS_API_KEY ? 'Pexels' : 'Openverse' },
      { headers: { 'Cache-Control': photos.length ? 'public, s-maxage=86400, stale-while-revalidate=604800' : 'no-store' } });
  } catch {
    return NextResponse.json({ photos: [], error: 'Banque d’images indisponible' }, { status: 502 });
  }
}
