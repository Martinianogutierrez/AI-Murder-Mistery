'use client';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type { PublicView } from '../../src/schemas';

export type Clue = { factId: string; text: string; characterId: string };
export type Solution = { correct: boolean; killerName: string; motive: string; explanation: string };
export type GameData = {
  publicView: PublicView;
  status: 'in_progress' | 'won' | 'lost';
  questionsUsed: number;
  maxQuestions: number;
  messages: { characterId: string; role: 'user' | 'assistant'; content: string }[];
  clues: Clue[];
  caseFileSeen: boolean;
  accusedId: string | null;
  solution: Solution | null;
};
export type Screen = 'caseFile' | 'room' | 'accusation' | 'resolution';
// A question whose answer is still arriving.
export type Pending = { characterId: string; question: string; reply: string };
export type GameState = ReturnType<typeof useGame>;

type ChatEvent = {
  delta?: string;
  done?: true;
  reply?: string;
  questionsUsed?: number;
  clues?: Clue[];
  error?: string;
};

const postJson = (url: string, body: object = {}) =>
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

async function errorOf(res: Response | null) {
  return (await res?.json().catch(() => null))?.error ?? 'Algo salió mal. Inténtalo de nuevo.';
}

async function* readEvents(res: Response): AsyncGenerator<ChatEvent> {
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += value;
    const lines = buffer.split('\n');
    buffer = lines.pop()!;
    for (const line of lines) yield JSON.parse(line);
  }
}

// All client game state. Everything that must survive a reload lives in the database.
export function useGame(id: string) {
  const [game, setGame] = useState<GameData>();
  const [screen, setScreen] = useState<Screen>('room');
  const [suspectId, setSuspectId] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [newClues, setNewClues] = useState<Clue[]>([]);
  const [error, setError] = useState('');
  const url = `/api/games/${id}`;

  useEffect(() => {
    let current = true;
    (async () => {
      const res = await fetch(url).catch(() => null);
      if (!current) return;
      if (!res?.ok) return setError('No se pudo abrir este caso.');
      const data: GameData = await res.json();
      if (!current) return;
      setScreen(data.status !== 'in_progress' ? 'resolution' : data.caseFileSeen ? 'room' : 'caseFile');
      setGame(data);
    })();
    return () => { current = false; };
  }, [url]);

  const go = useCallback((next: Screen) => {
    setError('');
    setSuspectId(null);
    setScreen(next);
  }, []);

  const selectSuspect = useCallback((characterId: string | null) => {
    setError('');
    setSuspectId(characterId);
  }, []);

  const markSeen = useCallback(() => {
    setGame((g) => g && { ...g, caseFileSeen: true });
    postJson(`${url}/seen`).catch(() => null);
  }, [url]);

  // Returns false when the question was not answered, so the caller can keep the draft.
  async function ask(characterId: string, question: string): Promise<boolean> {
    if (!game || pending) return false;
    setError('');
    setPending({ characterId, question, reply: '' });
    let answered = false;
    try {
      const res = await postJson(`${url}/chat`, { characterId, message: question });
      if (!res.ok) throw new Error(await errorOf(res));
      for await (const event of readEvents(res)) {
        if (event.error) throw new Error(event.error);
        if (event.delta) setPending((p) => p && { ...p, reply: p.reply + event.delta });
        if (event.done) {
          answered = true;
          const known = new Set(game.clues.map((c) => c.factId));
          const fresh = event.clues!.filter((c) => !known.has(c.factId));
          if (fresh.length) setNewClues((old) => [...old, ...fresh]);
          setGame((g) => g && {
            ...g,
            questionsUsed: event.questionsUsed!,
            clues: event.clues!,
            messages: [
              ...g.messages,
              { characterId, role: 'user', content: question },
              { characterId, role: 'assistant', content: event.reply! },
            ],
          });
        }
      }
      if (!answered) throw new Error('Se cortó la comunicación. Inténtalo de nuevo.');
    } catch (e) {
      setError(e instanceof TypeError ? 'Sin conexión. Inténtalo de nuevo.' : (e as Error).message);
    }
    setPending(null);
    return answered;
  }

  async function accuse(characterId: string): Promise<boolean> {
    setError('');
    const res = await postJson(`${url}/accuse`, { characterId }).catch(() => null);
    if (!res?.ok) {
      setError(await errorOf(res));
      return false;
    }
    const solution: Solution = await res.json();
    setGame((g) => g && { ...g, solution, accusedId: characterId, status: solution.correct ? 'won' : 'lost' });
    return true;
  }

  const clearNewClues = useCallback(() => setNewClues([]), []);

  return { game, screen, go, suspectId, selectSuspect, pending, newClues, clearNewClues, error, markSeen, ask, accuse };
}

export function useNewGame() {
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  async function start() {
    setStarting(true);
    setError('');
    const res = await postJson('/api/games').catch(() => null);
    if (res?.ok) return router.push('/game/' + (await res.json()).id);
    setError('No se pudo abrir el caso. Inténtalo de nuevo.');
    setStarting(false);
  }
  return { start, starting, error };
}
