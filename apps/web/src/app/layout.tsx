import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Manrope } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });
const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-cormorant',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'BLINDAR OS', template: '%s · Blindar Vidros' },
  description: 'Orçamentos e acompanhamento de projetos da Blindar Vidros.',
  icons: { icon: '/brand/blindar-logo.png' },
  // Sistema privado: não deve aparecer em buscadores
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#171a1d',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${manrope.variable} ${cormorant.variable}`}>
      <body className="min-h-dvh bg-mineral font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
