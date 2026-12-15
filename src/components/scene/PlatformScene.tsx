import type { ReactElement } from 'react';

/**
 * Night platform illustration for the landing page (and later the Prologue).
 * Coded SVG so it ships without raster art: starry sky, Indian city skyline,
 * a station canopy with carved valance, pine garland and fairy lights, a
 * platform and tracks receding to an approaching headlight.
 * Coordinates are SVG user units (viewBox 1600 x 900), not CSS lengths.
 */
const W = 1600;
const H = 900;
const VP = { x: 1150, y: 520 };
const CANOPY = 74;
const VALANCE = 98;

/** Deterministic pseudo-random numbers so the scene is identical on every load. */
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Point at perspective depth t (1 = bottom of the frame, 0 = vanishing point) on a line from bottom x to VP. */
function onLine(bottomX: number, t: number) {
  return { x: VP.x + (bottomX - VP.x) * t, y: VP.y + (H - VP.y) * t };
}

const DEPTHS = Array.from({ length: 34 }, (_, index) => 1 / (1 + index * 0.4)).filter((t) => t > 0.05);

function Stars() {
  const random = seeded(1225);
  const stars = Array.from({ length: 90 }, () => ({
    x: random() * W,
    y: CANOPY + random() * (VP.y - CANOPY - 60),
    r: 0.5 + random() * 1.4,
    o: 0.25 + random() * 0.65,
    twinkle: random() < 0.35,
    delay: random() * 2.4,
  }));
  return (
    <g fill="#faf3e1">
      {stars.map((star, index) => (
        <circle
          key={index}
          cx={star.x}
          cy={star.y}
          r={star.r}
          opacity={star.o}
          className={star.twinkle ? 'animate-twinkle' : undefined}
          style={star.twinkle ? { animationDelay: `${star.delay}s` } : undefined}
        />
      ))}
    </g>
  );
}

function Skyline() {
  const random = seeded(47);
  const shapes: ReactElement[] = [];
  const windows: ReactElement[] = [];
  let x = -20;
  let index = 0;
  while (x < W + 20) {
    const width = 26 + random() * 64;
    const height = 8 + random() * 30;
    const top = VP.y - height;
    shapes.push(<rect key={`b${index}`} x={x} y={top} width={width} height={height + 2} />);
    const kind = random();
    if (kind < 0.16) {
      // Dome with finial
      const radius = Math.min(width * 0.38, 22);
      shapes.push(<path key={`d${index}`} d={`M${x + width / 2 - radius} ${top} A ${radius} ${radius * 1.1} 0 0 1 ${x + width / 2 + radius} ${top} Z`} />);
      shapes.push(<rect key={`f${index}`} x={x + width / 2 - 0.8} y={top - radius * 1.1 - 8} width={1.6} height={9} />);
    } else if (kind < 0.24) {
      // Minaret pair
      for (const offset of [3, width - 9]) {
        shapes.push(<rect key={`m${index}-${offset}`} x={x + offset} y={top - 24} width={5} height={26} />);
        shapes.push(<circle key={`mc${index}-${offset}`} cx={x + offset + 3} cy={top - 24} r={3.6} />);
      }
    } else if (kind < 0.3) {
      // Clock tower
      shapes.push(<rect key={`t${index}`} x={x + width / 2 - 8} y={top - 40} width={14} height={42} />);
      shapes.push(<path key={`tr${index}`} d={`M${x + width / 2 - 10} ${top - 40} L${x + width / 2} ${top - 54} L${x + width / 2 + 10} ${top - 40} Z`} />);
      windows.push(<circle key={`tc${index}`} cx={x + width / 2} cy={top - 31} r={3.2} fill="#f1cf7a" opacity={0.75} />);
    }
    const lit = Math.floor(random() * 4);
    for (let light = 0; light < lit; light += 1) {
      windows.push(
        <rect
          key={`w${index}-${light}`}
          x={x + 4 + random() * (width - 10)}
          y={top + 5 + random() * Math.max(2, height - 12)}
          width={2.5}
          height={3.5}
          fill="#f1cf7a"
          opacity={0.35 + random() * 0.45}
        />,
      );
    }
    x += width + random() * 6;
    index += 1;
  }
  return (
    <g>
      <g fill="#0a1124">{shapes}</g>
      {windows}
    </g>
  );
}

function Tracks() {
  const tracks: Array<[number, number]> = [
    [930, 1180],
    [1340, 1590],
  ];
  return (
    <g>
      {tracks.map(([left, right]) => (
        <g key={left}>
          <polygon points={`${left - 40},${H} ${right + 40},${H} ${VP.x},${VP.y}`} fill="#0a0f1c" />
          {DEPTHS.map((t) => {
            const a = onLine(left, t);
            const b = onLine(right, t);
            return <line key={t} x1={a.x - 16 * t} y1={a.y} x2={b.x + 16 * t} y2={b.y} stroke="#1c2540" strokeWidth={1 + 12 * t} />;
          })}
          <line x1={left} y1={H} x2={VP.x} y2={VP.y} stroke="url(#rail)" strokeWidth="4" />
          <line x1={right} y1={H} x2={VP.x} y2={VP.y} stroke="url(#rail)" strokeWidth="4" />
        </g>
      ))}
    </g>
  );
}

function Platform() {
  const edge = 860;
  return (
    <g>
      <polygon points={`0,${VP.y} ${VP.x},${VP.y} ${edge},${H} 0,${H}`} fill="url(#platform)" />
      {[-1600, -1000, -520, -120, 260, 580].map((bottom) => (
        <line key={bottom} x1={bottom} y1={H} x2={VP.x} y2={VP.y} stroke="#1f2a4a" strokeWidth="1.2" opacity="0.7" />
      ))}
      {DEPTHS.filter((_, index) => index % 2 === 0).map((t) => {
        const end = onLine(edge, t);
        return <line key={t} x1={0} y1={end.y} x2={end.x} y2={end.y} stroke="#1f2a4a" strokeWidth={0.6 + t} opacity="0.55" />;
      })}
      {/* Yellow safety line and platform coping */}
      <polygon points={`${edge - 74},${H} ${edge - 50},${H} ${VP.x},${VP.y}`} fill="#d9a441" opacity="0.55" />
      <polygon points={`${edge},${H} ${edge + 26},${H} ${VP.x},${VP.y}`} fill="#04060c" />
      <line x1={edge} y1={H} x2={VP.x} y2={VP.y} stroke="#f3e6c8" strokeWidth="1.5" opacity="0.18" />
    </g>
  );
}

function LampPosts() {
  return (
    <g>
      {[0.66, 0.46, 0.33, 0.25, 0.19, 0.15].map((t, index) => {
        const base = onLine(1760, t);
        const height = 440 * t;
        const top = base.y - height;
        return (
          <g key={t}>
            <ellipse cx={base.x} cy={base.y} rx={120 * t} ry={22 * t} fill="url(#lamp-pool)" />
            <rect x={base.x - 3 * t} y={top} width={6 * t} height={height} fill="#111a31" />
            <rect x={base.x - 30 * t} y={top} width={30 * t} height={3 * t} fill="#111a31" />
            <circle cx={base.x - 30 * t} cy={top + 8 * t} r={60 * t} fill="url(#lamp-glow)" className="animate-flicker" style={{ animationDelay: `${index * 0.7}s` }} />
            <path d={`M${base.x - 40 * t} ${top + 3 * t} L${base.x - 20 * t} ${top + 3 * t} L${base.x - 25 * t} ${top + 12 * t} L${base.x - 35 * t} ${top + 12 * t} Z`} fill="#ffe7a8" />
          </g>
        );
      })}
    </g>
  );
}

function Headlight() {
  const signal = onLine(860, 0.32);
  return (
    <g>
      <polygon points={`${VP.x - 2},${VP.y} ${VP.x + 2},${VP.y} 1240,${H} 870,${H}`} fill="url(#beam)" className="animate-beam" />
      <circle cx={VP.x} cy={VP.y - 4} r="150" fill="url(#headlight)" className="animate-headlight svg-center" />
      <circle cx={VP.x} cy={VP.y - 4} r="5" fill="#fffaf0" />
      {/* Distant signal at danger: the Express cannot depart */}
      <rect x={signal.x - 1.5} y={signal.y - 96} width="3" height="96" fill="#111a31" />
      <rect x={signal.x - 6} y={signal.y - 112} width="12" height="22" rx="3" fill="#05070f" />
      <circle cx={signal.x} cy={signal.y - 104} r="16" fill="url(#signal-red)" />
      <circle cx={signal.x} cy={signal.y - 104} r="3.5" fill="#ff6b6b" />
    </g>
  );
}

/** Steam rising from the approaching locomotive. */
function Steam() {
  return (
    <g>
      {[0, 1, 2, 3, 4].map((index) => (
        <circle
          key={index}
          cx={VP.x + (index % 2 === 0 ? -6 : 8)}
          cy={VP.y - 24}
          r={26 + index * 4}
          fill="url(#steam)"
          className="svg-center animate-steam"
          style={{ animationDelay: `${index * 1.4}s` }}
        />
      ))}
    </g>
  );
}

/** Yellow Indian Railways station board. The name has worn away. */
function StationBoard() {
  const t = 0.38;
  const base = onLine(520, t);
  return (
    <g transform={`translate(${base.x} ${base.y}) scale(${t})`}>
      <ellipse cx="0" cy="2" rx="200" ry="14" fill="#000" opacity="0.35" />
      <rect x="-150" y="-130" width="10" height="130" fill="#111a31" />
      <rect x="140" y="-130" width="10" height="130" fill="#111a31" />
      <rect x="-170" y="-260" width="340" height="132" rx="6" fill="#c99a26" stroke="#0a0f1f" strokeWidth="8" />
      <rect x="-158" y="-248" width="316" height="108" rx="3" fill="none" stroke="#0a0f1f" strokeWidth="3" />
      <text x="0" y="-205" textAnchor="middle" fontSize="34" fontWeight="700" fill="#0a0f1f" fontFamily="Nirmala UI, Mangal, sans-serif">
        स्टेशन ? ? ?
      </text>
      <text x="0" y="-158" textAnchor="middle" fontSize="38" fontWeight="800" letterSpacing="6" fill="#0a0f1f" fontFamily="JetBrains Mono Variable, monospace">
        ? ? ? JN.
      </text>
      {/* Frost and wear across the name */}
      <path d="M-170 -170 Q -60 -200 40 -150 T 170 -190 V -128 H -170 Z" fill="#f3e6c8" opacity="0.22" />
      <path d="M-120 -260 L -96 -232 L -110 -214" stroke="#6e5418" strokeWidth="3" fill="none" opacity="0.7" />
    </g>
  );
}

/** A lone passenger backlit by the headlight. Appears, waits, and is gone. */
function Stranger() {
  const t = 0.24;
  const feet = onLine(760, t);
  return (
    <g className="animate-apparition">
      <polygon points={`${feet.x - 6},${feet.y} ${feet.x + 6},${feet.y} ${feet.x - 120},${feet.y + 70} ${feet.x - 150},${feet.y + 66}`} fill="#000" opacity="0.35" />
      <g transform={`translate(${feet.x} ${feet.y}) scale(${t * 2.5})`} fill="#03050a" stroke="#f1cf7a" strokeOpacity="0.25" strokeWidth="1">
        <ellipse cx="0" cy="-91" rx="12" ry="2.4" />
        <rect x="-6.5" y="-102" width="13" height="11" rx="3" />
        <circle cx="0" cy="-84" r="6.5" />
        <path d="M-10 -76 Q -14 -50 -14 -20 L -5 -20 L -4 0 L -1 0 L 0 -18 L 1 0 L 4 0 L 5 -20 L 14 -20 Q 14 -50 10 -76 Q 0 -80 -10 -76 Z" />
        <path d="M10 -70 Q 15 -55 14 -38" fill="none" strokeWidth="4" stroke="#03050a" strokeOpacity="1" />
        <rect x="10" y="-38" width="15" height="11" rx="1.5" />
      </g>
    </g>
  );
}

/** Luggage trolley: a trunk, a tag reading X-7, and parcel 1225-XMAS with its seal broken. */
function Trolley() {
  const t = 0.58;
  const base = onLine(640, t);
  return (
    <g transform={`translate(${base.x} ${base.y}) scale(${t * 1.35})`}>
      <ellipse cx="0" cy="2" rx="140" ry="12" fill="#000" opacity="0.45" />
      <path d="M115 -40 L 145 -118" stroke="#26365e" strokeWidth="6" strokeLinecap="round" />
      <rect x="-118" y="-42" width="236" height="10" rx="2" fill="#1a2240" />
      {[-85, 85].map((x) => (
        <g key={x}>
          <circle cx={x} cy="-14" r="15" fill="#05070f" stroke="#3a4258" strokeWidth="4" />
          <circle cx={x} cy="-14" r="3" fill="#8a94a6" />
        </g>
      ))}

      {/* Leather trunk */}
      <rect x="-108" y="-104" width="122" height="62" rx="4" fill="#3d2216" stroke="#1d0f09" strokeWidth="2" />
      <rect x="-82" y="-104" width="9" height="62" fill="#5c3a22" />
      <rect x="-26" y="-104" width="9" height="62" fill="#5c3a22" />
      {[[-108, -104], [8, -104], [-108, -50], [8, -50]].map(([x, y]) => (
        <rect key={`${x}${y}`} x={x} y={y} width="6" height="8" fill="#b8925a" />
      ))}
      <rect x="-54" y="-112" width="18" height="8" rx="3" fill="none" stroke="#b8925a" strokeWidth="3" />
      {/* Swinging luggage tag */}
      <g className="animate-tag svg-tag">
        <path d="M-45 -108 Q -52 -92 -58 -84" fill="none" stroke="#d9c49a" strokeWidth="1.5" />
        <path d="M-74 -86 h 30 l 6 8 v 26 h -36 Z" fill="#f3e6c8" stroke="#9c6e1e" strokeWidth="1.5" />
        <circle cx="-62" cy="-79" r="2.2" fill="#3d2216" />
        <text x="-56" y="-60" textAnchor="middle" fontSize="13" fontWeight="800" fill="#a3192b" fontFamily="JetBrains Mono Variable, monospace">
          X-7
        </text>
      </g>

      {/* Stacked case */}
      <rect x="-94" y="-142" width="92" height="38" rx="4" fill="#26365e" stroke="#111a31" strokeWidth="2" />
      <rect x="-56" y="-150" width="16" height="8" rx="3" fill="none" stroke="#8a94a6" strokeWidth="3" />

      {/* Parcel 1225-XMAS: red ribbon, broken wax seal */}
      <rect x="22" y="-98" width="86" height="56" rx="2" fill="#d9c49a" stroke="#9c6e1e" strokeWidth="1.5" />
      <rect x="58" y="-98" width="12" height="56" fill="#a3192b" />
      <rect x="22" y="-76" width="86" height="12" fill="#a3192b" />
      <circle cx="64" cy="-70" r="11" fill="#7e1020" stroke="#5a0b16" strokeWidth="2" />
      <path d="M58 -79 L 63 -71 L 59 -66 L 66 -60" fill="none" stroke="#e9dcbc" strokeWidth="1.8" />
      <text x="40" y="-86" fontSize="9" fontWeight="700" fill="#3d2216" fontFamily="JetBrains Mono Variable, monospace">
        1225-XMAS
      </text>
    </g>
  );
}

const BULB_COLOURS = ['#ffe7a8', '#d23a3f', '#f1cf7a', '#8ef0b8', '#fffaf0'];

function Canopy() {
  const random = seeded(2512);
  const loops = 8;
  const span = W / loops;
  const garland: ReactElement[] = [];
  const bulbs: ReactElement[] = [];

  for (let loop = 0; loop < loops; loop += 1) {
    const x0 = loop * span;
    const x2 = x0 + span;
    const sag = 50;
    const path = `M${x0} ${VALANCE - 4} Q ${x0 + span / 2} ${VALANCE + sag} ${x2} ${VALANCE - 4}`;
    garland.push(
      <g key={`g${loop}`}>
        <path d={path} fill="none" stroke="#0f2f23" strokeWidth="16" strokeLinecap="round" />
        <path d={path} fill="none" stroke="#1d5a40" strokeWidth="11" strokeDasharray="3 5" strokeLinecap="round" />
        <path d={path} fill="none" stroke="#2c6e4f" strokeWidth="5" strokeDasharray="2 9" strokeLinecap="round" />
      </g>,
    );
    for (let berry = 0; berry < 6; berry += 1) {
      const t = 0.1 + random() * 0.8;
      const bx = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * (x0 + span / 2) + t ** 2 * x2;
      const by = (1 - t) ** 2 * (VALANCE - 4) + 2 * (1 - t) * t * (VALANCE + sag) + t ** 2 * (VALANCE - 4) - 5 + random() * 8;
      garland.push(<circle key={`berry${loop}-${berry}`} cx={bx} cy={by} r={2.6} fill="#c62f3a" />);
    }
    for (let bulb = 1; bulb <= 6; bulb += 1) {
      const t = bulb / 7;
      const bx = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * (x0 + span / 2) + t ** 2 * x2;
      const by = (1 - t) ** 2 * VALANCE + 2 * (1 - t) * t * (VALANCE + sag + 6) + t ** 2 * VALANCE + 10;
      const colourIndex = (loop * 6 + bulb) % BULB_COLOURS.length;
      bulbs.push(
        <g key={`bulb${loop}-${bulb}`} className="animate-twinkle" style={{ animationDelay: `${((loop * 6 + bulb) * 0.37) % 2.4}s` }}>
          <circle cx={bx} cy={by + 4} r="22" fill={`url(#bulb-${colourIndex})`} />
          <rect x={bx - 2.5} y={by - 6} width="5" height="5" rx="1" fill="#3a4258" />
          <ellipse cx={bx} cy={by + 4} rx="4.2" ry="6.5" fill={BULB_COLOURS[colourIndex]} />
          <ellipse cx={bx - 1.3} cy={by + 1.5} rx="1.2" ry="2" fill="#fff" opacity="0.7" />
        </g>,
      );
    }
  }

  const scallops = Array.from({ length: Math.ceil(W / 24) + 1 }, () => 'a 12 12 0 0 0 24 0').join(' ');

  return (
    <g>
      <rect x="0" y="0" width={W} height={CANOPY} fill="#060912" />
      {Array.from({ length: 9 }, (_, index) => {
        const x = index * 200 - 20;
        return <path key={index} d={`M${x} ${CANOPY} Q ${x + 100} ${CANOPY - 54} ${x + 200} ${CANOPY}`} fill="none" stroke="#1a2645" strokeWidth="3" />;
      })}
      {Array.from({ length: 40 }, (_, index) => (
        <line key={index} x1={index * 40} y1={0} x2={index * 40 + 40} y2={CANOPY} stroke="#111a31" strokeWidth="1" opacity="0.45" />
      ))}
      {/* Carved wooden valance with scalloped edge */}
      <path d={`M0 ${CANOPY} H${W} V${VALANCE - 12} H0 Z`} fill="#0d1428" />
      <path d={`M0 ${VALANCE - 12} ${scallops} V${VALANCE - 12} Z`} fill="#0d1428" />
      {Array.from({ length: Math.ceil(W / 24) }, (_, index) => (
        <circle key={index} cx={index * 24 + 12} cy={VALANCE - 16} r="2.4" fill="#05070f" />
      ))}
      <line x1="0" y1={CANOPY} x2={W} y2={CANOPY} stroke="#b8925a" strokeWidth="2" opacity="0.55" />
      {garland}
      {Array.from({ length: loops + 1 }, (_, index) => (
        <g key={index} transform={`translate(${index * span} ${VALANCE - 4})`}>
          <path d="M0 0 L-6 22 L-1 19 L2 25 Z" fill="#7e1020" />
          <path d="M0 0 L7 22 L2 19 L-1 25 Z" fill="#8f1424" />
          <ellipse cx="-10" cy="-2" rx="11" ry="6" transform="rotate(-18 -10 -2)" fill="#a3192b" />
          <ellipse cx="10" cy="-2" rx="11" ry="6" transform="rotate(18 10 -2)" fill="#a3192b" />
          <circle r="4.5" fill="#d23a3f" />
        </g>
      ))}
      {bulbs}
    </g>
  );
}

export function PlatformScene({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#04060d" />
          <stop offset="0.45" stopColor="#0c1430" />
          <stop offset="0.58" stopColor="#1a2550" />
        </linearGradient>
        <radialGradient id="horizon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f1cf7a" stopOpacity="0.32" />
          <stop offset="1" stopColor="#f1cf7a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0e1630" />
          <stop offset="1" stopColor="#03050b" />
        </linearGradient>
        <linearGradient id="platform" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a2547" />
          <stop offset="1" stopColor="#0a1020" />
        </linearGradient>
        <linearGradient id="rail" gradientUnits="userSpaceOnUse" x1="0" y1={VP.y} x2="0" y2={H}>
          <stop offset="0" stopColor="#ffe7a8" />
          <stop offset="0.3" stopColor="#c9b27e" />
          <stop offset="1" stopColor="#5a6478" />
        </linearGradient>
        <linearGradient id="beam" gradientUnits="userSpaceOnUse" x1="0" y1={VP.y} x2="0" y2={H}>
          <stop offset="0" stopColor="#ffe7a8" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffe7a8" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="headlight">
          <stop offset="0" stopColor="#fffaf0" stopOpacity="0.95" />
          <stop offset="0.12" stopColor="#ffe7a8" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffe7a8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lamp-glow">
          <stop offset="0" stopColor="#ffe7a8" stopOpacity="0.7" />
          <stop offset="1" stopColor="#ffe7a8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lamp-pool">
          <stop offset="0" stopColor="#f1cf7a" stopOpacity="0.28" />
          <stop offset="1" stopColor="#f1cf7a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="signal-red">
          <stop offset="0" stopColor="#ff4d4d" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ff4d4d" stopOpacity="0" />
        </radialGradient>
        {BULB_COLOURS.map((colour, index) => (
          <radialGradient key={colour} id={`bulb-${index}`}>
            <stop offset="0" stopColor={colour} stopOpacity="0.75" />
            <stop offset="1" stopColor={colour} stopOpacity="0" />
          </radialGradient>
        ))}
        <radialGradient id="steam">
          <stop offset="0" stopColor="#c9d2e6" stopOpacity="0.7" />
          <stop offset="1" stopColor="#c9d2e6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="vignette" cx="0.55" cy="0.5" r="0.75">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.6" />
        </radialGradient>
      </defs>

      <rect width={W} height={VP.y} fill="url(#sky)" />
      <Stars />
      <ellipse cx={VP.x} cy={VP.y} rx="760" ry="190" fill="url(#horizon)" />
      <Skyline />
      <rect y={VP.y} width={W} height={H - VP.y} fill="url(#ground)" />
      <Tracks />
      <Steam />
      <Headlight />
      <Platform />
      <StationBoard />
      <Stranger />
      <LampPosts />
      <Trolley />
      <Canopy />
      <rect width={W} height={H} fill="url(#vignette)" />
    </svg>
  );
}
