import type { ReactNode } from 'react';
import { Goudy_Bookletter_1911, La_Belle_Aurore, Libre_Caslon_Text, Special_Elite } from 'next/font/google';
import './globals.css';

const heading = Goudy_Bookletter_1911({ weight: '400', subsets: ['latin'], variable: '--font-heading' });
const body = Libre_Caslon_Text({ weight: ['400', '700'], style: ['normal', 'italic'], subsets: ['latin'], variable: '--font-body' });
const hand = La_Belle_Aurore({ weight: '400', subsets: ['latin'], variable: '--font-hand' });
const typed = Special_Elite({ weight: '400', subsets: ['latin'], variable: '--font-typed' });

export const metadata = { title: 'The Last Sitting' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={[heading, body, hand, typed].map((f) => f.variable).join(' ')}>
      <body>{children}</body>
    </html>
  );
}
