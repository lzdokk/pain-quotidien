'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import RefChip from './RefChip';
import { getFiche, kindLabel, ficheEcrite } from '@/lib/study-client';
import { aiFetch, openAiSetup } from '@/lib/ai-key';
import { slugify } from '@/lib/prompts/slug';
import R from '@/components/R';
import Pli from './Pli';

type Section = { title: string; items: Array<{ label: string; refs: string[] }> };

// Gras **…** et italiques *…* du texte des fiches.
const rich = (s: string) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+?)\*/g, '<em>$1</em>');

/**
 * Une fiche de la Bible d'étude, ouverte sur place dans une feuille.
 * Chaque référence se lit d'un toucher (avec toutes les actions verset) ;
 * « Voir aussi » ouvre la fiche suivante dans la même feuille (retour possible).
 */
export default function FicheSheet({ slug, onClose }: { slug: string | null; onClose: () => void }) {
  const [stack, setStack] = useState<string[]>([]);
  const [data, setData] = useState<any>(undefined);
  const [prep, setPrep] = useState<'' | 'prep' | 'cle' | 'err'>('');
  const [msg, setMsg] = useState('');
  const cur = stack[stack.length - 1] ?? null;

  // Fiche pas encore écrite : on la prépare tout de suite (une seule fois, puis elle sert à tout le monde).
  const preparer = async (slug: string) => {
    setPrep('prep'); setMsg('');
    try {
      const r = await aiFetch('/api/etude/fiche', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slug }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.slug) { ficheEcrite(slug, j); if (slug === curRef.current) { setData(j); setPrep(''); } return; }
      if (j?.needKey) { setPrep('cle'); setMsg(j.error ?? ''); return; }
      setPrep('err'); setMsg(j?.error ?? 'La préparation a échoué, réessaie.');
    } catch { setPrep('err'); setMsg('La préparation a échoué, réessaie.'); }
  };
  const curRef = useRef<string | null>(null);
  curRef.current = cur;
  useEffect(() => {
    if (data === null && cur && prep === '') preparer(cur);
  }, [data, cur]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const on = () => { if (prep === 'cle' && cur) preparer(cur); };
    window.addEventListener('pq-ai-key', on);
    return () => window.removeEventListener('pq-ai-key', on);
  });

  useEffect(() => { setStack(slug ? [slug] : []); }, [slug]);
  useEffect(() => {
    if (!cur) return;
    let alive = true;
    setData(undefined); setPrep('');
    getFiche(cur).then(d => { if (alive) setData(d); });
    return () => { alive = false; };
  }, [cur]);

  if (!cur) return null;
  const sections = (data?.sections ?? []) as Section[];
  const total = sections.reduce((n, s) => n + s.items.reduce((m, it) => m + it.refs.length, 0), 0);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="rsheet-back" onClick={onClose}>
      <div className="rsheet fiche-sheet" onClick={e => e.stopPropagation()}>
        <div className="rsheet-grip" />
        <div className="fiche-top">
          {stack.length > 1
            ? <button className="fiche-back" onClick={() => setStack(s => s.slice(0, -1))}>‹ Retour</button>
            : <span />}
          <button className="vbar-x" onClick={onClose} aria-label="Fermer">✕</button>
        </div>

        {data === undefined ? <p className="empty">Ouverture de la fiche…</p>
          : data === null ? (
            <div className="fiche-prep">
              {prep === 'prep' || prep === '' ? (
                <>
                  <div className="fiche-spin" aria-hidden />
                  <p className="fiche-prep-t">Préparation de la fiche…</p>
                  <p className="ix-meta">Elle est écrite maintenant, une seule fois, puis elle restera disponible pour tout le monde. Compte environ 30 secondes.</p>
                </>
              ) : prep === 'cle' ? (
                <>
                  <p className="fiche-prep-t">Cette fiche n’est pas encore écrite.</p>
                  <p className="ix-meta">{msg || 'Ajoute ta clé Gemini gratuite pour la préparer tout de suite.'}</p>
                  <button className="btn primary" onClick={openAiSetup}>Configurer mon assistant IA</button>
                </>
              ) : (
                <>
                  <p className="fiche-prep-t">La fiche n’a pas pu être préparée.</p>
                  <p className="ix-meta">{msg}</p>
                  <button className="btn primary" onClick={() => cur && preparer(cur)}>Réessayer</button>
                </>
              )}
            </div>
          )
          : (
            <>
              <span className="kicker">{kindLabel(data.kind)}{data.kind === 'theme' && data.category ? ` · ${data.category}` : ''}</span>
              <h2 className="fiche-title">{data.title}</h2>
              {data.definition && <p className="ix-def" dangerouslySetInnerHTML={{ __html: rich(data.definition) }} />}
              <p className="ix-meta">{total} passage{total > 1 ? 's' : ''} · touchez une référence pour la lire</p>

              {sections.map((s, i) => (
                <Pli className="pli-lite fiche-sec" key={i} titre={s.title} apercu={`${s.items.length} point${s.items.length > 1 ? 's' : ''}`}>
                  <ul className="ix-items">
                    {s.items.map((it, j) => (
                      <li key={j}>
                        <span className="ix-label" dangerouslySetInnerHTML={{ __html: rich(it.label) }} />
                        <span className="ix-refs">{it.refs.map(r => <RefChip key={r} r={r} />)}</span>
                      </li>
                    ))}
                  </ul>
                </Pli>
              ))}

              {(data.see_also ?? []).length > 0 && (
                <div className="fiche-sec">
                  <h3>Voir aussi</h3>
                  <div className="ix-chips">
                    {(data.see_also as string[]).map(t => (
                      <button key={t} className="ix-chip" onClick={() => setStack(s => [...s, slugify(t)])}>{t}</button>
                    ))}
                  </div>
                </div>
              )}
              <p className="ix-note">Fiche rédigée pour Pain de Vie ; chaque référence a été vérifiée. Lis toujours le passage dans son contexte.</p>
            </>
          )}
      </div>
    </div>, document.body
  );
}
