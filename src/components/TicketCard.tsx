import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { DURATION, EASE, STAGGER } from '../theme/motion';

export interface RouteColour {
  /** Spoken name, always shown as text so colour is never the only signal. */
  name: string;
  /** Tailwind background class for the swatch, for example `bg-gold`. */
  swatchClass: string;
}

export interface TicketCardProps {
  teamName?: string;
  origin?: string;
  destination?: string;
  coach?: string;
  seat?: string;
  ticketNumber?: string;
  routeColour?: RouteColour;
  /** 1-based punched positions. */
  punches?: readonly number[];
  punchSlots?: number;
  /** Rubber-stamp text, for example the railway stamp. */
  stamp?: string;
  notice?: string;
  /** Play the reveal (slide in, punch, stamp). Off renders the final state. */
  animate?: boolean;
  className?: string;
}

const EMPTY = '—';
const REDACTED = '██████';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-board text-[0.625rem] uppercase tracking-[0.2em] text-night-900/55">{label}</dt>
      <dd className="mt-0.5 font-display text-lg font-semibold leading-tight text-night-900">{children}</dd>
    </div>
  );
}

/** The physical team ticket, mirrored on screen. */
export function TicketCard({
  teamName,
  origin,
  destination = REDACTED,
  coach,
  seat,
  ticketNumber,
  routeColour,
  punches = [],
  punchSlots = 10,
  stamp,
  notice = 'Keep this ticket',
  animate = false,
  className = '',
}: TicketCardProps) {
  const punched = [...new Set(punches)].filter((position) => position >= 1 && position <= punchSlots).sort((a, b) => a - b);
  const punchDelay = (order: number) => DURATION.scene * 0.7 + order * STAGGER.punch;
  const stampDelay = punchDelay(punched.length) + 0.15;

  return (
    <motion.article
      aria-label="Railway ticket"
      className={`relative flex w-full max-w-xl text-night-900 ${className}`}
      initial={animate ? { opacity: 0, y: '2rem', rotateX: 16 } : false}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: DURATION.scene, ease: EASE.settle }}
      style={{ transformPerspective: '60rem' }}
    >
      <div className="ticket-paper relative flex-1 overflow-hidden rounded-l-xl p-5 shadow-ticket sm:p-6">
        <header className="flex items-start justify-between gap-4 border-b border-night-900/15 pb-3">
          <div>
            <p className="font-board text-[0.625rem] uppercase tracking-[0.3em] text-rail-deep">Indian Railways · Christmas Service</p>
            <h3 className="mt-1 font-display text-2xl font-bold leading-none">Christmas Express 1225</h3>
          </div>
          <p className="font-board text-xs tracking-widest text-night-900/70">
            <span className="sr-only">Ticket number </span>№ {ticketNumber ?? EMPTY}
          </p>
        </header>

        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
          <Field label="Passengers">{teamName ?? EMPTY}</Field>
          <Field label="Origin">{origin ?? EMPTY}</Field>
          <Field label="Destination">{destination}</Field>
          <Field label="Coach">{coach ?? EMPTY}</Field>
          <Field label="Seat">{seat ?? EMPTY}</Field>
          <Field label="Route">
            {routeColour ? (
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className={`h-3 w-3 rounded-full ring-1 ring-night-900/30 ${routeColour.swatchClass}`} />
                {routeColour.name}
              </span>
            ) : (
              EMPTY
            )}
          </Field>
        </dl>

        <div className="mt-5">
          <p className="sr-only">{punched.length > 0 ? `Punched positions: ${punched.join(', ')}` : 'No positions punched'}</p>
          <ol aria-hidden="true" className="flex flex-wrap gap-2">
            {Array.from({ length: punchSlots }, (_, index) => {
              const position = index + 1;
              const order = punched.indexOf(position);
              return (
                <li key={position} className="flex flex-col items-center gap-1">
                  <span className="relative block h-3.5 w-3.5 rounded-full border border-dashed border-night-900/30" data-punched={order >= 0 || undefined}>
                    {order >= 0 && (
                      <motion.span
                        className="ticket-hole absolute inset-0 rounded-full"
                        initial={animate ? { scale: 0, opacity: 0 } : false}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: animate ? punchDelay(order) : 0, duration: DURATION.quick, ease: EASE.stamp }}
                      />
                    )}
                  </span>
                  <span className="font-board text-[0.5rem] text-night-900/50">{position}</span>
                </li>
              );
            })}
          </ol>
        </div>

        {stamp && (
          <motion.div
            className="ticket-stamp absolute bottom-4 right-4 sm:bottom-5 sm:right-6"
            initial={animate ? { opacity: 0, scale: 1.9, rotate: -2 } : false}
            animate={{ opacity: 0.88, scale: 1, rotate: -12 }}
            transition={{ delay: animate ? stampDelay : 0, duration: DURATION.stamp, ease: EASE.stamp }}
          >
            {stamp}
          </motion.div>
        )}
      </div>

      <div className="ticket-stub relative flex w-24 shrink-0 flex-col items-center justify-between rounded-r-xl border-l-2 border-dashed border-night-900/25 px-2 py-4 text-center shadow-ticket sm:w-28">
        <p className="font-board text-[0.625rem] uppercase tracking-[0.2em] text-night-900/60">Admit</p>
        <div>
          <p className="font-board text-[0.625rem] uppercase tracking-[0.2em] text-night-900/55">Seat</p>
          <p className="font-display text-3xl font-bold leading-none">{seat ?? EMPTY}</p>
        </div>
        <p className="font-board text-[0.625rem] font-bold uppercase leading-snug tracking-[0.15em] text-rail-deep">{notice}</p>
      </div>
    </motion.article>
  );
}
