import { useId } from 'react';
import './puzzle-ghost.css';

/** Shared brief apparition used when a puzzle board is disturbed. */
export function PuzzleGhost() {
  const cloak = useId();
  return <div className="puzzle-ghost" aria-hidden="true"><svg viewBox="0 0 240 300">
    <defs><linearGradient id={cloak} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#e0faf0" stopOpacity=".85" /><stop offset="1" stopColor="#a4d6d4" stopOpacity="0" /></linearGradient></defs>
    <path d="M92 92 C83 67 96 42 120 42 C145 42 156 67 148 92 C179 103 190 135 194 182 L218 253 C189 238 174 260 155 245 C139 260 127 242 117 258 C101 242 86 260 69 245 C54 260 40 242 22 254 L47 183 C51 135 62 104 92 92 Z" fill={`url(#${cloak})`} />
    <path d="M101 80 L108 81 M132 81 L139 80" stroke="#193e43" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
  </svg></div>;
}
