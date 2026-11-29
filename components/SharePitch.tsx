'use client';
import { useState } from 'react';

/**
 * Bloc « Partager l'application » : un petit mot prêt à envoyer qui explique
 * ce que l'app apporte, tout en rappelant que c'est l'Esprit qui éclaire la
 * Parole et que rien ne remplace la Bible papier : l'app est une aide au quotidien.
 * Bouton de partage natif (WhatsApp, SMS, mail…) et copie du texte.
 */
export default function SharePitch({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  const speech =
`Je voulais te partager une application qui me tient à cœur : « Pain de Vie », pour rester dans la Parole chaque jour.

Soyons clairs : rien ne remplacera la Bible papier, ni le temps passé seul avec Dieu. C'est l'Esprit de Dieu qui éclaire et fait vivre l'Écriture. Mais cette application peut être une vraie aide au quotidien :
📖 un pain de vie chaque matin : un verset, une méditation et une prière
🙏 une prière guidée, pas à pas
📚 une Bible d'étude : des fiches par thème, le sens des mots hébreux et grecs, plusieurs traductions à comparer
✍️ un carnet pour noter ses méditations
💡 et parfois, des réponses aux questions qu'on se pose

C'est gratuit et sans publicité, sur iPhone comme sur Android (Safari ou Chrome). Pour l'installer, ouvre ce lien et suis les étapes :
${url}

Dis-moi ce que tu en penses ! Que Dieu te bénisse 🙏`;

  const share = async () => {
    const nav: any = typeof navigator !== 'undefined' ? navigator : null;
    if (nav?.share) {
      try { await nav.share({ title: 'Pain de Vie', text: speech }); return; } catch { /* repli copie */ }
    }
    try { await nav?.clipboard?.writeText(speech); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  };

  const copy = async () => {
    try {
      await navigator?.clipboard?.writeText(speech);
      setCopied(true); setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <div className="card pad sharepitch">
      <span className="kicker">Partager l'application</span>
      <h3 style={{ marginTop: 8, marginBottom: 12 }}>Un mot prêt à envoyer</h3>
      <div className="sharepitch-text">
        {speech.split('\n\n').map((p, i) => <p key={i} style={{ whiteSpace: 'pre-line' }}>{p}</p>)}
      </div>
      <div className="share-grid" style={{ marginTop: 18 }}>
        <button className="btn primary" onClick={share}>Partager ›</button>
        <button className="btn" onClick={copy}>{copied ? 'Texte copié ✓' : 'Copier le texte'}</button>
      </div>
    </div>
  );
}
