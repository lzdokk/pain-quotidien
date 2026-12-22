import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { admin } from '@/lib/supabase/admin';
import { callJSON } from '@/lib/llm';
import { aiAccess, needKey, keyError } from '@/lib/ai-access';
import { VOICE } from '@/lib/prompts/voice';
import { versetDe } from '@/lib/verse-text';

export const maxDuration = 60;

/**
 * FICHE PAIN DE VIE D'UN MOT STRONG : le mot expliqué simplement, comme à un ami
 * (et non une redite du dictionnaire Strong, déjà affiché à côté).
 * Rédigée une fois, pour tous (table « dictionnaire », source « strong-simple »).
 * GET ?code=H7965 → { fiche | null } · POST { code } → rédige (clé Gemini du lecteur).
 */
const idDe = (code: string) => { const m = code.match(/^([HG])(\d{1,5})$/); return m ? (m[1] === 'H' ? 100000 : 200000) + Number(m[2]) : 0; };

const Schema = z.object({
  en_clair: z.string().min(10),
  image: z.string().optional().default(''),
  dans_la_bible: z.string().optional().default(''),
  verset: z.string().optional().default(''),
  a_retenir: z.string().optional().default('')
});
const GEMINI = {
  type: 'OBJECT', properties: {
    en_clair: { type: 'STRING' }, image: { type: 'STRING' }, dans_la_bible: { type: 'STRING' },
    verset: { type: 'STRING' }, a_retenir: { type: 'STRING' }
  }, required: ['en_clair', 'image', 'dans_la_bible', 'verset', 'a_retenir']
};

export async function GET(req: NextRequest) {
  const code = (new URL(req.url).searchParams.get('code') ?? '').toUpperCase();
  const id = idDe(code);
  if (!id) return NextResponse.json({ fiche: null });
  const { data } = await admin.from('dictionnaire').select('texte').eq('source', 'strong-simple').eq('id', id).maybeSingle();
  let fiche = null; try { fiche = data?.texte ? JSON.parse(data.texte) : null; } catch {}
  return NextResponse.json({ fiche }, fiche ? { headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' } } : undefined);
}

export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => ({}));
  const code = String(b.code ?? '').toUpperCase();
  const id = idDe(code);
  if (!id) return NextResponse.json({ error: 'Code inconnu' }, { status: 400 });
  const { data: deja } = await admin.from('dictionnaire').select('texte').eq('source', 'strong-simple').eq('id', id).maybeSingle();
  if (deja?.texte) { try { return NextResponse.json({ fiche: JSON.parse(deja.texte) }); } catch {} }

  const { data: e } = await admin.from('strongs').select('*').eq('code', code).maybeSingle();
  if (!e) return NextResponse.json({ error: 'Entrée introuvable' }, { status: 404 });
  const access = await aiAccess(req);
  if (!access) return needKey();

  let data: any;
  try {
    ({ data } = await callJSON(Schema, {
      system: `Tu expliques UN mot de la Bible (hébreu ou grec) à quelqu'un qui n'a jamais étudié ces langues.
Tu tutoies, en français simple et chaleureux.

${VOICE}

CE N'EST PAS UNE DÉFINITION DE DICTIONNAIRE : le lecteur a DÉJÀ la définition de Strong juste à côté.
Ne la répète pas, ne la reformule pas mot à mot, ne liste pas les traductions possibles.
Fais-lui SENTIR ce que le mot porte : ce qu'il évoque concrètement, sa saveur, pourquoi il compte.

- « en_clair » : 2 à 3 phrases, en langage de tous les jours, ce que ce mot veut vraiment dire et ce qu'il fait ressentir.
- « image » : une image du quotidien qui fait comprendre le mot (une seule phrase).
- « dans_la_bible » : 1 à 2 phrases : comment la Bible emploie ce mot (le genre de situations, ce qu'il dit de Dieu ou de nous).
- « verset » : UNE référence où le mot est important (ex. « Nombres 6.26 »), numérotation Segond. Si tu n'es pas sûr, laisse vide.
- « a_retenir » : une phrase courte à garder.
Pas de titre, pas de liste, pas de mot grec ou hébreu supplémentaire.`,
      user: `Mot ${e.lang} ${code} : ${e.lemma ?? ''} (${e.translit ?? ''})
Définition de Strong (déjà affichée au lecteur, NE PAS la répéter) : ${e.fr_def || e.definition_fr || e.definition_en || ''}
${e.fr_lsg ? `Traduit dans la Segond par : ${e.fr_lsg}` : ''}`,
      responseSchema: GEMINI, maxTokens: 900, temperature: 0.5, userKey: access.userKey, gloss: false
    }));
  } catch (err) { return keyError(err); }

  // Le verset proposé est vérifié dans la Bible (sinon il n'est pas montré).
  const v = data.verset ? await versetDe(data.verset).catch(() => null) : null;
  const fiche = { ...data, verset: v ? { ref: v.label, texte: v.texte } : null };
  await admin.from('dictionnaire').upsert({ source: 'strong-simple', id, titre: code, texte: JSON.stringify(fiche) }, { onConflict: 'source,id' });
  return NextResponse.json({ fiche });
}
