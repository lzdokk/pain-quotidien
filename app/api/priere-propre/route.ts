import { NextRequest, NextResponse } from 'next/server';
import { callJSON } from '@/lib/llm';
import { aiAccess, needKey, keyError } from '@/lib/ai-access';
import { nettoyer } from '@/lib/nettoyage';
import { PrierePropreSchema, PRIERE_PROPRE_SYSTEM, PRIERE_PROPRE_GEMINI } from '@/lib/prompts/priere-propre';

export const maxDuration = 30;

/**
 * Met au propre la prière composée à partir des réponses du lecteur (fautes, dictée, phrases).
 * Personnel : rien n'est gardé ici. Un seul petit appel IA, avec la clé du lecteur.
 * POST { brouillon, ref?, verset? } → { priere }
 */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const brouillon = String(b.brouillon ?? '').slice(0, 4000).trim();
  if (!brouillon) return NextResponse.json({ error: 'Écris d’abord quelques mots de ta prière.' }, { status: 400 });
  const ref = String(b.ref ?? '').slice(0, 80), verset = String(b.verset ?? '').slice(0, 1200);
  const access = await aiAccess(req);
  if (!access) return needKey();
  const user = [ref && verset ? `VERSET MÉDITÉ\n${ref} : « ${verset} »` : '', `BROUILLON DE SA PRIÈRE\n${brouillon}`].filter(Boolean).join('\n\n');
  try {
    const { data } = await callJSON(PrierePropreSchema, {
      system: PRIERE_PROPRE_SYSTEM, user, responseSchema: PRIERE_PROPRE_GEMINI,
      maxTokens: 1200, temperature: 0.3, userKey: access.userKey
    });
    return NextResponse.json({ priere: nettoyer(data.priere).replace(/<[^>]+>/g, '').replace(/\*+/g, '').trim() });
  } catch (e) { return keyError(e); }
}
