import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ExpressBrand } from '../ExpressBrand';

/**
 * Passenger-service branding and navigation shared by active puzzles, completed stops and home.
 * Pass children to replace the default Journey home navigation with passenger controls.
 */
export function JourneyHeader({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <header className={className || 'puzzle-header'}>
      <ExpressBrand />
      {children ?? <nav aria-label="Journey navigation" className="puzzle-return">
        <Link to="/home"><span className="puzzle-return-arrow" aria-hidden="true">←</span>Journey home</Link>
      </nav>}
    </header>
  );
}
