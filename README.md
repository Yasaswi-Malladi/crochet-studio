# Crochet Studio

A crochet tutorial app that runs in the browser. Learn a stitch by watching an animated hook and yarn, then build a whole project line by line beside a 3D model that grows as you go. Paste in a written pattern and it becomes a 3D model too.

![Building the floppy elephant line by line](docs/build.png)

| Learn a stitch | Pick a project |
| --- | --- |
| ![Double crochet lesson](docs/learn.png) | ![The four projects](docs/projects.png) |

![A model built from a pasted pattern](docs/paste.png)

## What it does

- **20 animated stitch lessons**, from the slip knot and magic circle to bobbles, ruffles and colour changes, with a still diagram for every step, a count of the loops on the hook, speed control and a scrubber.
- **Four projects:** a scalloped coaster, a floppy elephant, a standing elephant and a manta ray pillow. Each has its own colours, edgings and details to choose from.
- **Paste a pattern:** paste a written pattern, abbreviations and all. The app reads every round, checks the stitch counts, flags lines it isn't sure about and builds the 3D model. The result works like any other project.
- **Build it mode:** written instructions beside a 3D model, stepping by line or by single stitch. Tap any stitch symbol to see how it's made.
- US and UK stitch names, a left-handed view, dark mode, and phone and desktop layouts.
- Progress is saved in the browser.

## Run it

Open `index.html`. There is nothing to install, but it loads three.js and two fonts from the web.

After changing anything in `src/`, rebuild the page:

```
python3 build.py
```

To host it on GitHub Pages, go to **Settings > Pages** and deploy from the `main` branch, root folder.

## How it works

- **Patterns are data.** Each project lists the stitch count of every line. The instructions, stitch symbols and 3D model all come from those lists, so they can't drift apart.
- **The elephants started as smooth 3D shapes.** The scripts in `tools/sculpt` blend simple solids with signed distance functions, slice the result one crochet round apart, and pick the nearest stitch counts that can really be worked.
- **The 3D models** place every stitch as an instanced mesh with three.js. Ruffle height is solved from the number of stitches in the edge.
- **Pasted patterns are read, then relaxed into shape.** `src/pattern.js` turns the text into single stitches. It knows US, UK and X/V/A notation, and reads the pattern's own abbreviation list. `src/former.js` ties each stitch to its neighbours and to the stitches it was worked into, lets springs and stuffing pressure settle the shape, then places the pieces by name.
- **Lessons are lists of moves.** Double crochet is `W I Y U Y T2 Y T2 N`: yarn over, insert, yarn over, pull up, and so on. `src/stitchanim.js` turns those moves into one continuous strand of yarn, smooths it with a B-spline and draws it in short lengths sorted by depth. Every crossing shows which strand is really on top, and a new stitch needs no artwork.

## Tests

```
node tests/check_patterns.js        # every written line of every variation
node tests/check_import.js         # nine ways of writing a pattern, a round trip of the app's own instructions, and junk input
node tests/check_mechanics.js       # every loop is really pulled through, and strands don't cut through each other
python3 tests/click_through.py      # every project and lesson in a real browser
```

## Good to know

The importer is made for amigurumi and simple flat pieces. It won't make sense of lace, garments or picture-only charts, and patterns often don't say where a piece goes, so there are controls to move pieces. Pasted patterns stay in your browser. Check a pattern's terms before you share it.

Stitch counts are calculated and checked in code. Nobody has crocheted these patterns yet, and the yarn amounts are estimates.

The idea, design direction and feedback are mine. The code was written with Claude, Anthropic's AI assistant.
