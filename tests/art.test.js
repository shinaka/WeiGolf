import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const art = JSON.parse(readFileSync(new URL('../art/art.json', import.meta.url)));
const deck = [...'SHDC'].flatMap((s) => [...'A23456789TJQK'].map((r) => r + s));

test('every card in the deck has its own picture listed', () => {
  assert.deepEqual(deck.filter((c) => !art.faces[c]), []);
});

test('every listed picture exists in the art folder', () => {
  const missing = Object.values(art.faces).filter((f) => !existsSync(new URL(`../art/${f}`, import.meta.url)));
  assert.deepEqual(missing, []);
});
