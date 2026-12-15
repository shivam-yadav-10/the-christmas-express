export interface OptimizeOptions {
  sourceDir: string;
  outDir: string;
  assets?: readonly unknown[];
  force?: boolean;
  log?: (line: string) => void;
}

export interface OptimizeResult {
  converted: string[];
  skipped: string[];
  unknown: string[];
  warnings: string[];
}

export function optimizeArt(options: OptimizeOptions): Promise<OptimizeResult>;
export function artStatus(options: { outDir: string; assets?: readonly { id: string }[] }): { done: string[]; missing: string[] };
