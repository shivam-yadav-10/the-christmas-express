import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../settings/settingsContext';
import { SplitFlapBoard } from './SplitFlapBoard';
import { PlatformBackdrop } from './scene/PlatformBackdrop';
import './login-departure-board.css';

const CHECKING_ROWS = [
  ['1225 XMAS EXP', 'CHECKING KEY', 'PLEASE WAIT', 'BOOKING OFFICE'],
  ['1225 XMAS EXP', 'FINDING SEAT', 'PLEASE WAIT', 'SIGNALS PENDING'],
  ['1225 XMAS EXP', 'CHECKING SIGNALS', 'PLEASE WAIT', 'RESERVATION DESK'],
];

/** Reuses the station flaps for pending login, then settles before revealing the destination or form. */
export function LoginDepartureBoard({ outcome, onSettled }: {
  outcome: 'checking' | 'success' | 'failure';
  onSettled: () => void;
}) {
  const reduced = useReducedMotion();
  const [cycle, setCycle] = useState(0);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => { panel.current?.focus(); }, []);
  useEffect(() => {
    if (outcome !== 'checking' || reduced) return;
    const timer = window.setInterval(() => setCycle(value => (value + 1) % CHECKING_ROWS.length), 1800);
    return () => window.clearInterval(timer);
  }, [outcome, reduced]);
  useEffect(() => {
    if (outcome === 'checking') return;
    const timer = window.setTimeout(onSettled, reduced ? 100 : 1500);
    return () => window.clearTimeout(timer);
  }, [outcome, onSettled, reduced]);
  const rows = outcome === 'success' ? ['1225 XMAS EXP', 'KEY CONFIRMED', 'SEAT RESERVED', 'ALL ABOARD']
    : outcome === 'failure' ? ['SIGNAL ERROR', 'KEY NOT CLEARED', 'RETURN TO DESK', 'PLEASE RETRY']
      : CHECKING_ROWS[cycle];
  return <section ref={panel} tabIndex={-1} className="login-departure" data-outcome={outcome} data-reduced={reduced}
    aria-label="Reservation progress" aria-busy={outcome === 'checking'}>
    <PlatformBackdrop />
    <p className="home-eyebrow">Christmas Express / Booking office</p>
    <div className="login-departure-frame">
      <SplitFlapBoard rows={rows} columns={16} label="Reservation signal board" startBlank />
    </div>
    <p role="status" aria-live="polite">{outcome === 'success' ? 'Reservation confirmed. All aboard.'
      : outcome === 'failure' ? 'Reservation not confirmed. Returning to the booking window.'
        : 'Checking your reservation. Please wait.'}</p>
  </section>;
}
