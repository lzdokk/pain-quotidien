'use client';
import { useEffect, useRef } from 'react';
import { openAiSetup } from '@/lib/ai-key';

type Chap = { id: string; t: number; l: string };
/** Les vidéos : présenter l'app (à l'Église), bien démarrer, et utiliser l'app. */
export const TUTOS = {
  demarrer: {
    video: '/tuto/pain-de-vie-tuto.mp4', pdf: '/tuto/pain-de-vie-guide.pdf', affiche: '/tuto/affiche.jpg', pages: 4, duree: '1 min 20',
    chap: [
      { id: 'installer', t: 4, l: '1 · Installer (iPhone)' },
      { id: 'android', t: 26, l: 'Android et « danger »' },
      { id: 'compte', t: 37, l: '2 · Créer ton compte' },
      { id: 'cle', t: 48, l: '3 · Clé IA gratuite' }
    ] as Chap[]
  },
  utiliser: {
    video: '/tuto/pain-de-vie-utiliser.mp4', pdf: '/tuto/pain-de-vie-utiliser.pdf', affiche: '/tuto/affiche-utiliser.jpg', pages: 7, duree: '1 min 40',
    chap: [
      { id: 'u-accueil', t: 4, l: 'Accueil' },
      { id: 'u-pain', t: 12.5, l: 'Pain du jour' },
      { id: 'u-priere', t: 17, l: 'Prière' },
      { id: 'u-sagesse', t: 21.5, l: 'Sagesse' },
      { id: 'u-lire', t: 25.5, l: 'Lire et la bulle' },
      { id: 'u-plusieurs', t: 42.5, l: 'Plusieurs versets' },
      { id: 'u-mediter', t: 51, l: 'Méditer' },
      { id: 'u-message', t: 55.5, l: 'Message' },
      { id: 'u-assistant', t: 60.5, l: 'L’assistant' },
      { id: 'u-gardefous', t: 84, l: 'Nos garde-fous' },
      { id: 'u-profil', t: 92, l: 'Profil' }
    ] as Chap[]
  },
  presentation: {
    video: '/tuto/pain-de-vie-presentation.mp4', pdf: '/tuto/pain-de-vie-utiliser.pdf', affiche: '/tuto/affiche-presentation.jpg', pages: 7, duree: '1 min 35',
    chap: [
      { id: 'p-jour', t: 4, l: 'Chaque jour' },
      { id: 'p-bible', t: 23.5, l: 'Lire la Bible' },
      { id: 'p-assistant', t: 28.5, l: 'L’assistant' },
      { id: 'p-gardefous', t: 67, l: 'Nos garde-fous' },
      { id: 'p-installer', t: 85, l: 'Installer' }
    ] as Chap[]
  }
};
export const VIDEO = TUTOS.demarrer.video;
export const PDF = TUTOS.demarrer.pdf;

export default function TutoVideo({ quel = 'demarrer' }: { quel?: keyof typeof TUTOS }) {
  const T = TUTOS[quel];
  const v = useRef<HTMLVideoElement>(null);
  const aller = (t: number) => { const e = v.current; if (!e) return; e.currentTime = t; e.play().catch(() => {}); e.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  useEffect(() => {
    const h = location.hash.slice(1);
    const c = T.chap.find(x => x.id === h);
    if (c && v.current) { const e = v.current; const go = () => { e.currentTime = c.t; }; e.readyState >= 1 ? go() : e.addEventListener('loadedmetadata', go, { once: true }); }
  }, [T]);
  return (
    <div className="card pad tuto">
      <video ref={v} className="tuto-v" src={T.video} poster={T.affiche} controls playsInline preload="metadata"
             aria-label={quel === 'demarrer' ? 'Tuto vidéo : installer l’app, créer ton compte, activer l’assistant IA' : quel === 'presentation' ? 'Vidéo de présentation de Pain de Vie' : 'Tuto vidéo : utiliser Pain de Vie, fonction par fonction'} />
      <div className="tuto-chap" role="group" aria-label="Aller à un moment de la vidéo">
        {T.chap.map(c => <button key={c.id} className="chip" onClick={() => aller(c.t)}>{c.l}</button>)}
      </div>
      <div className="tuto-dl">
        <a className="btn primary" href={T.pdf} target="_blank" rel="noopener">Guide PDF ({T.pages} pages)</a>
        <a className="btn" href={T.video} download>Télécharger la vidéo</a>
      </div>
      <p className="aide-fine">Vidéo de {T.duree}, sans son : tout est écrit à l’écran. Le texte est aussi juste en dessous.</p>
    </div>
  );
}

/** Boutons d'action du tuto (côté client). */
export function TutoActions() {
  return (
    <div className="tuto-act">
      <button className="btn primary" onClick={openAiSetup}>Ajouter ma clé maintenant ›</button>
      <button className="btn" onClick={() => { try { window.dispatchEvent(new Event('pq-open-tour')); } catch {} }}>Revoir la visite de l’app</button>
    </div>
  );
}

/** Dans le profil : le tuto et la visite, toujours à portée. */
export function TutoLiens() {
  return (
    <div className="tuto-act" style={{ margin: '10px 0', justifyContent: 'flex-start' }}>
      <a className="btn sm" href="/aide">▶ Tutos vidéo et guides PDF</a>
      <button className="btn sm" onClick={() => { try { window.dispatchEvent(new Event('pq-open-tour')); } catch {} }}>Revoir la visite</button>
    </div>
  );
}
