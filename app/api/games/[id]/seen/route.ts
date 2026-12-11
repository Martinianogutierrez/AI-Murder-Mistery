import { eq } from 'drizzle-orm';
import { db } from '../../../../../db/index';
import { games } from '../../../../../db/schema';
import { errorResponse, loadOwnedGame } from '../../game';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const game = await loadOwnedGame((await params).id);
  if (!game) return errorResponse(404, 'Partida no encontrada');
  await db.update(games).set({ caseFileSeen: true }).where(eq(games.id, game.id));
  return Response.json({ ok: true });
}
