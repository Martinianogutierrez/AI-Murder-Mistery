import fs from 'node:fs';
import { cookies } from 'next/headers';
import { eq } from 'drizzle-orm';
import { db } from '../../../db/index';
import { games } from '../../../db/schema';
import { CaseFileSchema } from '../../../src/schemas';

export const CASE_PATH = 'src/cases/manor.json';
export const MODEL_ID = 'gemini-3.5-flash-lite';
export const MAX_QUESTIONS = 20;

// Full case including the solution: never send it to the browser.
export const loadCase = () => CaseFileSchema.parse(JSON.parse(fs.readFileSync(CASE_PATH, 'utf-8')));

// The game id is a random UUID, so an httpOnly cookie holding it proves ownership.
export async function loadOwnedGame(id: string) {
  if ((await cookies()).get('gameId')?.value !== id) return undefined;
  return db.select().from(games).where(eq(games.id, id)).get();
}

export const errorResponse = (status: number, error: string) => Response.json({ error }, { status });
