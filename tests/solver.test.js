import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play, draw, status, newGame } from '../js/game.js';
import { solve, dealWinnable } from '../js/solver.js';

function state({ stacks, deck = [], discard }) {
  const padded = [...stacks];
  while (padded.length < 7) padded.push([]);
  return { id: 'test', stacks: padded, deck, discard, moves: [] };
}

// Plays a solution through the real rules and reports how the game ends.
function replay(g, moves) {
  for (const m of moves) {
    if (m.draw) g = draw(g);
    else {
      const r = play(g, m.col);
      assert.equal(r.ok, true, `solution tried an illegal play from stack ${m.col}`);
      g = r.state;
    }
  }
  return status(g);
}

test('a deal that can be cleared gets a solution that really wins', () => {
  const g = state({ stacks: [['3C', '4D'], ['6S']], deck: ['5C'], discard: ['5H'] });
  assert.equal(replay(g, solve(g)), 'won');
});

test('a deal that needs cards from the deck is solved by drawing', () => {
  const g = state({ stacks: [['5S']], deck: ['4H', 'KC'], discard: ['9H'] });
  assert.equal(replay(g, solve(g)), 'won');
});

test('a deal that cannot be won has no solution', () => {
  const g = state({ stacks: [['2C', 'QS']], deck: [], discard: ['KH'] });
  assert.equal(solve(g), null);
});

test('the solver finds the winning order when another order loses', () => {
  // Drawing first strands the 6S; the win plays the 6S, then draws the 5C for the 4D and 3C.
  const g = state({ stacks: [['3C', '4D'], ['6S']], deck: ['5C'], discard: ['7H'] });
  assert.equal(replay(g, solve(g)), 'won');
});

test('solutions for random deals are always genuine wins', () => {
  for (let i = 0; i < 30; i++) {
    const g = newGame();
    const moves = solve(g);
    if (moves) assert.equal(replay(g, moves), 'won');
  }
});

test('Modern deals are always winnable', () => {
  for (let i = 0; i < 5; i++) {
    const g = dealWinnable();
    assert.equal(replay(g, solve(g)), 'won');
    assert.deepEqual(g.moves, []);
  }
});
