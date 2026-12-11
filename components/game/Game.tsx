'use client';
import Link from 'next/link';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import Notebook from '../notebook/Notebook';
import Accusation from '../scenes/Accusation';
import CaseFile from '../scenes/CaseFile';
import Resolution from '../scenes/Resolution';
import Room from '../scenes/Room';
import { useGame } from './useGame';

export default function Game({ id }: { id: string }) {
  const state = useGame(id);
  const { game, screen, error } = state;

  if (!game) {
    return (
      <main className="screen centred">
        <p role={error ? 'alert' : 'status'}>{error || 'Encendiendo las lámparas…'}</p>
        {error && <Link className="button" href="/">Volver al inicio</Link>}
      </main>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        <motion.main
          key={screen}
          className="screen"
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.7, ease: 'easeInOut' }}
        >
          {screen === 'caseFile' && <CaseFile state={state} game={game} />}
          {screen === 'room' && <Room state={state} game={game} />}
          {screen === 'accusation' && <Accusation state={state} game={game} />}
          {screen === 'resolution' && <Resolution game={game} />}
        </motion.main>
      </AnimatePresence>
      {screen === 'room' && <Notebook state={state} game={game} />}
    </MotionConfig>
  );
}
