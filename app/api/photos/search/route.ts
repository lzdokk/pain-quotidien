import { NextRequest, NextResponse } from 'next/server';
import { chercherPhotos } from '@/lib/photo-search';

/** GET /api/photos/search?q=pain : photos libres de droits trouvées en ligne (Pexels, ou Openverse domaine public). */
export async function GET(req: NextRequest) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ photos: [] });
  try {
    const photos = await chercherPhotos(q);
    return NextResponse.json({ photos, source: process.env.PEXELS_API_KEY ? 'Pexels' : 'Openverse' },
      { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' } });
  } catch {
    return NextResponse.json({ photos: [], error: 'Banque d’images indisponible' }, { status: 502 });
  }
}
