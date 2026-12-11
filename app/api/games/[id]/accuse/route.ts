import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../../../../db/index';
import { accusations, games } from '../../../../../db/schema';
import { getSolution } from '../../../../../src/caseViews';
import { CASE_PATH, errorResponse, loadCase, loadOwnedGame } from '../../game';

const Body = z.object({ characterId: z.string() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const game = await loadOwnedGame((await params).id);
  if (!game) return errorResponse(404, 'Partida no encontrada');

  const { characters } = loadCase();
  const solution = getSolution(CASE_PATH);
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success || !characters.some((c) => c.id === body.data.characterId)) {
    return errorResponse(400, 'Sospechoso desconocido');
  }
  const { characterId } = body.data;
  const correct = characterId === solution.killerId;

  // Conditional update: only the first accusation can end the game.
  const ended = await db
    .update(games)
    .set({ status: correct ? 'won' : 'lost' })
    .where(and(eq(games.id, game.id), eq(games.status, 'in_progress')))
    .returning({ id: games.id });
  if (!ended.length) return errorResponse(409, 'La partida ha terminado');

  await db.insert(accusations).values({ gameId: game.id, characterId, correct });

  const { killerName, motive, explanation } = solution;
  return Response.json({ correct, killerName, motive, explanation });
}
