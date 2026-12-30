# Crochet Studio: handover

For an agent or developer picking up this project. Written 29 December 2026.

## What it is

A single-page crochet tutorial app. No framework, no build dependencies, no backend. `build.py` pastes the files in `src/` into `src/app.html` and writes one self-contained `index.html`. The only runtime dependency is three.js r128 (UMD) from cdnjs, plus Google Fonts.

## What the owner has asked for

- Use a mix of stitch types, edgings and ruffles, not single crochet all the time.
- Design from a regular 3D shape first, turn it into the woolly version, take it apart into pieces, then rebuild from the bottom up.
- Joins must look smooth (limbs grown from or crocheted into the body, not stuck on), and proportions must look nice.
- Build it mode: instructions on one side, the work in progress on the other, growing **line by line**. Line by line matters most.
- Any stitch can be watched being made from inside a project.
- Simple vector animation for the stitches that shows how each one is really made. Smooth curves, clear crossings, correct mechanics. A 3D-rendered yarn simulation, a flat hand-layered version and a shaded version with a simplified slip knot were all rejected.
- It should feel like one cohesive tutorial app, with every project inside it.

## Files

| File | Job |
| --- | --- |
| `src/app.html` | Page shell and CSS, with `/*YARN*/`-style slots that `build.py` fills |
| `src/app.js` | Routing, lesson player, design view, build mode, saved progress |
| `src/stitchanim.js` | `Lab`: the animation engine for stitches, plus the small 3D hook used in build mode |
| `src/lessons.js` | The 30 lessons, captions, and US to UK conversion (`toUK`) |
| `src/yarn3d.js` | `Yarn`: three.js stitch meshes, `loft`, `rev`, `ruffle`, `shells`, `part`, `shot` |
| `src/projects.js` | One entry per project |
| `src/yardage.js` | `Yardage.need(project, cm20?)`: metres of yarn per colour |
| `src/pattern.js` | `Pattern.read(text, uk?)`: a written pattern into pieces, rounds and single stitches |
| `src/graph.js` | `Graph`: follows each line round the live edge, so short rows and turns land in the right stitches. Runs on top of `pattern.js` |
| `src/fabric.js` | `Fabric`: relaxes a graph of stitches into a 3D shape, and holds the shape formulas |
| `src/calc.js` | `Calc`: the "Work it out" calculators on the Shapes page |
| `src/former.js` | `Former`: stitches into a relaxed 3D shape, then the pieces put together |
| `src/importer.js` | `Importer.make(record)`: a pasted pattern as a project with the usual interface |
| `src/shapes.js` | The eleven teaching shapes, as small projects with `shape: 'flat'` or `'3d'` |
| `src/example.txt` | The pattern behind "Try an example" |
| `src/p_floppy.js`, `p_standing.js`, `p_manta.js` | Pattern data, text and 3D build for the larger projects |
| `tools/sculpt/` | Node scripts that sculpt the elephants and solve their stitch counts |
| `tools/manta_sim.js` | Simulates stuffing the manta ray's two flat panels and prints the `PUFF` table in `p_manta.js` |
| `tests/` | Pattern checker (Node) and browser click-through (Playwright) |

Routes: `#paste`, `#paste-<id>`, `#learn-<id>`, `#projects`, `#project-<id>`, `#build-<id>`.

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
- `yarn`: `{type, ball, w}` for the estimator: yarn name, metres in a typical ball, and stitch width in mm (a number or a function of the piece). Optional: `base` (what a plain increase is made of), `times(kind, line)` for pieces made several times, `extra()` for joining and edging as `[colour slot, single crochets]`, `slot(kind, line)` when the colour can't be found from `yarnOf`
- Optional: `joins`, `base`, `faceAt`, `late`, `fit`, `pz`. Copy how the elephants and manta use them

## Pasted patterns

- `Pattern.read` tidies the text, groups lines into pieces (a piece starts when the round number goes back to 1, or carries on under a new heading such as BODY then HEAD), then parses each round into items and expands them into stitches `{c: symbol, k: stitch, take, make}`.
- The stated total decides when the text is unclear. If the stitches don't reach it, they are spaced evenly and `r.why` says so. Nothing is guessed silently, and the report lists every `why`.
- An abbreviation list in the pattern (`W: 3 single crochet in one stitch`) is read by `legend` and used for that pattern.
- Pieces with no colour borrow one from the pattern and set `colGuess`.
- `Former.solve` gets a first shape from the stitch counts (an inflated profile), then relaxes the whole net of stitches, so bunched decreases make a toe. Oval starts, flat discs, flattened ears and ruffles are handled there.
- After a stuffed piece settles, `shape` in `former.js` keeps each round's broad outline and drops the finer ripples. Without that, decreases stacked in the same places pull pleats into a crown, like a pumpkin.
- The look is wool in a soft studio, close to Blender's Eevee, and the owner chose it: no fuzz, no shiny yarn, no hard lights, no shadows cast on the yarn, and nothing that looks like old CGI. In `yarn3d.js`, `ST` holds curved lengths of yarn, `studio` is the soft light (upper-left key, cool fill, warm bounce, with shaded wool turning richer instead of greyer) and `film` rolls off the highlights. `shot` then draws, in order: a soft contact shadow on the floor (seen from below and blurred), a depth pass, the colour pass, screen-space occlusion at two sizes (between strands, and between body parts), and a last pass that applies it with bounced colour and softens edges slightly. It leans towards cartoon: plump strands, bright simple shading, big eyes with clean white highlights. A model being dragged is drawn at half size. The backdrop is the CSS variable `--set`.
- Stuffing pressure (`PRESS`) follows the pattern's own words: firm, plain or light, and it can fade along a piece. Stitches stiffen as they stretch (`HA`, `HB`), and slip-stitch rounds barely stretch. These values were tuned by eye against photos of finished toys, not measured on real fabric.
- Filling isn't treated as air. `fill` makes it push back hardest where the fabric presses in, which rounds the crown of a head. `tall` makes a stitch that is squeezed narrow stand taller. `FILL` and `GIVE` set how strong each effect is.
- Lightly stuffed leg tops fold under a sitting body, feet rest against the tummy and flatten on the ground, and ears curl where they are sewn on.
- Pieces the pattern leaves unstuffed and presses flat (ears, fins, collars) are folded into two layers by `fold`, get a rounded tip, and are slid along their own length by `sew` until the open edge meets the surface behind. A ruffle at the neck drapes over the shoulders and arms.
- The elephants and manta ray don't use this solver. They were sculpted first, then checked against the same physics:
  - Manta ray: flat panels sewn at the edge can't keep a sculpted thickness. `tools/manta_sim.js` stuffs the real net of stitches, and `p_manta.js` uses the result (`PUFF`): about 10 cm thick in the middle, thin at the wing tips, edges pulled in.
  - Standing elephant: the trunk couldn't bend with equal stitches all round. `SHORT` in `p_standing.js` lists its lines with short rows added: 3 pairs on the underside for the curl and 4 pairs on the top half where it drops from the face. By the model that's about 100° and 80°; the sculpture has 115° and 83°. `layHead` places them by sharing out each side's own length. The `trunk` option switches to the older version, with taller stitches and pull-threads. `HL` converts the old round numbers used in notes and steps.
  - Floppy elephant: it moved by about 5% of its length, so the counts didn't change. The ears now hang from the seam.
- Pieces with short rows, or with one side worked in taller stitches, go to `Fabric.relax` instead (`bends` and `surface` in `former.js`). Everything else still uses `Former.solve`. The maths, the numbers and the known limits are in [MODEL.md](MODEL.md).
- `Former.assemble` places pieces by role, which comes from the heading (`ROLES` in `pattern.js`). `adj` holds the user's changes per piece: `role, up, apart, tilt`.
- To see how a file is read: `node tests/check_import.js some-pattern.txt`. To support a new way of writing patterns, add a file to `tests/patterns` with its expected counts.
- Only commit patterns you wrote or may redistribute.

## Patterns from 3D files

The view is `#model`. The steps, each in its own file:

1. `mesh.js` reads the file into triangles: `Mesh.read(name, buffer)` gives `{objs: [{name, col, tri}], up}`. STEP and IGES go through occt-import-js. The page looks for `occt/occt-import-js.js` and `.wasm` beside itself first, then uses jsDelivr.
2. `solid.js` fills the triangles in as a grid of small cubes with a distance field. It copes with overlapping parts and small holes.
3. `unravel.js` does the work. `Unravel.plan(objs, {up, turn, cm, sw, fine, title})` splits the shape at limbs and necks, finds each piece's centre line, measures around it, chooses stitch counts, pairs left with right, names the pieces and writes the text. `boxOf` and `panels` handle boxes. `curve` adds short rows, using `Fabric.shortRowsFor`.
4. `writer.js` turns counts into written rounds. The calculators use it too, so better wording there helps both.
5. The text goes through `Importer.make({text, place})`, the same as a pasted pattern. `place` holds where each piece goes. `Places.match` in `former.js` ties it to the pieces by name, so the text can still be edited.

`convert.js` runs steps 2 to 5 in a worker built from the page's own `<script data-core>` blocks. Code in those blocks must not touch the DOM when it loads. If the worker can't start, it runs on the page instead.

`Unravel.compare` gives the usual gap in mm between the finished stitches and the file, and the share of the shape that's covered. Use it to judge any change to the splitting or the stitch counts. Test on several shapes, because a fix for one often breaks another.

## Yarn estimates

A single crochet is taken as 6.5 times its own width in yarn. Published measurements range from about 6 to 7. Other stitches are multiples of that: slip stitch and chain 0.57, hdc 1.48, dc 2.02, following a test of three yarns by Megan Booth (tomrocksmaths.com). Decreases (1.45), bobbles, puffs, loops and trebles are unmeasured estimates. Each piece adds half a metre for ends, and the shopping list adds 15%. If someone measures 20 of their own stitches, everything scales to that.

## Adding a lesson

A lesson is a string of moves: `W` yarn over before inserting, `I` insert (`I9` inserts at the lesson's own spot, `h9`), `Y` yarn over and catch, `U` pull up a loop, `Tn` pull through n loops, `V` pull the new loop through the one behind it (slip stitch), `N` next stitch (`N2` moves two along), `O` take the hook out of the loop, `J` draw the freed loop through and gather the bundle (popcorn), `E` lift the hook clear to show the result, `X` turn the work, `L` back into the same stitch, `C` change colour, `D` long loop at the back, `R` lay a loop with the ball end over the tail, `B` take the ball end behind it, `K` lay the tail along the ring, `P` tighten the knot, `Pn` pull the ring closed to radius n, `Q` pull the ball end. Captions come from the moves; override them with `say`. `base` is `row`, `ring` or `none`. `mode` sets where the hook goes: `two`, `front2`, `front`, `back`, `post`, `bpost` or `layers`.

## How the stitch animation works

- The yarn is one continuous list of control points in 3D (x right, y up, z towards the viewer, 1 unit = 1 stitch width). A uniform B-spline smooths it, so there are no corners.
- `compile` runs the moves and stores a snapshot before and after each one. Every loop, wrap and finished stitch is an element with exactly 11 control points, so any shape can turn smoothly into any other. `moment(lesson, move, t)` returns the points for one instant.
- `draw` projects the strand from slightly above, cuts it into short lengths, sorts yarn and hook lengths by z, and paints them as flat vector shapes. Each length has its own dark outline, so the strand on top is clear at every crossing. Strands get darker as they go behind the work.
- Colours carry meaning: orange is the strand being moved, blue is on the hook, pale blue is finished, pink is the row below. In the colour-change lesson the two yarn colours are used instead.
- `linkP`, `postP` and `bandP` are the finished shapes: the V on top, the post, and a yarn over that has come off the hook. Each has a head that lies around the strand that locks it.
- `bridge` and `exit` route yarn over the top edge of the work, or outside a loop it has already gone down through.
- `ringP` draws the slip knot and magic circle: the ball end crosses over the tail, goes behind the loop, and is drawn through. For the circle, the tail is then laid along the ring so stitches go around both.
- `tests/check_mechanics.js` checks the physics. At every pull-through, both legs of the new loop must pass through each loop that came off the hook. It also reports any strand that passes through yarn, hook or fabric while moving. 80 moves are still flagged, mostly brief brushes in the post stitches, puff, popcorn, bobble, cluster and shell, where many strands are packed together. One loop is a known miss: in the picot's first chain, only one leg counts as passing through.

- While the hook is in the work, `moment` squashes the current row, the way fabric tips towards the hook. Without that, the loops on the hook have to stretch far too long.

## Checking the animations by eye

`rep: [start, length, times, missing]` in a lesson folds repeated moves in the step list. `missing` is how many moves the last pass leaves out.

The mechanical check can't tell whether a lesson teaches the right thing. The lessons were also reviewed as numbered frames by fresh reviewers (AI agents) who weren't told what each one was, and compared with published step-by-step photos. That found faults the code check missed, such as a post stitch that split the post. Do the same after any change to the engine.

## Shapes

Circle, ruffle, ball, cone and tube are ordinary pattern text run through the importer. Oval, triangle, half circle, granny square and the two bent tubes place their own stitches (`solid`), because the solver can't work out rows that stop part way.

## State and saving

`localStorage.crochetStudio` holds everything (pasted patterns as text in `pats`, learned lessons, options, colours, current line per piece). When the page runs as a Claude artifact, `app.js` also saves to that user's private record through `window.claude`. Outside Claude that code does nothing.

## Known limits

- No pattern has been test-crocheted. Counts are checked in code, and yarn amounts are estimates.
- The stitch animations are simplified. Loops on the hook are spaced out and stretched a little so they can be told apart.
- Saving across devices inside Claude hasn't been tested with a second device.
- The source is compact, with short names and long lines. Reformatting it would be a sensible first job if several people will work on it.
- The importer reads text only. Lace, garments and charts are out of scope, and placement is a guess when the pattern doesn't say where a piece goes.
- Without WebGL the 3D models don't show. Lessons and written instructions still work.
- 3D files: a handle that joins at both ends is only sewn at one end, L-shaped CAD parts turn into rounded lumps, and feet that touch can merge into one piece. Open shells with a big gap may lose half the shape.

## Ideas not started

- More projects and a print view.
