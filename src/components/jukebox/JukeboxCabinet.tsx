import { useJukebox } from '../../audio/JukeboxProvider';

const LIGHT_COLOURS = ['#d23a3f', '#f1cf7a', '#8ef0b8', '#ffe7a8', '#d23a3f', '#f1cf7a'];

/**
 * A freestanding jukebox for the platform. The whole cabinet is the button that
 * opens the selector. Coordinates are SVG user units (viewBox 128 x 224).
 */
export function JukeboxCabinet({ open, controls, onToggle }: { open: boolean; controls: string; onToggle: () => void }) {
  const { playing, track, tracks, failed } = useJukebox();
  const sounding = playing && !failed;
  const number = `${String(track.number).padStart(2, '0')}/${String(tracks.length).padStart(2, '0')}`;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={controls}
      aria-label={open ? 'Close the jukebox' : `Open the jukebox. ${sounding ? `Playing ${track.title}.` : 'Paused.'}`}
      className="group relative block w-32 rounded-t-[4rem] transition-transform duration-300 hover:-translate-y-1 focus-visible:-translate-y-1"
    >
      <svg viewBox="0 0 128 224" className="block h-auto w-full overflow-visible drop-shadow-[0_0.5rem_1.25rem_rgb(0_0_0/0.6)]" aria-hidden="true">
        <defs>
          <linearGradient id="jb-wood" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#1b0f0a" />
            <stop offset="0.35" stopColor="#4a2a18" />
            <stop offset="0.5" stopColor="#5a341e" />
            <stop offset="1" stopColor="#1b0f0a" />
          </linearGradient>
          <linearGradient id="jb-glass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1a2547" />
            <stop offset="1" stopColor="#05070f" />
          </linearGradient>
          <linearGradient id="jb-brass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f1d9a0" />
            <stop offset="0.5" stopColor="#b8925a" />
            <stop offset="1" stopColor="#6f5027" />
          </linearGradient>
          <radialGradient id="jb-glow" cx="0.5" cy="0.4" r="0.6">
            <stop offset="0" stopColor="#ffe7a8" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffe7a8" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Warm pool of light on the floor */}
        <ellipse cx="64" cy="222" rx="70" ry="9" fill="#f1cf7a" opacity="0.12" />

        {/* Cabinet */}
        <path d="M6 220 V68 A58 58 0 0 1 122 68 V220 Z" fill="url(#jb-wood)" stroke="#0a0604" strokeWidth="2" />
        <path d="M6 220 V68 A58 58 0 0 1 122 68 V220" fill="none" stroke="url(#jb-brass)" strokeWidth="2.5" />

        {/* Neon arch: red, gold, green */}
        <g fill="none" strokeWidth="4" strokeLinecap="round" className={sounding ? 'animate-neon' : 'opacity-70'}>
          <path d="M14 200 V68 A50 50 0 0 1 30 31" stroke="#d23a3f" />
          <path d="M34 28 A50 50 0 0 1 94 28" stroke="#f1cf7a" />
          <path d="M98 31 A50 50 0 0 1 114 68 V200" stroke="#8ef0b8" />
        </g>

        {/* Marquee */}
        <text x="64" y="40" textAnchor="middle" fontSize="9" letterSpacing="3.5" fontWeight="700" fill="#ffe7a8" fontFamily="JetBrains Mono Variable, monospace">
          JUKEBOX
        </text>
        {LIGHT_COLOURS.map((colour, light) => (
          <circle
            key={light}
            cx={40 + light * 9.6}
            cy="49"
            r="2.2"
            fill={colour}
            className={sounding ? 'animate-twinkle' : undefined}
            style={{ animationDelay: `${light * 0.3}s`, opacity: sounding ? undefined : 0.45 }}
          />
        ))}

        {/* Record window */}
        <path d="M24 130 V84 A40 40 0 0 1 104 84 V130 Z" fill="url(#jb-glass)" stroke="url(#jb-brass)" strokeWidth="2.5" />
        <path d="M24 130 V84 A40 40 0 0 1 104 84 V130 Z" fill="url(#jb-glow)" />
        <g className={sounding ? 'animate-spin-record svg-center' : 'svg-center'}>
          <circle cx="64" cy="98" r="27" fill="#05070f" stroke="#26365e" strokeWidth="1" />
          <circle cx="64" cy="98" r="21" fill="none" stroke="#1a2645" strokeWidth="1" />
          <circle cx="64" cy="98" r="15" fill="none" stroke="#1a2645" strokeWidth="1" />
          <path d="M64 71 A27 27 0 0 1 86 82" fill="none" stroke="#f3e6c8" strokeOpacity="0.22" strokeWidth="2" strokeLinecap="round" />
          <circle cx="64" cy="98" r="9" fill="#a3192b" />
          <circle cx="64" cy="98" r="2" fill="#05070f" />
          <path d="M58 95 A7 7 0 0 1 64 91" fill="none" stroke="#ffe7a8" strokeOpacity="0.6" strokeWidth="1.2" strokeLinecap="round" />
        </g>
        {/* Tone arm */}
        <g className={sounding ? 'jukebox-arm-play' : 'jukebox-arm-rest'}>
          <circle cx="96" cy="76" r="4" fill="url(#jb-brass)" />
          <path d="M96 76 L76 104" stroke="url(#jb-brass)" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="72" y="102" width="7" height="3.5" rx="1" transform="rotate(-40 75 104)" fill="#d9c49a" />
        </g>

        {/* Track display and buttons */}
        <rect x="24" y="136" width="80" height="16" rx="3" fill="#05070f" stroke="url(#jb-brass)" strokeWidth="1.2" />
        <text x="64" y="148" textAnchor="middle" fontSize="9" letterSpacing="2" fontWeight="700" fill="#8ef0b8" fontFamily="JetBrains Mono Variable, monospace">
          {number}
        </text>
        {Array.from({ length: 10 }, (_, key) => (
          <circle
            key={key}
            cx={32 + (key % 5) * 16}
            cy={163 + Math.floor(key / 5) * 9}
            r="3.1"
            fill={key + 1 === track.number ? '#ffe7a8' : '#b8925a'}
            stroke="#3d2a14"
            strokeWidth="0.8"
          />
        ))}

        {/* Speaker grille */}
        <rect x="24" y="184" width="80" height="30" rx="4" fill="#0a0604" stroke="url(#jb-brass)" strokeWidth="1.2" />
        {Array.from({ length: 11 }, (_, key) => (
          <line key={key} x1={30 + key * 6.8} y1="188" x2={30 + key * 6.8} y2="210" stroke="#b8925a" strokeOpacity="0.55" strokeWidth="1.4" />
        ))}
        <path d="M64 191 l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8Z" fill="#ffe7a8" opacity="0.85" />

        {/* Feet */}
        <rect x="4" y="218" width="20" height="6" rx="2" fill="#0a0604" />
        <rect x="104" y="218" width="20" height="6" rx="2" fill="#0a0604" />
      </svg>

      {/* Hover and focus hint */}
      <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-gold/40 bg-night-950/90 px-3 py-1 font-board text-[0.5625rem] uppercase tracking-[0.25em] text-gold-soft opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        {open ? 'Close' : 'Choose a song'}
      </span>
    </button>
  );
}
