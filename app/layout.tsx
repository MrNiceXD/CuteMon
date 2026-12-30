import type { Metadata } from 'next';
import { Bricolage_Grotesque, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'PokéRealm Isométrico',
  description:
    'MMORPG 2D isométrico de Pokémon com mecânicas oficiais da Game Freak, combate automático, IVs aleatórios, Piedade (False Swipe), captura configurável e Box do PC.',
  openGraph: {
    title: 'PokéRealm Isométrico',
    description:
      'MMORPG 2D isométrico de Pokémon com mecânicas oficiais da Game Freak, combate automático, IVs aleatórios, Piedade (False Swipe), captura configurável e Box do PC.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PokéRealm Isométrico',
    description:
      'MMORPG 2D isométrico de Pokémon com mecânicas oficiais da Game Freak, combate automático, IVs aleatórios, Piedade (False Swipe), captura configurável e Box do PC.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${bricolage.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-[#1b2820] text-[#f6f1e3] font-sans antialiased overflow-hidden select-none" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
