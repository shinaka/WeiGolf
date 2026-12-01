// Golf solitaire rules, matching the 1990 Windows Entertainment Pack version.
// Cards are two-character codes: rank (A 2-9 T J Q K) + suit (S H D C).
// Every function is pure: it returns a new state and never mutates its input.

export const RANKS = 'A23456789TJQK';
export const SUITS = 'SHDC';

export const rank = (card) => RANKS.indexOf(card[0]) + 1;

// One higher or one lower, any suit. Nothing goes on a King, and because
// Aces are low with no wraparound, only a 2 can go on an Ace.
export function canPlay(card, top) {
  return rank(top) !== 13 && Math.abs(rank(card) - rank(top)) === 1;
}

export function illegalReason(card, top) {
  if (canPlay(card, top)) return null;
  return rank(top) === 13 ? "Can't play card on King" : 'Not adjacent to card on pile';
}

function shuffled(cards) {
  const a = [...cards];
  const r = new Uint32Array(a.length);
  crypto.getRandomValues(r);
  for (let i = a.length - 1; i > 0; i--) {
    const j = r[i] % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function newGame() {
  const cards = shuffled([...SUITS].flatMap((s) => [...RANKS].map((r) => r + s)));
  const stacks = Array.from({ length: 7 }, (_, i) => cards.slice(i * 5, i * 5 + 5));
  const deck = cards.slice(35);
  const discard = [deck.pop()];
  return { id: crypto.randomUUID(), stacks, deck, discard, moves: [] };
}

const top = (pile) => pile[pile.length - 1];

export function play(state, col) {
  const card = top(state.stacks[col]);
  if (!card) return { ok: false, reason: null };
  const reason = illegalReason(card, top(state.discard));
  if (reason) return { ok: false, reason };
  const stacks = state.stacks.map((s, i) => (i === col ? s.slice(0, -1) : s));
  return {
    ok: true,
    state: { ...state, stacks, discard: [...state.discard, card], moves: [...state.moves, { col }] },
  };
}

export function draw(state) {
  if (!state.deck.length) return null;
  return {
    ...state,
    deck: state.deck.slice(0, -1),
    discard: [...state.discard, top(state.deck)],
    moves: [...state.moves, { draw: true }],
  };
}

// Undo works until the game is won, including after running out of moves.
export function undo(state) {
  const last = top(state.moves);
  if (!last || status(state) === 'won') return null;
  const card = top(state.discard);
  const discard = state.discard.slice(0, -1);
  const moves = state.moves.slice(0, -1);
  const undos = (state.undos ?? 0) + 1;
  if (last.draw) return { ...state, deck: [...state.deck, card], discard, moves, undos };
  const stacks = state.stacks.map((s, i) => (i === last.col ? [...s, card] : s));
  return { ...state, stacks, discard, moves, undos };
}

// Back to the original deal. Counts as one use of undo.
export function restart(state) {
  if (!state.moves.length || status(state) === 'won') return null;
  let s = state;
  while (s.moves.length) s = undo(s);
  return { ...s, undos: (state.undos ?? 0) + 1 };
}

export const cardsLeft = (state) => state.stacks.reduce((n, s) => n + s.length, 0);

export function canPlayAny(state) {
  return state.stacks.some((s) => s.length && canPlay(top(s), top(state.discard)));
}

export function status(state) {
  if (cardsLeft(state) === 0) return 'won';
  if (!state.deck.length && !canPlayAny(state)) return 'lost';
  return 'playing';
}
