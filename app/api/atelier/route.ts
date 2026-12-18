import { NextRequest, NextResponse } from 'next/server';
import { callJSON } from '@/lib/llm';
import { aiAccess, needKey, keyError } from '@/lib/ai-access';
import { lireCache, ecrireCache, norm } from '@/lib/ai-cache';
import { BOOKS } from '@/lib/refs';
import { searchBooks } from '@/lib/bible-books';
import { admin } from '@/lib/supabase/admin';
import { polishDeep } from '@/lib/accents';
import {
  ThemesSchema, THEMES_GEMINI, THEMES_SYSTEM, AideSchema, AIDE_GEMINI, AIDE_SYSTEM, ETAPES_ATELIER,
  PartageSchema, PARTAGE_GEMINI, PARTAGE_SYSTEM, cibleDuree, CourtSchema, COURT_GEMINI, COURT_SYSTEM, PlanSchema, PLAN_GEMINI, PLAN_SYSTEM
} from '@/lib/prompts/atelier';

export const maxDuration = 120;
const sansAccent = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '').trim();
const idLivre = (nom: string) => {
  const n = sansAccent(nom).replace(/^esaie$/, 'esaie');
  const i = BOOKS.findIndex(b => sansAccent(b[1]) === n || sansAccent(b[0]) === n);
  return i >= 0 ? i + 1 : 0;
};
const court = (x: unknown, n = 1500) => String(x ?? '').slice(0, n);

/** « 1 Rois 19.11-12 » → le texte complet des versets (Segond 1910), sinon ''. */
async function texteDe(ref: string): Promise<string> {
  const m = ref.replace(/[()«»"]/g, '').trim().replace(/\s+/g, ' ')
    .match(/^(.*?[A-Za-zÀ-ÿ].*?)\s*(\d+)\s*[.,:]\s*(\d+)(?:\s*[-–]\s*(\d+))?/);
  if (!m) return '';
  const book = searchBooks(m[1]).ids[0];
  const ch = +m[2], v1 = +m[3], v2 = Math.min(m[4] ? +m[4] : v1, v1 + 7);
  if (!book || !ch || !v1 || v2 < v1) return '';
  const { data } = await admin.from('verses').select('verse, text').eq('translation', 'FRLSG')
    .eq('book', book).eq('chapter', ch).gte('verse', v1).lte('verse', v2).order('verse');
  return (data ?? []).map((r: any) => String(r.text ?? '').trim()).filter(Boolean).join(' ');
}

/**
 * ATELIER HOMILÉTIQUE (clé Gemini du lecteur, celle du site pour le responsable).
 * POST { mode: 'themes', theme } · { mode: 'aide', ref, etape, notes } · { mode: 'partage', ref, theme, notes, public }
 */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  // Ce qui ne contient rien de personnel est gardé et resservi à tous, sans IA :
  //   • les passages proposés pour un thème ;
  //   • la version « à partager » d'un verset ou d'un chapitre, quand rien n'a été écrit.
  const cleThemes = b.mode === 'themes' ? norm(court(b.theme, 120)) : '';
  const cleCourt = b.mode === 'court' && !String(b.notes ?? '').trim() ? `${norm(court(b.ref, 120))}|${norm(court(b.public, 80))}|${b.chapitre ? 'ch' : 'v'}` : '';
  if (cleThemes) { const d = await lireCache('ia-themes', cleThemes); if (d) return NextResponse.json({ ...d, cached: true }); }
  if (cleCourt) { const d = await lireCache('ia-court', cleCourt); if (d) return NextResponse.json({ ...d, cached: true }); }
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
      if (cleThemes && passages.length) await ecrireCache('ia-themes', cleThemes, cleThemes, { passages });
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
      const { data } = await callJSON(PartageSchema, { system: PARTAGE_SYSTEM, user, responseSchema: PARTAGE_GEMINI, maxTokens: [30, 45].includes(Number(b.duree)) ? 14000 : 9000, temperature: 0.5, timeoutMs: 100_000, userKey: access.userKey });
      // Orthographe et accents relus, puis chaque verset écrit EN ENTIER depuis la Bible (Segond 1910).
      const res: any = polishDeep(data, { gloss: false });
      const msg = res.message;
      if (msg) {
        try {
          const cle = String(msg.verset ?? '').match(/\(([^()]+)\)\s*$/)?.[1] ?? '';
          const [tCle, ...tPts] = await Promise.all([cle ? texteDe(cle) : Promise.resolve(''), ...msg.points.map((p: any) => texteDe(String(p.verset ?? '')))]);
          if (tCle) msg.verset = `« ${tCle} » (${cle.trim()})`;
          msg.points.forEach((p: any, i: number) => { if (tPts[i]) p.citation = tPts[i]; });
          // Versets à lire pour développer : écrits en entier eux aussi.
          const pistes = msg.points.flatMap((p: any) => (p.developper ?? []).filter((d: any) => d.type === 'verset' && d.ref));
          const tP = await Promise.all(pistes.map((d: any) => texteDe(String(d.ref))));
          pistes.forEach((d: any, i: number) => { if (tP[i]) d.citation = tP[i]; });
        } catch { /* on garde le message tel quel */ }
      }
      return NextResponse.json(res);
    }
    if (b.mode === 'court') {
      const chap = !!b.chapitre;
      const user = [`${chap ? 'CHAPITRE ENTIER' : 'TEXTE BIBLIQUE'} (${court(b.ref, 120)}) : ${court(b.texte, chap ? 7000 : 2500)}`, `PUBLIC : ${court(b.public, 80) || 'un ami'}`,
        `SA MÉDITATION : ${court(b.notes, 2500) || '(rien d’écrit : pars du texte)'}`].join('\n');
      const { data } = await callJSON(CourtSchema, { system: COURT_SYSTEM, user, responseSchema: COURT_GEMINI, maxTokens: 3000, temperature: 0.6, userKey: access.userKey });
      const res: any = polishDeep(data, { gloss: false });
      // Chapitre entier : le verset clé choisi, écrit en entier depuis la Bible.
      if (chap && res.cle) { try { res.cle_texte = await texteDe(String(res.cle)); } catch {} }
      if (!chap) res.cle = '';
      if (cleCourt) await ecrireCache('ia-court', cleCourt, norm(court(b.ref, 120)), res);
      return NextResponse.json(res);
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
