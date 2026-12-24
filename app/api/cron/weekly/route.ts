import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { admin } from '@/lib/supabase/admin';
import { fetchAelf, parseReadings, liturgicalInfo } from '@/lib/aelf';
import { getPassage, bdsTranslation, citedVerse } from '@/lib/bible';
import { callJSON, cost, modelName, PROVIDER } from '@/lib/llm';
import { DaySchema, WEEK_SYSTEM, dayUserPrompt, DAY_GEMINI_SCHEMA } from '@/lib/prompts/week';

export const maxDuration = 300;
export const dynamic = 'force-dynamic';

const iso = (d: Date) => d.toISOString().slice(0, 10);

/**
 * GENERATION HEBDOMADAIRE
 * Tourne le dimanche a 02h00 Paris. Produit les sept jours de la semaine
 * suivante, generes UN PAR UN pour garantir un JSON valide et court, et les
 * enregistre en base non publies. Un jour qui échoué n'annule pas les autres.
 * La publication se fait ensuite jour par jour par le cron quotidien.
 * Avec ?from=today, la génération commencé aujourd'hui au lieu de demain.
 */
export async function GET(req: NextRequest) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const params = new URL(req.url).searchParams;

  // ?date=AAAA-MM-JJ : regenere UNE journee precise (reparation d'un jour
  // casse, passe ou futur). Prioritaire sur la logique de semaine.
  const one = params.get('date');
  let dates: string[];
  if (one && /^\d{4}-\d{2}-\d{2}$/.test(one)) {
    dates = [one];
  } else {
    const start = new Date();
    if (params.get('from') !== 'today') start.setUTCDate(start.getUTCDate() + 1);
    const all = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start); d.setUTCDate(d.getUTCDate() + i); return iso(d);
    });
    // On genere par petits paquets pour tenir sous la limite de 60 s de Vercel.
    // ?days=3 (defaut) et ?skip=0, on rappelle en avancant skip de 3 en 3.
    const perRun = Math.min(Math.max(1, Number(params.get('days') ?? 3)), 7);
    const skip = Math.max(0, Number(params.get('skip') ?? 0));
    dates = all.slice(skip, skip + perRun);
  }

  // Budget-temps : on rend la main AVANT la coupure Vercel (300 s), en gardant
  // les jours deja produits. On reprendra les jours manquants au passage suivant.
  const started = Date.now();
  const BUDGET_MS = 250_000;

  const { data: run } = await admin.from('generation_runs')
    .insert({ kind: 'week', period_start: dates[0], period_end: dates[dates.length - 1] })
    .select('id').single();
  const runId = run!.id;

  let created = 0;
  let totalIn = 0, totalOut = 0;
  const errors: string[] = [];

  // Traduction par defaut du site (Segond 21 si importee) : on stocke DIRECTEMENT
  // le texte des lectures et versets dans cette version, pour que tout nouveau
  // contenu soit en S21 des la generation. Repli sur Segond 1910 si besoin.
  const def = await bdsTranslation();

  // Lexique hebreu / arameen de la page « Mots » (sans le grec) : le modele y puise les
  // deux a quatre mots du jour (noms de Dieu, mots bibliques).
  const { data: lex } = await admin.from('bible_words')
    .select('translit, lang, gloss').neq('lang', 'grec');
  const lexAll = (lex ?? [])
    .filter((w: any) => w.translit && w.gloss && !/grec/i.test(w.lang))
    .map((w: any) => `${w.translit} (${w.gloss})`);
  // Un tirage different chaque jour pour varier les mots proposes.
  const lexiqueDuJour = () =>
    [...lexAll].sort(() => Math.random() - 0.5).slice(0, 100);

  try {
    for (const date of dates) {
      if (Date.now() - started > BUDGET_MS) {
        errors.push(`${date} : budget temps atteint, a reprendre au prochain passage`);
        break;
      }
      try {
        // ── 1. Lectures du jour, avec substitution du canon ──────────
        const payload = await fetchAelf(date);
        const { season, week } = liturgicalInfo(payload);
        const raw = parseReadings(payload);

        const readings = [];
        for (let i = 0; i < raw.length; i++) {
          const r = raw[i];
          const reference = r.deuterocanonical ? r.substitute! : r.reference;
          // On lit la lecture dans la traduction par defaut (S21), avec repli
          // Segond 1910 si un verset manquait dans cette version.
          let passage = await getPassage(reference, def.code);
          if (!passage || !passage.verses.length) passage = await getPassage(reference, 'FRLSG');
          if (passage && passage.verses.length) {
            readings.push({
              position: i + 1,
              reference,
              title: r.title,
              kind: r.kind,
              text: passage.verses.map(v => `${v.chapter !== passage!.chapter ? `${v.chapter}.` : ''}${v.verse}. ${v.text}`).join('\n'),
              substituted: r.deuterocanonical ? r.reference : undefined,
              canonNote: r.deuterocanonical,
              verses: passage.verses.map(v => (v.chapter !== passage!.chapter ? [v.verse, v.text, v.chapter] : [v.verse, v.text])),
              book: passage.book,
              chapter: passage.chapter
            });
          } else {
            // Filet de securite : on n'ABANDONNE jamais une lecture (surtout
            // l'evangile d'une fete). On conserve le texte AELF et on journalise
            // pour pouvoir corriger la reference plus tard. readingsWithTranslation
            // retentera la resolution en Segond a l'affichage.
            errors.push(`${date} : "${reference}" non resolue en Segond — texte AELF conserve`);
            readings.push({
              position: i + 1,
              reference,
              title: r.title,
              kind: r.kind,
              text: r.body,
              substituted: r.deuterocanonical ? r.reference : undefined,
              canonNote: r.deuterocanonical,
              verses: [] as [number, string][],
              book: null,
              chapter: null
            });
          }
        }
        if (readings.length === 0) { errors.push(`${date} : aucune lecture exploitable`); continue; }

        // ── 2. Generation du seul jour ───────────────────────────────
        // Les 7 jours precedents (theme + message) : pour ne pas reprendre le meme angle.
        const { data: avant } = await admin.from('daily_bread')
          .select('date, theme_title, central_message, objection_q, prayer_open, prayer_axes')
          .lt('date', date).order('date', { ascending: false }).limit(10);
        const premiere = (t: unknown) => String(t ?? '').split('\n').map(x => x.trim()).filter(Boolean)[0] ?? '';
        const recents = (avant ?? []).slice(0, 7).map((x: any) => `${x.date} — ${x.theme_title} : ${String(x.central_message ?? '').slice(0, 220)}`);
        // Les objections et les débuts de prière des 10 derniers jours : à ne pas reprendre.
        const objections = (avant ?? []).map((x: any) => String(x.objection_q ?? '').trim()).filter(Boolean);
        const debutsPriere = (avant ?? []).flatMap((x: any) => [
          premiere(x.prayer_open),
          ...((Array.isArray(x.prayer_axes) ? x.prayer_axes : []) as any[]).map(a => `${a.axis} : ${premiere((a.lines ?? []).join('\n'))}`)
        ]).filter(Boolean).slice(0, 40);
        const { data: day, usage } = await callJSON(DaySchema, {
          system: WEEK_SYSTEM,
          user: dayUserPrompt({
            date, season, week,
            readings: readings.map(r => ({
              position: r.position, reference: r.reference, title: r.title,
              text: r.text, substituted: r.substituted, kind: r.kind
            })),
            lexique: lexiqueDuJour(),
            recents, objections, debutsPriere
          }),
          responseSchema: DAY_GEMINI_SCHEMA,
          maxTokens: 24000,
          timeoutMs: 90_000 // generation longue : on laisse au modele le temps d'ecrire tout le jour
        });
        totalIn += usage.input; totalOut += usage.output;

        // Verset du matin et du soir : on stocke le TEXTE OFFICIEL de la
        // traduction par defaut (S21) resolu depuis la reference, plutot que la
        // formulation approximative du modele. Repli sur le texte du modele si
        // la reference ne se resout pas.
        const memV = await citedVerse(day.verse.ref, day.verse.text);
        const evV = await citedVerse(day.evening.verse_ref, day.evening.verse);

        // ── 3. Sauvegarde ────────────────────────────────────────────
        const { error } = await admin.from('daily_bread').upsert({
          date,
          week_id: runId,
          liturgical_season: season,
          liturgical_week: week,
          theme_title: day.theme_title,
          theme_lede: day.theme_lede,
          central_message: day.central_message,
          verse_text: memV.text,
          verse_ref: day.verse.ref,
          bread_lead: day.bread_lead,
          bread_says: day.bread_says,
          bread_touches: day.bread_touches,
          bread_close: day.bread_close,
          actions: day.actions,
          prayer_open: day.prayer_open,
          prayer_close: day.prayer_close,
          evening_verse: evV.text,
          evening_verse_ref: day.evening.verse_ref,
          evening_title: day.evening.title,
          evening_meditation: day.evening.meditation,
          evening_review: day.evening.review,
          evening_close: day.evening.evening_close,
          prayer_night: day.evening.prayer,
          witness_thread: day.witness.thread,
          witness_openers: day.witness.openers,
          objection_q: day.witness.objection_q,
          objection_a: day.witness.objection_a,
          // Priere simple : les cinq etapes vivent dans prayer_axes (sans
          // migration), confession / demande / Saint-Esprit gardent aussi leur
          // colonne en texte (une ligne par phrase).
          prayer_intro: '',
          prayer_axes: [
            { axis: 'Adorer', lines: day.prayers.adorer },
            { axis: 'Confesser', lines: day.prayers.confesser },
            { axis: 'Louer', lines: day.prayers.louer },
            { axis: 'Demander', lines: day.prayers.demander },
            { axis: 'Écouter', lines: [day.prayers.ecouter] }
          ],
          prayer_notre_pere: [],
          prayer_confession: day.prayers.confesser.join('\n'),
          prayer_supplication: day.prayers.demander.join('\n'),
          spirit_invitation: day.prayers.esprit.join('\n'),
          model: `${PROVIDER}/${modelName()}`,
          published: false
        });
        if (error) throw new Error(error.message);

        await admin.from('readings').delete().eq('date', date);
        await admin.from('readings').insert(readings.map(r => {
          const sum = day.reading_summaries.find(s => s.position === r.position);
          return {
            date, position: r.position, reference: r.reference,
            title: sum?.title ?? r.title, tag: sum?.tag ?? '',
            verses: r.verses, summary: sum?.summary ?? '', canon_note: r.canonNote,
            book: r.book, chapter: r.chapter
          };
        }));
        created++;
      } catch (dayErr: any) {
        errors.push(`${date} : ${String(dayErr?.message ?? dayErr)}`);
      }
    }

    await admin.from('generation_runs').update({
      status: created === dates.length ? 'ok' : created > 0 ? 'partial' : 'failed',
      days_created: created,
      input_tokens: totalIn, output_tokens: totalOut,
      cost_usd: cost(totalIn, totalOut),
      error: errors.length ? errors.join(' ; ') : null,
      ended_at: new Date().toISOString()
    }).eq('id', runId);

    revalidatePath('/');
    return NextResponse.json({
      ok: created > 0, run: runId, days: created,
      range: [dates[0], dates[dates.length - 1]],
      errors: errors.length ? errors : undefined,
      cost_usd: +cost(totalIn, totalOut).toFixed(4)
    });

  } catch (e: any) {
    await admin.from('generation_runs').update({
      status: 'failed', error: String(e?.message ?? e), ended_at: new Date().toISOString()
    }).eq('id', runId);
    return NextResponse.json({ ok: false, error: String(e?.message ?? e) }, { status: 500 });
  }
}
