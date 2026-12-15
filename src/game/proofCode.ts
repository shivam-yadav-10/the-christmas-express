import type { OriginId } from './origins';

export const DEMO_PUNCH_POSITION: Readonly<Record<OriginId, number>> = {
  hyderabad: 4,
  mumbai: 9,
  kolkata: 2,
  jaipur: 7,
  goa: 5,
};

/** Demo-only Last Ticket extraction; the real event's proof-code formula remains undecided. */
export function deriveDemoProofCode(ticketNumber: string, punchPosition: number): string {
  const ticketDigits = ticketNumber.replace(/\D/g, '');
  if (!ticketDigits || !Number.isInteger(punchPosition) || punchPosition < 1) {
    throw new Error('A ticket number and a positive punch position are required.');
  }

  const start = (punchPosition - 1) % ticketDigits.length;
  return Array.from({ length: 6 }, (_, index) => {
    const digit = Number(ticketDigits[(start + index) % ticketDigits.length]);
    return String((digit + 7) % 10);
  }).join('');
}
