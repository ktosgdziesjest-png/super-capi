import { STORAGE_HIGHSCORES_KEY } from './constants';
import { HighScoreEntry } from './types';

export const MAX_HIGH_SCORES = 10;

export const DEFAULT_HIGH_SCORES: HighScoreEntry[] = [
  {
    id: 'seed-1',
    name: 'KapiMistrz',
    score: 2850,
    coins: 24,
    levelCode: '2-6',
    mode: '1p',
    skin: 'yuzu',
    outcome: 'victory',
    date: '2026-12-20',
  },
  {
    id: 'seed-2',
    name: 'DJ Kapibara',
    score: 2150,
    coins: 19,
    levelCode: '1-4',
    mode: '2p',
    skin: 'dj',
    outcome: 'victory',
    date: '2026-12-21',
  },
  {
    id: 'seed-3',
    name: 'SzalikTeam',
    score: 1620,
    coins: 14,
    levelCode: '1-3',
    mode: '2p',
    skin: 'scarf',
    outcome: 'victory',
    date: '2026-12-22',
  },
  {
    id: 'seed-4',
    name: 'Dzwoneczek',
    score: 1180,
    coins: 11,
    levelCode: '1-2',
    mode: '1p',
    skin: 'bell',
    outcome: 'victory',
    date: '2026-12-23',
  },
  {
    id: 'seed-5',
    name: 'Śpioch',
    score: 840,
    coins: 8,
    levelCode: '1-1',
    mode: '1p',
    skin: 'sleepy',
    outcome: 'victory',
    date: '2026-12-24',
  },
];

export function sortAndTrimHighScores(entries: HighScoreEntry[]): HighScoreEntry[] {
  return [...entries]
    .filter((e) => Number.isFinite(e.score) && e.score >= 0)
    .sort((a, b) => b.score - a.score || b.coins - a.coins)
    .slice(0, MAX_HIGH_SCORES);
}

export function isHighScoreCandidate(entries: HighScoreEntry[], score: number): boolean {
  if (score <= 0) return false;
  if (entries.length < MAX_HIGH_SCORES) return true;
  const sorted = sortAndTrimHighScores(entries);
  return score >= sorted[sorted.length - 1].score;
}

export function insertHighScore(
  entries: HighScoreEntry[],
  newEntry: Omit<HighScoreEntry, 'id' | 'date'>
): HighScoreEntry[] {
  const cleanName = newEntry.name.trim().slice(0, 16) || 'Kapibara';
  const entry: HighScoreEntry = {
    ...newEntry,
    name: cleanName,
    id: `hs-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    date: new Date().toISOString().slice(0, 10),
  };
  return sortAndTrimHighScores([...entries, entry]);
}

export function loadHighScores(): HighScoreEntry[] {
  if (typeof window === 'undefined') return DEFAULT_HIGH_SCORES;
  try {
    const raw = window.localStorage.getItem(STORAGE_HIGHSCORES_KEY);
    if (!raw) return DEFAULT_HIGH_SCORES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_HIGH_SCORES;
    return sortAndTrimHighScores(parsed);
  } catch {
    return DEFAULT_HIGH_SCORES;
  }
}

export function saveHighScores(entries: HighScoreEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STORAGE_HIGHSCORES_KEY,
      JSON.stringify(sortAndTrimHighScores(entries))
    );
  } catch {
    // Ignore storage quota errors
  }
}
