// Game record. Every finished game is kept ({ gameId, left, t, mode, undos })
// so new stats can be added later without losing history.

const BACKUP_KIND = 'golf-stats-backup';

export const emptyStats = () => ({ version: 1, games: [] });

export function recordGame(stats, { gameId, left, t, mode = 'modern', undos = 0 }) {
  if (stats.games.some((g) => g.gameId === gameId)) return stats;
  return { ...stats, games: [...stats.games, { gameId, left, t, mode, undos }] };
}

// Union of both records, oldest first, so restoring an old backup never loses newer games.
export function mergeStats(current, restored) {
  const byId = new Map([...restored.games, ...current.games].map((g) => [g.gameId, g]));
  return { ...current, games: [...byId.values()].sort((a, b) => a.t - b.t) };
}

// Stats for one mode ('modern' or 'classic'), or for every game if no mode is given.
export function summarize(stats, mode) {
  const games = mode ? stats.games.filter((g) => (g.mode ?? 'modern') === mode) : stats.games;
  // Original Record screen columns: 1-5, 6-10, 11-15, 16-20, 21-25, 26-30, 31-35 cards left.
  const buckets = [0, 0, 0, 0, 0, 0, 0];
  let wins = 0, cleanWins = 0, total = 0, run = 0, bestStreak = 0;
  for (const g of games) {
    total += g.left;
    if (g.left === 0) {
      wins++;
      if (!g.undos) cleanWins++;
      bestStreak = Math.max(bestStreak, ++run);
    } else {
      buckets[Math.ceil(g.left / 5) - 1]++;
      run = 0;
    }
  }
  return {
    games: games.length,
    wins,
    cleanWins,
    buckets,
    winPct: games.length ? Math.round((wins / games.length) * 100) : 0,
    avgLeft: games.length ? total / games.length : null,
    currentStreak: run,
    bestStreak,
    recent: games.slice(-10).reverse(),
  };
}

export function makeBackup(stats) {
  return JSON.stringify({ kind: BACKUP_KIND, savedAt: new Date().toISOString(), stats }, null, 1);
}

export function readBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }
  if (data?.kind !== BACKUP_KIND || !Array.isArray(data.stats?.games)) {
    throw new Error("That file isn't a Golf stats backup.");
  }
  return data.stats;
}
