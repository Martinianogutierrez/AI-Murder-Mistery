import { asc, eq } from 'drizzle-orm';
import { db } from '../../../../db/index';
import { messages } from '../../../../db/schema';
import { getPublicView } from '../../../../src/caseViews';
import { CASE_PATH, MAX_QUESTIONS, errorResponse, loadCase, loadOwnedGame } from '../game';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const game = await loadOwnedGame((await params).id);
  if (!game) return errorResponse(404, 'Game not found');

  const history = await db
    .select({ characterId: messages.characterId, role: messages.role, content: messages.content })
    .from(messages)
    .where(eq(messages.gameId, game.id))
    .orderBy(asc(messages.id));

  const over = game.status !== 'in_progress';
  return Response.json({
    publicView: getPublicView(CASE_PATH),
    status: game.status,
    questionsUsed: game.questionsUsed,
    maxQuestions: MAX_QUESTIONS,
    messages: history,
    solution: over ? resultOf(game.status === 'won') : null,
  });
}

function resultOf(correct: boolean) {
  const { killerName, motive, explanation } = loadCase().solution;
  return { correct, killerName, motive, explanation };
}
