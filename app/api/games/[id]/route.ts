import { asc, eq } from 'drizzle-orm';
import { db } from '../../../../db/index';
import { accusations, messages } from '../../../../db/schema';
import { getPublicView, getSolution } from '../../../../src/caseViews';
import { CASE_PATH, MAX_QUESTIONS, errorResponse, loadClues, loadOwnedGame } from '../game';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const game = await loadOwnedGame((await params).id);
  if (!game) return errorResponse(404, 'Partida no encontrada');

  const history = await db
    .select({ characterId: messages.characterId, role: messages.role, content: messages.content })
    .from(messages)
    .where(eq(messages.gameId, game.id))
    .orderBy(asc(messages.id));

  const accusation = await db
    .select({ characterId: accusations.characterId })
    .from(accusations)
    .where(eq(accusations.gameId, game.id))
    .get();

  const over = game.status !== 'in_progress';
  return Response.json({
    publicView: getPublicView(CASE_PATH),
    status: game.status,
    questionsUsed: game.questionsUsed,
    maxQuestions: MAX_QUESTIONS,
    messages: history,
    clues: await loadClues(game.id),
    caseFileSeen: game.caseFileSeen ?? false,
    accusedId: accusation?.characterId ?? null,
    solution: over ? resultOf(game.status === 'won') : null,
  });
}

function resultOf(correct: boolean) {
  const { killerName, motive, explanation } = getSolution(CASE_PATH);
  return { correct, killerName, motive, explanation };
}
