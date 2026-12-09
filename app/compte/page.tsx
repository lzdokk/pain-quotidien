import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import Profile from '@/components/Profile';
import NotifyButton from '@/components/NotifyButton';
import ShareButton from '@/components/ShareButton';
import SharePitch from '@/components/SharePitch';
import ProgressionBible from '@/components/ProgressionBible';
import AiKeyButton from '@/components/AiKeyButton';
import { ThemeButton } from '@/components/ThemeSheet';
import { loadHighlightItems } from '@/lib/highlight-items';
import { SITE_URL } from '@/lib/site';

export const metadata = { title: 'Mon profil' };
export const dynamic = 'force-dynamic';

const SITE = SITE_URL;

export default async function Compte() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/');

  const [{ data: profile }, { data: plan }, { data: notes }, highlights, { data: conversations }] =
    await Promise.all([
      sb.from('profiles').select('*').eq('id', user.id).single(),
      sb.from('user_plan').select('*, reading_plans(name)').eq('user_id', user.id).maybeSingle(),
      sb.from('notes').select('*').not('reference', 'like', '~etude:%').order('created_at', { ascending: false }),
      loadHighlightItems(sb),
      sb.from('conversations').select('*').order('created_at', { ascending: false }).limit(50)
    ]);

  return (
    <>
      <div className="wrap" style={{ marginTop: 20 }}>
        <NotifyButton />
        <AiKeyButton />
        <div style={{ margin: '10px 0' }}><ThemeButton /></div>
        <div className="profile-actions">
          <a className="btn" href="/meditations">Mes méditations</a>
          <a className="btn" href="/surlignes">
            Versets surlignés{(highlights?.length ?? 0) ? ` · ${highlights!.length}` : ''}
          </a>
          <ShareButton title="Pain de Vie"
                       text="Je te partage Pain de Vie : la Bible, une méditation et une prière chaque jour. Voici comment l'installer :"
                       url={`${SITE}/installer`}
                       label="Partage rapide" className="btn" />
        </div>
        <ProgressionBible />
        <SharePitch url={`${SITE}/installer`} />
      </div>
      <Profile
        user={user}
        profile={profile}
        plan={plan}
        notes={notes ?? []}
        highlights={highlights}
        conversations={conversations ?? []}
      />
    </>
  );
}
