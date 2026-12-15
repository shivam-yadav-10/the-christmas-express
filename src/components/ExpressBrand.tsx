import { Link } from 'react-router-dom';

/** Shared passenger-service wordmark linking back to the journey hub. */
export function ExpressBrand() {
  return (
    <Link to="/home" className="home-wordmark" aria-label="Christmas Express home">
      <span className="home-brand-emblem" aria-hidden="true">1225</span>
      <span>THE CHRISTMAS EXPRESS<small>PASSENGER SERVICE · NO. 1225</small></span>
    </Link>
  );
}
