import { and, asc, eq, gt, lt, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../../../../db/index';
import { discoveredFacts, games, messages } from '../../../../../db/schema';
import { buildSystemPrompt } from '../../../../../src/buildSystemPrompt';
import { getSuspectView } from '../../../../../src/caseViews';
import { streamAiSuspect } from '../../../../../src/streamAiSuspect';
import { CASE_PATH, MAX_QUESTIONS, MODEL_ID, errorResponse, loadCase, loadClues, loadOwnedGame } from '../../game';

const Body = z.object({ characterId: z.string(), message: z.string().trim().min(1).max(500) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const game = await loadOwnedGame((await params).id);
  if (!game) return errorResponse(404, 'Partida no encontrada');

  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return errorResponse(400, 'El mensaje debe tener entre 1 y 500 caracteres');
  const { characterId, message } = body.data;
  if (game.status !== 'in_progress') return errorResponse(409, 'La partida ha terminado');

  const suspect = getSuspectView(CASE_PATH, characterId);
  if (!suspect) return errorResponse(400, 'Sospechoso desconocido');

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
  if (!reserved.length) return errorResponse(429, 'No quedan preguntas');

  // Newline-delimited JSON: {delta}..., then {done, ...} or {error}.
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let open = true;
      // The reader may leave mid-reply; keep going so the answer it paid for is saved.
      const send = (event: object) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
        } catch {
          open = false;
        }
      };

      let saved = false;
      try {
        const answer = await streamAiSuspect(
          message,
          MODEL_ID,
          buildSystemPrompt(suspect),
          // Past replies go back as JSON so the model keeps answering in that format.
          history.map((m) => ({
            role: m.role,
            content: m.role === 'user' ? m.content : JSON.stringify({ reply: m.content, factsUsed: m.factsUsed }),
          })),
          (delta) => send({ delta }),
        );
        if (!answer.reply.trim()) throw new Error('Empty reply from model');

        await db.insert(messages).values([
          { gameId: game.id, characterId, role: 'user', content: message },
          { gameId: game.id, characterId, role: 'assistant', content: answer.reply, factsUsed: answer.factsUsed },
        ]);
        saved = true;

        const clues = loadCase().facts.filter(
          (f) => f.isClue && suspect.knows.includes(f.id) && answer.factsUsed.includes(f.id),
        );
        if (clues.length) {
          await db
            .insert(discoveredFacts)
            .values(clues.map((f) => ({ gameId: game.id, factId: f.id })))
            .onConflictDoNothing();
        }

        send({
          done: true,
          reply: answer.reply,
          questionsUsed: reserved[0].questionsUsed,
          clues: await loadClues(game.id),
        });
      } catch (error) {
        console.error('chat failed:', error);
        if (!saved) {
          await db
            .update(games)
            .set({ questionsUsed: sql`${games.questionsUsed} - 1` })
            .where(and(eq(games.id, game.id), gt(games.questionsUsed, 0)))
            .catch((e) => console.error('refund failed:', e));
        }
        send({ error: 'El sospechoso no pudo responder. Inténtalo de nuevo.' });
      }
      try {
        controller.close();
      } catch {
        // already cancelled by the reader
      }
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
