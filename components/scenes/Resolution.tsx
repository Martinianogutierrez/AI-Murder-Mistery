'use client';
import Link from 'next/link';
import { sentence } from '../notebook/Notebook';
import { useNewGame, type GameData } from '../game/useGame';
import Ambience from '../shared/Ambience';
import { Scene } from '../shared/Art';
import { longDate } from './CaseFile';

export default function Resolution({ game }: { game: GameData }) {
  const { start, starting, error } = useNewGame();
  const { solution, publicView: view } = game;
  if (!solution) return null;
  const accused = view.characters.find((c) => c.id === game.accusedId)?.name;

  return (
    <>
      <div className="fill dimmed"><Scene name="room" blurred /></div>
      <Ambience />
      <div className="desk">
        <div className="paper scroll" tabIndex={0} role="region" aria-label="Desenlace">
          <h1>{solution.killerName}</h1>
          <p>
            <em>
              {solution.correct
                ? `Acusaste a ${accused ?? solution.killerName}, y acertaste.`
                : `Acusaste a ${accused ?? 'otra persona'}. La culpa era de ${solution.killerName}.`}
            </em>
          </p>
          <h2>El móvil</h2>
          <p>{solution.motive}</p>
          <h2>Cómo ocurrió</h2>
          <p>{view.method}. {view.victim.name} murió el {longDate(view.dateOfDeath)}, hacia las {view.timeOfDeath.slice(0, 5)}.</p>
          <p>{solution.explanation}</p>
          <h2>Lo que descubriste</h2>
          {game.clues.length
            ? <ul>{game.clues.map((c) => <li key={c.factId}>{sentence(c.text)}</li>)}</ul>
            : <p>Nada que llegara al cuaderno.</p>}
        </div>
      </div>
      <nav className="bottom-nav">
        <p role="alert">{error}</p>
        <button className="button" disabled={starting} onClick={start}>Nueva partida</button>
        <Link className="button" href="/">Volver al inicio</Link>
      </nav>
    </>
  );
}
