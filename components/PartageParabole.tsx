'use client';
import { useEffect, useState } from 'react';
import { aiFetch, openAiSetup } from '@/lib/ai-key';
import { rich } from '@/lib/rich';
import { plainText } from '@/lib/meditation-text';
import { SITE_URL } from '@/lib/site';
import VerseShareButton from './VerseShareButton';
import BookLoader from './BookLoader';

/**
 * PARTAGER CE QUE J'AI MÉDITÉ (un verset ou un chapitre) :
 * on choisit à qui on parle, et l'assistant prépare une parabole simple + un court message,
 * fidèles à ma méditation, avec le verset en entier, une phrase à retenir et une question.
 * Gardé sur l'appareil (clé « pq-partage:<cle> »).
 */
export const PUBLICS_PARTAGE = ['Ami curieux de la foi', 'Croyant habitué à la Bible', 'Jeunes', 'Enfants', 'Couple', 'Famille', 'Groupe de maison', 'Personne en difficulté'];

type Court = { titre: string; parabole: string; message: string[]; retenir: string; question: string; public?: string; cle?: string; cle_texte?: string };
const joli = (s?: string | null) => rich(String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));

export default function PartageParabole({ cle, refLabel, texte, notes, chapitre = false }: {
  cle: string; refLabel: string; texte: string; notes: string;
  /** true : texte = le chapitre entier ; l'assistant choisit le verset clé à citer. */
  chapitre?: boolean;
}) {
  const k = `pq-partage:${cle}`;
  const [pub, setPub] = useState('');
  const [res, setRes] = useState<Court | null>(null);
  const [etat, setEtat] = useState<'' | 'prep' | 'cle' | 'err'>('');
  const [msg, setMsg] = useState('');
  const [copie, setCopie] = useState(false);

  useEffect(() => {
    try { const x = JSON.parse(localStorage.getItem(k) || 'null'); if (x?.titre) { setRes(x); setPub(x.public ?? ''); } } catch {}
  }, [k]);

  const preparer = async () => {
    setEtat('prep'); setMsg('');
    try {
      const r = await aiFetch('/api/atelier', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mode: 'court', ref: refLabel, texte, notes, chapitre, public: pub || 'Ami curieux de la foi' }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.titre) {
        const x = { ...j, public: pub };
        setRes(x); setEtat('');
        try { localStorage.setItem(k, JSON.stringify(x)); } catch {}
      } else if (j?.needKey) { setEtat('cle'); setMsg(j?.error ?? ''); }
      else { setEtat('err'); setMsg(j?.error ?? 'La préparation a échoué, réessaie.'); }
    } catch { setEtat('err'); setMsg('La préparation a échoué, réessaie.'); }
  };

  // Le verset cité : celui médité, ou (chapitre entier) le verset clé choisi, en entier.
  const vTxt = res?.cle && res?.cle_texte ? res.cle_texte : texte;
  const vRef = res?.cle && res?.cle_texte ? res.cle : refLabel;
  const texteFinal = res ? [
    res.titre.toUpperCase(),
    plainText(res.parabole),
    ...res.message.map(p => plainText(p)),
    `📖 « ${vTxt} » (${vRef})`,
    `✦ ${plainText(res.retenir)}`,
    res.question ? `💬 ${plainText(res.question)}` : '',
    SITE_URL
  ].filter(Boolean).join('\n\n') : '';

  const copier = async () => {
    try { await navigator.clipboard.writeText(texteFinal); setCopie(true); setTimeout(() => setCopie(false), 1600); } catch {}
  };

  return (
    <div className="pp">
      <p className="ix-meta">À qui veux-tu partager ce que Dieu t’a montré ? Je prépare une petite parabole et un court message, avec tes idées.</p>
      <div className="at-chips pp-chips">
        {PUBLICS_PARTAGE.map(p => (
          <button key={p} aria-pressed={pub === p} className={`chip${pub === p ? ' on' : ''}`} onClick={() => setPub(pub === p ? '' : p)}>{p}</button>
        ))}
      </div>
      <div className="share-grid" style={{ marginTop: 12 }}>
        <button className="btn primary" disabled={etat === 'prep'} onClick={preparer}>
          {res ? '✦ Refaire mon partage' : '✦ Préparer mon partage'}
        </button>
      </div>
      {etat === 'prep' && <BookLoader label="Préparation de ton partage" />}
      {etat === 'cle' && (
        <div className="mp-msg"><p>{msg || 'Ajoute ta clé Gemini gratuite pour préparer ton partage.'}</p>
          <button className="btn sm primary" onClick={openAiSetup}>Configurer mon assistant IA</button></div>
      )}
      {etat === 'err' && <div className="mp-msg"><p>{msg}</p><button className="btn sm" onClick={preparer}>Réessayer</button></div>}

      {res && etat !== 'prep' && (
        <div className="at-msg pp-res">
          {res.public && <span className="at-msg-k">Pour : {res.public}</span>}
          <h3 className="at-msg-t">{res.titre}</h3>
          <div className="at-msg-par">
            <span className="at-msg-k">La parabole</span>
            <p dangerouslySetInnerHTML={{ __html: joli(res.parabole) }} />
          </div>
          {res.message.map((p, i) => <p key={i} className="pp-p" dangerouslySetInnerHTML={{ __html: joli(p) }} />)}
          <blockquote className="at-msg-v">
            « {vTxt} »<span className="at-msg-vr"><span className="at-ref">{vRef}</span></span>
          </blockquote>
          <div className="at-msg-fin">
            <span className="at-msg-k">À retenir</span>
            <p dangerouslySetInnerHTML={{ __html: joli(res.retenir) }} />
          </div>
          {res.question && <p className="at-trans">💬 {res.question}</p>}
          <div className="share-grid" style={{ marginTop: 12 }}>
            <VerseShareButton text={vTxt} refLabel={vRef} message={texteFinal} label="Partager · image + message" className="btn primary sm" />
            <button className="btn sm" onClick={copier}>{copie ? 'Copié ✓' : 'Copier le texte'}</button>
          </div>
        </div>
      )}
    </div>
  );
}
