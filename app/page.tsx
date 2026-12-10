'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function Home() {
  const router = useRouter();
  const [error, setError] = useState('');

  async function newGame() {
    const res = await fetch('/api/games', { method: 'POST' }).catch(() => null);
    if (!res?.ok) return setError('Could not start the game.');
    router.push('/game/' + (await res.json()).id);
  }

  return (
    <main>
      <h1>AI Murder Mystery</h1>
      <button onClick={newGame}>New game</button>
      <p role="alert">{error}</p>
    </main>
  );
}
