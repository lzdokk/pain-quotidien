import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Version en ligne (commit du dernier déploiement) : une page ouverte depuis longtemps se met à jour seule. */
export function GET() {
  return NextResponse.json({ v: process.env.VERCEL_GIT_COMMIT_SHA ?? 'dev' }, { headers: { 'Cache-Control': 'no-store' } });
}
