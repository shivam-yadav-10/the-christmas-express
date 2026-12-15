export const LEGITIMATE_PACKAGES = [
  { id: 'A', destination: 'Hyderabad', weight: 12, colour: 'Brown', stamp: 'B' },
  { id: 'B', destination: 'Kolkata', weight: 18, colour: 'Black', stamp: 'E' },
  { id: 'C', destination: 'Jaipur', weight: 9, colour: 'Green', stamp: 'A' },
  { id: 'D', destination: 'Goa', weight: 15, colour: 'Maroon', stamp: 'C' },
] as const;

export const CREW = ['Conductor', 'Engineer', 'Courier', 'Controller'] as const;
export type CrewMember = (typeof CREW)[number];

export const HANDLER_BY_PACKAGE: Readonly<Record<(typeof LEGITIMATE_PACKAGES)[number]['id'], CrewMember>> = {
  A: 'Conductor',
  B: 'Engineer',
  C: 'Courier',
  D: 'Controller',
};

export const LUGGAGE_CLUES = [
  'The Conductor handled the brown parcel bound for Hyderabad.',
  'The Engineer handled the heaviest parcel.',
  'The Courier handled the lightest parcel bound for Jaipur.',
  'The Controller handled the maroon parcel bound for Goa.',
] as const;

export function luggageGridSolved(assignments: Readonly<Record<string, string>>): boolean {
  return LEGITIMATE_PACKAGES.every((parcel) => assignments[parcel.id] === HANDLER_BY_PACKAGE[parcel.id]);
}

export function luggageStampExtraction(): string {
  return `${CREW.map((handler) => {
    const parcel = LEGITIMATE_PACKAGES.find((candidate) => HANDLER_BY_PACKAGE[candidate.id] === handler);
    if (!parcel) throw new Error(`Missing parcel assignment for ${handler}.`);
    return parcel.stamp;
  }).join('')}ON`;
}
