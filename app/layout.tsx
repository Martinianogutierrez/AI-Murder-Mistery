import type { ReactNode } from 'react';

export const metadata = { title: 'AI Murder Mystery' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'sans-serif', maxWidth: 800, margin: '2rem auto', padding: '0 1rem' }}>{children}</body>
    </html>
  );
}
