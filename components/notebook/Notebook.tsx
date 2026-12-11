'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { GameData, GameState } from '../game/useGame';
import Dialog from '../shared/Dialog';

export const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export default function Notebook({ state, game }: { state: GameState; game: GameData }) {
  const { newClues, clearNewClues } = state;
  const [open, setOpen] = useState(false);
  const [slip, setSlip] = useState('');
  const latest = newClues.at(-1);

  // A torn slip shows the newest entry being written, then goes.
  useEffect(() => {
    if (!latest) return;
    setSlip(sentence(latest.text));
    const timer = setTimeout(() => setSlip(''), 8000);
    return () => clearTimeout(timer);
  }, [latest]);

  const nameOf = (id: string) => game.publicView.characters.find((c) => c.id === id)?.name;

  return (
    <>
      <AnimatePresence>
        {slip && !open && (
          <motion.p className="slip" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <span className="ink">{slip}</span>
          </motion.p>
        )}
      </AnimatePresence>
      <button
        className={`notebook ${newClues.length ? 'new' : ''}`}
        aria-label={`Notebook, ${game.clues.length} entries${newClues.length ? `, ${newClues.length} new` : ''}`}
        onClick={() => { setSlip(''); setOpen(true); }}
      >
        <span>Notebook</span>
      </button>
      {open && (
        <Dialog label="Notebook" className="pages" onClose={() => { setOpen(false); clearNewClues(); }}>
          <div className="scroll" tabIndex={0}>
            <h2>What I have learned</h2>
            {game.clues.length === 0 && <p>Nothing yet. Someone will let something slip.</p>}
            <ol>
              {game.clues.map((c) => (
                <li key={c.factId} className={newClues.some((n) => n.factId === c.factId) ? 'ink' : ''}>
                  {sentence(c.text)} <small>from {nameOf(c.characterId)}</small>
                </li>
              ))}
            </ol>
          </div>
          <button className="button" onClick={() => { setOpen(false); clearNewClues(); }}>Close</button>
        </Dialog>
      )}
    </>
  );
}
