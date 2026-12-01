import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyStats, recordGame, summarize, makeBackup, readBackup, mergeStats } from '../js/stats.js';

const day = (n) => Date.UTC(2026, 11, n);
function played(...lefts) {
  return lefts.reduce((s, left, i) => recordGame(s, { gameId: `g${i}`, left, t: day(i + 1) }), emptyStats());
}

test('fresh stats are all zero', () => {
  const s = summarize(emptyStats());
  assert.equal(s.games, 0);
  assert.equal(s.wins, 0);
  assert.deepEqual(s.buckets, [0, 0, 0, 0, 0, 0, 0]);
  assert.equal(s.winPct, 0);
  assert.equal(s.avgLeft, null);
  assert.equal(s.currentStreak, 0);
  assert.equal(s.bestStreak, 0);
});

test('a game with no cards left counts as a win', () => {
  const s = summarize(played(0, 3));
  assert.equal(s.games, 2);
  assert.equal(s.wins, 1);
  assert.equal(s.winPct, 50);
});

test('losses are grouped like the original Record screen: 1-5, 6-10 ... 31-35 cards left', () => {
  const s = summarize(played(1, 5, 6, 10, 11, 20, 21, 30, 31, 35, 0));
  assert.deepEqual(s.buckets, [2, 2, 1, 1, 1, 1, 2]);
});

test('average cards left covers every game, wins included', () => {
  assert.equal(summarize(played(0, 4, 8)).avgLeft, 4);
});

test('streaks count consecutive wins', () => {
  const s = summarize(played(0, 0, 0, 5, 0, 0));
  assert.equal(s.bestStreak, 3);
  assert.equal(s.currentStreak, 2);
  assert.equal(summarize(played(0, 0, 7)).currentStreak, 0);
});

test('recent games come back newest first, with their dates', () => {
  const s = summarize(played(9, 0, 4));
  assert.deepEqual(s.recent.map((g) => g.left), [4, 0, 9]);
  assert.equal(s.recent[0].t, day(3));
});

test('a game is only recorded once, even if saved twice', () => {
  let s = recordGame(emptyStats(), { gameId: 'same', left: 2, t: day(1) });
  s = recordGame(s, { gameId: 'same', left: 2, t: day(1) });
  assert.equal(summarize(s).games, 1);
});

test('a backup file restores exactly the same stats', () => {
  const s = played(0, 12, 3);
  assert.deepEqual(readBackup(makeBackup(s)), s);
});

test('restoring a backup merges with games already on the device, without duplicates', () => {
  const backup = played(0, 12);                                   // g0 (day 1), g1 (day 2)
  const current = recordGame(played(0), { gameId: 'new', left: 7, t: day(9) }); // g0 again + a newer game
  const merged = mergeStats(current, backup);
  assert.deepEqual(merged.games.map((g) => g.gameId), ['g0', 'g1', 'new']);
});

test('Modern and Classic games are counted separately', () => {
  let s = emptyStats();
  s = recordGame(s, { gameId: 'm1', left: 0, t: day(1), mode: 'modern', undos: 0 });
  s = recordGame(s, { gameId: 'c1', left: 9, t: day(2), mode: 'classic', undos: 0 });
  s = recordGame(s, { gameId: 'm2', left: 0, t: day(3), mode: 'modern', undos: 4 });
  assert.equal(summarize(s, 'modern').games, 2);
  assert.equal(summarize(s, 'modern').currentStreak, 2, 'a Classic loss does not break the Modern streak');
  assert.equal(summarize(s, 'classic').games, 1);
  assert.equal(summarize(s, 'classic').wins, 0);
});

test('wins without using undo are counted', () => {
  let s = emptyStats();
  s = recordGame(s, { gameId: 'a', left: 0, t: day(1), mode: 'modern', undos: 0 });
  s = recordGame(s, { gameId: 'b', left: 0, t: day(2), mode: 'modern', undos: 3 });
  s = recordGame(s, { gameId: 'c', left: 2, t: day(3), mode: 'modern', undos: 0 });
  assert.equal(summarize(s, 'modern').cleanWins, 1);
});

test('a file that is not a stats backup is rejected with a friendly message', () => {
  assert.throws(() => readBackup('hello'), /isn't a Golf stats backup/);
  assert.throws(() => readBackup('{"some":"json"}'), /isn't a Golf stats backup/);
});
