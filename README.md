# TT Twisty Cube

[![TT Twisty Cube title screen](docs/screenshot.jpg)](https://adong.github.io/twisty-cube-tt/)

Press **?** any time (or tap the round **?** button on the left edge) to see the keys. The game waits while you look.
Tap the language button under it (the A文 icon) to switch between English and 中文; the dashboard and every game remember the choice.

Teddy's idea: a random CPU mixes the cube, then you turn it back. Solve three cubes against the clock, race a CPU, or race your brother on one keyboard.

**中文：** Teddy 想出来的游戏：电脑先把魔方打乱，你来转回去。可以自己计时玩三个魔方，可以和电脑比，也可以两个人一起比。

Built with Claude Code from plain JavaScript and Three.js on the shared Claude Games kit. The name lives in `js/title.js`.

## Play

- **Double-click `index.html`.** It works offline.
- **Send one file:** `dist/twisty-cube-tt.html` is the whole game in one page.
- Rebuild it after any edit: `python3 kit/tools/bundle.py . --name twisty-cube-tt`

### The modes

- **SOLO:** an easy cube (2 turns), a medium one (4) and a hard one (7). The clock counts up from 0:00 for each. Your best total is kept.
- **VS CPU:** both cubes get the same mix, and the first to finish wins. 🐣 EASY is a slow CPU and a 3-turn mix. 🔥 NORMAL starts with 5 turns and gets faster each time you beat it; it slows down one step when it beats you.
- **2 PLAYERS:** pick who you both are, and an easy, medium or hard mix. First to finish wins.
- **🎨 SOLVE MY CUBE:** for a real cube in your hands.
  1. Hold it with white on top and green in front. Pick a colour, tap the squares, and fill the 3 sides you see.
  2. FLIP: yellow on top, orange in front. Colour the other 3 sides. (3 sides alone don't show every piece, so all 6 are needed.)
  3. SOLVE IT! Hold it white on top, green in front again and follow the green arrows, one quarter turn at a time, about 30 for a well-mixed cube. ◀ goes back a turn.
  - If a piece can't be real, it wiggles so you can fix its colours. 🎲 makes up a cube to try, 🧽 starts clean.
  - It expects the usual colours: white opposite yellow, green opposite blue, red opposite orange, with red on the right when white is on top and green in front.
- **The mixer** is random every time, and never a player or the CPU you race.

## Controls

| | Player 1 | Player 2 | Touch |
|---|---|---|---|
| turn the column up · down | W · S | ↑ · ↓ | swipe the cube |
| turn the row left · right | A · D | ← · → | swipe the cube |
| move the yellow square | hold Space or F | hold Enter | tap a square |
| peek: back · underneath | hold Q · E | hold K · L | drag next to the cube |
| call your brother | T | T | his face |
| my cube: colour · flip · next · back | 1–6 · Space · → · ← | | tap |
| pause · sound | P or Esc · M | | ⏸️ |

In 1 player both sets of keys work.

## Call your brother (companion mode)

**1 player:** press **T**, as often as you like. He pops in, tosses a treat and shows the next turn: a green arrow on the cube and a green key. Follow him and the cube always gets solved. **2 players:** T is a high five.

## How it's tested

- `node tools/check.js`: the turns, the keys' directions, and 3000 mixes solved by the tips. `--sabotage turn` and `--sabotage path` make it fail, as they should.
- `node tools/check-solver.js`: 150 random real cubes solved, and impossible ones refused. `--sabotage` makes it fail.
- `solverTest()` in `tools/play-test.js`: colours a random cube with taps, then follows only what the screen says until it is solved. `solverTest({ lie: true })` turns the wrong way and fails.
- `tools/play-test.js`, run in the page: plays every mode with real key events, plus swipes and pause. `playTest({ mirror: true })` swaps the keys and fails, as it should.
- `tools/shots.js`: jumps to any screen; `zhCheck()` lists English left in 中文.

## Not verified

- Sound: tested muted, never listened to.
- Real touch devices: layouts were checked at 390 × 844, 740 × 360, 1024 × 768 and 1200 × 750, swipes with synthetic pointer events.
- SOLVE MY CUBE with a real cube in real hands.
- How hard the mixes and the CPU are for real kids.

Built with [Claude Code](https://claude.com/claude-code). Three.js is MIT licensed (`kit/three.LICENSE`); the kit's icons are Lucide (ISC).
