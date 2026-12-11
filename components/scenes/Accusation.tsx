'use client';
import { motion } from 'motion/react';
import { useState } from 'react';
import { SUSPECTS } from '../../config/scene.config';
import type { GameData, GameState } from '../game/useGame';
import Ambience from '../shared/Ambience';
import { SuspectArt } from '../shared/Art';
import Dialog from '../shared/Dialog';

export default function Accusation({ state, game }: { state: GameState; game: GameData }) {
  const [lit, setLit] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { solution, accusedId } = game;
  const people = game.publicView.characters.filter((c) => SUSPECTS[c.id]);
  const name = people.find((c) => c.id === chosen)?.name;

  async function confirm() {
    setBusy(true);
    await state.accuse(chosen!);
    setBusy(false);
    setChosen(null);
  }

  return (
    <div className="fill accusation">
      <Ambience />
      <header>
        {solution ? (
          <motion.h1
            role="status"
            className={`verdict ${solution.correct ? 'correct' : 'wrong'}`}
            initial={{ opacity: 0, scale: 2.2, letterSpacing: '0.4em' }}
            animate={{ opacity: 1, scale: 1, letterSpacing: '0.04em' }}
            transition={{ delay: 0.5, duration: 1.3, ease: [0.16, 1, 0.3, 1] }}
          >
            {solution.correct ? 'La verdad sale a la luz' : 'Has acusado a un inocente'}
          </motion.h1>
        ) : (
          <h1>¿Quién es culpable?</h1>
        )}
      </header>

      <div className="lineup">
        {people.map((c) => {
          const focus = accusedId ?? lit;
          const on = focus === c.id;
          return (
            <motion.button
              key={c.id}
              className={`accused ${on ? 'lit' : ''}`}
              aria-label={`Acusar a ${c.name}`}
              disabled={!!solution}
              animate={{ opacity: !focus || on ? 1 : accusedId ? 0.12 : 0.35, scale: accusedId === c.id ? 1.12 : 1 }}
              transition={{ duration: accusedId ? 1 : 0.4 }}
              onPointerEnter={() => setLit(c.id)}
              onPointerLeave={() => setLit(null)}
              onFocus={() => setLit(c.id)}
              onBlur={() => setLit(null)}
              onClick={() => setChosen(c.id)}
            >
              <span className="idle breathe"><SuspectArt id={c.id} kind="neutral" /></span>
              <span className="name-label">{c.name}</span>
            </motion.button>
          );
        })}
      </div>

      <footer>
        <p role="alert">{state.error}</p>
        {solution ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8, duration: 0.8 }}>
            <button className="button" autoFocus onClick={() => state.go('resolution')}>Ver el desenlace</button>
          </motion.div>
        ) : (
          <button className="button" onClick={() => state.go('room')}>Volver a la sala</button>
        )}
      </footer>

      {chosen && !solution && (
        <Dialog label={`Acusar a ${name}`} className="confirm" onClose={() => !busy && setChosen(null)}>
          <h2>¿Acusar a {name}?</h2>
          <p>Solo puedes acusar una vez. Esto cierra el caso.</p>
          <div className="row">
            <button className="button" disabled={busy} onClick={() => setChosen(null)}>Todavía no</button>
            <button className="button danger" disabled={busy} onClick={confirm}>Acusar</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
