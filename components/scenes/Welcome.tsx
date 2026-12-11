'use client';
import Link from 'next/link';
import { MotionConfig, motion } from 'motion/react';
import { useState } from 'react';
import { useNewGame } from '../game/useGame';
import Ambience from '../shared/Ambience';
import { Scene } from '../shared/Art';
import Dialog from '../shared/Dialog';

const lampOn = (delay: number) => ({
  initial: { opacity: 0 },
  animate: { opacity: [0, 0.35, 0.15, 0.7, 1] },
  transition: { delay, duration: 2.4, times: [0, 0.2, 0.3, 0.6, 1] },
});

export default function Welcome({ title, savedId }: { title: string; savedId?: string }) {
  const { start, starting, error } = useNewGame();
  const [confirming, setConfirming] = useState(false);

  return (
    <MotionConfig reducedMotion="user">
      <main className="screen centred">
        <motion.div className="fill" {...lampOn(0.2)}><Scene name="title" /></motion.div>
        <Ambience />
        <motion.h1 className="game-title" {...lampOn(1)}>{title}</motion.h1>
        <motion.div className="menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.4, duration: 1.2 }}>
          {savedId && <Link className="button" href={`/game/${savedId}`}>Continue</Link>}
          <button className="button" disabled={starting} onClick={() => (savedId ? setConfirming(true) : start())}>
            {starting ? 'Opening the case…' : 'New Game'}
          </button>
          <p role="alert">{error}</p>
        </motion.div>
        {confirming && (
          <Dialog label="Start a new game" className="confirm" onClose={() => setConfirming(false)}>
            <h2>Begin again?</h2>
            <p>Your unfinished case will be closed for good.</p>
            <div className="row">
              <button className="button" disabled={starting} onClick={() => setConfirming(false)}>Keep it</button>
              <button className="button danger" disabled={starting} onClick={() => { setConfirming(false); start(); }}>New Game</button>
            </div>
          </Dialog>
        )}
      </main>
    </MotionConfig>
  );
}
