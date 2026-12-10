import { cookies } from 'next/headers';
import { db } from '../../../db/index';
import { games } from '../../../db/schema';
import { getPublicView } from '../../../src/caseViews';
import { CASE_PATH, loadCase } from './game';

export async function POST() {
  const id = crypto.randomUUID();
  await db.insert(games).values({ id, caseId: loadCase().id });
  (await cookies()).set('gameId', id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 30,
  });
  return Response.json({ id, ...getPublicView(CASE_PATH) }, { status: 201 });
}
