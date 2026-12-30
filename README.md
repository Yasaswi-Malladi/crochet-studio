# Crochet Studio

A crochet tutorial app that runs in the browser. Watch an animated hook and yarn make each stitch, then build a whole toy line by line beside a 3D model that grows as you go. You can also paste in a written pattern and get a 3D model of it, or open a 3D model and get a written pattern.

![A panda, a manta ray pillow, a floppy elephant and a standing elephant, each shown as a 3D model made of individual stitches](docs/hero.png)

Every model is made of its pattern's real stitches: one piece of 3D yarn for each stitch you would crochet.

## Build it line by line

The instructions sit on one side and your work in progress on the other. Step by round or by single stitch, and the line you're on shows in coral.

![The floppy elephant growing round by round beside its written instructions](docs/build.gif)

Not sure how a stitch works? Tap its symbol and the model switches to an animation of that stitch.

## Learn the stitches

There are 30 animated lessons, from the slip knot and magic circle to post stitches, popcorns, picots, mesh, granny clusters and colour changes. The yarn is drawn as one continuous strand, so you can see what passes over and under at every crossing.

| Double crochet | The lesson page |
| :---: | :---: |
| <img src="docs/stitch.gif" width="380" alt="Animation of a hook working a double crochet"> | <img src="docs/learn.png" width="460" alt="The double crochet lesson, with a diagram for every step"> |

Each lesson has a diagram for every step, a count of the loops on the hook, speed control and a scrubber.

## See how shapes are made

Every curve in crochet comes from how many stitches you add or skip, and where. The Shapes section builds eleven examples row by row: circle, oval, triangle, half circle, ruffle, granny square, ball, cone, tube, and a tube bent two ways, with short rows or with taller stitches on one side.

Under the examples, three calculators work backwards from what you want: how many stitches to add for a flat circle or a cone, how many short rows bend a tube by a given angle, and the rounds for a ball of a given size. Each one writes the pattern and draws it.

![Calculators for circles, bends and balls](docs/calc.png)

![Eleven shapes: six flat and five 3D](docs/shapes.png)

## Turn a written pattern into a model

Paste a pattern, abbreviations and all. The app reads every round, checks that the stitch counts add up, works out the shape and puts the pieces together.

![Pasting a bunny pattern and getting a 3D bunny in a pink ruffled collar](docs/paste.png)

If a line doesn't add up or isn't clear, the app says so and tells you what it assumed. Here's an example with a deliberate mistake in it:

<img src="docs/flag.png" width="575" alt="The report says that round 28 makes 25 stitches, but the line says 24">

This is the test I cared about most: a panda I'm working on, built from nothing but the pasted text of its pattern.

<img src="docs/panda.gif" width="360" alt="The panda being built round by round, from the feet up">

It reads US and UK terms, X/V/A shorthand, and the pattern's own abbreviation list. It's made for amigurumi and simple flat pieces, so lace, garments and picture-only charts won't work. Patterns don't always say where a piece goes, so there are controls to move pieces.

*Panda design: [amigurumi.badoomobile.net](https://amigurumi.badoomobile.net/amigurumi-panda-free-crochet-pattern/). That pattern can't be redistributed, so it isn't in this repo.*

## Turn a 3D model into a pattern

Open a model from Blender or CAD. The app splits it into pieces you can crochet, works out the rounds, and writes the pattern with sewing instructions.

![A simple duckling model beside its crochet version, made of seven pieces](docs/shape.png)

It reads STL, STEP, OBJ, PLY, GLB, glTF and IGES. Set the size, hook and level of detail, and compare the two side by side before you save. The result is an ordinary project, so recolouring, the yarn list and line-by-line building all work on it.

- **Round shapes** are worked in the round, with the stitch counts corrected for how stuffing pushes the fabric out.
- **Bent arms and legs** get short rows.
- **Thin parts** such as ears are pressed flat.
- **Boxes** become flat panels sewn edge to edge.
- **Separate objects** keep their names and colours, and small balls become safety eyes.

It works best on chunky shapes. Fingers, handles that join at both ends, open shells and fine surface detail get simplified or lost, and the app tells you how closely the result follows your file. Blender's own `.blend` files can't be opened, so export as GLB or STL.

## Make it your own

The app comes with four projects: a scalloped coaster, a floppy elephant, a standing elephant and a manta ray pillow. Each one has its own colours, edgings and details, and the manta ray comes in two sizes. The instructions change to match.

![Four variations: a plum manta ray with a ruffled edge, a lavender elephant with frilly ears, a blue elephant with a ruffle collar, and a ruffled coaster](docs/options.png)

## Know how much yarn to buy

Every project, including the ones you paste in, counts its own stitches and works out the metres and balls for each colour. Change the size, edging or colours and the list updates.

![The manta ray pillow with its yarn list: 250 m of blue, 230 m of white, 4 balls in all](docs/yarn.png)

Type in the metres on your yarn's label to get the right number of balls. For a closer figure, crochet 20 stitches, undo them, and enter how much yarn they took.

## On your phone

It works on phones and desktops, with dark mode, a left-handed view, and US or UK stitch names. Your progress is saved in the browser.

![Phone screens: a lesson, choosing colours, building the manta ray, and the coaster in dark mode](docs/phone.png)

## How it works

![An elephant as a smooth sculpture, then sliced into rounds, then rebuilt in stitches](docs/design.png)

- **The elephants started as smooth 3D shapes.** The scripts in `tools/sculpt` blend simple solids with signed distance functions, slice the result one crochet round apart, and pick the nearest stitch counts that can really be worked.
- **Patterns are data.** Each project lists the stitch count of every line. The instructions, stitch symbols and 3D model all come from those lists, so they can't drift apart.
- **Pasted patterns are read, then relaxed into shape.** `src/pattern.js` turns the text into single stitches. `src/former.js` ties each stitch to its neighbours and to the stitches it was worked into, lets springs and stuffing pressure settle the shape (firmer where the pattern says to stuff firmly), then places the pieces by name.
- **Bends come from a fabric model.** `src/graph.js` follows short rows and turns stitch by stitch, and `src/fabric.js` settles the result into shape. The bend angles were checked with a second solver written from scratch. [docs/MODEL.md](docs/MODEL.md) has the formulas, the comparisons and the limits.
- **3D files take the same road backwards.** `src/unravel.js` finds the centre line of each limb, cuts the shape where it narrows, measures around it, and turns those measurements into stitch counts. The pattern it writes goes through the same reader as a pasted one, so there's only one set of rules for how crochet behaves.
- **The 3D models** place every stitch as an instanced mesh with three.js. Ruffle height is solved from the number of stitches in the edge.
- **Lessons are lists of moves.** Double crochet is `W I Y U Y T2 Y T2 N`: yarn over, insert, yarn over, pull up, and so on. `src/stitchanim.js` turns those moves into one continuous strand, smooths it with a B-spline and draws it in short lengths sorted by depth, so a new stitch needs no artwork.

There's more detail in [docs/HANDOVER.md](docs/HANDOVER.md).

## Run it

Open `index.html`. There is nothing to install, but it loads three.js and two fonts from the web. STEP and IGES files also load [occt-import-js](https://github.com/kovacsv/occt-import-js) (LGPL-2.1) the first time you open one.

After changing anything in `src/`, rebuild the page:

```
python3 build.py
```

To host it on GitHub Pages, go to **Settings > Pages** and deploy from the `main` branch, root folder.

## Tests

```
node tests/check_patterns.js        # every written line of every variation
node tests/check_yarn.js            # yarn estimates for every option
node tests/check_model.js           # short rows, bends and flat circles against the formulas
node tests/check_import.js          # ten ways of writing a pattern, a round trip of the app's own instructions, and junk input
node tests/check_shape.js           # 3D files: a duckling, a bear, a bent tube, a box, and broken files
node tests/check_mechanics.js       # every loop is really pulled through, and strands don't cut through each other
python3 tests/click_through.py      # every project and lesson in a real browser
```

## Good to know

- Stitch counts are calculated and checked in code. The app's own patterns haven't been test-crocheted yet, and the yarn amounts are estimates. How tightly you crochet can change them by 15% or more.
- 3D files and pasted patterns stay in your browser. Check the terms of a pattern or model before you share it.

The idea, design direction and feedback are mine. The code was written with Claude, Anthropic's AI assistant.
