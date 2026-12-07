import { NextRequest, NextResponse } from 'next/server';

/**
 * Unsplash demande de « déclencher le téléchargement » quand une photo est réellement utilisée
 * (règle de leur API). Appelé quand le lecteur choisit une photo Unsplash comme fond.
 * POST { dl } : l'adresse download_location reçue dans la recherche.
 */
export async function POST(req: NextRequest) {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  const { dl } = await req.json().catch(() => ({}));
  if (!key || typeof dl !== 'string') return NextResponse.json({ ok: false });
  try {
    const u = new URL(dl);
    if (u.protocol !== 'https:' || u.hostname !== 'api.unsplash.com') return NextResponse.json({ ok: false }, { status: 400 });
    await fetch(u.toString(), { headers: { Authorization: `Client-ID ${key}`, 'Accept-Version': 'v1' } });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ ok: false }); }
}
