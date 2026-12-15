import { useId } from 'react';

/**
 * An abandoned platform and an approaching train, drawn locally so the opening does not depend
 * on an image download. Atmospheric layers are decorative and never carry a clue.
 */
export function LastPlatformBackdrop({ align = 'center', atmosphere = false }: { align?: 'center' | 'right'; atmosphere?: boolean }) {
  const id = useId().replace(/:/g, '');
  const sky = `${id}-sky`;
  const glow = `${id}-glow`;
  const fog = `${id}-fog`;

  return (
    <div aria-hidden="true" data-testid="last-platform-backdrop" className="last-platform pointer-events-none absolute inset-0 overflow-hidden">
      <svg className="absolute inset-0 h-full w-full" viewBox={align === 'right' ? '320 0 1600 1000' : '0 0 1600 1000'} preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={sky} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#03070b" />
            <stop offset="0.62" stopColor="#142526" />
            <stop offset="1" stopColor="#080d10" />
          </linearGradient>
          <radialGradient id={glow}>
            <stop offset="0" stopColor="#f4d8a4" stopOpacity=".75" />
            <stop offset=".18" stopColor="#cc9960" stopOpacity=".26" />
            <stop offset="1" stopColor="#cc9960" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={fog} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#9bada3" stopOpacity="0" />
            <stop offset=".5" stopColor="#9bada3" stopOpacity=".16" />
            <stop offset="1" stopColor="#9bada3" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="1920" height="1000" fill={`url(#${sky})`} />
        <circle cx="1125" cy="505" r="330" fill={`url(#${glow})`} />
        <path d="M0 0H1600V125L1130 300 0 220Z" fill="#05090b" />
        <path d="M0 110L1130 300M0 220L1130 325M250 0L1130 300M700 0L1130 300" stroke="#293230" strokeWidth="10" opacity=".55" />
        <path d="M0 145H140V1000H0ZM205 175H255V750H205ZM438 215H471V675H438ZM628 244H650V615H628Z" fill="#050a0c" />
        <path d="M0 695L1030 555 0 1000ZM1600 678L1215 555 1600 1000Z" fill="#090e10" />
        <path d="M460 1000L1080 570M860 1000L1110 570M1600 1000L1160 570M1340 1000L1140 570" stroke="#7b7765" strokeWidth="8" opacity=".44" />
        <path d="M650 870L1510 870M800 760L1400 760M920 675L1300 675M1000 615L1235 615" stroke="#383b35" strokeWidth="9" opacity=".55" />
        <path d="M1015 566V476Q1015 414 1056 395Q1120 365 1180 395Q1220 414 1220 476V566Z" fill="#090d0d" stroke="#49514a" strokeWidth="5" />
        <path d="M1043 468Q1043 418 1120 417Q1193 418 1193 468V505H1043Z" fill="#243332" stroke="#49514a" strokeWidth="4" />
        <path d="M1120 419V505M1043 468H1193" stroke="#0a1111" strokeWidth="7" />
        <circle className="last-platform-light" cx="1120" cy="490" r="15" fill="#f3d09d" />
        <circle cx="1120" cy="490" r="65" fill={`url(#${glow})`} />
        <path d="M1005 565H1230L1250 605H985Z" fill="#111918" />
        <rect x="174" y="310" width="370" height="135" rx="4" fill="#080d0e" stroke="#536059" strokeWidth="5" transform="rotate(-3 174 310)" />
        <path d="M208 357L460 344M207 382L395 372M207 404L322 397" stroke="#a2a192" strokeWidth="4" opacity=".22" />
        <rect x="-100" y="600" width="1800" height="210" fill={`url(#${fog})`} className="last-platform-mist" />
      </svg>
      <div className="last-platform-scrim absolute inset-0" />
      <div className="last-platform-vignette absolute inset-0" />
      {atmosphere && (
        <div className="prologue-atmosphere">
          <div className="prologue-light-beam" />
          <div className="prologue-mist prologue-mist-back" />
          <div className="prologue-mist prologue-mist-front" />
          <div className="prologue-dust" />
        </div>
      )}
    </div>
  );
}
