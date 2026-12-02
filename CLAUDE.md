# Golf

A Christmas present: Golf solitaire from Microsoft's Windows Entertainment Pack 1
(1990), rebuilt as a web app for the owner's 80-year-old father, who played the
original for years and now does his computing on an iPad. Live at
https://shinaka.github.io/WeiGolf/ (GitHub Pages, served from `main`).
`README.md` covers the rules, files and saved data; `art/README.md` covers decks
and card art.

## Who it's for

- **An 80-year-old on an iPad**, mostly in landscape, opened from the Home Screen.
  His eyesight isn't great: keep text and buttons large, keep card corners
  readable when cards overlap in a stack, and keep every word he sees plain
  (no technical terms in the game's text).
- **He loves his stats.** Never lose or reset saved data (`localStorage` keys
  starting `msgolf.`). A change to a saved format must still read the old one.
- **The rules are the 1990 game's**, decoded from its help file and program
  text. Don't change them. Undo (the original called it Backup), Restart and
  Modern always-winnable deals are deliberate additions.
- **Card art is family artwork** made by the owner. The Standard deck's number cards
  are generated to match it (`tools/make_number_cards.py`).

## Working on it

- No build step: plain HTML, CSS and ES modules. Serve locally with
  `python3 -m http.server 8765`.
- `npm test` runs the unit tests (rules, stats, solver, install detection, decks,
  art list). Write the test first.
- `npm run check` plays the game in Safari's engine on an emulated iPad (needs
  `npm install` and `npx playwright install webkit` once). Pass a URL to check the
  live site. Look at the screenshots too: the checks can't judge how it looks.
- Bump `VERSION` in `sw.js` with every published change, or his installed copy
  keeps serving the old files.
- New card pictures: `python3 tools/prepare_art.py SOURCE art/<deck>/<card>.jpg`,
  then list them in `art/art.json`.
- `tools/make_number_cards.py` uses the macOS path for Times New Roman Bold; on
  another system, point `FONT` at that font first.
- Pushing `main` publishes to his iPad within a couple of minutes, so ask
  before pushing.
- Never commit the original disk image (`DISK01.IMG`, git-ignored) or anything
  extracted from it: it's Microsoft's software and this repo is public.
