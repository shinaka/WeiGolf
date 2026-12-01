# Custom card art

Every card face is a picture in this folder. The twelve court cards are family
artwork; the forty number cards (A–10) are drawn to match them by
`tools/make_number_cards.py`, using suit shapes lifted from the court cards'
corners (`tools/suits/`). To restyle the number cards, change that script and
run `python3 tools/make_number_cards.py` (macOS, needs Pillow).

Any card face or card back can be replaced with your own picture. Cards you
don't replace keep the built-in design, so you can do one card or all 52.

## Picture sizes

- **Shape:** 5 wide by 7 tall (the shape of a playing card).
- **Size:** 750 × 1050 pixels is ideal. Bigger is fine, smaller looks soft on the iPad.
- **Format:** `.jpg` for photos, `.png` for drawings.
- **Corners** are rounded automatically, with a radius of about 6.5% of the card's width.
  Art that draws its own rounded border at about that radius (like the current
  face cards) lines up neatly.

### Card faces

When cards overlap in a stack, only the top quarter of each card shows, so the
top-left corner has to say which card it is.

- **Art that's a full card design** with its own corners (like a real playing
  card): set `"addCorners": false` in `art.json`. Make the corner rank big and
  bold: about 14% of the card's height (roughly 150 px tall on a 1050 px card),
  with the suit symbol right beside or under it, all within the top 25%.
- **Pictures without corners** (a photo, say): leave `addCorners` out. The game
  draws a large rank and suit on a pale plate in the top-left and bottom-right
  corners, so keep faces out of those spots.

### Card backs

A thin cream border is added around back pictures automatically.

## Adding them

1. Put the image files in this `art/` folder.
2. List them in `art.json`. Card names are rank + suit:
   - Ranks: `A 2 3 4 5 6 7 8 9 T J Q K` (`T` is the 10)
   - Suits: `S` spades, `H` hearts, `D` diamonds, `C` clubs

```json
{
  "addCorners": false,
  "faces": {
    "KH": "grandpa-king.jpg",
    "QH": "grandma-queen.jpg"
  },
  "backs": [
    { "id": "family", "name": "Family", "file": "back-family.jpg" }
  ]
}
```

New backs appear in **Options → Card Back**. New faces appear right away.

3. Publish the update (and bump `VERSION` in `sw.js` so installed copies pick up
   the change the next time they're opened).
