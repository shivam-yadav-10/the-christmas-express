import type { Config } from 'tailwindcss';
import defaultTheme from 'tailwindcss/defaultTheme';

/**
 * rem-only Tailwind theme.
 *
 * Tailwind 3 ships a few pixel-based defaults (border/ring/outline widths, blur,
 * shadows, underline offsets, breakpoints and the `px` spacing key). This config
 * is the single conversion layer: every pixel value in those defaults is rewritten
 * to rem (16 = 1rem) and the `px` spacing key is removed, so utilities such as
 * `p-px` no longer exist. App source must never contain pixel units; see
 * scripts/check-units.mjs.
 */
const ROOT = 16;
const PIXEL_VALUE = /(-?\d*\.?\d+)px\b/g;

function toRem(value: string): string {
  return value.replace(PIXEL_VALUE, (_match, amount: string) => {
    const rem = Number.parseFloat((Number(amount) / ROOT).toFixed(4));
    return rem === 0 ? '0' : `${rem}rem`;
  });
}

type ThemeValue = string | number | ThemeValue[] | { [key: string]: ThemeValue };

function remify<T>(value: T): T {
  if (typeof value === 'string') return toRem(value) as T;
  if (Array.isArray(value)) return value.map((entry) => remify(entry)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, ThemeValue>)
        .filter(([key]) => key !== 'px')
        .map(([key, entry]) => [key, remify(entry)]),
    ) as T;
  }
  return value;
}

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: { sm: '40rem', md: '48rem', lg: '64rem', xl: '80rem', '2xl': '96rem' },
    spacing: remify(defaultTheme.spacing),
    borderWidth: remify(defaultTheme.borderWidth),
    borderRadius: remify(defaultTheme.borderRadius),
    ringWidth: remify(defaultTheme.ringWidth),
    ringOffsetWidth: remify(defaultTheme.ringOffsetWidth),
    outlineWidth: remify(defaultTheme.outlineWidth),
    outlineOffset: remify(defaultTheme.outlineOffset),
    blur: remify(defaultTheme.blur),
    boxShadow: remify(defaultTheme.boxShadow),
    dropShadow: remify(defaultTheme.dropShadow),
    textUnderlineOffset: remify(defaultTheme.textUnderlineOffset),
    textDecorationThickness: remify(defaultTheme.textDecorationThickness),
    extend: {
      colors: {
        // Midnight navy / charcoal base
        night: {
          950: '#05070f',
          900: '#0a0f1f',
          800: '#111a31',
          700: '#1a2645',
          600: '#26365e',
        },
        // Deep Indian Railways red, doubling as Christmas red
        rail: { DEFAULT: '#a3192b', deep: '#6e0f1c', bright: '#d23a3f' },
        // Warm Christmas gold
        gold: { DEFAULT: '#d9a441', soft: '#f1cf7a', deep: '#9c6e1e', glow: '#ffe7a8' },
        // Signal green
        signal: { DEFAULT: '#2fbf71', deep: '#1b7a47', glow: '#8ef0b8' },
        // Aged ticket cream
        parchment: { DEFAULT: '#f3e6c8', soft: '#faf3e1', deep: '#d9c49a' },
        // Origin route colours (spec §6): Amber uses gold, Red uses rail, Green uses signal
        route: { blue: '#3b82c4', teal: '#2bb5b0' },
        // Subtle metallic
        brass: '#b8925a',
        steel: '#8a94a6',
      },
      fontFamily: {
        display: ['var(--journey-font-body)'],
        body: ['var(--journey-font-body)'],
        board: ['var(--journey-font-board)'],
      },
      maxWidth: {
        page: '90rem',
      },
      boxShadow: {
        lamp: '0 0 1.5rem rgb(241 207 122 / 0.35), 0 0 4rem rgb(217 164 65 / 0.18)',
        'lamp-lg': '0 0 2.5rem rgb(255 231 168 / 0.45), 0 0 7.5rem rgb(217 164 65 / 0.25)',
        ticket: '0 0.75rem 2.5rem rgb(0 0 0 / 0.45)',
      },
      keyframes: {
        twinkle: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '1' },
        },
        rise: {
          from: { opacity: '0', transform: 'translateY(0.875rem)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        flicker: {
          '0%, 100%': { opacity: '0.9' },
          '42%': { opacity: '1' },
          '45%': { opacity: '0.7' },
          '48%': { opacity: '0.95' },
        },
        headlight: {
          '0%, 100%': { opacity: '0.75', transform: 'scale(0.92)' },
          '50%': { opacity: '1', transform: 'scale(1.08)' },
        },
        beam: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '0.95' },
        },
        // A stopped clock: the second hand strains forward and falls back.
        stuck: {
          '0%, 88%, 100%': { transform: 'rotate(0deg)' },
          '92%': { transform: 'rotate(2.5deg)' },
          '96%': { transform: 'rotate(-0.6deg)' },
        },
        // A sign swinging into place from its chains.
        hang: {
          '0%': { opacity: '0', transform: 'translateY(-2rem) rotate(-3deg)' },
          '55%': { opacity: '1', transform: 'translateY(0) rotate(1.4deg)' },
          '78%': { transform: 'rotate(-0.6deg)' },
          '100%': { opacity: '1', transform: 'translateY(0) rotate(0deg)' },
        },
        sway: {
          '0%, 100%': { transform: 'rotate(-0.35deg)' },
          '50%': { transform: 'rotate(0.35deg)' },
        },
        steam: {
          '0%': { opacity: '0', transform: 'translateY(0) scale(0.6)' },
          '20%': { opacity: '0.55' },
          '100%': { opacity: '0', transform: 'translateY(-5rem) translateX(-1.5rem) scale(2.6)' },
        },
        // The stranger on the platform: mostly absent, briefly there.
        apparition: {
          '0%, 52%': { opacity: '0' },
          '60%': { opacity: '0.95' },
          '63%': { opacity: '0.55' },
          '65%, 84%': { opacity: '0.95' },
          '92%, 100%': { opacity: '0' },
        },
        tag: {
          '0%, 100%': { transform: 'rotate(-7deg)' },
          '50%': { transform: 'rotate(6deg)' },
        },
        fog: {
          '0%': { transform: 'translateX(-8%)' },
          '100%': { transform: 'translateX(8%)' },
        },
        // A lost ticket carried across the platform by the wind, then gone for a while.
        ticket: {
          '0%': { opacity: '0', transform: 'translate(-12vw, 68vh) rotate(-25deg)' },
          '4%': { opacity: '1' },
          '14%': { transform: 'translate(22vw, 56vh) rotate(18deg)' },
          '26%': { transform: 'translate(48vw, 62vh) rotate(-12deg)' },
          '38%': { transform: 'translate(76vw, 46vh) rotate(28deg)' },
          '46%': { opacity: '1' },
          '50%': { opacity: '0', transform: 'translate(108vw, 40vh) rotate(-8deg)' },
          '100%': { opacity: '0', transform: 'translate(108vw, 40vh) rotate(-8deg)' },
        },
        flutter: {
          '0%, 100%': { transform: 'rotateY(0deg) rotateX(10deg)' },
          '50%': { transform: 'rotateY(70deg) rotateX(-15deg)' },
        },
        spinRecord: {
          to: { transform: 'rotate(360deg)' },
        },
        neon: {
          '0%, 100%': { opacity: '1', filter: 'drop-shadow(0 0 0.35rem rgb(255 231 168 / 0.7))' },
          '48%': { opacity: '0.95' },
          '50%': { opacity: '0.7' },
          '52%': { opacity: '1', filter: 'drop-shadow(0 0 0.6rem rgb(255 231 168 / 0.9))' },
        },
        // A bright pulse running along a route drawn with pathLength=1
        routePulse: {
          to: { strokeDashoffset: '0' },
        },
        stationPulse: {
          '0%': { opacity: '0.6', transform: 'scale(0.8)' },
          '100%': { opacity: '0', transform: 'scale(2.6)' },
        },
        eq: {
          '0%, 100%': { transform: 'scaleY(0.25)' },
          '50%': { transform: 'scaleY(1)' },
        },
      },
      animation: {
        twinkle: 'twinkle 2.4s ease-in-out infinite',
        rise: 'rise 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) both',
        flicker: 'flicker 4.5s ease-in-out infinite',
        headlight: 'headlight 3.2s ease-in-out infinite',
        beam: 'beam 3.2s ease-in-out infinite',
        stuck: 'stuck 1s ease-out infinite',
        hang: 'hang 1.6s cubic-bezier(0.2, 0.7, 0.2, 1) 0.35s both',
        sway: 'sway 7s ease-in-out 2s infinite',
        steam: 'steam 7s ease-out infinite',
        apparition: 'apparition 22s ease-in-out 3s infinite both',
        tag: 'tag 3.4s ease-in-out infinite',
        fog: 'fog 40s ease-in-out infinite alternate',
        'fog-slow': 'fog 60s ease-in-out infinite alternate-reverse',
        ticket: 'ticket 28s linear 5s infinite both',
        flutter: 'flutter 1.1s ease-in-out infinite',
        'spin-record': 'spinRecord 3.2s linear infinite',
        neon: 'neon 3.6s ease-in-out infinite',
        eq: 'eq 0.9s ease-in-out infinite',
        'route-pulse': 'routePulse 3.2s linear infinite',
        'station-pulse': 'stationPulse 2.2s ease-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
