import { cookies } from 'next/headers';
import Welcome from '../components/scenes/Welcome';
import { getPublicView } from '../src/caseViews';
import { CASE_PATH, loadOwnedGame } from './api/games/game';

export default async function Home() {
  const id = (await cookies()).get('gameId')?.value;
  const saved = id ? await loadOwnedGame(id) : undefined;
  return (
    <Welcome title={getPublicView(CASE_PATH).title} savedId={saved?.status === 'in_progress' ? saved.id : undefined} />
  );
}
