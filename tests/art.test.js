import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { BACK_DESIGNS } from '../js/cards.js';

const { decks } = JSON.parse(readFileSync(new URL('../art/art.json', import.meta.url)));
const deck = [...'SHDC'].flatMap((s) => [...'A23456789TJQK'].map((r) => r + s));
const inArtFolder = (file) => existsSync(new URL(`../art/${file}`, import.meta.url));
const isPicture = (back) => /\.\w+$/.test(back);

test('the first deck is Standard', () => {
  assert.equal(decks[0].id, 'standard');
  assert.equal(decks[0].name, 'Standard');
});

test('the Standard deck has its own picture for every card', () => {
  assert.deepEqual(deck.filter((c) => !decks[0].faces[c]), []);
});

test('every deck has its own id and a name', () => {
  assert.equal(new Set(decks.map((d) => d.id)).size, decks.length);
  assert.deepEqual(decks.filter((d) => !d.name), []);
});

test('every listed picture exists in the art folder', () => {
  const files = decks.flatMap((d) => [...Object.values(d.faces ?? {}), ...(isPicture(d.back) ? [d.back] : [])]);
  assert.deepEqual(files.filter((f) => !inArtFolder(f)), []);
});

test('every deck\'s back is a built-in design or a picture', () => {
  assert.deepEqual(decks.filter((d) => !isPicture(d.back) && !BACK_DESIGNS.includes(d.back)).map((d) => d.id), []);
});
