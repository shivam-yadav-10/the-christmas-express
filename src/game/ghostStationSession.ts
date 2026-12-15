import { CARGO, queenRoute, weighCoins, type Cargo } from './ghostStation';

export const GHOST_PREVIEW_SESSION_KEY = 'christmas-express.ghost-study.v1';
export const SAMPLE_ORDER: Cargo[] = ['Wolf', 'Cabbage', 'Goat'];
export interface Weighing { left: number[]; right: number[]; result: 'left' | 'right' | 'level' }
export interface CoinEvidence { number: number; history: Weighing[] }
export interface StationCheckpoint {
  stage: number;
  unlocked: number;
  coin: CoinEvidence | null;
  ferry: Cargo[] | null;
  queens: number[] | null;
  opened: boolean;
}
export interface StationSession { team: number; teams: StationCheckpoint[] }

export function newStationSession(): StationSession {
  return { team: 0, teams: Array.from({ length: 4 }, () => ({
    stage: 0, unlocked: 0, coin: null, ferry: null, queens: null, opened: false,
  })) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isStage(value: unknown): value is number {
  return Number.isInteger(value) && typeof value === 'number' && value >= 0 && value <= 3;
}

function validCoin(value: unknown): value is CoinEvidence | null {
  if (value === null) return true;
  if (!isRecord(value) || typeof value.number !== 'number' || !Number.isInteger(value.number)
    || value.number < 1 || value.number > 9 || !Array.isArray(value.history) || value.history.length !== 2) return false;
  const heavy = value.number;
  return value.history.every((reading: unknown) => {
    if (!isRecord(reading) || !Array.isArray(reading.left) || !Array.isArray(reading.right)
      || reading.left.some(coin => typeof coin !== 'number') || reading.right.some(coin => typeof coin !== 'number')) return false;
    return weighCoins(reading.left, reading.right, heavy) === reading.result;
  });
}

function validOrder(value: unknown): value is Cargo[] | null {
  return value === null || (Array.isArray(value) && value.length === 3 && value[2] === 'Goat'
    && new Set(value).size === 3 && value.every(item => CARGO.includes(item)));
}

function validCheckpoint(value: unknown, team: number): value is StationCheckpoint {
  if (!isRecord(value) || !isStage(value.stage) || !isStage(value.unlocked) || value.stage > value.unlocked
    || !validCoin(value.coin) || !validOrder(value.ferry) || typeof value.opened !== 'boolean') return false;
  if (value.queens === null) return true;
  const { solution } = queenRoute(team, value.coin?.number ?? 7, value.ferry ?? SAMPLE_ORDER);
  return Array.isArray(value.queens) && value.queens.length === 7 && value.queens.every((column, row) => column === solution[row]);
}

/** Reads only validated, versioned preview evidence; corrupt/unavailable storage is reported by the caller. */
export function readStationSession(key = GHOST_PREVIEW_SESSION_KEY, liveTeam?: number): StationSession {
  const raw = sessionStorage.getItem(key);
  if (raw === null) return newStationSession();
  if (raw.length > 16_384) throw new Error('Ghost Station preview checkpoint exceeds its storage limit.');
  const value: unknown = JSON.parse(raw);
  if (!isRecord(value) || !isStage(value.team) || !Array.isArray(value.teams)
    || value.teams.length !== 4 || !value.teams.every(validCheckpoint)) throw new Error('Invalid Ghost Station preview checkpoint.');
  if (liveTeam !== undefined) {
    if (value.team !== liveTeam) throw new Error('Saved station progress belongs to a different team variant.');
    const progress = value.teams[liveTeam];
    if ((progress.ferry && !progress.coin) || (progress.queens && !progress.ferry)
      || (progress.opened && !progress.queens) || progress.unlocked !== (
        progress.queens ? 3 : progress.ferry ? 2 : progress.coin ? 1 : 0
      )) throw new Error('Saved station evidence is incomplete.');
  }
  return { team: value.team, teams: value.teams };
}

/** Keeps live checkpoints separate from design-study scene jumps and from other teams. */
export function ghostStationSessionKey(teamId: string): string {
  if (!teamId || teamId.length > 128 || /[/\\\u0000-\u001f]/.test(teamId)) throw new Error('Invalid station team identity.');
  return `christmas-express.ghost-station.v1:${teamId}`;
}
