'use client';
import { motion } from 'motion/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { GameData, GameState } from '../game/useGame';
import { SuspectArt } from '../shared/Art';

export default function Questioning({ id, state, game }: { id: string; state: GameState; game: GameData }) {
  const { pending, error, selectSuspect } = state;
  const suspect = game.publicView.characters.find((c) => c.id === id)!;
  const [text, setText] = useState('');
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const mine = pending?.characterId === id ? pending : null;
  const messages = game.messages.filter((m) => m.characterId === id);
  const left = game.maxQuestions - game.questionsUsed;
  const blocked = !!pending || left <= 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // An open dialog (the notebook) takes Esc first.
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) selectSuspect(null);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [selectSuspect]);

  useEffect(() => { input.current?.focus({ preventScroll: true }); }, [blocked]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages.length, mine?.reply, mine?.question, error]);

  async function send(e: FormEvent) {
    e.preventDefault();
    const question = text.trim();
    if (!question || blocked) return;
    setText('');
    if (!(await state.ask(id, question))) setText((now) => now || question);
  }

  return (
    <>
      <motion.div
        className="portrait"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1, transition: { delay: 0.5, duration: 0.8 } }}
        exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.45 } }}
      >
        <span className="idle breathe"><SuspectArt id={id} kind="neutral" /></span>
      </motion.div>

      <motion.section
        className="chat"
        aria-label={`Interrogatorio de ${suspect.name}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: 0.8, duration: 0.6 } }}
        exit={{ opacity: 0, transition: { duration: 0.3 } }}
      >
        <header>
          <div>
            <h1>{suspect.name}</h1>
            <p>{suspect.role}</p>
          </div>
          <button className="button" onClick={() => selectSuspect(null)}>Volver a la sala</button>
        </header>

        <div className="log scroll" ref={log} tabIndex={0} role="log" aria-label="Conversación" aria-busy={!!mine}>
          <div className="log-inner">
            {messages.map((m, i) => <p key={i} className={m.role === 'user' ? 'you' : 'them'}>{m.content}</p>)}
            {mine && <p className="you">{mine.question}</p>}
            {mine && (mine.reply
              ? <p className="them">{mine.reply}</p>
              : <p className="thinking" aria-label={`${suspect.name} está pensando`}><i /><i /><i /></p>)}
            {error && <p className="error" role="alert">{error}</p>}
          </div>
        </div>

        <form onSubmit={send}>
          <input
            ref={input}
            aria-label={`Tu pregunta para ${suspect.name}`}
            placeholder={left <= 0 ? 'No te quedan preguntas. Es hora de acusar.' : pending && !mine ? 'Otro sospechoso aún está respondiendo…' : 'Haz una pregunta…'}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            readOnly={!!pending}
            disabled={left <= 0}
          />
          <button className="button" disabled={blocked || !text.trim()}>Preguntar</button>
        </form>
        <p className="questions-left">Preguntas restantes: {left} de {game.maxQuestions}</p>
      </motion.section>
    </>
  );
}
