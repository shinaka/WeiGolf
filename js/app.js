import * as G from './game.js';
import * as S from './stats.js';
import { dealWinnable } from './solver.js';
import { loadArt, faceHTML, backHTML, decks } from './cards.js';
import { shouldOfferInstall, currentEnvironment } from './install.js';

// ---- Saved data (namespaced: GitHub Pages sites on one account share storage) ----

const PREFIX = 'msgolf.';

function load(name, fallback) {
  try {
    const v = localStorage.getItem(PREFIX + name);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}

function save(name, value) {
  try {
    if (value == null) localStorage.removeItem(PREFIX + name);
    else localStorage.setItem(PREFIX + name, JSON.stringify(value));
  } catch {
    // Storage full or unavailable; the game still plays, it just won't be remembered.
  }
}

function validGame(g) {
  try {
    const all = [...g.stacks.flat(), ...g.deck, ...g.discard];
    if (g.stacks.length === 7 && all.length === 52 && new Set(all).size === 52 &&
        g.discard.length && Array.isArray(g.moves)) {
      return { mode: 'modern', undos: 0, bestLeft: null, ...g };
    }
  } catch {
    // fall through
  }
  return null;
}

const $ = (id) => document.getElementById(id);
const table = $('table');
const escapeHTML = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const plural = (n, one, many) => (n === 1 ? one : many.replace('#', n));

let prefs = { deck: 'standard', messages: true, mode: 'modern', ...load('prefs', {}) };
let stats = load('stats', null);
if (!Array.isArray(stats?.games)) stats = S.emptyStats();
const saved = validGame(load('game', null));
let game = saved;

// ---- Dealing ----
// Modern deals must be winnable. A background worker solves the next one ahead
// of time; if it isn't ready yet, solve on the spot (a fraction of a second).

let nextModern = validGame(load('nextDeal', null));
let dealer = null;
let dealing = false;

function prepareNextModern() {
  if (nextModern || !dealer || dealing) return;
  dealing = true;
  dealer.postMessage('deal');
}

function startDealer() {
  try {
    dealer = new Worker(new URL('./dealer.js', import.meta.url), { type: 'module' });
    dealer.onmessage = (e) => {
      dealing = false;
      nextModern = e.data;
      save('nextDeal', nextModern);
    };
    dealer.onerror = () => { dealer = null; };
    prepareNextModern();
  } catch {
    dealer = null;
  }
}

function freshGame(mode) {
  let g;
  if (mode === 'modern') {
    g = nextModern ?? dealWinnable();
    nextModern = null;
    save('nextDeal', null);
  } else {
    g = G.newGame();
  }
  return { ...g, mode, undos: 0, bestLeft: null };
}

// ---- Cards on the table ----

const els = new Map();
const where = new Map(); // card -> where it was last drawn, to spot cards in motion

function buildCards() {
  for (const s of G.SUITS) {
    for (const r of G.RANKS) {
      const card = r + s;
      const el = document.createElement('div');
      el.className = 'card down';
      el.dataset.card = card;
      el.innerHTML = '<div class="inner"><div class="side front"></div><div class="side back"></div></div>';
      table.append(el);
      els.set(card, el);
    }
  }
  applyDeck();
}

function applyDeck() {
  const back = backHTML(prefs.deck);
  for (const [card, el] of els) {
    el.querySelector('.side.front').innerHTML = faceHTML(card, prefs.deck);
    el.querySelector('.side.back').innerHTML = back;
  }
}

let geo;

// Cards are sized to fill the screen: seven across, with each stack fanned so the
// big corner index on every card shows, and the deck and pile along the bottom.
function measure() {
  const W = table.clientWidth, H = table.clientHeight;
  const pad = Math.max(12, Math.min(W, H) * 0.025);
  const gapR = 0.14, rowGapR = 0.16, minFanR = 0.3;
  const byWidth = (W - 2 * pad) / (7 + 6 * gapR);
  const byHeight = (H - 2 * pad) / (1.4 * (2 + 4 * minFanR + rowGapR));
  const cw = Math.floor(Math.min(byWidth, byHeight));
  const ch = Math.round(cw * 1.4);
  const gap = Math.min((W - 2 * pad - 7 * cw) / 6, cw * 0.3);
  const left = (W - (7 * cw + 6 * gap)) / 2;
  const colX = (i) => left + i * (cw + gap);
  geo = {
    cw, ch, gap, colX,
    top: pad,
    fan: Math.min(ch * 0.42, (H - 2 * pad - (2 + rowGapR) * ch) / 4),
    rowY: H - pad - ch,
    deckX: colX(0),
    pileX: colX(1) + gap,
  };
  document.documentElement.style.setProperty('--cw', `${cw}px`);
  document.documentElement.style.setProperty('--ch', `${ch}px`);
}

function place(card, x, y, z, faceDown, spot) {
  const el = els.get(card);
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.zIndex = z;
  if (el.classList.contains('down') !== faceDown) {
    el.classList.toggle('down', faceDown);
    el.classList.remove('flipping');
    void el.offsetWidth;
    el.classList.add('flipping');
    clearTimeout(el.flipTimer);
    el.flipTimer = setTimeout(() => el.classList.remove('flipping'), 400);
  }
  if (where.get(card) !== spot) {
    if (where.has(card)) {
      el.classList.add('moving');
      clearTimeout(el.movingTimer);
      el.movingTimer = setTimeout(() => el.classList.remove('moving'), 400);
    }
    where.set(card, spot);
  }
}

function render() {
  const { colX, top, fan, rowY, deckX, pileX, cw, ch, gap } = geo;
  game.stacks.forEach((s, i) => s.forEach((c, j) => place(c, colX(i), top + j * fan, 10 + j, false, `s${i}.${j}`)));
  game.deck.forEach((c, k) => place(c, deckX, rowY, 100 + k, true, `d${k}`));
  game.discard.forEach((c, k) => place(c, pileX, rowY, 200 + k, false, `p${k}`));

  Object.assign($('deck-slot').style, { left: `${deckX}px`, top: `${rowY}px` });
  const count = $('deck-count');
  count.textContent = game.deck.length;
  Object.assign(count.style, { left: `${deckX + cw - 30}px`, top: `${rowY - 18}px` });

  const label = $('stacks-left');
  label.innerHTML = `${plural(G.cardsLeft(game), '1 card left in the stacks', '# cards left in the stacks')}` +
    `<small>${game.mode === 'classic' ? 'Classic deal' : 'Modern deal'}</small>`;
  Object.assign(label.style, { left: `${pileX + cw + gap * 2}px`, top: `${rowY + ch / 2 - 30}px` });

  $('undo').disabled = !G.undo(game);
  $('restart').disabled = !G.restart(game);
}

function renderWithoutMotion() {
  table.classList.add('no-anim');
  render();
  void table.offsetHeight;
  table.classList.remove('no-anim');
}

// New games gather every card into the deck, then deal them out row by row.
function dealAnimation() {
  table.classList.add('no-anim');
  for (const el of els.values()) {
    Object.assign(el.style, { left: `${geo.deckX}px`, top: `${geo.rowY}px` });
    el.classList.add('down');
  }
  where.clear();
  void table.offsetHeight;
  table.classList.remove('no-anim');
  let n = 0;
  for (let row = 0; row < 5; row++) {
    for (const s of game.stacks) els.get(s[row]).style.transitionDelay = `${n++ * 28}ms`;
  }
  render();
  setTimeout(() => { for (const el of els.values()) el.style.transitionDelay = ''; }, n * 28 + 400);
}

// ---- Playing ----

let toastTimer;
function message(text) {
  const t = $('toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

function shake(card) {
  const el = els.get(card);
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

// Taps are generous: anywhere on a column plays its top card, anywhere near the deck draws.
function targetAt(clientX, clientY) {
  const r = table.getBoundingClientRect();
  const x = clientX - r.left, y = clientY - r.top;
  const { colX, cw, ch, gap, top, fan, rowY, deckX } = geo;
  const near = (x0) => x >= x0 - gap / 2 && x <= x0 + cw + gap / 2;
  const stacksBottom = top + 4 * fan + ch;
  const split = (stacksBottom + rowY) / 2;
  if (y >= split) return near(deckX) ? { deck: true } : null;
  if (y >= top - gap) {
    for (let i = 0; i < 7; i++) if (near(colX(i))) return { col: i };
  }
  return null;
}

function act(target) {
  if (G.status(game) !== 'playing') return;
  if (target.deck) {
    const next = G.draw(game);
    if (next) commit(next);
    else if (prefs.messages) message('The deck is empty');
    return;
  }
  const result = G.play(game, target.col);
  if (result.ok) return commit(result.state);
  if (result.reason) {
    shake(game.stacks[target.col].at(-1));
    if (prefs.messages) message(result.reason);
  }
}

function commit(next) {
  game = next;
  save('game', game);
  render();
  checkOver(false);
}

function record(left) {
  stats = S.recordGame(stats, { gameId: game.id, left, t: Date.now(), mode: game.mode, undos: game.undos });
  save('stats', stats);
}

// A win is final and recorded at once. Running out of moves is not: he can undo
// and try again, and the deal is recorded with his best result when he moves on.
function checkOver(immediately) {
  const status = G.status(game);
  if (status === 'won') {
    record(0);
    if (immediately) showWon();
    else {
      celebrate();
      setTimeout(showWon, 1600);
    }
  } else if (status === 'lost') {
    const left = G.cardsLeft(game);
    game = { ...game, bestLeft: Math.min(game.bestLeft ?? Infinity, left) };
    save('game', game);
    setTimeout(() => showStuck(left), immediately ? 0 : 450);
  }
}

function showOver(title, detail, buttons) {
  $('over-title').textContent = title;
  $('over-detail').textContent = detail;
  const actions = $('over-actions');
  actions.replaceChildren(...buttons.map(([label, onClick], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (i === 0) b.className = 'primary';
    b.onclick = () => { $('over-dialog').close(); onClick(); };
    return b;
  }));
  $('over-dialog').showModal();
}

function showWon() {
  const s = S.summarize(stats, game.mode);
  const detail = s.currentStreak > 1
    ? `You cleared every stack. That's ${s.currentStreak} wins in a row!`
    : `You cleared every stack. That's win number ${s.wins}.`;
  showOver('Congratulations!', detail, [
    ['New Game', startNewGame],
    ['See Record', openRecord],
    ['Look at the Table', () => {}],
  ]);
}

function showStuck(left) {
  const hint = game.mode === 'classic'
    ? 'Not every Classic deal can be won. Undo to try a different way, or start a new game.'
    : 'Every Modern deal can be won. Undo to try a different way.';
  const best = game.bestLeft < left ? ` Your best on this deal is ${plural(game.bestLeft, '1 card', '# cards')} left.` : '';
  showOver(`Out of moves - ${plural(left, '1 card', '# cards')} left`, hint + best, [
    ['Undo', () => $('undo').click()],
    ['Restart Deal', restartDeal],
    ['New Game', moveOn],
  ]);
}

function celebrate() {
  const suits = [['♠', '#f3efe2'], ['♥', '#e8324a'], ['♦', '#e8324a'], ['♣', '#f3efe2']];
  for (let i = 0; i < 48; i++) {
    const bit = document.createElement('div');
    const [glyph, color] = suits[i % 4];
    bit.className = 'confetti';
    bit.textContent = glyph + '︎';
    Object.assign(bit.style, {
      color,
      left: `${Math.random() * 100}vw`,
      animationDuration: `${2.4 + Math.random() * 2}s`,
      animationDelay: `${Math.random() * 0.8}s`,
    });
    document.body.append(bit);
    setTimeout(() => bit.remove(), 5500);
  }
}

function startNewGame() {
  game = freshGame(prefs.mode);
  save('game', game);
  dealAnimation();
  prepareNextModern();
}

// Leaving a deal he has played to the end at least once records his best result on it.
function moveOn() {
  if (G.status(game) !== 'won' && game.bestLeft != null) record(game.bestLeft);
  startNewGame();
}

function restartDeal() {
  const r = G.restart(game);
  if (r) commit(r);
}

// A restart can't be taken back, so the top-bar button checks first.
async function restartClicked() {
  if (await ask('Start this deal over from the beginning?', 'Restart', 'Keep Playing')) restartDeal();
}

async function newGameClicked() {
  const status = G.status(game);
  if (status === 'playing' && game.moves.length > 0) {
    const text = game.bestLeft != null
      ? `Start a new game? This deal will count as ${plural(game.bestLeft, '1 card', '# cards')} left, your best on it.`
      : 'Start a new game? This one won\'t count in your record.';
    if (!(await ask(text, 'New Game', 'Keep Playing'))) return;
  }
  moveOn();
}

function ask(text, yes, no) {
  const d = $('confirm-dialog');
  $('confirm-text').textContent = text;
  $('confirm-yes').textContent = yes;
  $('confirm-no').textContent = no;
  d.returnValue = '';
  d.showModal();
  return new Promise((resolve) => {
    $('confirm-yes').onclick = () => d.close('yes');
    $('confirm-no').onclick = () => d.close('no');
    d.onclose = () => resolve(d.returnValue === 'yes');
  });
}

// ---- Record ----

let recordMode = 'modern';

function fillRecord() {
  for (const tab of document.querySelectorAll('.tabs [data-mode]')) {
    tab.setAttribute('aria-selected', tab.dataset.mode === recordMode);
  }
  const s = S.summarize(stats, recordMode);
  $('record-row').innerHTML = [s.games, s.wins, ...s.buckets].map((n) => `<td>${n}</td>`).join('');
  $('stat-winpct').textContent = s.games ? `${s.winPct}%` : '–';
  $('stat-avg').textContent = s.avgLeft == null ? '–' : s.avgLeft.toFixed(1);
  $('stat-streak').textContent = s.currentStreak;
  $('stat-best').textContent = s.bestStreak;
  $('stat-clean').textContent = s.cleanWins;
  const date = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  $('recent').innerHTML = s.recent.length
    ? s.recent.map((g) => `<li><span>${date(g.t)}</span>` +
        (g.left === 0 ? '<span class="win">Win!</span>' : `<span>${g.left} left</span>`) + '</li>').join('')
    : '<li class="empty">No finished games yet.</li>';
}

function openRecord() {
  recordMode = game.mode;
  recordNote('');
  fillRecord();
  $('record-dialog').showModal();
}

function recordNote(text) {
  $('record-note').textContent = text;
}

async function backupStats() {
  const name = `golf-stats-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([S.makeBackup(stats)], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      recordNote('Backup saved. To restore it later, tap Restore From Backup and pick this file.');
    } catch (e) {
      if (e.name !== 'AbortError') recordNote("Sorry, the backup didn't save. Please try again.");
    }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  recordNote(`Backup saved as ${name}.`);
}

async function restoreStats(file) {
  try {
    const restored = S.readBackup(await file.text());
    const before = stats.games.length;
    stats = S.mergeStats(stats, restored);
    save('stats', stats);
    fillRecord();
    recordNote(plural(stats.games.length - before, 'Restored 1 game from the backup.', 'Restored # games from the backup.'));
  } catch (e) {
    recordNote(e.message);
  }
}

// ---- Options ----

function fillOptions() {
  for (const r of document.querySelectorAll('input[name="mode"]')) r.checked = r.value === prefs.mode;
  $('mode-note').textContent = '';
  // Each deck is shown as its back with a King in front.
  $('decks').innerHTML = decks().map((d) =>
    `<button type="button" class="deck-choice" data-id="${escapeHTML(d.id)}" aria-pressed="${d.id === prefs.deck}">` +
    `<span class="pair"><span class="mini back">${backHTML(d.id)}</span><span class="mini face">${faceHTML('KH', d.id)}</span></span>` +
    `<span class="name">${escapeHTML(d.name)}</span></button>`).join('');
  $('messages').checked = prefs.messages;
}

function closeOptions() {
  $('options-dialog').close();
  // A deal that hasn't been touched yet switches to the newly chosen kind right away.
  if (game.mode !== prefs.mode && game.moves.length === 0 && G.status(game) === 'playing') startNewGame();
}

// ---- Wiring ----

function wire() {
  let press = null;
  table.addEventListener('pointerdown', (e) => {
    press = { target: targetAt(e.clientX, e.clientY), x: e.clientX, y: e.clientY };
  });
  table.addEventListener('pointerup', (e) => {
    if (!press) return;
    const { target, x, y } = press;
    press = null;
    if (target && Math.hypot(e.clientX - x, e.clientY - y) < 60) act(target);
  });
  table.addEventListener('pointercancel', () => { press = null; });

  $('undo').onclick = () => { const prev = G.undo(game); if (prev) commit(prev); };
  $('restart').onclick = restartClicked;
  $('new').onclick = newGameClicked;
  $('record').onclick = openRecord;
  $('options').onclick = () => { fillOptions(); $('options-dialog').showModal(); };

  for (const tab of document.querySelectorAll('.tabs [data-mode]')) {
    tab.onclick = () => { recordMode = tab.dataset.mode; recordNote(''); fillRecord(); };
  }
  $('record-close').onclick = () => $('record-dialog').close();
  $('backup').onclick = backupStats;
  $('restore').onclick = () => $('restore-file').click();
  $('restore-file').onchange = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) restoreStats(file);
  };
  $('clear').onclick = async () => {
    if (await ask('Clear all scores, Modern and Classic? This erases your whole record and can\'t be undone. (A backup can bring it back.)', 'Clear Scores', 'Cancel')) {
      stats = S.emptyStats();
      save('stats', stats);
      fillRecord();
      recordNote('Scores cleared.');
    }
  };

  for (const r of document.querySelectorAll('input[name="mode"]')) {
    r.onchange = () => {
      prefs.mode = r.value;
      save('prefs', prefs);
      const kind = prefs.mode === 'modern' ? 'Modern' : 'Classic';
      $('mode-note').textContent = game.mode === prefs.mode ? '' : `Your next deal will be ${kind}.`;
    };
  }
  $('decks').onclick = (e) => {
    const choice = e.target.closest('.deck-choice');
    if (!choice) return;
    prefs.deck = choice.dataset.id;
    save('prefs', prefs);
    applyDeck();
    for (const b of $('decks').children) b.setAttribute('aria-pressed', b === choice);
  };
  $('messages').onchange = (e) => { prefs.messages = e.target.checked; save('prefs', prefs); };
  $('options-close').onclick = closeOptions;
  $('options-dialog').addEventListener('cancel', (e) => { e.preventDefault(); closeOptions(); });
  $('install').onclick = () => $('install-dialog').showModal();
  $('install-close').onclick = () => {
    $('install-dialog').close();
    try { sessionStorage.setItem(PREFIX + 'installShown', '1'); } catch { /* private mode */ }
  };
  $('howto').onclick = () => $('howto-dialog').showModal();
  $('howto-close').onclick = () => $('howto-dialog').close();

  window.addEventListener('resize', () => { measure(); renderWithoutMotion(); });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' && !document.querySelector('dialog[open]')) $('undo').click();
    if (e.key === 'F2') { e.preventDefault(); newGameClicked(); }
  });
}

// In Safari on an iPad, explain how to add Golf to the Home Screen (once per visit),
// and keep an Install button in the top bar until it's opened from the icon.
function offerInstall() {
  if (!shouldOfferInstall(currentEnvironment())) return;
  $('install').hidden = false;
  let shown = false;
  try { shown = sessionStorage.getItem(PREFIX + 'installShown') === '1'; } catch { /* private mode */ }
  if (!shown) $('install-dialog').showModal();
}

async function init() {
  await loadArt();
  if (!decks().some((d) => d.id === prefs.deck)) prefs.deck = decks()[0].id;
  buildCards();
  measure();
  wire();
  startDealer();
  if (game) {
    renderWithoutMotion();
    checkOver(true);
  } else {
    startNewGame();
  }
  offerInstall();
  // Ask the browser to treat saved stats as precious and never evict them.
  navigator.storage?.persist?.()?.catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

init();
