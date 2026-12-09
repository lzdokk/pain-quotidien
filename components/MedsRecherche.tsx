'use client';
import { useEffect, useMemo, useState } from 'react';
import { toutesMesMeditations, chercher, dateFr, type Meditation } from '@/lib/mes-meditations';
import { ouvrirMediterVerset } from './MediterVerset';

/**
 * Mes méditations dans la Recherche : mes pains du jour personnalisés, mes versets et mes chapitres médités.
 * - <MedCartes> : des cartes (genre · date, titre, verset, extrait) ;
 * - <MedsPanneau> : tout, avec un filtre par genre et une recherche par mot, verset, thème ou date.
 */
const GENRE: Record<Meditation['kind'], string> = { jour: 'Mon pain du jour', verset: 'Méditer un verset', chapitre: 'Méditer le chapitre' };
const sans = (s?: string) => String(s ?? '').replace(/<[^>]+>/g, '').replace(/\*+/g, '');
const quand = (m: Meditation) => m.date ? dateFr(m.date) : new Date(m.t).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function extrait(m: Meditation, q: string) {
  const t = sans(m.jour?.res?.a_retenir || m.note || m.jour?.per || m.jour?.pra || m.verset || '');
  const mot = q.trim().split(/\s+/).find(w => w.length > 2);
  if (mot) {
    // Montre le passage où le mot apparaît, s'il est ailleurs dans la méditation.
    const plein = sans(m.texte).replace(/\s*\n\s*/g, ' ');
    const i = plein.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').indexOf(mot.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''));
    if (i >= 0 && !t.toLowerCase().includes(mot.toLowerCase())) return (i > 40 ? '… ' : '') + plein.slice(Math.max(0, i - 40), i + 130).trim() + '…';
  }
  return t.length > 150 ? t.slice(0, 150).trim() + '…' : t;
}

export function ouvrirMed(m: Meditation, q = '') {
  if (m.kind === 'verset' && m.jour?.book && m.jour.chapter && m.jour.v) {
    ouvrirMediterVerset({ book: m.jour.book, chapter: m.jour.chapter, verse: m.jour.v, bookName: m.ref.replace(/\s+\d+\.\d+$/, ''), text: m.verset ?? '' });
    return;
  }
  location.href = `/meditations?${q ? `q=${encodeURIComponent(q)}&` : ''}id=${encodeURIComponent(m.id)}`;
}

export function MedCartes({ list, q = '' }: { list: Meditation[]; q?: string }) {
  return (
    <div className="msr-list">
      {list.map(m => (
        <button key={m.id} className={`msr-it k-${m.kind}`} onClick={() => ouvrirMed(m, q)}>
          <span className="msr-k">{GENRE[m.kind]} · {quand(m)}</span>
          <span className="msr-t">{sans(m.jour?.res?.titre) || sans(m.titre)}</span>
          {m.ref && <span className="msr-ref">{m.ref}{m.jour?.theme && m.kind === 'jour' ? ` · ${m.jour.theme}` : ''}</span>}
          {extrait(m, q) && <span className="msr-ex">{extrait(m, q)}</span>}
        </button>
      ))}
    </div>
  );
}

export function MedsPanneau({ onClose }: { onClose: () => void }) {
  const [list, setList] = useState<Meditation[] | null>(null);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<'tout' | Meditation['kind']>('tout');
  useEffect(() => { toutesMesMeditations().then(setList).catch(() => setList([])); }, []);
  const vus = useMemo(() => list ? chercher(list.filter(m => kind === 'tout' || m.kind === kind), q) : [], [list, q, kind]);
  const nb = (k: Meditation['kind']) => list?.filter(m => m.kind === k).length ?? 0;

  return (
    <div className="card pad msr-pan">
      <div className="msr-top">
        <span className="kicker">✎ Mes méditations</span>
        <a className="mp-toutes" href="/meditations">Tout ouvrir ›</a>
        <button className="vbar-x" onClick={onClose} aria-label="Fermer">✕</button>
      </div>
      <input className="field" type="search" value={q} onChange={e => setQ(e.target.value)}
             placeholder="Chercher dans mes méditations : repos, Jean 6, grâce, décembre…" />
      <div className="chips msr-kinds">
        {([['tout', `Tout${list ? ` · ${list.length}` : ''}`], ['jour', `Mes pains du jour · ${nb('jour')}`], ['verset', `Versets · ${nb('verset')}`], ['chapitre', `Chapitres · ${nb('chapitre')}`]] as const).map(([k, l]) => (
          <button key={k} className={`chip${kind === k ? ' on' : ''}`} aria-pressed={kind === k} onClick={() => setKind(k as any)}>{l}</button>
        ))}
      </div>
      {list === null ? <p className="ix-meta">Chargement…</p>
        : vus.length === 0 ? <p className="ix-meta">{list.length ? `Rien pour « ${q} ».` : 'Pas encore de méditation : touche un verset puis « Méditer », ou « Ma méditation » dans le Pain du jour.'}</p>
        : <MedCartes list={vus} q={q} />}
    </div>
  );
}
