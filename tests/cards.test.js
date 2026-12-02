import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// cards.js reads art/art.json with fetch; serve a fixed art list instead of the network.
let artList;
globalThis.fetch = async () => {
  if (!artList) throw new Error('offline');
  return { ok: true, json: async () => artList };
};

// Fresh module per test, since loaded art and drawn faces are cached inside it.
let n = 0;
const fresh = async () => {
  const cards = await import(`../js/cards.js?case=${n++}`);
  await cards.loadArt();
  return cards;
};

beforeEach(() => {
  artList = {
    decks: [
      { id: 'standard', name: 'Standard', back: 'crimson', addCorners: false, faces: { QS: 'standard/QS.jpg' } },
      { id: 'navy', name: 'Navy & Gold', back: 'navy' },
    ],
  };
});

test('decks are offered in the order the art list gives them', async () => {
  const cards = await fresh();
  assert.deepEqual(cards.decks().map((d) => [d.id, d.name]), [['standard', 'Standard'], ['navy', 'Navy & Gold']]);
});

test('a deck shows its own picture for a card it has art for', async () => {
  const cards = await fresh();
  assert.match(cards.faceHTML('QS', 'standard'), /src="art\/standard\/QS\.jpg"/);
});

test('cards a deck has no art for use the built-in drawing', async () => {
  const cards = await fresh();
  for (const html of [cards.faceHTML('KS', 'standard'), cards.faceHTML('QS', 'navy')]) {
    assert.match(html, /data:image\/svg\+xml/);
    assert.doesNotMatch(html, /art\//);
  }
});

test('custom art gets the game\'s corner label laid over it by default', async () => {
  artList.decks[0].addCorners = undefined;
  const cards = await fresh();
  assert.match(cards.faceHTML('QS', 'standard'), /class="ix"/);
});

test('custom art in a deck that has its own corners is shown on its own', async () => {
  const cards = await fresh();
  assert.doesNotMatch(cards.faceHTML('QS', 'standard'), /class="ix"/);
});

test('each deck has its own back', async () => {
  const cards = await fresh();
  assert.match(cards.backHTML('navy'), /data:image\/svg\+xml/);
  assert.notEqual(cards.backHTML('navy'), cards.backHTML('standard'));
});

test('a deck\'s back can be a picture in the art folder', async () => {
  artList.decks.push({ id: 'beach', name: 'Beach', back: 'beach/back.jpg' });
  const cards = await fresh();
  assert.match(cards.backHTML('beach'), /class="photo" src="art\/beach\/back\.jpg"/);
});

test('a deck that is no longer in the art list falls back to the first deck', async () => {
  const cards = await fresh();
  assert.equal(cards.faceHTML('QS', 'gone'), cards.faceHTML('QS', 'standard'));
  assert.equal(cards.backHTML('gone'), cards.backHTML('standard'));
});

test('every built-in back design is a back a deck can name', async () => {
  const cards = await fresh();
  assert.deepEqual(cards.BACK_DESIGNS, ['crimson', 'navy', 'fairway', 'tartan', 'sunrise', 'ocean']);
});

test('without the art list there is still a Standard deck of drawn cards', async () => {
  artList = null;
  const cards = await fresh();
  assert.deepEqual(cards.decks().map((d) => [d.id, d.name]), [['standard', 'Standard']]);
  assert.match(cards.faceHTML('QS', 'standard'), /data:image\/svg\+xml/);
});
