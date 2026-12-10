import { and, asc, eq, gt, lt, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../../../../db/index';
import { discoveredFacts, games, messages } from '../../../../../db/schema';
import { askAiSuspect, type SuspectReply } from '../../../../../src/askAiSuspect';
import { buildSystemPrompt } from '../../../../../src/buildSystemPrompt';
import { getSuspectView } from '../../../../../src/caseViews';
import { CASE_PATH, MAX_QUESTIONS, MODEL_ID, errorResponse, loadCase, loadOwnedGame } from '../../game';

const Body = z.object({ characterId: z.string(), message: z.string().trim().min(1).max(500) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const game = await loadOwnedGame((await params).id);
  if (!game) return errorResponse(404, 'Game not found');

  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return errorResponse(400, 'Message must be 1 to 500 characters');
  const { characterId, message } = body.data;
  if (game.status !== 'in_progress') return errorResponse(409, 'The game is over');

  const suspect = getSuspectView(CASE_PATH, characterId);
  if (!suspect) return errorResponse(400, 'Unknown suspect');

  const history = await db
    .select()
    .from(messages)
    .where(and(eq(messages.gameId, game.id), eq(messages.characterId, characterId)))
    .orderBy(asc(messages.id));

  // Reserve the question before calling the model, so parallel requests can't pass the limit.
  const reserved = await db
    .update(games)
    .set({ questionsUsed: sql`${games.questionsUsed} + 1` })
    .where(and(eq(games.id, game.id), eq(games.status, 'in_progress'), lt(games.questionsUsed, MAX_QUESTIONS)))
    .returning({ questionsUsed: games.questionsUsed });
  if (!reserved.length) return errorResponse(429, 'No questions left');

  let answer: SuspectReply;
  try {
    answer = await askAiSuspect(
      message,
      MODEL_ID,
      buildSystemPrompt(suspect),
      // Past replies go back as JSON so the model keeps answering in that format.
      history.map((m) => ({
        role: m.role,
        content: m.role === 'user' ? m.content : JSON.stringify({ reply: m.content, factsUsed: m.factsUsed }),
      })),
    );
    if (!answer.reply.trim()) throw new Error('Empty reply from model');
  } catch (error) {
    console.error('askAiSuspect failed:', error);
    await db
      .update(games)
      .set({ questionsUsed: sql`${games.questionsUsed} - 1` })
      .where(and(eq(games.id, game.id), gt(games.questionsUsed, 0)));
    return errorResponse(502, 'The suspect could not answer. Try again.');
  }

  await db.insert(messages).values([
    { gameId: game.id, characterId, role: 'user', content: message },
    { gameId: game.id, characterId, role: 'assistant', content: answer.reply, factsUsed: answer.factsUsed },
  ]);

  const clues = loadCase().facts.filter(
    (f) => f.isClue && suspect.knows.includes(f.id) && answer.factsUsed.includes(f.id),
  );
  if (clues.length) {
    await db
      .insert(discoveredFacts)
      .values(clues.map((f) => ({ gameId: game.id, factId: f.id })))
      .onConflictDoNothing();
  }

  return Response.json({ reply: answer.reply, questionsUsed: reserved[0].questionsUsed });
}
