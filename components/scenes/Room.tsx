'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { FLAVOUR, SUSPECTS, ZOOM } from '../../config/scene.config';
import type { GameData, GameState } from '../game/useGame';
import Ambience from '../shared/Ambience';
import { Scene, SuspectArt } from '../shared/Art';
import Questioning from './Questioning';

const CAMERA = { duration: 1.1, ease: [0.65, 0, 0.25, 1] as const };

export default function Room({ state, game }: { state: GameState; game: GameData }) {
  const { suspectId, selectSuspect } = state;
  const [lit, setLit] = useState<string | null>(null);
  const [flavour, setFlavour] = useState('');
  const stage = useRef<HTMLDivElement>(null);
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});
  const lastId = useRef<string | null>(null);

  // Coming back from a suspect puts the keyboard back on them.
  useEffect(() => {
    if (suspectId) lastId.current = suspectId;
    else if (lastId.current) buttons.current[lastId.current]?.focus();
  }, [suspectId]);

  function parallax(e: PointerEvent) {
    stage.current?.style.setProperty('--px', String(e.clientX / innerWidth - 0.5));
    stage.current?.style.setProperty('--py', String(e.clientY / innerHeight - 0.5));
  }

  const place = suspectId ? SUSPECTS[suspectId] : null;
  const spot = lit && !suspectId ? SUSPECTS[lit] : null;
  // Left to right, so Tab crosses the room.
  const people = game.publicView.characters.filter((c) => SUSPECTS[c.id]).sort((a, b) => SUSPECTS[a.id].x - SUSPECTS[b.id].x);

  return (
    <div className="fill" onPointerMove={parallax}>
      <div className="fill dimmed"><Scene name="room" blurred /></div>
      <div className="stage" ref={stage}>
        <motion.div
          className="camera"
          inert={!!suspectId}
          initial={false}
          animate={place
            ? { scale: ZOOM.scale, x: `${ZOOM.to.x - place.head.x * ZOOM.scale}%`, y: `${ZOOM.to.y - place.head.y * ZOOM.scale}%` }
            : { scale: 1, x: '0%', y: '0%' }}
          transition={CAMERA}
        >
          <Scene name="room" />
          <div className="window-light" aria-hidden />
          {FLAVOUR.map((f) => (
            <button
              key={f.name}
              className="flavour"
              aria-label={f.name}
              style={{ left: `${f.x}%`, top: `${f.y}%` }}
              onClick={() => setFlavour(f.line)}
            />
          ))}
          <div className="dim" style={{ opacity: spot ? 1 : 0 }} aria-hidden />
          {spot && (
            <div
              className="beam"
              aria-hidden
              style={{ left: `${spot.x}%`, bottom: `${spot.bottom - 3}%`, width: `${spot.height * spot.aspect * 0.5625 * 1.25}%` }}
            />
          )}
          {people.map((c) => {
            const p = SUSPECTS[c.id];
            return (
              <button
                key={c.id}
                ref={(el) => { buttons.current[c.id] = el; }}
                className={`suspect ${lit === c.id ? 'lit' : ''}`}
                aria-label={`Interrogar a ${c.name}, ${c.role}`}
                style={{
                  left: `${p.x}%`, bottom: `${p.bottom}%`, height: `${p.height}%`, aspectRatio: p.aspect,
                  zIndex: lit === c.id && !suspectId ? 60 : 10 + p.depth, '--depth': p.depth,
                  opacity: suspectId && suspectId !== c.id ? 0 : 1,
                } as CSSProperties}
                onPointerEnter={() => setLit(c.id)}
                onPointerLeave={() => setLit(null)}
                onFocus={() => setLit(c.id)}
                onBlur={() => setLit(null)}
                onClick={() => { setFlavour(''); selectSuspect(c.id); }}
              >
                <span className={`idle ${p.idle}`}><SuspectArt id={c.id} kind="room" /></span>
                <span className="hit" style={{ clipPath: p.hit }} />
                <span className="name-label">{c.name}</span>
              </button>
            );
          })}
        </motion.div>
      </div>
      <motion.div className="fill questioning-dark" initial={false} animate={{ opacity: suspectId ? 1 : 0 }} transition={CAMERA} aria-hidden>
        <Scene name="room" blurred />
      </motion.div>
      <Ambience />

      {!suspectId && (
        <nav className="top-nav">
          <button className="button" onClick={() => state.go('caseFile')}>Expediente</button>
          <button className="button danger" onClick={() => state.go('accusation')}>Acusar</button>
        </nav>
      )}
      <p className="caption" role="status">{!suspectId && flavour}</p>

      <AnimatePresence>
        {suspectId && <Questioning key={suspectId} id={suspectId} state={state} game={game} />}
      </AnimatePresence>
    </div>
  );
}
