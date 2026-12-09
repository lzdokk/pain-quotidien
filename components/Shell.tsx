import Readings from './Readings';
import MonPain from './MonPain';
import DayNav from './DayNav';
import ShareButton from './ShareButton';
import VerseShareButton from './VerseShareButton';
import { breadShare } from '@/lib/bread-text';
import DayLoadButton from './DayLoadButton';
import { rich } from '@/lib/rich';
import AdminOnly from './AdminOnly';
import R from '@/components/R';

type Props = {
  day: any; readings: any[]; user: any; archive?: boolean;
  recentDays?: string[]; translationName?: string;
  missingDays?: string[]; isAdmin?: boolean; todayDate?: string;
  verseText?: string; verseName?: string;
};

const fdate = (d: string) => {
  const [y, m, j] = d.split('-').map(Number);
  const s = new Intl.DateTimeFormat('fr-FR',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(y, m - 1, j));
  return s[0].toUpperCase() + s.slice(1);
};


/* Une phrase par ligne, pour prier a voix haute. */
function prayerLines(t?: string | null): string[] {
  return (t ?? '')
    .split(/\n+|(?<=[.!?…])\s+(?=[A-ZÀÂÉÈÊÎÔÛÇ«])/)
    .map(s => s.trim()).filter(Boolean);
}

/* Priere de fermeture. Si le texte enregistre est trop court (ex. seulement
   « au nom de Jésus, amen »), on compose une vraie priere a partir de la
   phrase a retenir du jour. */
function closingPrayer(day: any): string[] {
  const lines = prayerLines(day.prayer_close);
  const body = lines.filter(l => !/^au nom de/i.test(l)).join(' ');
  if (body.length >= 60) return lines;
  const keep = String(day.bread_close ?? '').trim().replace(/[.!…]+$/, '');
  return [
    'Père, merci pour ta Parole de ce jour.',
    ...(keep ? [`Grave dans mon cœur cette vérité : « ${keep} ».`] : []),
    'Donne-moi la force de la vivre aujourd’hui, dans les petites choses comme dans les grandes.',
    'Je remets ma journée entre tes mains, garde-moi dans ta paix.',
    'Au nom de Yéshoua (Jésus), amen.'
  ];
}

export default function Shell({ day, readings, user, archive, recentDays, translationName,
  missingDays = [], isAdmin = false, todayDate, verseText, verseName }: Props) {
  // Verset du jour cite dans la traduction par defaut du site (S21 si importee).
  const vText = verseText ?? day.verse_text;
  const vName = (verseName ?? 'Segond').toUpperCase();
  // Aujourd'hui n'est pas encore genere : on affiche un repli (archive) mais,
  // en admin, on propose de charger le pain du jour d'un seul geste.
  const showLoadToday = archive && !!todayDate && day.date !== todayDate;
  return (
    <>
      <main className="wrap">
        {showLoadToday && (<AdminOnly>
          <div className="admin-bar">
            <div>
              <b>Le pain d&rsquo;aujourd&rsquo;hui n&rsquo;est pas encore généré.</b>
              <span> Vous lisez le dernier jour publié.</span>
            </div>
            <DayLoadButton date={todayDate!} label="Charger le pain d’aujourd’hui" className="btn" />
          </div>
        </AdminOnly>)}
        <header className="hero">
          <div className="eyebrow">Le pain du matin{archive ? ' · archive' : ''}</div>
          <div className="date">{fdate(day.date)}</div>
          <h1 dangerouslySetInnerHTML={{ __html: rich(day.theme_title) }} />
          <p className="lede" dangerouslySetInnerHTML={{ __html: rich(day.theme_lede) }} />
        </header>

        {recentDays && recentDays.length > 0 && (
          <DayNav days={recentDays} current={day.date}
                  missingDays={missingDays} isAdmin={isAdmin} />
        )}

        <AdminOnly>
          <div className="admin-regen">
            <span className="ar-tag">Admin</span>
            <span className="ar-txt">Ce jour est déjà généré. Le régénérer écrase le contenu actuel.</span>
            <DayLoadButton date={day.date} label="Régénérer ce jour" className="btn sm" />
          </div>
        </AdminOnly>

        <div className="prayer opening">
          <span className="kicker">Prière d&rsquo;ouverture</span>
          {prayerLines(day.prayer_open).map((l, i) =>
            <p key={i} className="pl" dangerouslySetInnerHTML={{ __html: rich(l) }} />)}
        </div>

        <div className="card pad">
          <span className="kicker">Le centre du message</span>
          <p style={{ fontFamily: 'var(--serif)', fontSize: 21, lineHeight: 1.55, color: 'var(--ink)' }}
             dangerouslySetInnerHTML={{ __html: rich(day.central_message) }} />
        </div>

        <h2 className="sect">Les lectures du jour</h2>
        <p className="sub">Touchez une lecture pour déplier le texte intégral et son résumé.</p>
        <Readings readings={readings} user={user} translationName={translationName} monPain />

        <div className="card verse">
          <blockquote>{vText}</blockquote>
          <cite>{day.verse_ref.toUpperCase()} · {vName}</cite>
          <div className="verse-share">
            <VerseShareButton text={vText} refLabel={day.verse_ref} message={breadShare(day)} />
          </div>
        </div>
        <MonPain date={day.date} readings={readings} theme={day.theme_title} />

        <h2 className="sect">Le pain quotidien</h2>
        <p className="sub">Ce que ce texte vient dire à votre journée.</p>
        <div className="card pad pq">
          <p className="lead" dangerouslySetInnerHTML={{ __html: rich(day.bread_lead) }} />
          <h3>Ce que dit le texte</h3>
          {(day.bread_says as string[]).map((p, i) => <p key={i} dangerouslySetInnerHTML={{ __html: rich(p) }} />)}
          <h3>Ce que ça touche en nous</h3>
          {(day.bread_touches as string[]).map((p, i) => <p key={i} dangerouslySetInnerHTML={{ __html: rich(p) }} />)}
        </div>

        {day.bread_close && (
          <div className="card pad bread-close">
            <span className="kicker">À retenir aujourd&rsquo;hui</span>
            <p dangerouslySetInnerHTML={{ __html: rich(day.bread_close) }} />
          </div>
        )}
        <div className="verse-share" style={{ margin: '4px 0 18px', textAlign: 'center' }}>
          <VerseShareButton text={vText} refLabel={day.verse_ref} message={breadShare(day)}
                            label="Partager le pain du jour · image + méditation" className="btn primary sm" />
        </div>

        <div className="prayer closing">
          <span className="kicker">Prière de fermeture</span>
          {closingPrayer(day).map((l, i) =>
            <p key={i} className="pl" dangerouslySetInnerHTML={{ __html: rich(l) }} />)}
        </div>

        {day.objection_q && (
          <div className="card pad" style={{ marginTop: 12 }}>
            <span className="kicker">L&rsquo;objection du jour</span>
            <h3 style={{ marginTop: 6 }}>{<R t={day.objection_q} />}</h3>
            {(day.objection_a as string[]).map((p, i) =>
              <p key={i} style={{ marginTop: 12 }} dangerouslySetInnerHTML={{ __html: rich(p) }} />)}
          </div>
        )}
      </main>
    </>
  );
}
