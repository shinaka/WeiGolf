# Golf

Golf solitaire for the iPad, rebuilt as a web page that installs to the home
screen and works offline. The rules follow the 1990 Windows Entertainment
Pack version exactly (decoded from its original help file and program):

- Seven stacks of five cards, a 16-card deck, and one card turned up on the pile.
- Play a stack's top card onto the pile if it's one higher or one lower, any suit.
- Nothing goes on a King; only a 2 goes on an Ace (no wraparound).
- The game ends when the stacks are clear, or the deck is empty with no moves left.
- Score is the number of cards left in the stacks; zero is a win.
- Undo goes back one move at a time to the start of the game. Restart goes all
  the way back in one step (after a check), and counts as one undo.
- The Record screen keeps the original columns (Games, Wins, and games grouped by
  cards left: 1–5 … 31–35) plus win %, average cards left, streaks, wins without
  undo, and recent games.

Two kinds of deal (Options → Deals), each with its own record:

- **Modern** (default): every deal is checked by a solver and can be won.
- **Classic**: fully random, like 1990. Only about 1 in 4 deals can be won.

Running out of moves isn't final: Undo or Restart Deal to try again. A won game
is recorded at once; a deal you give up on is recorded with your best result on
it (fewest cards left) when you start a new game.

No build step: plain HTML, CSS, and JavaScript modules.

## Run it

```sh
python3 -m http.server 8765   # then open http://localhost:8765
npm test                      # unit tests (Node 20+)
npm install && npx playwright install webkit   # once, for the iPad check
npm run check                 # plays it in Safari's engine on an emulated iPad
```

`npm run check -- https://shinaka.github.io/WeiGolf/` checks the live site
instead. It saves screenshots and prints where they are.

## Files

| Path | What it is |
|---|---|
| `js/game.js` | The rules. Pure functions, fully tested. |
| `js/stats.js` | Game record, stats, and backup files. Pure, fully tested. |
| `js/solver.js` | Finds a winning line for a deal; used to make Modern deals. Tested. |
| `js/dealer.js` | Background worker that solves the next Modern deal ahead of time. |
| `js/cards.js` | Card faces and backs (drawn as SVG) and the decks in `art/art.json`. |
| `js/app.js` | The table, taps, animation, dialogs, and saving. |
| `sw.js` | Offline support. Bump `VERSION` whenever you publish an update. |
| `art/` | The decks (Options → Deck) and their pictures. See `art/README.md`. |
| `tools/make_number_cards.py` | Draws the Standard deck's 40 number cards to match its court cards. |
| `tools/prepare_art.py` | Resizes a new card picture to 750 × 1050 for a deck. |
| `tools/ipad-check.mjs` | The emulated iPad check behind `npm run check`. |
| `CLAUDE.md` | Background and working notes for Claude. |

## Saved data

Everything is stored in the browser's local storage on the device, under keys
starting with `msgolf.`: the game in progress, the record, and preferences.
**Record → Back Up My Stats** saves a `.json` file (on the iPad, choose
"Save to Files" → iCloud Drive). **Restore From Backup** merges a backup back
in without ever removing games.

## Publishing

Any static host works. With GitHub Pages: push this folder to a repository,
then Settings → Pages → deploy from the main branch. The original disk image
(`*.IMG`) is git-ignored and must never be published.

On the iPad: open the link in Safari, tap Share → **Add to Home Screen**. Open
it from that icon from then on; stats live with the home-screen app.
