import { useGame } from '../game/gameContext';

/** Ends this device's session immediately and returns to the booking office. */
export function LogoutButton({ className = '' }: { className?: string }) {
  const game = useGame();

  if (!game.team) return null;

  return (
    <button type="button" className={`chip ${className}`} onClick={game.signOut}>
      Deboard Train
    </button>
  );
}
