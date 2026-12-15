interface RailwayClockProps {
  hours?: number;
  minutes?: number;
  seconds?: number;
  /** A stopped clock: the second hand strains but never advances. */
  frozen?: boolean;
  wreath?: boolean;
  className?: string;
  label?: string;
}

const LEAF_COLOURS = ['#123a2b', '#1b5a40', '#2c6e4f', '#174a35'];

function Wreath() {
  const leaves = Array.from({ length: 54 }, (_, index) => {
    const angle = (index / 54) * 360;
    const radius = index % 2 === 0 ? 95 : 101;
    return { angle, radius, colour: LEAF_COLOURS[index % LEAF_COLOURS.length], tilt: index % 2 === 0 ? 38 : -32 };
  });
  const berries = Array.from({ length: 12 }, (_, index) => (index / 12) * 360 + 15);

  return (
    <g>
      {leaves.map((leaf, index) => (
        <ellipse
          key={index}
          rx="11"
          ry="4.5"
          fill={leaf.colour}
          transform={`rotate(${leaf.angle}) translate(${leaf.radius} 0) rotate(${leaf.tilt})`}
        />
      ))}
      {berries.map((angle) => (
        <g key={angle} transform={`rotate(${angle}) translate(98 0)`}>
          <circle r="3.6" cx="-2" cy="-2" fill="#c62f3a" />
          <circle r="3.6" cx="3" cy="1" fill="#a3192b" />
          <circle r="3.2" cx="-1" cy="4" fill="#d23a3f" />
          <circle r="1" cx="-3" cy="-3" fill="#ffd9d9" opacity="0.8" />
        </g>
      ))}
      {/* Ribbon bow */}
      <g transform="translate(0 100)">
        <path d="M0 0 L-8 26 L-2 22 L2 30 Z" fill="#7e1020" />
        <path d="M0 0 L9 27 L3 23 L-1 31 Z" fill="#8f1424" />
        <ellipse rx="14" ry="7" cx="-12" cy="-3" transform="rotate(-20 -12 -3)" fill="#a3192b" stroke="#6e0f1c" strokeWidth="1.5" />
        <ellipse rx="14" ry="7" cx="12" cy="-3" transform="rotate(20 12 -3)" fill="#a3192b" stroke="#6e0f1c" strokeWidth="1.5" />
        <circle r="5" fill="#d23a3f" stroke="#6e0f1c" strokeWidth="1.5" />
      </g>
    </g>
  );
}

/** A brass railway clock, optionally wreathed for Christmas. Pure SVG. */
export function RailwayClock({
  hours = 11,
  minutes = 59,
  seconds = 58,
  frozen = true,
  wreath = true,
  className = '',
  label,
}: RailwayClockProps) {
  const hourAngle = ((hours % 12) + minutes / 60) * 30;
  const minuteAngle = (minutes + seconds / 60) * 6;
  const secondAngle = seconds * 6;
  const time = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;

  return (
    <svg viewBox="-125 -125 250 270" role="img" aria-label={label ?? `Station clock${frozen ? ', stopped' : ''} at ${time}`} className={className}>
      <defs>
        <linearGradient id="clock-brass" x1="0" y1="-1" x2="0" y2="1">
          <stop offset="0" stopColor="#f1d9a0" />
          <stop offset="0.5" stopColor="#b8925a" />
          <stop offset="1" stopColor="#6f5027" />
        </linearGradient>
        <radialGradient id="clock-face" cx="0.45" cy="0.4" r="0.7">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.75" stopColor="#f3e6c8" />
          <stop offset="1" stopColor="#d9c49a" />
        </radialGradient>
      </defs>

      {wreath && <Wreath />}

      <circle r="82" fill="url(#clock-brass)" />
      <circle r="75" fill="#2a2016" />
      <circle r="71" fill="url(#clock-face)" />

      {Array.from({ length: 60 }, (_, index) =>
        index % 5 === 0 ? (
          <rect key={index} x="-2" y="-68" width="4" height="11" rx="1" fill="#0a0f1f" transform={`rotate(${index * 6})`} />
        ) : (
          <rect key={index} x="-0.6" y="-68" width="1.2" height="5" fill="#26365e" transform={`rotate(${index * 6})`} />
        ),
      )}
      {Array.from({ length: 12 }, (_, index) => {
        const value = index === 0 ? 12 : index;
        const angle = (index * 30 * Math.PI) / 180;
        return (
          <text
            key={value}
            x={Math.sin(angle) * 46}
            y={-Math.cos(angle) * 46 + 5}
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fill="#0a0f1f"
          >
            {value}
          </text>
        );
      })}
      <text y="24" textAnchor="middle" fontSize="7" letterSpacing="2" fontFamily="JetBrains Mono Variable, monospace" fill="#6e0f1c">
        IR · 1225
      </text>

      <path d="M-4 8 L-3 -36 L0 -40 L3 -36 L4 8 Z" fill="#0a0f1f" transform={`rotate(${hourAngle})`} />
      <path d="M-3 10 L-2 -56 L0 -60 L2 -56 L3 10 Z" fill="#0a0f1f" transform={`rotate(${minuteAngle})`} />
      <g transform={`rotate(${secondAngle})`}>
        <g className={frozen ? 'animate-stuck svg-hand' : 'svg-hand'}>
          <path d="M-0.8 16 L-0.8 -62 L0.8 -62 L0.8 16 Z" fill="#a3192b" />
          <circle cy="-48" r="3.4" fill="#a3192b" />
        </g>
      </g>
      <circle r="5" fill="url(#clock-brass)" stroke="#2a2016" strokeWidth="1" />
      {/* Glass sheen */}
      <path d="M-58 -30 A 64 64 0 0 1 -20 -62 A 70 70 0 0 0 -50 -18 Z" fill="#fff" opacity="0.28" />
    </svg>
  );
}
