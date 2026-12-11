'use client';
import { Fragment, useEffect, useRef, useState } from 'react';
import type { PublicView } from '../../src/schemas';
import type { GameData, GameState } from '../game/useGame';
import Ambience from '../shared/Ambience';
import { Scene } from '../shared/Art';

type Block = { tag: 'h1' | 'h2' | 'p'; text: string };

export const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function blocksOf(view: PublicView): Block[] {
  return [
    { tag: 'h1', text: view.title },
    { tag: 'p', text: view.context },
    { tag: 'h2', text: 'El fallecido' },
    { tag: 'p', text: `${view.victim.name}. ${view.victim.description}.` },
    { tag: 'p', text: `Murió el ${longDate(view.dateOfDeath)}, hacia las ${view.timeOfDeath.slice(0, 5)}. ${view.setting}. ${view.method}.` },
    { tag: 'h2', text: 'Del expediente' },
    ...view.evidence.map((text): Block => ({ tag: 'p', text })),
    { tag: 'h2', text: 'Por interrogar' },
    ...view.characters.map((c): Block => ({ tag: 'p', text: `${c.name}, ${c.role.charAt(0).toLowerCase()}${c.role.slice(1)}. ${c.bio}` })),
  ];
}

export default function CaseFile({ state, game }: { state: GameState; game: GameData }) {
  const blocks = blocksOf(game.publicView);
  const total = blocks.reduce((n, b) => n + b.text.length, 0);
  // Fixed at mount: marking the file as seen must not cut the writing short.
  const [firstVisit] = useState(!game.caseFileSeen);
  const [shown, setShown] = useState(firstVisit ? 0 : total);
  const caret = useRef<HTMLSpanElement>(null);
  // The paper follows the typing until the reader scrolls up.
  const follow = useRef(true);
  const lastTop = useRef(0);
  const { markSeen } = state;
  const typing = shown < total;

  useEffect(() => {
    if (!firstVisit) return;
    markSeen();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setShown(total);
    const started = performance.now();
    const timer = setInterval(() => setShown((n) => {
      if (n >= total) clearInterval(timer);
      return Math.max(n, Math.min(total, Math.floor((performance.now() - started) * 0.5)));
    }), 50);
    return () => clearInterval(timer);
  }, [firstVisit, markSeen, total]);

  useEffect(() => {
    if (typing && follow.current) caret.current?.scrollIntoView({ block: 'nearest' });
  }, [shown, typing]);

  let start = 0;
  return (
    <>
      <div className="fill dimmed"><Scene name="room" blurred /></div>
      <Ambience />
      <div className="desk">
        {/* Focusable so the keyboard can scroll it. */}
        <div
          className="paper scroll typed"
          tabIndex={0}
          role="region"
          aria-label="Expediente del caso"
          onWheel={(e) => { if (e.deltaY < 0) follow.current = false; }}
          onScroll={(e) => {
            const top = e.currentTarget.scrollTop;
            if (top < lastTop.current) follow.current = false;
            lastTop.current = top;
          }}
        >
          {blocks.map(({ tag: Tag, text }, i) => {
            const count = Math.max(0, Math.min(text.length, shown - start));
            const here = typing && shown >= start && shown < start + text.length;
            start += text.length;
            return (
              <Tag key={i}>
                {count === text.length ? text : (
                  <Fragment>
                    <span className="sr-only">{text}</span>
                    <span aria-hidden>
                      {text.slice(0, count)}
                      {here && <span ref={caret} className="caret" />}
                      <span className="unwritten">{text.slice(count)}</span>
                    </span>
                  </Fragment>
                )}
              </Tag>
            );
          })}
        </div>
      </div>
      <nav className="top-nav">
        {typing && <button className="button" onClick={() => setShown(total)}>Saltar</button>}
        <button className="button" onClick={() => state.go('room')}>
          {firstVisit ? 'Entrar en la sala' : 'Volver a la sala'}
        </button>
      </nav>
    </>
  );
}
