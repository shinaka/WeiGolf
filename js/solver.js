// Finds a winning line for a Golf deal by depth-first search, remembering
// positions already proven hopeless. Used to deal only winnable games in
// Modern mode. About 1 in 4 random deals can be won.

import { rank, newGame } from './game.js';

const OUT_OF_BUDGET = Symbol('budget');

// Returns the winning moves ([{ col } | { draw: true }]), null if the deal
// can't be won, or undefined if the search gave up after `budget` positions.
export function solve(state, budget = 2_000_000) {
  const S = state.stacks.map((s) => s.map(rank));
  const D = state.deck.map(rank);
  const h = S.map((s) => s.length);
  const dead = new Set();
  const path = [];
  let nodes = 0;

  function search(d, topRank) {
    if (h.every((n) => n === 0)) return true;
    if (++nodes > budget) throw OUT_OF_BUDGET;
    let key = d * 14 + topRank;
    for (const n of h) key = key * 6 + n;
    if (dead.has(key)) return false;
    if (topRank !== 13) {
      for (let i = 0; i < 7; i++) {
        if (!h[i]) continue;
        const r = S[i][h[i] - 1];
        if (Math.abs(r - topRank) !== 1) continue;
        h[i]--;
        path.push({ col: i });
        if (search(d, r)) return true;
        path.pop();
        h[i]++;
      }
    }
    if (d > 0) {
      path.push({ draw: true });
      if (search(d - 1, D[d - 1])) return true;
      path.pop();
    }
    dead.add(key);
    return false;
  }

  try {
    return search(D.length, rank(state.discard[state.discard.length - 1])) ? path : null;
  } catch (e) {
    if (e === OUT_OF_BUDGET) return undefined;
    throw e;
  }
}

export function dealWinnable() {
  for (;;) {
    const g = newGame();
    if (solve(g)) return g;
  }
}
