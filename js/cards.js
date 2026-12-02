// Card artwork. Default faces and backs are drawn here as SVG. The decks listed
// in art/art.json pair a back with any face pictures (see art/README.md).

// Colours and edge match the family card art.
const RED = '#da0201', BLACK = '#050505', PAPER = '#ffffff', EDGE = '#050505';
const W = 250, H = 350;
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

// Suit shapes drawn in a 100x100 box.
const SUIT_SHAPES = {
  H: '<path d="M50,92 C47,88 30,74 18,62 C6,50 0,40 0,28 C0,13 11,4 25,4 C36,4 45,11 50,21 C55,11 64,4 75,4 C89,4 100,13 100,28 C100,40 94,50 82,62 C70,74 53,88 50,92 Z"/>',
  D: '<path d="M50,2 C62,20 76,36 92,50 C76,64 62,80 50,98 C38,80 24,64 8,50 C24,36 38,20 50,2 Z"/>',
  S: '<path d="M50,2 C40,18 24,30 12,42 C3,51 0,58 0,66 C0,80 11,89 25,89 C34,89 42,85 46,78 C45,86 41,93 33,98 L67,98 C59,93 55,86 54,78 C58,85 66,89 75,89 C89,89 100,80 100,66 C100,58 97,51 88,42 C76,30 60,18 50,2 Z"/>',
  C: '<circle cx="50" cy="27" r="22"/><circle cx="25" cy="60" r="22"/><circle cx="75" cy="60" r="22"/><circle cx="50" cy="55" r="13"/><path d="M46,58 C46,76 42,88 32,98 L68,98 C58,88 54,76 54,58 Z"/>',
};

export const isRed = (card) => card[1] === 'H' || card[1] === 'D';
export const rankLabel = (card) => (card[0] === 'T' ? '10' : card[0]);

function pip(suit, cx, cy, size, flip = false) {
  const rot = flip ? ' rotate(180)' : '';
  return `<g transform="translate(${cx},${cy})${rot} scale(${size / 100}) translate(-50,-50)">${SUIT_SHAPES[suit]}</g>`;
}

// Approximate glyph widths (Helvetica Bold, em units) to place the suit beside the rank.
const RANK_EM = { T: 1.06, A: 0.72, J: 0.56, Q: 0.78, K: 0.72 };

// Big rank + suit in the top-left (and rotated in the bottom-right). It sits in the
// top quarter of the card so it stays readable when cards overlap in a stack.
function cornerIndex(card) {
  const size = 66, x = 14, base = 72;
  const w = (RANK_EM[card[0]] ?? 0.56) * size;
  const ls = card[0] === 'T' ? ' letter-spacing="-4"' : '';
  const one = `<text x="${x}" y="${base}" font-family="${SANS}" font-weight="700" font-size="${size}"${ls}>${rankLabel(card)}</text>` +
    pip(card[1], x + w + 26, 47, 44);
  return `<g>${one}</g><g transform="rotate(180 ${W / 2} ${H / 2})">${one}</g>`;
}

// Pip positions for number cards, as [x, y] in card units.
const L = 82, M = 125, R = 168;
const T3 = [98, 175, 252], T4 = [98, 149, 201, 252];
const PIPS = {
  2: [[M, T3[0]], [M, T3[2]]],
  3: [[M, T3[0]], [M, T3[1]], [M, T3[2]]],
  4: [[L, T3[0]], [R, T3[0]], [L, T3[2]], [R, T3[2]]],
  5: [[L, T3[0]], [R, T3[0]], [M, T3[1]], [L, T3[2]], [R, T3[2]]],
  6: [[L, T3[0]], [R, T3[0]], [L, T3[1]], [R, T3[1]], [L, T3[2]], [R, T3[2]]],
  7: [[L, T3[0]], [R, T3[0]], [M, 136], [L, T3[1]], [R, T3[1]], [L, T3[2]], [R, T3[2]]],
  8: [[L, T3[0]], [R, T3[0]], [M, 136], [L, T3[1]], [R, T3[1]], [M, 214], [L, T3[2]], [R, T3[2]]],
  9: [[L, T4[0]], [R, T4[0]], [L, T4[1]], [R, T4[1]], [M, 175], [L, T4[2]], [R, T4[2]], [L, T4[3]], [R, T4[3]]],
  T: [[L, T4[0]], [R, T4[0]], [M, 123], [L, T4[1]], [R, T4[1]], [L, T4[2]], [R, T4[2]], [M, 227], [L, T4[3]], [R, T4[3]]],
};

const EMBLEMS = {
  // King: crown. Queen: coronet. Jack: star. Drawn in a 100x60 box.
  K: '<path d="M6,56 L6,18 L28,36 L50,4 L72,36 L94,18 L94,56 Z"/><circle cx="6" cy="16" r="5"/><circle cx="50" cy="4" r="5"/><circle cx="94" cy="16" r="5"/>',
  Q: '<path d="M8,56 L8,30 Q29,6 50,28 Q71,6 92,30 L92,56 Z"/><circle cx="50" cy="12" r="7"/><circle cx="8" cy="26" r="5"/><circle cx="92" cy="26" r="5"/>',
  J: '<path d="M50,0 L61,21 L84,24 L67,40 L71,60 L50,50 L29,60 L33,40 L16,24 L39,21 Z"/>',
};

function courtCenter(card) {
  const color = isRed(card) ? RED : BLACK;
  const tint = isRed(card) ? '#fbecec' : '#eef0f5';
  return `<rect x="34" y="86" width="182" height="178" rx="12" fill="${tint}" stroke="${color}" stroke-width="3"/>` +
    `<rect x="42" y="94" width="166" height="162" rx="8" fill="none" stroke="${color}" stroke-width="1" opacity=".5"/>` +
    `<g transform="translate(95,104) scale(.6)" fill="#c9a227" stroke="#7a5f0f" stroke-width="3">${EMBLEMS[card[0]]}</g>` +
    `<text x="125" y="212" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="92" fill="${color}">${card[0]}</text>` +
    `<g fill="${color}">${pip(card[1], 125, 247, 22)}</g>`;
}

function center(card) {
  if (card[0] === 'A') return pip(card[1], 125, 178, 110);
  if ('JQK'.includes(card[0])) return courtCenter(card);
  return PIPS[card[0]].map(([x, y]) => pip(card[1], x, y, 44, y > 180)).join('');
}

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${body}</svg>`;
const url = (s) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);

export function faceSVG(card) {
  const color = isRed(card) ? RED : BLACK;
  return svg(`<rect x="1.5" y="1.5" width="247" height="347" rx="16" fill="${PAPER}" stroke="${EDGE}" stroke-width="2.5"/>` +
    `<g fill="${color}">${cornerIndex(card)}${center(card)}</g>`);
}

// Corner index alone on a pale backing, laid over custom face art so the
// rank and suit stay readable on any picture.
export function indexOverlaySVG(card) {
  const color = isRed(card) ? RED : BLACK;
  const plate = `<rect x="6" y="10" width="132" height="76" rx="12" fill="${PAPER}" opacity=".92"/>`;
  return svg(`${plate}<g transform="rotate(180 125 175)">${plate}</g><g fill="${color}">${cornerIndex(card)}</g>`);
}

// ---- Card backs -------------------------------------------------------------

function backSVG(defs, fill, extra = '') {
  return svg(`<defs>${defs}</defs>` +
    `<rect x="1.5" y="1.5" width="247" height="347" rx="16" fill="${PAPER}" stroke="${EDGE}" stroke-width="2.5"/>` +
    `<rect x="13" y="13" width="224" height="324" rx="9" fill="${fill}"/>${extra}` +
    `<rect x="21" y="21" width="208" height="308" rx="6" fill="none" stroke="${PAPER}" stroke-opacity=".55" stroke-width="2"/>`);
}

const lattice = (id, bg, line, size = 22) =>
  `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
  `<rect width="${size}" height="${size}" fill="${bg}"/><path d="M0,0 L${size},0 M0,0 L0,${size}" stroke="${line}" stroke-width="2.5"/></pattern>`;

const BUILT_IN_BACKS = [
  { id: 'crimson', name: 'Crimson', svg: backSVG(lattice('p', '#8e1b2c', '#c9485a'), 'url(#p)') },
  { id: 'navy', name: 'Navy & Gold', svg: backSVG(lattice('p', '#1c2c57', '#c9a227', 18), 'url(#p)') },
  {
    id: 'fairway', name: 'Fairway',
    svg: backSVG(
      '<pattern id="p" x="13" y="13" width="56" height="56" patternUnits="userSpaceOnUse">' +
      '<rect width="56" height="56" fill="#2e6b3f"/><rect y="28" width="56" height="28" fill="#327444"/>' +
      '<g transform="translate(14,8)"><path d="M3,2 L3,36" stroke="#f3efe2" stroke-width="2"/>' +
      '<path d="M4,2 L20,8 L4,14 Z" fill="#d8303f"/><ellipse cx="3" cy="37" rx="7" ry="2.5" fill="#1d4a2a"/></g></pattern>',
      'url(#p)'),
  },
  {
    id: 'tartan', name: 'Tartan',
    svg: backSVG(
      '<pattern id="p" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#23405a"/>' +
      '<rect x="0" y="22" width="60" height="16" fill="#2f6b4f" opacity=".8"/><rect x="22" y="0" width="16" height="60" fill="#2f6b4f" opacity=".8"/>' +
      '<rect x="0" y="29" width="60" height="2" fill="#e0c04a"/><rect x="29" y="0" width="2" height="60" fill="#e0c04a"/>' +
      '<rect x="0" y="6" width="60" height="3" fill="#a3283a" opacity=".9"/><rect x="6" y="0" width="3" height="60" fill="#a3283a" opacity=".9"/></pattern>',
      'url(#p)'),
  },
  {
    id: 'sunrise', name: 'Sunrise',
    svg: backSVG(
      '<radialGradient id="g" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="#ffd36b"/><stop offset="1" stop-color="#d9622b"/></radialGradient>',
      'url(#g)',
      `<g transform="translate(125 175)" fill="#fff3d6" opacity=".35">${Array.from({ length: 18 }, (_, i) =>
        `<path d="M0,0 L-9,-210 L9,-210 Z" transform="rotate(${i * 20})"/>`).join('')}</g>` +
      '<circle cx="125" cy="175" r="34" fill="#fff3d6" opacity=".85"/>'),
  },
  {
    id: 'ocean', name: 'Ocean',
    svg: backSVG(
      '<pattern id="p" width="40" height="20" patternUnits="userSpaceOnUse"><rect width="40" height="20" fill="#1f6f78"/>' +
      '<path d="M0,14 Q10,4 20,14 T40,14" fill="none" stroke="#bfe6e6" stroke-width="2.5" opacity=".7"/></pattern>',
      'url(#p)'),
  },
];

// The built-in designs a deck can name as its back.
export const BACK_DESIGNS = BUILT_IN_BACKS.map((b) => b.id);

// ---- Decks (art/art.json) ---------------------------------------------------

// A deck is a set of faces and a back. Cards a deck has no picture for are drawn.
const deck = (d) => ({
  id: d.id,
  name: d.name ?? d.id,
  back: d.back ?? BACK_DESIGNS[0],
  faces: d.faces ?? {},
  addCorners: d.addCorners !== false,
});

const STANDARD = deck({ id: 'standard', name: 'Standard' });
let allDecks = [STANDARD];

export async function loadArt() {
  try {
    const res = await fetch('art/art.json', { cache: 'no-cache' });
    if (res.ok) {
      const data = await res.json();
      if (data.decks?.length) allDecks = data.decks.map(deck);
    }
  } catch {
    // Offline before the art list was ever cached: fall back to the drawn cards.
  }
}

export const decks = () => allDecks.map(({ id, name }) => ({ id, name }));

const find = (id) => allDecks.find((d) => d.id === id) ?? allDecks[0];

const faceCache = new Map();

// Returns the HTML for a card's face in a deck: the drawn card, or the deck's
// picture. Unless the deck says its pictures already have corners, the game's
// corner index is laid over them so every card reads the same way.
export function faceHTML(card, deckId) {
  const d = find(deckId);
  const key = `${d.id}:${card}`;
  if (!faceCache.has(key)) {
    const file = d.faces[card];
    let html = `<img src="${url(faceSVG(card))}" alt="" draggable="false">`;
    if (file) {
      html = `<img class="photo" src="art/${file}" alt="" draggable="false">`;
      if (d.addCorners) html += `<img class="ix" src="${url(indexOverlaySVG(card))}" alt="" draggable="false">`;
    }
    faceCache.set(key, html);
  }
  return faceCache.get(key);
}

// A deck's back is a built-in design, or a picture when it names a file.
export function backHTML(deckId) {
  const { back } = find(deckId);
  if (/\.\w+$/.test(back)) return `<img class="photo" src="art/${back}" alt="" draggable="false">`;
  const b = BUILT_IN_BACKS.find((x) => x.id === back) ?? BUILT_IN_BACKS[0];
  return `<img src="${url(b.svg)}" alt="" draggable="false">`;
}
