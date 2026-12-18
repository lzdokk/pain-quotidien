'use client';
import { useEffect, useRef } from 'react';
import { openAiSetup } from '@/lib/ai-key';

/** Chapitres de la vidéo (secondes), pour sauter directement à une étape. */
const CHAP = [
  { id: 'installer', t: 4, l: '1 · Installer (iPhone)' },
  { id: 'android', t: 26, l: 'Android et « danger »' },
  { id: 'compte', t: 37, l: '2 · Créer ton compte' },
  { id: 'cle', t: 48, l: '3 · Clé IA gratuite' }
];
export const VIDEO = '/tuto/pain-de-vie-tuto.mp4';
export const PDF = '/tuto/pain-de-vie-guide.pdf';

export default function TutoVideo() {
  const v = useRef<HTMLVideoElement>(null);
  const aller = (t: number) => { const e = v.current; if (!e) return; e.currentTime = t; e.play().catch(() => {}); e.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  useEffect(() => {
    const h = location.hash.slice(1);
    const c = CHAP.find(x => x.id === h);
    if (c && v.current) { const e = v.current; const go = () => { e.currentTime = c.t; }; e.readyState >= 1 ? go() : e.addEventListener('loadedmetadata', go, { once: true }); }
  }, []);
  return (
    <div className="card pad tuto">
      <video ref={v} className="tuto-v" src={VIDEO} poster="/tuto/affiche.jpg" controls playsInline preload="metadata"
             aria-label="Tuto vidéo : installer l’app, créer ton compte, activer l’assistant IA" />
      <div className="tuto-chap" role="group" aria-label="Aller à une étape de la vidéo">
        {CHAP.map(c => <button key={c.id} className="chip" onClick={() => aller(c.t)}>{c.l}</button>)}
      </div>
      <div className="tuto-dl">
        <a className="btn primary" href={PDF} target="_blank" rel="noopener">⬇︎ Guide PDF (4 pages)</a>
        <a className="btn" href={VIDEO} download>Télécharger la vidéo</a>
      </div>
      <p className="aide-fine">La vidéo n’a pas de son : tout est écrit à l’écran. Le texte complet est aussi juste en dessous.</p>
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
      <a className="btn sm" href="/aide">▶ Tuto vidéo et guide PDF</a>
      <button className="btn sm" onClick={() => { try { window.dispatchEvent(new Event('pq-open-tour')); } catch {} }}>Revoir la visite</button>
    </div>
  );
}
