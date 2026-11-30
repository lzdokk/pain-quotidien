import { admin } from '@/lib/supabase/admin';
import { callJSON } from '@/lib/llm';
import { parseShortRef } from '@/lib/refs';
import { allEntries, IndexEntrySchema, INDEX_SYSTEM, INDEX_GEMINI_SCHEMA, indexUserPrompt, slugify, type PlannedEntry } from '@/lib/prompts/study-index';

/**
 * Écrit UNE fiche de la Bible d'étude et la range en base (table bible_index).
 * Utilisé par le passage automatique (cron) et à la demande d'un lecteur.
 * Seules les références valides sont gardées ; « Voir aussi » pointe vers des fiches prévues.
 */
export async function genererFiche(e: PlannedEntry, opts: { userKey?: string; timeoutMs?: number } = {}) {
  const titles = new Map(allEntries().map(x => [slugify(x.title), x.title]));
  const { data } = await callJSON(IndexEntrySchema, {
    system: INDEX_SYSTEM,
    user: indexUserPrompt(e),
    responseSchema: INDEX_GEMINI_SCHEMA,
    maxTokens: 12000,
    temperature: 0.3,
    timeoutMs: opts.timeoutMs ?? 120_000,
    userKey: opts.userKey
  });

  let refsKept = 0, refsDropped = 0;
  const sections = data.sections.map(s => ({
    title: s.title.trim(),
    items: s.items.map(it => {
      const refs = it.refs.map(r => parseShortRef(r)).filter(Boolean).map(r => r!.label);
      refsKept += refs.length; refsDropped += it.refs.length - refs.length;
      return { label: it.label.trim(), refs: [...new Set(refs)] };
    }).filter(it => it.refs.length > 0)
  })).filter(s => s.items.length > 0);
  if (sections.length === 0) throw new Error('aucune référence valide');

  const seeAlso = (data.see_also ?? [])
    .map(t => titles.get(slugify(t)))
    .filter((t): t is string => !!t && slugify(t) !== e.slug);

  const row = {
    slug: e.slug, kind: e.kind, title: e.title, category: e.category, subcategory: e.subcategory,
    definition: data.definition.trim(), sections, see_also: [...new Set(seeAlso)]
  };
  const { error } = await admin.from('bible_index').upsert(row);
  if (error) throw new Error(error.message);
  return { row, refsKept, refsDropped };
}
