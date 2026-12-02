// Plays the game in Safari's engine on an emulated iPad and reports anything wrong.
//
//   npm install && npx playwright install webkit     (once)
//   python3 -m http.server 8765                       (in another terminal)
//   npm run check                                      (or: npm run check -- https://shinaka.github.io/WeiGolf/)
//
// Screenshots go to the folder given as the second argument (default: ipad-check/
// in the system temp folder). Look at them: passing checks can't tell you it looks right.

import { webkit, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL = process.argv[2] ?? 'http://127.0.0.1:8765/';
const OUT = process.argv[3] ?? join(tmpdir(), 'ipad-check');
mkdirSync(OUT, { recursive: true });

const IPAD = devices['iPad Pro 11 landscape'];
const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  if (!ok) failures.push(name);
};

const browser = await webkit.launch();

async function open(device) {
  const ctx = await browser.newContext({ ...device });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(URL);
  await page.waitForTimeout(2500);
  return { ctx, page, errors };
}

const closeInstallGuide = async (page) => {
  if (await page.evaluate(() => document.getElementById('install-dialog').open)) await page.click('#install-close');
};

const table = (page) => page.evaluate(() => {
  const photos = [...document.querySelectorAll('.card img.photo')];
  return {
    cards: document.querySelectorAll('.card').length,
    photos: photos.length,
    photosLoaded: photos.filter((i) => i.complete && i.naturalWidth > 0).length,
  };
});

const saved = (page) => page.evaluate(() => {
  const g = JSON.parse(localStorage.getItem('msgolf.game'));
  return { moves: g.moves.length, deck: g.deck.length };
});

// ---- Landscape, as he'll mostly play it ----
const { ctx, page, errors } = await open(IPAD);

check('install guide shows in Safari on an iPad', await page.evaluate(() => document.getElementById('install-dialog').open));
await page.screenshot({ path: join(OUT, 'install-guide.png') });
await closeInstallGuide(page);

const t = await table(page);
check('all 52 cards are on the table', t.cards === 52, `${t.cards}`);
check('every card picture loaded', t.photosLoaded === t.photos, `${t.photosLoaded} of ${t.photos}`);
await page.screenshot({ path: join(OUT, 'table.png') });

await page.click('#options');
await page.waitForTimeout(600);
const done = await page.locator('#options-close').boundingBox();
check('Options fits: Done is on screen', done && done.y + done.height <= IPAD.viewport.height);
await page.screenshot({ path: join(OUT, 'options.png') });
await page.click('#options-close');
await page.waitForTimeout(400);

const deck = await page.locator('#deck-slot').boundingBox();
await page.mouse.click(deck.x + deck.width / 2, deck.y + deck.height / 2);
await page.waitForTimeout(600);
const after = await saved(page);
check('tapping the deck turns up a card', after.moves === 1 && after.deck === 15, JSON.stringify(after));
check('Undo and Restart are available after a move',
  await page.evaluate(() => !document.getElementById('undo').disabled && !document.getElementById('restart').disabled));
await page.click('#restart');
await page.waitForTimeout(400);
await page.click('#confirm-yes');
await page.waitForTimeout(800);
const restarted = await saved(page);
check('Restart puts the deal back', restarted.moves === 0 && restarted.deck === 16, JSON.stringify(restarted));

check('offline support is installed', await page.evaluate(async () => !!(await navigator.serviceWorker?.getRegistration())));
await page.reload();
await page.waitForTimeout(2000);
await ctx.setOffline(true);
await page.reload();
await page.waitForTimeout(3000);
const offline = await table(page);
check('the game opens with no internet', offline.cards === 52 && offline.photosLoaded === offline.photos,
  `${offline.cards} cards, ${offline.photosLoaded} of ${offline.photos} pictures`);
check('no errors in the page', errors.length === 0, errors.join('; '));
await ctx.close();

// ---- The top bar on every iPad size, with the Install button showing ----
for (const [name, device] of [
  ['landscape', IPAD],
  ['portrait', devices['iPad Pro 11']],
  ['iPad mini portrait', { ...devices['iPad Pro 11'], viewport: { width: 744, height: 1133 } }],
]) {
  const v = await open(device);
  await closeInstallGuide(v.page);
  const fits = await v.page.evaluate(() => {
    const bar = document.querySelector('.bar');
    const tops = [...bar.querySelectorAll('button:not([hidden])')].map((b) => Math.round(b.getBoundingClientRect().top));
    return bar.scrollWidth <= bar.clientWidth && new Set(tops).size === 1;
  });
  check(`top bar fits on one row (${name})`, fits);
  await v.ctx.close();
}

await browser.close();
console.log(`\nScreenshots: ${OUT}`);
console.log(failures.length ? `${failures.length} check(s) failed` : 'All checks passed');
process.exitCode = failures.length ? 1 : 0;
