# Decks and card art

Options → Deck lists every deck in `art.json`, in order. A deck is a card back
plus card faces. Any card a deck has no picture for is drawn by the game, so a
deck can have pictures for all 52 cards, just the court cards, or none.

The first deck, **Standard**, has the family court cards and is the one new
players start with. Its forty number cards (A–10) are drawn to match the court
cards by `tools/make_number_cards.py`, using suit shapes lifted from the court
cards' corners (`tools/suits/`). To restyle them, change that script and run
`python3 tools/make_number_cards.py` (macOS, needs Pillow).

## Adding a deck

1. Make a folder for it here, e.g. `art/beach/`, and put its pictures in it.
2. Add an entry to `decks` in `art.json`:

```json
{
  "id": "beach",
  "name": "Beach",
  "back": "beach/back.jpg",
  "addCorners": false,
  "faces": {
    "KH": "beach/KH.jpg",
    "QH": "beach/QH.jpg"
  }
}
```

- **id:** a short name for the deck, lower case, no spaces. It's saved as the
  player's choice, so don't change it once he's using the deck.
- **name:** what Options shows under the deck.
- **back:** a picture file, or one of the built-in designs: `crimson`,
  `navy`, `fairway`, `tartan`, `sunrise`, `ocean`.
- **faces:** a picture per card. Card names are rank + suit:
  - Ranks: `A 2 3 4 5 6 7 8 9 T J Q K` (`T` is the 10)
  - Suits: `S` spades, `H` hearts, `D` diamonds, `C` clubs
- **addCorners:** see Card faces below.

Picture paths are relative to this `art/` folder. Run `node --test` to check that
every picture listed is really there and every back is spelled right.

3. Publish the update (and bump `VERSION` in `sw.js` so installed copies pick up
   the change the next time they're opened).

## Picture sizes

- **Shape:** 5 wide by 7 tall (the shape of a playing card).
- **Size:** 750 × 1050 pixels is ideal. Bigger is fine, smaller looks soft on the iPad.
- **Format:** `.jpg` for photos, `.png` for drawings.
- **Corners** are rounded automatically, with a radius of about 6.5% of the card's width.
  Art that draws its own rounded border at about that radius (like the Standard
  deck) lines up neatly.

### Card faces

When cards overlap in a stack, only the top quarter of each card shows, so the
top-left corner has to say which card it is.

- **Art that's a full card design** with its own corners (like a real playing
  card): set `"addCorners": false` on the deck. Put the rank over the suit
  symbol in the top-left corner, within the top 25% of the card. The Standard
  deck's corners (rank about 140 px tall on its 1484 px art) are a good guide.
- **Pictures without corners** (a photo, say): leave `addCorners` out. The game
  draws a large rank and suit on a pale plate in the top-left and bottom-right
  corners, so keep faces out of those spots.

### Card backs

A thin white border is added around back pictures automatically.
