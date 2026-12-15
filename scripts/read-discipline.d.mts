export const FORBIDDEN: Set<string>;
export function findDirectDatabaseCalls(source: string): string[];
export function scan(directory: string, allowed?: string[]): Array<{ file: string; names: string[] }>;
