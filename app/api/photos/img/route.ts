import { NextRequest, NextResponse } from 'next/server';
import { HOTES_OK } from '@/lib/photo-search';

/**
 * Relais d'une photo de la banque en ligne, servie depuis le site : l'image du verset est dessinée
 * dans un canevas, qui refuse les images d'un autre site. Seuls les hôtes de la liste sont acceptés.
 */
export async function GET(req: NextRequest) {
  const raw = new URL(req.url).searchParams.get('u') ?? '';
  let u: URL;
  try { u = new URL(raw); } catch { return new NextResponse('URL invalide', { status: 400 }); }
  if (u.protocol !== 'https:' || !HOTES_OK.some(h => h.test(u.hostname))) return new NextResponse('Hôte refusé', { status: 400 });
  const r = await fetch(u.toString(), { headers: { 'User-Agent': 'PainDeVie/1.0 (paindevie.vercel.app)' }, redirect: 'follow' });
  try { if (!HOTES_OK.some(h => h.test(new URL(r.url).hostname))) return new NextResponse('Hôte refusé', { status: 400 }); } catch {}
  const type = r.headers.get('content-type') ?? '';
  if (!r.ok || !type.startsWith('image/')) {
    if (new URL(req.url).searchParams.get('diag')) return NextResponse.json({ ok: false, status: r.status, type });
    return new NextResponse('Image introuvable', { status: 404 });
  }
  const buf = await r.arrayBuffer();
  if (new URL(req.url).searchParams.get('diag')) return NextResponse.json({ ok: true, type, bytes: buf.byteLength });
  if (buf.byteLength > 12_000_000) return new NextResponse('Image trop lourde', { status: 413 });
  return new NextResponse(buf, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400, s-maxage=2592000, immutable' } });
}
