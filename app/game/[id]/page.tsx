import Game from '../../../components/game/Game';

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  return <Game id={(await params).id} />;
}
