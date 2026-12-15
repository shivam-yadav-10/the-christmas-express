interface IconProps {
  className?: string;
}

const base = { 'aria-hidden': true, viewBox: '0 0 24 24', fill: 'currentColor' } as const;

export function PlayIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
    </svg>
  );
}

export function PauseIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="6" y="5" width="4.2" height="14" rx="1.2" />
      <rect x="13.8" y="5" width="4.2" height="14" rx="1.2" />
    </svg>
  );
}

export function NextIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M6 6.2v11.6a.9.9 0 0 0 1.4.75l8.2-5.8a.9.9 0 0 0 0-1.5L7.4 5.45A.9.9 0 0 0 6 6.2Z" />
      <rect x="16.8" y="5.5" width="2.4" height="13" rx="1" />
    </svg>
  );
}

export function PreviousIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg {...base} className={`${className} -scale-x-100`}>
      <path d="M6 6.2v11.6a.9.9 0 0 0 1.4.75l8.2-5.8a.9.9 0 0 0 0-1.5L7.4 5.45A.9.9 0 0 0 6 6.2Z" />
      <rect x="16.8" y="5.5" width="2.4" height="13" rx="1" />
    </svg>
  );
}

export function CloseIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...base} className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function NoteIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M9 18.2V6.4a1 1 0 0 1 .76-.97l8-2A1 1 0 0 1 19 4.4v11.8a3 3 0 1 1-2-2.83V7.2l-6 1.5v9.5a3 3 0 1 1-2-2.83Z" />
    </svg>
  );
}

/** Small vinyl record that spins while music plays. */
export function VinylIcon({ spinning, className = 'h-8 w-8' }: IconProps & { spinning: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={`${className} ${spinning ? 'animate-spin-record' : ''}`}>
      <circle cx="16" cy="16" r="15" fill="#05070f" stroke="#26365e" strokeWidth="1" />
      <circle cx="16" cy="16" r="11.5" fill="none" stroke="#1a2645" strokeWidth="0.8" />
      <circle cx="16" cy="16" r="8.5" fill="none" stroke="#1a2645" strokeWidth="0.8" />
      <path d="M16 1a15 15 0 0 1 12 6" fill="none" stroke="#f3e6c8" strokeOpacity="0.25" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="16" cy="16" r="5.4" fill="#a3192b" />
      <circle cx="16" cy="16" r="1.2" fill="#05070f" />
      <path d="M13 14.5a3.6 3.6 0 0 1 3.2-1.8" stroke="#ffe7a8" strokeOpacity="0.55" strokeWidth="0.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Three bouncing bars, still when `playing` is false. */
export function EqualizerBars({ playing, className = 'h-3.5' }: { playing: boolean; className?: string }) {
  return (
    <span aria-hidden="true" className={`flex items-end gap-[0.1875rem] ${className}`}>
      {[0, 1, 2].map((bar) => (
        <span
          key={bar}
          className={`block h-full w-[0.1875rem] origin-bottom rounded-sm bg-gold-soft ${playing ? 'animate-eq' : 'scale-y-[0.3]'}`}
          style={{ animationDelay: `${bar * 0.22}s` }}
        />
      ))}
    </span>
  );
}
