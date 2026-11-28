'use client';
import { useEffect, useState } from 'react';

/**
 * MISE À JOUR AUTOMATIQUE : une page restée ouverte (onglet, appli sur l'écran d'accueil)
 * garde l'ancienne version tant qu'on ne la recharge pas. On compare avec la version en ligne :
 * au retour dans l'appli après une pause, rechargement silencieux ; sinon un petit bandeau.
 * Les brouillons (Méditer, carnet) sont gardés sur l'appareil : rien n'est perdu.
 */
const ICI = process.env.NEXT_PUBLIC_BUILD_ID || 'dev';

export default function MiseAJour() {
  const [nouvelle, setNouvelle] = useState(false);
  useEffect(() => {
    if (ICI === 'dev') return;
    let cache = 0, cachee = 0;
    const verifier = async (silencieux: boolean) => {
      if (Date.now() - cache < 60_000) return; cache = Date.now();
      try {
        const r = await fetch('/api/version', { cache: 'no-store' });
        const { v } = await r.json();
        if (!v || v === 'dev' || v === ICI) return;
        if (silencieux) location.reload(); else setNouvelle(true);
      } catch {}
    };
    const vis = () => {
      if (document.visibilityState === 'hidden') { cachee = Date.now(); return; }
      verifier(cachee > 0 && Date.now() - cachee > 30_000);
    };
    document.addEventListener('visibilitychange', vis);
    const t = setInterval(() => verifier(false), 15 * 60_000);
    const t0 = setTimeout(() => verifier(false), 5_000);
    return () => { document.removeEventListener('visibilitychange', vis); clearInterval(t); clearTimeout(t0); };
  }, []);
  if (!nouvelle) return null;
  return (
    <button className="maj-toast" onClick={() => location.reload()}>
      <span>Nouvelle version de Pain de Vie</span><b>Mettre à jour</b>
    </button>
  );
}
