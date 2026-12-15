export interface PxViolation {
  line: number;
  column: number;
  match: string;
}

export function findPxViolations(text: string): PxViolation[];
