import type { Exhibit } from '../game/overrideCase';

export function StoryIllustration({ kind }: { kind: Exhibit['illustration'] }) {
  if (!kind) return null;

  if (kind === 'train') {
    return (
      <figure className="ov-storybook-plate">
        <svg viewBox="0 0 660 150" role="img" aria-label="Christmas Eve train carriage moving through snow under starlight">
          <rect width="660" height="150" rx="4" className="ov-plate-sky" />
          <circle cx="575" cy="34" r="14" className="ov-plate-moon" />
          <path d="M0 122 Q165 110 330 120 T660 116 V150 H0 Z" className="ov-plate-snow" />
          <g transform="translate(88, 52)">
            <rect x="0" y="10" width="484" height="54" rx="5" className="ov-plate-car" />
            <rect x="18" y="22" width="44" height="24" rx="2" className="ov-plate-win" />
            <rect x="76" y="22" width="44" height="24" rx="2" className="ov-plate-win" />
            <rect x="134" y="22" width="44" height="24" rx="2" className="ov-plate-win" />
            <rect x="192" y="22" width="44" height="24" rx="2" className="ov-plate-win-lit" />
            <rect x="250" y="22" width="44" height="24" rx="2" className="ov-plate-win" />
            <rect x="308" y="22" width="44" height="24" rx="2" className="ov-plate-win" />
            <rect x="366" y="22" width="44" height="24" rx="2" className="ov-plate-win" />
            <rect x="424" y="22" width="44" height="24" rx="2" className="ov-plate-win" />
            <text x="214" y="38" textAnchor="middle" className="ov-plate-label">4</text>
          </g>
        </svg>
        <figcaption>Christmas Eve, 1997 Â· Coach X-7 glides through snow as Compartment 4â€™s light goes out at 11:45 PM.</figcaption>
      </figure>
    );
  }

  if (kind === 'tonic') {
    return (
      <figure className="ov-storybook-plate">
        <svg viewBox="0 0 660 140" role="img" aria-label="Comparison showing clean brandy decanter and poisoned warm milk tonic">
          <rect width="660" height="140" rx="4" className="ov-plate-paper" />
          <g transform="translate(120, 22)">
            <rect x="16" y="16" width="48" height="62" rx="6" className="ov-plate-glass" />
            <rect x="30" y="4" width="20" height="12" rx="2" className="ov-plate-glass" />
            <text x="40" y="96" textAnchor="middle" className="ov-plate-caption">Brandy Decanter Â· CLEAN</text>
          </g>
          <text x="330" y="74" textAnchor="middle" className="ov-plate-vs">VS</text>
          <g transform="translate(460, 22)">
            <path d="M18 20 H62 L56 76 H24 Z" className="ov-plate-poison" />
            <text x="40" y="96" textAnchor="middle" className="ov-plate-caption">11:20 PM Milk Tonic Â· ACONITE</text>
          </g>
        </svg>
        <figcaption>Forensic chemistry annex: zero poison in the brandy; aconite suspended in warm milk tonic.</figcaption>
      </figure>
    );
  }

  if (kind === 'watch') {
    return (
      <figure className="ov-storybook-plate">
        <svg viewBox="0 0 660 140" role="img" aria-label="Pocket watches showing an estimated ingestion window before the 11:45 PM collapse">
          <rect width="660" height="140" rx="4" className="ov-plate-paper" />
          <g transform="translate(130, 70)">
            <circle r="44" className="ov-plate-watch" />
            <line x1="0" y1="0" x2="0" y2="-24" className="ov-plate-hand" />
            <line x1="0" y1="0" x2="22" y2="12" className="ov-plate-hand" />
            <text x="0" y="58" textAnchor="middle" className="ov-plate-caption">11:15â€“11:25 Â· Estimated</text>
          </g>
          <path d="M210 70 H430" className="ov-plate-arrow" />
          <text x="320" y="56" textAnchor="middle" className="ov-plate-caption">Estimated 20â€“30 minutes</text>
          <g transform="translate(520, 70)">
            <circle r="44" className="ov-plate-watch-alert" />
            <line x1="0" y1="0" x2="0" y2="-24" className="ov-plate-hand" />
            <line x1="0" y1="0" x2="-22" y2="12" className="ov-plate-hand" />
            <text x="0" y="58" textAnchor="middle" className="ov-plate-caption">11:45 PM Â· Collapse</text>
          </g>
        </svg>
        <figcaption>The estimated interval suggests an earlier ingestion; it cannot identify who prepared the drink.</figcaption>
      </figure>
    );
  }

  if (kind === 'timeline') {
    return (
      <figure className="ov-storybook-plate">
        <svg viewBox="0 0 660 140" role="img" aria-label="Witnessed locations and movements around 11:20 PM">
          <rect width="660" height="140" rx="4" className="ov-plate-paper" />
          <g transform="translate(24, 24)">
            <rect width="190" height="86" rx="4" className="ov-plate-box" />
            <text x="95" y="28" textAnchor="middle" className="ov-plate-caption">DINING CAR</text>
            <text x="95" y="50" textAnchor="middle" className="ov-plate-small">Siddharth (11:10) Â· Ananya (11:15)</text>
            <text x="95" y="68" textAnchor="middle" className="ov-plate-small">Not continuously observed</text>
          </g>
          <g transform="translate(235, 24)">
            <rect width="190" height="86" rx="4" className="ov-plate-box" />
            <text x="95" y="28" textAnchor="middle" className="ov-plate-caption">COMPARTMENT 3 Â· BRIDGE</text>
            <text x="95" y="50" textAnchor="middle" className="ov-plate-small">Rohan Â· Verma Â· Nalini</text>
            <text x="95" y="68" textAnchor="middle" className="ov-plate-small">Served tea at 11:20 PM</text>
          </g>
          <g transform="translate(446, 24)">
            <rect width="190" height="86" rx="4" className="ov-plate-box" />
            <text x="95" y="28" textAnchor="middle" className="ov-plate-caption">COMPARTMENT 4 Â· 11:20 PM</text>
            <text x="95" y="50" textAnchor="middle" className="ov-plate-small">Dr. Elena Dâ€™Souza</text>
            <text x="95" y="68" textAnchor="middle" className="ov-plate-small">Tonic previously unattended</text>
          </g>
        </svg>
        <figcaption>Witnessed movements around the poisoning window; the gaps are as important as the sightings.</figcaption>
      </figure>
    );
  }

  if (kind === 'coach') {
    return (
      <figure className="ov-plan">
        <svg viewBox="0 0 660 170" role="img" aria-labelledby="ov-plan-title" aria-describedby="ov-plan-description">
          <title id="ov-plan-title">Coach X-7 compartment plan</title>
          <desc id="ov-plan-description">Eight compartments open onto a shared corridor: 1 Nalini, 2 Rohan, 3 Verma, 4 Vikram, 5 Meera, 6 Dr. Dâ€™Souza, 7 Siddharth, 8 Ananya. Exterior windows are sealed.</desc>
          {[
            ['Nalini', '1'], ['Rohan', '2'], ['Verma', '3'], ['Vikram', '4'],
            ['Meera', '5'], ['Dâ€™Souza', '6'], ['Siddharth', '7'], ['Ananya', '8'],
          ].map(([name, number], index) => (
            <g key={number} transform={`translate(${14 + index * 79}, 18)`}>
              <rect width="73" height="86" rx="3" className={number === '4' ? 'ov-plan-victim' : ''} />
              <text x="36.5" y="34" textAnchor="middle">{number}</text>
              <text x="36.5" y="58" textAnchor="middle" className="ov-plan-name">{name}</text>
              <path d="M 24 86 h 25" className="ov-plan-door" />
            </g>
          ))}
          <path d="M14 132 H646" className="ov-plan-corridor" />
          <text x="330" y="156" textAnchor="middle" className="ov-plan-name">SHARED CORRIDOR Â· SEALED EXTERIOR WINDOWS Â· TO DINING CAR â†’</text>
        </svg>
        <figcaption>Compartment 4â€™s door was locked from inside with its thumbturn; no one entered at 11:45 PM.</figcaption>
      </figure>
    );
  }

  return null;
}

