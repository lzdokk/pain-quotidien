'use client';
import { useEffect, useState } from 'react';
import { aiFetch, hasAiKey } from '@/lib/ai-key';
import { hasLexFr } from './LexFr';
import NeedKey from './NeedKey';
import R from '@/components/R';

type Fiche = { en_clair: string; image?: string; dans_la_bible?: string; verset?: { ref: string; texte: string } | null; a_retenir?: string };

/**
 * ✦ FICHE PAIN DE VIE d'un mot Strong : le mot expliqué simplement (pas une redite du Strong).
 * Rédigée une fois pour tous ; si elle n'existe pas encore, elle se rédige avec la clé du lecteur.
 */
export default function StrongSimple({ code, entry, ancien }: { code: string; entry: any; ancien?: string | null }) {
  const [fiche, setFiche] = useState<Fiche | null>(null);
  const [etat, setEtat] = useState<'' | 'charge' | 'redige' | 'cle' | 'err'>('charge');

  const rediger = async () => {
    setEtat('redige');
    try {
      const r = await aiFetch('/api/strongs/simple', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) });
      const j = await r.json().catch(() => ({}));
      if (j?.needKey) { setEtat('cle'); return; }
      if (j?.fiche) { setFiche(j.fiche); setEtat(''); } else setEtat('err');
    } catch { setEtat('err'); }
  };

  useEffect(() => {
    let ok = true;
    setFiche(null); setEtat('charge');
    fetch(`/api/strongs/simple?code=${encodeURIComponent(code)}`).then(r => r.json()).then(j => {
      if (!ok) return;
      if (j?.fiche) { setFiche(j.fiche); setEtat(''); }
      else if (hasAiKey()) rediger();
      else setEtat('');
    }).catch(() => ok && setEtat(''));
    return () => { ok = false; };
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="pdv-fiche">
      <div className="pdv-fiche-h">✦ Fiche Pain de Vie · en clair</div>
      {fiche ? (
        <div className="ss-fiche">
          <p className="ss-clair"><R t={fiche.en_clair} /></p>
          {fiche.image && <p className="ss-image"><b>Image · </b><R t={fiche.image} /></p>}
          {fiche.dans_la_bible && <p><b>Dans la Bible · </b><R t={fiche.dans_la_bible} /></p>}
          {fiche.verset && <blockquote className="ss-v">« {fiche.verset.texte} »<cite>{fiche.verset.ref}</cite></blockquote>}
          {fiche.a_retenir && <p className="ss-ret">À retenir : <b><R t={fiche.a_retenir} /></b></p>}
        </div>
      ) : etat === 'charge' || etat === 'redige' ? (
        <p className="fine">{etat === 'redige' ? 'Je prépare une explication simple de ce mot…' : 'Ouverture…'}</p>
      ) : (
        <>
          {/* Pas encore de fiche : l'ancien sens traduit, seulement s'il n'y a pas déjà le Strong français à côté. */}
          {ancien && !hasLexFr(entry) && <p className="sx-def"><R t={ancien} /></p>}
          <button className="btn sm primary" onClick={rediger}>✦ Expliquer ce mot simplement</button>
          {etat === 'cle' && <NeedKey what="l’explication de ce mot" />}
          {etat === 'err' && <p className="fine">L’explication n’a pas pu être préparée. Réessaie dans un instant.</p>}
        </>
      )}
    </div>
  );
}
