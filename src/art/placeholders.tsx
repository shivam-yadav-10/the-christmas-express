import type { ArtAssetDefinition } from './manifest';

/**
 * Coded stand-ins for the generated art. Each fills its box (the wrapper in <Art>
 * supplies the aspect ratio), so swapping in the real image never moves the layout.
 * SVG coordinates are unitless viewBox units, not CSS lengths.
 */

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

function hashId(id: string): number {
  return [...id].reduce((total, character) => (total * 31 + character.charCodeAt(0)) >>> 0, 7);
}

function SceneVariant({ asset }: { asset: ArtAssetDefinition }) {
  const random = seeded(hashId(asset.id));
  const tint = asset.tint ?? '#f1cf7a';
  const stars = Array.from({ length: 36 }, () => ({ x: random() * 160, y: random() * 50, r: 0.2 + random() * 0.5, o: 0.3 + random() * 0.6 }));
  const skyline = Array.from({ length: 22 }, (_, index) => ({ x: index * 7.6, h: 4 + random() * 14, w: 5 + random() * 3 }));
  return (
    <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`sky-${asset.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#04060d" />
          <stop offset="0.6" stopColor="#12204a" />
          <stop offset="1" stopColor="#1a2550" />
        </linearGradient>
        <radialGradient id={`glow-${asset.id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={tint} stopOpacity="0.5" />
          <stop offset="1" stopColor={tint} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="160" height="90" fill={`url(#sky-${asset.id})`} />
      {stars.map((star, index) => (
        <circle key={index} cx={star.x} cy={star.y} r={star.r} fill="#faf3e1" opacity={star.o} />
      ))}
      <ellipse cx="96" cy="52" rx="62" ry="18" fill={`url(#glow-${asset.id})`} />
      <g fill="#0a1124">
        {skyline.map((building, index) => (
          <rect key={index} x={building.x} y={54 - building.h} width={building.w} height={building.h + 2} />
        ))}
      </g>
      <rect y="54" width="160" height="36" fill="#0b1226" />
      <path d="M62 90 L96 54 L108 54 L148 90 Z" fill="#0a0f1c" />
      <path d="M62 90 L96 54 M148 90 L108 54" stroke={tint} strokeWidth="0.6" opacity="0.7" fill="none" />
      <circle cx="102" cy="53.5" r="1.6" fill="#fffaf0" />
    </svg>
  );
}

function TracksVariant({ asset }: { asset: ArtAssetDefinition }) {
  const tint = asset.tint ?? '#8a94a6';
  const fans = [8, 36, 64, 96, 128, 152];
  return (
    <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <rect width="160" height="90" fill="#070b18" />
      <rect y="38" width="160" height="52" fill="#0b1226" />
      <ellipse cx="80" cy="38" rx="70" ry="14" fill={tint} opacity="0.22" />
      {fans.map((x) => (
        <line key={x} x1={x} y1="90" x2="80" y2="38" stroke="#c9b27e" strokeWidth="0.5" opacity="0.65" />
      ))}
      {[0.2, 0.35, 0.55, 0.8].map((t) => (
        <line key={t} x1={80 - 78 * t} y1={38 + 52 * t} x2={80 + 78 * t} y2={38 + 52 * t} stroke="#1c2540" strokeWidth={0.4 + t} />
      ))}
      <rect x="76" y="12" width="8" height="26" fill="#111a31" />
      {[0, 1, 2].map((lamp) => (
        <circle key={lamp} cx="80" cy={17 + lamp * 6} r="1.8" fill={['#d23a3f', '#f1cf7a', '#2fbf71'][lamp]} opacity={lamp === 2 ? 1 : 0.35} />
      ))}
    </svg>
  );
}

function CoachVariant({ asset }: { asset: ArtAssetDefinition }) {
  const tint = asset.tint ?? '#a3192b';
  return (
    <svg viewBox="0 0 240 90" preserveAspectRatio="xMidYMid meet" className="h-full w-full" aria-hidden="true">
      <rect x="6" y="14" width="228" height="56" rx="8" fill={tint} stroke="#05070f" strokeWidth="1.5" />
      <rect x="6" y="46" width="228" height="8" fill="#f3e6c8" opacity="0.8" />
      {Array.from({ length: 8 }, (_, index) => (
        <rect key={index} x={18 + index * 27} y="22" width="18" height="20" rx="2" fill="#ffe7a8" opacity="0.85" />
      ))}
      <rect x="2" y="10" width="236" height="5" rx="2" fill="#2a1a12" />
      {[34, 62, 178, 206].map((x) => (
        <g key={x}>
          <circle cx={x} cy="76" r="8" fill="#05070f" stroke="#3a4258" strokeWidth="2" />
          <circle cx={x} cy="76" r="2" fill="#8a94a6" />
        </g>
      ))}
    </svg>
  );
}

function InteriorVariant({ asset }: { asset: ArtAssetDefinition }) {
  const tint = asset.tint ?? '#4a2a18';
  return (
    <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <rect width="160" height="90" fill="#1b0f0a" opacity="0.92" />
      <rect y="70" width="160" height="20" fill={tint} />
      {[12, 58, 104].map((x) => (
        <g key={x}>
          <rect x={x} y="14" width="44" height="40" rx="3" fill="#0c1430" stroke="#b8925a" strokeWidth="1.4" />
          <rect x={x + 3} y="17" width="38" height="34" rx="1.5" fill="#12204a" />
        </g>
      ))}
      <rect y="6" width="160" height="3" fill="#b8925a" opacity="0.7" />
    </svg>
  );
}

function StripVariant({ asset }: { asset: ArtAssetDefinition }) {
  const random = seeded(hashId(asset.id));
  const tint = asset.tint ?? '#1a2645';
  const ridge = Array.from({ length: 33 }, (_, index) => `${index * 5},${34 + Math.sin(index * 0.7 + random()) * 6 + random() * 4}`).join(' ');
  return (
    <svg viewBox="0 0 160 40" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
      <rect width="160" height="40" fill="#070b18" />
      <polygon points={`0,40 ${ridge} 160,40`} fill={tint} />
      {Array.from({ length: 10 }, (_, index) => (
        <rect key={index} x={random() * 156} y={26 + random() * 10} width="1.2" height="1.4" fill="#f1cf7a" opacity="0.8" />
      ))}
    </svg>
  );
}

function TextureVariant({ asset }: { asset: ArtAssetDefinition }) {
  return (
    <div
      className="h-full w-full"
      style={{
        backgroundColor: asset.tint ?? '#f3e6c8',
        backgroundImage:
          'repeating-linear-gradient(0deg, rgb(110 15 28 / 5%) 0 0.0625rem, transparent 0.0625rem 0.375rem), radial-gradient(circle at 20% 15%, rgb(255 255 255 / 35%), transparent 50%)',
      }}
    />
  );
}

function ParcelVariant({ asset }: { asset: ArtAssetDefinition }) {
  const tint = asset.tint ?? '#a3192b';
  return (
    <svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid meet" className="h-full w-full" aria-hidden="true">
      <rect x="14" y="26" width="92" height="52" rx="3" fill="#d9c49a" stroke="#9c6e1e" strokeWidth="1.5" />
      <rect x="54" y="26" width="12" height="52" fill={tint} />
      <rect x="14" y="46" width="92" height="12" fill={tint} />
      <circle cx="60" cy="52" r="9" fill="#7e1020" stroke="#5a0b16" strokeWidth="1.5" />
      <path d="M55 46 L60 52 L56 56 L63 60" fill="none" stroke="#e9dcbc" strokeWidth="1.4" />
      <rect x="76" y="58" width="22" height="12" rx="1" fill="#f3e6c8" stroke="#9c6e1e" strokeWidth="0.8" />
    </svg>
  );
}

export function ArtPlaceholder({ asset }: { asset: ArtAssetDefinition }) {
  switch (asset.placeholder) {
    case 'scene':
      return <SceneVariant asset={asset} />;
    case 'tracks':
      return <TracksVariant asset={asset} />;
    case 'coach':
      return <CoachVariant asset={asset} />;
    case 'interior':
      return <InteriorVariant asset={asset} />;
    case 'strip':
      return <StripVariant asset={asset} />;
    case 'texture':
      return <TextureVariant asset={asset} />;
    case 'parcel':
      return <ParcelVariant asset={asset} />;
  }
}
