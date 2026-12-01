import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canPlay, illegalReason, newGame, play, draw, undo, restart, status, cardsLeft } from '../js/game.js';

// Builds a hand-made game state: stacks are listed bottom-to-top, as are deck and discard.
function state({ stacks, deck = [], discard }) {
  const padded = [...stacks];
  while (padded.length < 7) padded.push([]);
  return { id: 'test', stacks: padded, deck, discard, moves: [] };
}

test('a card one rank above or below the discard can be played, regardless of suit', () => {
  assert.equal(canPlay('TS', '9H'), true);
  assert.equal(canPlay('4C', '5D'), true);
  assert.equal(canPlay('JH', 'QS'), true);
  assert.equal(canPlay('KD', 'QC'), true);
});

test('cards that are not adjacent in rank cannot be played', () => {
  assert.equal(canPlay('7S', '9H'), false);
  assert.equal(canPlay('9S', '9H'), false);
  assert.equal(canPlay('2C', '5D'), false);
});

test('nothing can be played onto a King', () => {
  assert.equal(canPlay('QS', 'KH'), false);
  assert.equal(canPlay('AS', 'KH'), false);
});

test('only a 2 can be played onto an Ace (no King-Ace wraparound)', () => {
  assert.equal(canPlay('2S', 'AH'), true);
  assert.equal(canPlay('KS', 'AH'), false);
  assert.equal(canPlay('AS', '2H'), true);
});

test('illegal moves explain themselves with the original messages', () => {
  assert.equal(illegalReason('QS', 'KH'), "Can't play card on King");
  assert.equal(illegalReason('7S', '9H'), 'Not adjacent to card on pile');
  assert.equal(illegalReason('8S', '9H'), null);
});

test('a new game deals seven stacks of five, a 16-card deck, and one card on the discard pile', () => {
  const g = newGame();
  assert.equal(g.stacks.length, 7);
  for (const s of g.stacks) assert.equal(s.length, 5);
  assert.equal(g.deck.length, 16);
  assert.equal(g.discard.length, 1);
  const all = [...g.stacks.flat(), ...g.deck, ...g.discard];
  assert.equal(new Set(all).size, 52);
});

test('new games are shuffled differently', () => {
  const a = newGame(), b = newGame();
  assert.notDeepEqual(a.stacks, b.stacks);
});

test('playing a legal top card moves it from its stack onto the discard pile', () => {
  const g = state({ stacks: [['2C', '8S']], discard: ['9H'] });
  const r = play(g, 0);
  assert.equal(r.ok, true);
  assert.deepEqual(r.state.stacks[0], ['2C']);
  assert.deepEqual(r.state.discard, ['9H', '8S']);
  assert.deepEqual(g.stacks[0], ['2C', '8S'], 'original state is not mutated');
});

test('playing an illegal card fails with a reason and changes nothing', () => {
  const g = state({ stacks: [['2C', 'QS']], discard: ['KH'] });
  const r = play(g, 0);
  assert.equal(r.ok, false);
  assert.equal(r.reason, "Can't play card on King");
});

test('playing from an empty stack fails', () => {
  const g = state({ stacks: [[]], discard: ['KH'] });
  assert.equal(play(g, 0).ok, false);
});

test('drawing turns the top of the deck onto the discard pile', () => {
  const g = state({ stacks: [['QS']], deck: ['3D', '7C'], discard: ['KH'] });
  const g2 = draw(g);
  assert.deepEqual(g2.deck, ['3D']);
  assert.deepEqual(g2.discard, ['KH', '7C']);
});

test('drawing from an empty deck does nothing', () => {
  const g = state({ stacks: [['QS']], deck: [], discard: ['KH'] });
  assert.equal(draw(g), null);
});

test('undo reverses plays and draws, one step at a time, back to the deal', () => {
  const g0 = state({ stacks: [['2C', '8S']], deck: ['3D', '7C'], discard: ['9H'] });
  const g1 = play(g0, 0).state;
  const g2 = draw(g1);
  const back1 = undo(g2);
  assert.deepEqual(back1.deck, ['3D', '7C']);
  assert.deepEqual(back1.discard, ['9H', '8S']);
  const back2 = undo(back1);
  assert.deepEqual(back2.stacks[0], ['2C', '8S']);
  assert.deepEqual(back2.discard, ['9H']);
  assert.equal(undo(back2), null, 'nothing left to undo');
});

test('clearing every stack wins the game', () => {
  const g = state({ stacks: [['8S']], deck: ['3D'], discard: ['9H'] });
  assert.equal(status(g), 'playing');
  const won = play(g, 0).state;
  assert.equal(status(won), 'won');
  assert.equal(cardsLeft(won), 0);
});

test('the game is lost when the deck is empty and no stack card can be played', () => {
  const g = state({ stacks: [['2C', 'QS'], ['5D']], deck: [], discard: ['KH'] });
  assert.equal(status(g), 'lost');
  assert.equal(cardsLeft(g), 3);
});

test('the game continues while the deck is empty but a stack card can still be played', () => {
  const g = state({ stacks: [['2C', 'QS']], deck: [], discard: ['JH'] });
  assert.equal(status(g), 'playing');
});

test('the game continues while cards remain in the deck even if no stack card can be played', () => {
  const g = state({ stacks: [['2C', 'QS']], deck: ['4D'], discard: ['KH'] });
  assert.equal(status(g), 'playing');
});

test('a won game cannot be undone', () => {
  const g = state({ stacks: [['8S']], deck: ['3D'], discard: ['9H'] });
  const won = play(g, 0).state;
  assert.equal(undo(won), null);
});

test('when out of moves, the last move can still be undone to try another way', () => {
  const g = state({ stacks: [['2C', 'QS']], deck: ['KH'], discard: ['5D'] });
  const stuck = draw(g);
  assert.equal(status(stuck), 'lost');
  const back = undo(stuck);
  assert.equal(status(back), 'playing');
  assert.deepEqual(back.deck, ['KH']);
});

test('each undo is counted', () => {
  const g0 = state({ stacks: [['2C', '8S']], deck: ['3D', '7C'], discard: ['9H'] });
  const g = undo(undo(draw(play(g0, 0).state)));
  assert.equal(g.undos, 2);
});

test('restarting a deal puts every card back where it was dealt', () => {
  const g0 = state({ stacks: [['2C', '8S']], deck: ['3D', '7C'], discard: ['9H'] });
  const r = restart(draw(play(g0, 0).state));
  assert.deepEqual(r.stacks[0], ['2C', '8S']);
  assert.deepEqual(r.deck, ['3D', '7C']);
  assert.deepEqual(r.discard, ['9H']);
  assert.deepEqual(r.moves, []);
  assert.equal(r.undos, 1, 'a restart counts as using undo');
});

test('there is nothing to restart before the first move', () => {
  const g0 = state({ stacks: [['2C', '8S']], deck: ['3D', '7C'], discard: ['9H'] });
  assert.equal(restart(g0), null);
});
