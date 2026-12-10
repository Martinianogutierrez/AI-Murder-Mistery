import fs from 'node:fs';
import { cookies } from 'next/headers';
import { and, eq } from 'drizzle-orm';
import { db } from '../../../db/index';
import { games } from '../../../db/schema';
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

export const errorResponse = (status: number, error: string) => Response.json({ error }, { status });
