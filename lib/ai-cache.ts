import { createHash } from 'crypto';
import { admin } from '@/lib/supabase/admin';

/**
 * MÉMOIRE PARTAGÉE DES RÉPONSES IA
 * ────────────────────────────────
 * Une réponse déjà rédigée pour quelqu'un sert à tout le monde : la même demande
 * ne rappelle plus l'IA (gratuit, instantané, même sans clé Gemini).
 * Stockage : table « dictionnaire » (lecture publique), une « source » par usage.
 *   source   : 'ia-question' | 'ia-themes' | 'ia-court' …
 *   id       : empreinte numérique de la clé (int)
 *   titre    : la clé lisible SANS donnée personnelle (ex. « matthieu 5.3 »)
 *   texte    : la réponse (JSON)
 * Rien de personnel n'y entre : pas d'identifiant, pas de note, pas de méditation.
 */

export const norm = (s: unknown) => String(s ?? '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[’'`]/g, ' ').replace(/[^a-z0-9.:\- ]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Empreinte stable → entier positif (clé primaire « id » de la table). */
const empreinte = (cle: string) => createHash('sha256').update(cle).digest().readUInt32BE(0) & 0x7fffffff;

export async function lireCache<T = any>(source: string, cle: string): Promise<T | null> {
  try {
    const { data } = await admin.from('dictionnaire').select('titre, texte')
      .eq('source', source).eq('id', empreinte(cle)).maybeSingle();
    if (!data?.texte) return null;
    const v = JSON.parse(data.texte);
    return v?.k === cle ? (v.r as T) : null; // garde-fou contre une collision d'empreinte
  } catch { return null; }
}

export async function ecrireCache(source: string, cle: string, titre: string, reponse: unknown, extra?: Record<string, unknown>) {
  try {
    await admin.from('dictionnaire').upsert(
      { source, id: empreinte(cle), titre: titre.slice(0, 200), texte: JSON.stringify({ k: cle, r: reponse, ...(extra ?? {}) }) },
      { onConflict: 'source,id' }
    );
  } catch { /* le cache ne doit jamais faire échouer une réponse */ }
}

/**
 * Une question est-elle « générale » (réutilisable par tous) ?
 * Non si elle parle de la personne (je, mon, ma femme…), contient un contact
 * ou est trop longue : celle-là reste privée et n'est jamais gardée.
 */
export function questionGenerale(q: string) {
  const t = ` ${norm(q)} `;
  if (t.length < 6 || t.length > 170) return false;
  if (/@|https?:|\d{6,}/.test(q)) return false;
  if (/ (je|j|me|m|moi|mon|ma|mes|nous|notre|nos|mari|femme|epouse|epoux|fils|fille|enfant|enfants|copain|copine|patron|collegue|maladie|malade|divorce|enceinte|cancer|depression|suicide) /.test(t)) return false;
  return true;
}
