import type { Metadata, Viewport } from 'next';
import './theme.css';
import './globals.css';
import './etude.css';
import './apple.css';
import './custom.css';
import Reveal from '@/components/Reveal';
import NativeInit from '@/components/NativeInit';
import OneSignalInit from '@/components/OneSignalInit';
import RouteMemory from '@/components/RouteMemory';
import Bienvenue from '@/components/Bienvenue';
import Assistant from '@/components/Assistant';
import MicPartout from '@/components/MicPartout';
import AiKeySheet from '@/components/AiKeySheet';
import Nav from '@/components/Nav';
import { SITE_URL } from '@/lib/site';
import { THEME_BOOT } from '@/lib/theme';
import ThemeSheet from '@/components/ThemeSheet';
import MiseAJour from '@/components/MiseAJour';
import MediterVersetHost from '@/components/MediterVerset';

const SITE = SITE_URL;
const INSTA = process.env.NEXT_PUBLIC_INSTAGRAM ?? 'lepainquotidien';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Pain de Vie', template: '%s · Pain de Vie' },
  description: "La Parole chaque matin, une veillée chaque soir, un carnet de lecture biblique et un cursus théologique complet.",
  applicationName: 'Pain de Vie',
  openGraph: {
    type: 'website', locale: 'fr_FR', siteName: 'Pain de Vie',
    title: 'Pain de Vie', url: SITE
  },
  twitter: { card: 'summary_large_image' },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }, { url: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }]
  },
  appleWebApp: { capable: true, title: 'Pain de Vie', statusBarStyle: 'default' },
  other: { 'instagram:creator': `@${INSTA}` }
};

export const viewport: Viewport = {
  viewportFit: 'cover', // les encoches / barre home (safe-area-inset) dans l'app native
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBFBFC' },
    { media: '(prefers-color-scheme: dark)',  color: '#0E141A' }
  ]
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" data-mode="matin" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: `
          (function(){try{var m=localStorage.getItem('pq-mode');
          if(!m){var h=new Date().getHours();m=(h>=20||h<5)?'soir':'matin'}
          document.documentElement.dataset.mode=m}catch(e){}})();
        ` }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
        {/* Android : la proposition d'installation arrive tôt, on la garde pour l'écran d'accueil. */}
        <script dangerouslySetInnerHTML={{ __html: `window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__pqBip=e;});` }} />
        <Nav />
        {children}
        <RouteMemory />
        <Bienvenue />
        <Assistant />
        <MicPartout />
        <MediterVersetHost />
        <AiKeySheet />
        <ThemeSheet />
        <NativeInit />
        <OneSignalInit />
        <Reveal />
        <MiseAJour />
      </body>
    </html>
  );
}
