import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// cards.js reads art/art.json with fetch; serve a fixed art list instead of the network.
let artList;
globalThis.fetch = async () => ({ ok: true, json: async () => artList });

// Fresh module per test, since loaded art and drawn faces are cached inside it.
let n = 0;
const fresh = () => import(`../js/cards.js?case=${n++}`);

beforeEach(() => { artList = { faces: {}, backs: [] }; });

test('cards without custom art use the built-in drawing', async () => {
  const cards = await fresh();
  await cards.loadArt();
  assert.match(cards.faceHTML('QS'), /data:image\/svg\+xml/);
  assert.doesNotMatch(cards.faceHTML('QS'), /art\//);
});

test('custom art gets the game\'s corner label laid over it by default', async () => {
  artList = { faces: { QS: 'QS.jpg' } };
  const cards = await fresh();
  await cards.loadArt();
  const html = cards.faceHTML('QS');
  assert.match(html, /src="art\/QS\.jpg"/);
  assert.match(html, /class="ix"/);
});

test('custom art that already has corners is shown on its own', async () => {
  artList = { addCorners: false, faces: { QS: 'QS.jpg' } };
  const cards = await fresh();
  await cards.loadArt();
  const html = cards.faceHTML('QS');
  assert.match(html, /src="art\/QS\.jpg"/);
  assert.doesNotMatch(html, /class="ix"/);
});
