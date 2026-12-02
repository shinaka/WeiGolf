"""Draws the 40 number cards (A-10) as images in the style of the family court cards.

Matches the court card art: white card with a thin black rounded border, rank in
a narrow bold serif over the suit symbol in the corners, the art's own red, and
suit shapes lifted from the court cards' corners (tools/suits/*.png).

Usage (macOS, needs Pillow):  python3 tools/make_number_cards.py
Writes art/standard/AS.jpg ... TC.jpg. Works in the art's 1060x1484 layout, then
saves at 750x1050 like the court card images.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT = '/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf'
W, H = 1060, 1484
OUT_SIZE = (750, 1050)
RED, BLACK = (218, 2, 1), (5, 5, 5)

SUITS = {s: Image.open(ROOT / 'tools' / 'suits' / f'{s}.png').convert('L') for s in 'SHDC'}

# Corner index, measured from the court cards: rank about 140 px tall over a suit about 108 px wide.
RANK_HEIGHT, RANK_CENTER_X, RANK_TOP = 140, 92, 58
RANK_SQUEEZE, RANK_MAX_WIDTH = 0.82, 128
SUIT_WIDTH, SUIT_CENTER_X, SUIT_TOP = 108, 91, 214

# Pip centres on the card face.
L, M, R = 330, 530, 730
ROWS3 = (300, 742, 1184)
ROWS4 = (300, 595, 889, 1184)
PIPS = {
    '2': [(M, ROWS3[0]), (M, ROWS3[2])],
    '3': [(M, y) for y in ROWS3],
    '4': [(x, y) for y in (ROWS3[0], ROWS3[2]) for x in (L, R)],
    '5': [(x, y) for y in (ROWS3[0], ROWS3[2]) for x in (L, R)] + [(M, ROWS3[1])],
    '6': [(x, y) for y in ROWS3 for x in (L, R)],
    '7': [(x, y) for y in ROWS3 for x in (L, R)] + [(M, 521)],
    '8': [(x, y) for y in ROWS3 for x in (L, R)] + [(M, 521), (M, 963)],
    '9': [(x, y) for y in ROWS4 for x in (L, R)] + [(M, ROWS3[1])],
    'T': [(x, y) for y in ROWS4 for x in (L, R)] + [(M, 447), (M, 1037)],
}
PIP_WIDTH, ACE_WIDTH = 150, 400


def suit_image(suit, width, color):
    mask = SUITS[suit]
    mask = mask.resize((width, round(mask.height * width / mask.width)), Image.LANCZOS)
    layer = Image.new('RGBA', mask.size, color + (255,))
    layer.putalpha(mask)
    return layer


def rank_image(label, color):
    font = ImageFont.truetype(FONT, 400)
    probe = font.getbbox(label)
    font = ImageFont.truetype(FONT, round(400 * RANK_HEIGHT / (probe[3] - probe[1])))
    x0, y0, x1, y1 = font.getbbox(label)
    layer = Image.new('RGBA', (x1 - x0, y1 - y0), color + (0,))
    ImageDraw.Draw(layer).text((-x0, -y0), label, font=font, fill=color + (255,))
    width = min(round(layer.width * RANK_SQUEEZE), RANK_MAX_WIDTH)
    return layer.resize((width, layer.height), Image.LANCZOS)


def paste_centered(card, img, cx, top=None, cy=None, flip=False):
    if flip:
        img = img.rotate(180)
    y = top if top is not None else cy - img.height // 2
    card.alpha_composite(img, (cx - img.width // 2, y))


def corner_index(rank, suit, color):
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    paste_centered(layer, rank_image('10' if rank == 'T' else rank, color), RANK_CENTER_X, top=RANK_TOP)
    paste_centered(layer, suit_image(suit, SUIT_WIDTH, color), SUIT_CENTER_X, top=SUIT_TOP)
    return layer


def draw_card(rank, suit):
    color = RED if suit in 'HD' else BLACK
    card = Image.new('RGBA', (W, H), (255, 255, 255, 255))
    ImageDraw.Draw(card).rounded_rectangle((2, 2, W - 3, H - 3), radius=70, outline=BLACK, width=5)
    index = corner_index(rank, suit, color)
    card.alpha_composite(index)
    card.alpha_composite(index.rotate(180))
    if rank == 'A':
        paste_centered(card, suit_image(suit, ACE_WIDTH, color), M, cy=H // 2)
    else:
        pip = suit_image(suit, PIP_WIDTH, color)
        for x, y in PIPS[rank]:
            paste_centered(card, pip, x, cy=y, flip=y > H // 2)
    return card.convert('RGB').resize(OUT_SIZE, Image.LANCZOS)


if __name__ == '__main__':
    for suit in 'SHDC':
        for rank in 'A23456789T':
            path = ROOT / 'art' / 'standard' / f'{rank}{suit}.jpg'
            draw_card(rank, suit).save(path, 'JPEG', quality=90, optimize=True, progressive=True)
    print('wrote 40 cards to', ROOT / 'art' / 'standard')
