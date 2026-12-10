'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { PublicView } from '../../../src/schemas';

type Game = {
  publicView: PublicView;
  status: 'in_progress' | 'won' | 'lost';
  questionsUsed: number;
  maxQuestions: number;
  messages: { characterId: string; role: 'user' | 'assistant'; content: string }[];
  solution: { correct: boolean; killerName: string; motive: string; explanation: string } | null;
};

export default function GamePage() {
  const { id } = useParams<{ id: string }>();
  const [game, setGame] = useState<Game>();
  const [suspectId, setSuspectId] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await fetch(`/api/games/${id}`).catch(() => null);
    if (!res?.ok) return setError('Could not load this game.');
    setGame(await res.json());
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function post(action: 'chat' | 'accuse', body: object) {
    setBusy(true);
    setError('');
    const res = await fetch(`/api/games/${id}/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => null);
    if (res?.ok) {
      setText('');
      await load();
    } else {
      setError((await res?.json().catch(() => null))?.error ?? 'Something went wrong.');
    }
    setBusy(false);
  }

  if (!game) return <main><p role="alert">{error || 'Loading...'}</p><Link href="/">Home</Link></main>;

  const { publicView: view, solution } = game;
  const suspect = view.characters.find((c) => c.id === suspectId);
  const over = game.status !== 'in_progress';
  const noQuestions = game.questionsUsed >= game.maxQuestions;

  function send(e: FormEvent) {
    e.preventDefault();
    post('chat', { characterId: suspectId, message: text });
  }

  return (
    <main>
      <h1>{view.title}</h1>
      <p>{view.context}</p>
      <p>
        Victim: {view.victim.name} ({view.victim.description}). Died {view.dateOfDeath} at {view.timeOfDeath},{' '}
        {view.setting}. Cause: {view.method}.
      </p>
      {view.evidence.length > 0 && (
        <section>
          <h2>Case file</h2>
          <ul>{view.evidence.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
      )}
      <p>Questions: {game.questionsUsed}/{game.maxQuestions}</p>

      {solution && (
        <section>
          <h2>{solution.correct ? 'You solved it!' : 'Wrong suspect.'}</h2>
          <p>The killer is {solution.killerName}.</p>
          <p>Motive: {solution.motive}</p>
          <p>{solution.explanation}</p>
          <Link href="/">Play again</Link>
        </section>
      )}

      <h2>Suspects</h2>
      {view.characters.map((c) => (
        <button key={c.id} onClick={() => setSuspectId(c.id)} aria-pressed={c.id === suspectId} disabled={busy}>
          {c.name} — {c.role}
        </button>
      ))}

      {suspect && (
        <section>
          <h2>{suspect.name}</h2>
          <p>{suspect.bio}</p>
          {game.messages.filter((m) => m.characterId === suspectId).map((m, i) => (
            <p key={i}><b>{m.role === 'user' ? 'You' : suspect.name}:</b> {m.content}</p>
          ))}
          <form onSubmit={send}>
            <input
              aria-label="Your question"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={500}
              required
              disabled={over || busy || noQuestions}
            />
            <button disabled={over || busy || noQuestions}>Ask</button>
          </form>
          <button
            disabled={over || busy}
            onClick={() => confirm(`Accuse ${suspect.name}? This ends the game.`) && post('accuse', { characterId: suspectId })}
          >
            Accuse {suspect.name}
          </button>
        </section>
      )}
      <p role="status">{busy && 'Waiting...'}</p>
      <p role="alert">{error}</p>
    </main>
  );
}
