'use client';
import { useState } from 'react';
import { aiFetch, openAiSetup } from '@/lib/ai-key';

export type PrierePropre = { pour: string; texte: string };

/**
 * « Ma prière », composée à partir des réponses du lecteur, avec « ✦ Mettre au propre » :
 * un petit appel IA corrige les fautes et la dictée et rend chaque phrase claire, sans rien ajouter.
 * La version au propre est gardée avec le brouillon dont elle vient : si le lecteur change
 * ses réponses, on lui propose de la mettre à jour.
 */
export default function PriereComposee({ brouillon, propre, onPropre, refLabel, verset }: {
  brouillon: string; propre?: PrierePropre | null; onPropre: (p: PrierePropre | null) => void;
  refLabel?: string; verset?: string;
}) {
  const [etat, setEtat] = useState<'' | 'prep' | 'err'>('');
  const [msg, setMsg] = useState('');
  const [voirBrouillon, setVoirBrouillon] = useState(false);
  const [copiee, setCopiee] = useState(false);
  if (!brouillon) return null;
  const aJour = !!propre && propre.pour === brouillon;
  const texte = aJour && !voirBrouillon ? propre!.texte : brouillon;
  const mettreAuPropre = async () => {
    setEtat('prep'); setMsg('');
    try {
      const r = await aiFetch('/api/priere-propre', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ brouillon, ref: refLabel, verset }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.priere) { onPropre({ pour: brouillon, texte: j.priere }); setVoirBrouillon(false); setEtat(''); return; }
      if (j?.needKey) { setEtat(''); openAiSetup(); return; }
      setEtat('err'); setMsg(j?.error ?? 'La mise au propre a échoué, réessaie.');
    } catch { setEtat('err'); setMsg('La mise au propre a échoué, réessaie.'); }
  };
  return (
    <div className="md-priere">
      <div className="md-k">Ma prière{aJour && !voirBrouillon ? ' · au propre ✦' : ''}</div>
      {texte.split('\n').map((l, i) => <p key={i}>{l}</p>)}
      <div className="pc-acts">
        {!aJour && (
          <button className="btn sm primary" disabled={etat === 'prep'} onClick={mettreAuPropre}>
            {etat === 'prep' ? 'Mise au propre…' : propre ? '✦ Mettre à jour ma prière' : '✦ Mettre ma prière au propre'}
          </button>
        )}
        {aJour && (
          <button className="btn sm" onClick={() => setVoirBrouillon(v => !v)}>{voirBrouillon ? 'Voir la prière au propre' : 'Voir mon brouillon'}</button>
        )}
        <button className="btn sm" onClick={() => { navigator.clipboard?.writeText(texte); setCopiee(true); setTimeout(() => setCopiee(false), 1500); }}>
          {copiee ? 'Copiée ✓' : 'Copier'}
        </button>
      </div>
      {etat === 'err' && <p className="md-err">{msg}</p>}
      <p className="pc-note">La mise au propre corrige les fautes et la dictée, sans rien ajouter à ta prière.</p>
    </div>
  );
}

/** Le texte de la prière à garder : la version au propre si elle correspond encore aux réponses. */
export const priereFinale = (brouillon: string, propre?: PrierePropre | null) => (propre && propre.pour === brouillon ? propre.texte : brouillon);
