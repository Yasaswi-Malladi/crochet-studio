# The maths behind the models

Three small models, each in one file with no dependencies. They were built separately, then checked by a reviewer who wrote a second solver from scratch.

| File | Question it answers |
| --- | --- |
| `src/graph.js` | Which stitch is every stitch worked into? |
| `src/fabric.js` | What shape does that fabric settle into? |
| `tools/stitch_model/stitches.js` | What does the yarn do inside one stitch, and how much does it use? |

The app uses the first two. The third checks the lessons and isn't loaded by the page.

## 1. Following the pattern: `graph.js`

The fabric has one live edge, a loop of places the hook could go next. Each stitch takes places from in front of the hook and leaves its own top behind. Turning only flips the direction. Short rows, part rounds and turned rounds all follow from that.

After short rows, the stitches waiting are the ones left alone plus the tops of the short rows. On 12 stitches: work 6, turn, work 6 back, and there are 12 again.

A round closed with a slip stitch is marked `joined`, because it's a ring. Rounds that aren't joined climb in a spiral.

`Graph.check` sews the stitches together as patches and counts corners, edges and patches. The total has to match a closed ball, a disc or a tube, so a stitch used twice is caught.

## 2. Settling into shape: `fabric.js`

Every stitch is a point with a cell `w` wide and `h` tall. The cells resist stretching (gently at first, then stiffly), resist squeezing less, and bend and skew easily. Stuffing is energy `-G A ln V`, for volume V. The solver finds the shape with the least energy.

The formulas that come out of it, with `n` stitches around:

- **Flat circle:** add `2πh/w` stitches every round. That's about 6 single, 9 half double, 12 double or 18 treble.
- **Cone:** `sin(half the tip angle) = stitches added / stitches a flat circle needs`.
- **Tube:** radius `n w / 2π`.
- **Bend:** `4 D sin(πm/n) / (n w)` radians, where `D` is the extra length worked on `m` of the `n` stitches. The solver gives 0.88 of that for short rows and 0.96 for a side of taller stitches.
- **Stacked pairs:** with no plain round between them, divide by `1 + 2.6 (pairs - 1) / n`. This one is fitted to the solver.

### How far short rows bend a stuffed tube

Half the round each time, with a plain round between pairs. The last column is the reviewer's solver over seven stiffness settings.

| | Formula | `fabric.js` | Second solver |
| --- | --- | --- | --- |
| 12 around, 1 pair | 32° | 32° | 28–31° |
| 2 pairs | 64° | 64° | 56–69° |
| 3 pairs | 96° | 98° | 83–115° |
| 4 pairs | 128° | 136° | 111–157° |
| 18 around, 1 / 2 / 3 pairs | 21 / 43 / 64° | 22 / 43 / 64° | 20–21 / 40–47 / 58–72° |
| 12 around, 3 stacked | 67° | 68° | 66–96° |
| 12 around, 4 stacked | 78° | 80° | 79–122° |

## 3. Inside a stitch: `stitches.js`

A stitch is a list of moves on a strand. Each yarn over adds a loop, and each pull passes the newest loop through others and locks them. Loop counts follow from the moves, and they match all 30 lessons in the app.

For a hook of diameter `D` and yarn squeezed to `d`: one loop takes `π(D + d)`, a stitch is `πD/2` wide, and yarn used is the chains laid flat plus one loop for every yarn over.

| Yarn per stitch, 4 mm hook | Model | Measured |
| --- | --- | --- |
| Single | 42 mm | 42 mm (used to set `d`) |
| Chain | 24.1 mm | 24 mm |
| Half double | 59.9 mm | 62 mm |
| Double | 77.7 mm | 85 mm |

The measurements are from [How to never lose a game of yarn chicken](https://tomrocksmaths.com/) by M. Booth.

## What it can't promise

- Nobody measured a real bent tube. Two solvers agreeing shows the mechanics are right, not that yarn behaves this way.
- The stiffness numbers are guesses. No stretch tests of hand crochet turned up.
- The 6 for a flat circle of single crochet is built in, through a stitch height of 0.955 of its width. It isn't a prediction. Real gauges run from 0.83 to 1.06.
- Ball shape depends on that same ratio. The usual 36-stitch ball comes out between 0.65 and 1 times as tall as it is wide.
- `former.js`, which draws the pasted models, was tuned to one photo: a finished toy whose head is about 0.93 as tall as it is wide. The model gives 0.92. One photo is thin evidence, and the toy may not match its written pattern exactly.
- Turning chains (1, 2, 3, 4) only come out right near the yarn and hook the model was fitted to.
- Bends past about 180° can pass through themselves.
- Granny squares and lace read correctly but don't relax into a believable shape.
- Not followed yet: a tube split in two, a piece started on another piece, and "Row 1 of short rows:".

## Running the checks

```
node tests/check_model.js
node tools/stitch_model/test.js
python3 tools/check_bend.py
```

The first compares patterns, solver and formulas. The last is the reviewer's own solver and needs NumPy and SciPy.
