import { NextRequest, NextResponse } from 'next/server';
import { callJSON } from '@/lib/llm';
import { aiAccess, needKey, keyError } from '@/lib/ai-access';
import { BOOKS } from '@/lib/refs';
import {
  ThemesSchema, THEMES_GEMINI, THEMES_SYSTEM, AideSchema, AIDE_GEMINI, AIDE_SYSTEM, ETAPES_ATELIER,
  PartageSchema, PARTAGE_GEMINI, PARTAGE_SYSTEM, cibleDuree, PlanSchema, PLAN_GEMINI, PLAN_SYSTEM
} from '@/lib/prompts/atelier';

export const maxDuration = 120;
const sansAccent = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '').trim();
const idLivre = (nom: string) => {
  const n = sansAccent(nom).replace(/^esaie$/, 'esaie');
  const i = BOOKS.findIndex(b => sansAccent(b[1]) === n || sansAccent(b[0]) === n);
  return i >= 0 ? i + 1 : 0;
};
const court = (x: unknown, n = 1500) => String(x ?? '').slice(0, n);

/**
 * ATELIER HOMILÉTIQUE (clé Gemini du lecteur, celle du site pour le responsable).
 * POST { mode: 'themes', theme } · { mode: 'aide', ref, etape, notes } · { mode: 'partage', ref, theme, notes, public }
 */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const access = await aiAccess(req);
  if (!access) return needKey();
  try {
    if (b.mode === 'themes') {
      const theme = court(b.theme, 120).trim();
      if (!theme) return NextResponse.json({ error: 'Indique un thème.' }, { status: 400 });
      const { data } = await callJSON(ThemesSchema, { system: THEMES_SYSTEM, user: `THÈME : ${theme}`, responseSchema: THEMES_GEMINI, maxTokens: 1800, temperature: 0.4, userKey: access.userKey });
      const passages = data.passages.map(p => {
        const book = idLivre(p.livre);
        return book && p.chapitre >= 1 && p.chapitre <= BOOKS[book - 1][2]
          ? { book, chapter: p.chapitre, label: `${BOOKS[book - 1][1]} ${p.chapitre}`, pourquoi: p.pourquoi, versets: p.versets.slice(0, 3) }
          : null;
      }).filter(Boolean);
      return NextResponse.json({ passages });
    }
    if (b.mode === 'aide') {
      const etape = ETAPES_ATELIER[String(b.etape)];
      if (!etape) return NextResponse.json({ error: 'Étape inconnue.' }, { status: 400 });
      const user = `PASSAGES : ${court(b.ref, 400)}\nTHÈME : ${court(b.theme, 120) || '(libre)'}\nÉTAPE : ${etape}\nCE QU'IL A DÉJÀ ÉCRIT :\n${court(b.notes, 2500) || '(rien encore)'}`;
      const { data } = await callJSON(AideSchema, { system: AIDE_SYSTEM, user, responseSchema: AIDE_GEMINI, maxTokens: 700, temperature: 0.4, userKey: access.userKey });
      return NextResponse.json(data);
    }
    if (b.mode === 'partage') {
      const n = b.notes ?? {};
      const user = [
        `PASSAGES : ${court(b.ref, 400)}`, `THÈME : ${court(b.theme, 120) || '(libre)'}`, `PUBLIC : ${court(b.public, 80) || 'proche croyant'}`,
        cibleDuree(b.duree),
        `1. CE QUI EST ÉCRIT : ${court(n.observer)}`, `2. SENS PROFOND : ${court(n.profondeur)}`, `   ÉCHOS BIBLIQUES : ${court(n.echos, 600)}`,
        `3. IDÉE CENTRALE : ${court(n.idee, 300)}`, `4. CONSTAT HUMAIN : ${court(n.constat, 800)}`, `   ÉCLAIRAGE DU TEXTE : ${court(n.eclairage, 800)}`,
        `   ESPÉRANCE ET APPLICATION : ${court(n.esperance, 800)}`, `5. IMAGE CONCRÈTE : ${court(n.illustration, 600)}`
      ].join('\n');
      const { data } = await callJSON(PartageSchema, { system: PARTAGE_SYSTEM, user, responseSchema: PARTAGE_GEMINI, maxTokens: [30, 45].includes(Number(b.duree)) ? 9000 : 6000, temperature: 0.5, timeoutMs: 100_000, userKey: access.userKey });
      return NextResponse.json(data);
    }
    if (b.mode === 'plan') {
      const n = b.notes ?? {};
      const etape = b.etape ? ETAPES_ATELIER[String(b.etape)] : '';
      const user = [
        `PASSAGES : ${court(b.ref, 400)}`, `THÈME : ${court(b.theme, 120) || '(libre)'}`, `PUBLIC : ${court(b.public, 80) || 'proche croyant'}`,
        etape ? `IL DEMANDE SURTOUT UN BROUILLON POUR : ${etape}` : 'IL DEMANDE UN PLAN COMPLET.',
        `CE QU'IL A DÉJÀ ÉCRIT :`,
        `1. ${court(n.observer)}`, `2. ${court(n.profondeur)} / échos : ${court(n.echos, 600)}`, `3. ${court(n.idee, 300)}`,
        `4. ${court(n.constat, 800)} / ${court(n.eclairage, 800)} / ${court(n.esperance, 800)}`, `5. ${court(n.illustration, 600)}`
      ].join('\n');
      const { data } = await callJSON(PlanSchema, { system: PLAN_SYSTEM, user, responseSchema: PLAN_GEMINI, maxTokens: 2600, temperature: 0.5, userKey: access.userKey });
      return NextResponse.json({ plan: data });
    }
    return NextResponse.json({ error: 'Demande inconnue.' }, { status: 400 });
  } catch (e) { return keyError(e); }
}
