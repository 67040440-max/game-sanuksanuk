import type { Difficulty, SavedStats } from './types';

const STORAGE_KEY = 'mini-tactics-stats-v1';

export const DEFAULT_STATS: SavedStats = {
  wins: 0,
  losses: 0,
  draws: 0,
  streak: 0,
  bestWinTurn: null,
  difficulty: 'normal',
  mapId: 'citadel',
  muted: false,
};

function isDifficulty(value: unknown): value is Difficulty {
  return value === 'easy' || value === 'normal' || value === 'hard';
}

export function loadSavedStats(): SavedStats {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_STATS };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw) as Partial<SavedStats>;
    return {
      wins: typeof parsed.wins === 'number' && parsed.wins >= 0 ? parsed.wins : 0,
      losses: typeof parsed.losses === 'number' && parsed.losses >= 0 ? parsed.losses : 0,
      draws: typeof parsed.draws === 'number' && parsed.draws >= 0 ? parsed.draws : 0,
      streak: typeof parsed.streak === 'number' && parsed.streak >= 0 ? parsed.streak : 0,
      bestWinTurn: typeof parsed.bestWinTurn === 'number' && parsed.bestWinTurn > 0 ? parsed.bestWinTurn : null,
      difficulty: isDifficulty(parsed.difficulty) ? parsed.difficulty : 'normal',
      mapId: typeof parsed.mapId === 'string' ? parsed.mapId : 'citadel',
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function persistSavedStats(stats: SavedStats): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function recordOutcome(
  current: SavedStats,
  outcome: 'player' | 'ai' | 'draw',
  turn: number,
): SavedStats {
  if (outcome === 'player') {
    return {
      ...current,
      wins: current.wins + 1,
      streak: current.streak + 1,
      bestWinTurn:
        current.bestWinTurn === null ? turn : Math.min(current.bestWinTurn, turn),
    };
  }
  if (outcome === 'ai') {
    return {
      ...current,
      losses: current.losses + 1,
      streak: 0,
    };
  }
  return {
    ...current,
    draws: current.draws + 1,
    streak: 0,
  };
}
