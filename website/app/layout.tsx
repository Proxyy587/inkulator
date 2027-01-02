import '@fontsource-variable/geist/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Feedback } from '@/components/feedback';
import { Foot, Top } from '@/components/frame';

const site = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'Inkulator: write maths by hand, get the answer', template: '%s · Inkulator' },
  description: 'Handwritten maths inside Excalidraw and tldraw. It reads your writing, solves it, draws graphs and answers in your own hand, all on your own device.',
  openGraph: { type: 'website', siteName: 'Inkulator', images: [{ url: '/share.png', width: 1200, height: 630, alt: 'Inkulator: handwritten maths that solves itself' }] },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#0f0f0f' }] };

const early = `try{document.documentElement.dataset.theme=localStorage.getItem('inkulator-theme')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')}catch{}`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: early }} /></head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-background focus:p-3">Skip to the page</a>
        <Top />
        {children}
        <Foot />
        <Feedback />
      </body>
    </html>
  );
}
