import type { Metadata } from 'next';
import { Bricolage_Grotesque, Geist, Geist_Mono } from 'next/font/google';
import { PreferencesProvider } from '@/components/providers/preferences-provider';
import './globals.css';

const bricolageDisplay = Bricolage_Grotesque({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
});

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

function resolveMetadataBase(): URL {
  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
  ];

  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (!trimmed) {
      continue;
    }

    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;

    try {
      return new URL(withProtocol);
    } catch {
      // Try next candidate when env var is malformed
    }
  }

  return new URL('http://localhost:3000');
}

const SITE_TITLE = 'Koma — Biblioteca Unificada de Filmes, Séries e Anime';
const SITE_DESCRIPTION =
  'Acompanha filmes, séries e anime numa única biblioteca rápida, minimalista e partilhável.';

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    siteName: 'Koma',
    locale: 'pt_PT',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('koma-theme');var t=(s==='light'||s==='dark')?s:'dark';var d=document.documentElement;d.dataset.theme=t;if(t==='dark'){d.classList.add('dark');}else{d.classList.remove('dark');}var l=localStorage.getItem('koma-locale');if(l==='en'||l==='pt'){d.lang=l;}}catch(e){document.documentElement.dataset.theme='dark';document.documentElement.classList.add('dark');}})();`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="pt"
      suppressHydrationWarning
      className={`${bricolageDisplay.variable} ${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: THEME_INIT_SCRIPT,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-canvas font-sans text-ink selection:bg-accent/25 selection:text-ink">
        <PreferencesProvider>{children}</PreferencesProvider>
      </body>
    </html>
  );
}
