'use client';
import Link from 'next/link';
import { sagesseDuJour, portionsDe } from '@/lib/sagesse';
import { useEffect, useState } from 'react';
import { useIsAdmin } from '@/lib/useUser';

/** Les tuiles de l'accueil : une seule couleur, du verre, un toucher. */
const I: Record<string, JSX.Element> = {
  pain: <path d="M12 3v2M5 12H3m18 0h-2M6 6 4.5 4.5M18 6l1.5-1.5M12 8a4 4 0 100 8 4 4 0 000-8zM4 20h16" />,
  priere: <path d="M12 3c-1.6 2.8-4.2 4.7-4.2 8a4.2 4.2 0 008.4 0c0-3.3-2.6-5.2-4.2-8z" />,
  sagesse: <path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0012 3z" />,
  lire: <path d="M12 6.5C10.5 5 8 4.5 4 5v13c4-.5 6.5 0 8 1.5 1.5-1.5 4-2 8-1.5V5c-4-.5-6.5 0-8 1.5zM12 6.5V19" />,
  recits: <path d="M6 4h9a3 3 0 013 3v10a3 3 0 01-3 3H6a2 2 0 01-2-2V6a2 2 0 012-2zM9 9h6M9 13h6M9 17h3" />,
  tuto: <path d="M12 21a9 9 0 100-18 9 9 0 000 18zM10 8.5v7l6-3.5-6-3.5z" />,
  cursus: <path d="M22 10 12 5 2 10l10 5 10-5zM6 12v5c0 1 2.7 2.5 6 2.5s6-1.5 6-2.5v-5" />
};

export default function HomeTiles({ theme }: { theme: string | null }) {
  const isAdmin = useIsAdmin(); // le Cursus n'est visible que du responsable
  // La sagesse du jour : un jour les Proverbes, le lendemain un Psaume.
  const [sg, setSg] = useState<string | null>(null);
  useEffect(() => {
    const d = new Date(Date.now() - 3 * 3600_000); // le jour bascule à 3 h, heure de Paris
    const iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(d);
    const s = sagesseDuJour(iso);
    if (s.type === 'proverbes') setSg(`Proverbes ${s.ch}`);
    else { const p = portionsDe(19)[s.i]; setSg(p ? `Psaume ${p.c}` : 'Un psaume'); }
  }, []);

  const tiles = [
    { href: '/pain', c: 'c-sand wide', ic: I.pain, t: 'Pain du jour', s: theme ?? 'La méditation du matin' },
    { href: '/priere', c: 'c-teal', ic: I.priere, t: 'Prière', s: 'Adorer, confesser, louer, demander, écouter' },
    { href: '/sagesse', c: 'c-sage', ic: I.sagesse, t: 'Sagesse', s: sg ?? 'La sagesse du jour' },
    { href: '/lire', c: 'c-slate wide', ic: I.lire, t: 'Lire', s: 'Bible et Bible d’étude' },
    { href: '/aide', c: 'c-lav wide slim', ic: I.tuto, t: 'Tutos', s: 'Vidéos et guides PDF pour bien utiliser l’app' },
    ...(isAdmin ? [{ href: '/cursus', c: 'c-lav wide slim', ic: I.cursus, t: 'Cursus', s: 'Réservé au responsable' }] : [])
  ];

  return (
    <nav className="tiles" aria-label="Menu">
      {tiles.map(x => (
        <Link key={x.href} href={x.href} prefetch className={`tile ${x.c}`}>
          <span className="tile-ic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{x.ic}</svg>
          </span>
          <span className="tile-txt">
            <span className="tile-t">{x.t}</span>
            <span className="tile-s">{x.s}</span>
          </span>
          <span className="tile-go" aria-hidden="true">›</span>
        </Link>
      ))}
    </nav>
  );
}
