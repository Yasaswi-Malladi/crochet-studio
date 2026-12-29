# Crochet Studio: handover

For an agent or developer picking up this project. Written 29 December 2026.

## What it is

A single-page crochet tutorial app. No framework, no build dependencies, no backend. `build.py` pastes the files in `src/` into `src/app.html` and writes one self-contained `index.html`. The only runtime dependency is three.js r128 (UMD) from cdnjs, plus Google Fonts.

A private copy is hosted as a Claude artifact: https://claude.ai/artifact/LaR2fpSGYR8oAspoQQPquu. Only the owner can open it.

## What the owner has asked for

- Use a mix of stitch types, edgings and ruffles, not single crochet all the time.
- Design from a regular 3D shape first, turn it into the woolly version, take it apart into pieces, then rebuild from the bottom up.
- Joins must look smooth (limbs grown from or crocheted into the body, not stuck on), and proportions must look nice.
- Build it mode: instructions on one side, the work in progress on the other, growing **line by line**. Line by line matters most.
- Any stitch can be watched being made from inside a project.
- Clean illustrated animation for the stitches. An earlier 3D yarn simulation was dropped because it had visible artifacts.
- It should feel like one cohesive tutorial app, with every project inside it.

## Files

| File | Job |
| --- | --- |
| `src/app.html` | Page shell and CSS, with `/*YARN*/`-style slots that `build.py` fills |
| `src/app.js` | Routing, lesson player, design view, build mode, saved progress |
| `src/stitchanim.js` | `Lab`: the 2D animation engine for stitches, plus the small 3D hook used in build mode |
| `src/lessons.js` | The 20 lessons, captions, and US to UK conversion (`toUK`) |
| `src/yarn3d.js` | `Yarn`: three.js stitch meshes, `loft`, `rev`, `ruffle`, `shells`, `part`, `shot` |
| `src/projects.js` | One entry per project |
| `src/p_floppy.js`, `p_standing.js`, `p_manta.js` | Pattern data, text and 3D build for the larger projects |
| `tools/sculpt/` | Node scripts that sculpt the elephants and solve their stitch counts |
| `tests/` | Pattern checker (Node) and browser click-through (Playwright) |

Routes: `#learn-<id>`, `#projects`, `#project-<id>`, `#build-<id>`.

## Adding a project

Add an entry to `PROJECTS` that returns:

- `id, title, level, blurb, size, mats, learn` (`learn` is a list of lesson ids)
- `PT`: pieces by kind, each `{t: name, n: [stitches per line], note: {line: tip}, blo: [], rows: 1 for flat pieces}`
- `rtext(kind, line)`: the instruction. `rops(kind, line)`: one symbol per stitch. `s` sc, `h` hdc, `t` dc, `i` increase, `d` decrease, `b` bobble, `l` slip stitch (or chain on line 1)
- `pieces()`: ids in working order. Copies end in a digit (`leg1`, `leg2`), and the digit is stripped to find the kind
- `build()`: `{ps, g, by, box}`. Each part's name must match its piece id, and its `ends` needs one entry per line
- `sw, pal, opts, slides, OPT, variant()`: colours and options. `variant()` rebuilds `PT` after an option changes
- `steps()`: assembly steps as `[title, text, visible(name), highlighted(name), [yaw, pitch], lessonId?]`
- `view, pv`: overall and per-piece camera angles. A `pv` entry can be a function of the line
- Optional: `joins`, `base`, `faceAt`, `late`, `fit`, `pz`. Copy how the elephants and manta use them

## Adding a lesson

A lesson is a string of moves: `W` yarn over before inserting, `I` insert, `Y` yarn over and catch, `U` pull up a loop, `Tn` pull through n loops, `X` pull through stitch and loop, `N` next stitch, `L` back into the same stitch, `C` change colour, `D` long loop at the back, `R` lay a ring, `Pn` pull the ring closed to radius n. Captions come from the moves; override them with `say`. `base` is `row`, `ring` or `none`. `mode` sets where the hook goes: `two`, `front2`, `back`, `post` or `layers`.

## State and saving

`localStorage.crochetStudio` holds everything (learned lessons, options, colours, current line per piece). When the page runs as a Claude artifact, `app.js` also saves to that user's private record through `window.claude`. Outside Claude that code does nothing.

## Known limits

- No pattern has been test-crocheted. Counts are checked in code, and yarn amounts are estimates.
- The stitch animations are simplified drawings, not exact yarn paths.
- Saving across devices inside Claude hasn't been tested with a second device.
- The source is compact, with short names and long lines. Reformatting it would be a sensible first job if several people will work on it.
- Without WebGL the 3D models don't show. Lessons and written instructions still work.

## Ideas not started

- More projects, a print view, and a yarn calculator based on the user's own gauge.
