import { admin } from '@/lib/supabase/admin';
import { supabaseServer } from '@/lib/supabase/server';

/**
 * MES DISCUSSIONS (profil) : une discussion avec l'assistant est gardée d'un bloc, pour le
 * lecteur connecté seulement (table « conversations », visible de lui seul). Une ligne par
 * discussion, mise à jour à chaque nouvelle question : { ref, fil: [{ q, a }] }.
 */
export async function garderDiscussion(o: {
  discussionId: unknown; ref: string; source: string;
  fil: Array<{ q: string; a: string }>; question: string; answer: string;
}): Promise<number | null> {
  try {
    const sb = await supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return null;
    const id = Number(o.discussionId) || 0;
    if (id) {
      const { data: row } = await admin.from('conversations').select('id, user_id, content').eq('id', id).maybeSingle();
      if (row && row.user_id === user.id) {
        let d: any = {}; try { d = JSON.parse(row.content); } catch {}
        const suite = [...(Array.isArray(d.fil) ? d.fil : o.fil), { q: o.question, a: o.answer }].slice(-60);
        await admin.from('conversations').update({ content: JSON.stringify({ ref: o.ref, fil: suite }) }).eq('id', id);
        return id;
      }
    }
    const { data: neuf } = await admin.from('conversations').insert({
      user_id: user.id, role: 'discussion', source: o.source, context_ref: String(o.ref ?? '').slice(0, 120),
      content: JSON.stringify({ ref: o.ref, fil: [...o.fil, { q: o.question, a: o.answer }] })
    }).select('id').single();
    return neuf?.id ?? null;
  } catch { return null; }
}
