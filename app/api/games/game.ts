import fs from 'node:fs';
import { cookies } from 'next/headers';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '../../../db/index';
import { games, messages } from '../../../db/schema';
import { loadSpanishCase } from '../../../src/caseViews';
import { CaseFileSchema } from '../../../src/schemas';

export const CASE_PATH = 'src/cases/last-sitting.json';
export const MODEL_ID = 'gemini-3.5-flash-lite';
export const MAX_QUESTIONS = 30;

// Full case including the solution: never send it to the browser.
export const loadCase = () => CaseFileSchema.parse(JSON.parse(fs.readFileSync(CASE_PATH, 'utf-8')));

// The game id is a random UUID, so an httpOnly cookie holding it proves ownership.
export async function loadOwnedGame(id: string) {
  if ((await cookies()).get('gameId')?.value !== id) return undefined;
  // Games saved under another case would mix its chats into this case's suspects.
  return db.select().from(games).where(and(eq(games.id, id), eq(games.caseId, loadCase().id))).get();
}

// Clues a suspect has revealed, oldest first. Undiscovered facts must never reach the browser.
export async function loadClues(gameId: string) {
  const { facts, characters } = loadSpanishCase(CASE_PATH);
  const replies = await db
    .select({ characterId: messages.characterId, factsUsed: messages.factsUsed })
    .from(messages)
    .where(eq(messages.gameId, gameId))
    .orderBy(asc(messages.id));

  const clues = new Map<string, { factId: string; text: string; characterId: string }>();
  for (const { characterId, factsUsed } of replies) {
    const knows = characters.find((c) => c.id === characterId)?.knows ?? [];
    for (const fact of facts) {
      if (fact.isClue && knows.includes(fact.id) && factsUsed.includes(fact.id) && !clues.has(fact.id)) {
        clues.set(fact.id, { factId: fact.id, text: fact.text, characterId });
      }
    }
  }
  return [...clues.values()];
}

export const errorResponse = (status: number, error: string) => Response.json({ error }, { status });
