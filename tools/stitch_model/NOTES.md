# Stitch model

## The machine
Each yarn over makes one loop from the ball side, so loops are numbered along the yarn. `pull k` passes the newest loop through the k nearest the tip and locks them. `up` passes it through the fabric. A stitch ends when a pull leaves one loop. From those locks come:
- loop counts at every move. A wrap counts at once; a strand about to be pulled through does not; front loops scooped up with no yarn over do (PlanetJune's way of counting);
- the V: the oldest loop taken by the last pull. So the loop now on the hook becomes the V of the *next* stitch;
- the third loop: a wrap locked by the last pull (hdc and puff only);
- unravelling: a loop comes out only if no later loop passes through it.

## Yarn and size
D = hook, d = squeezed yarn, both in mm. `tight` = 1 unless given.

    loop   l = pi (D + d)          once round the shaft
    width  w = pi D / 2            that loop's hole pressed flat
    yarn     = w x (chains laid flat) + l x (yarn overs)
    height   = 0.955 w x (loops in one leg) / 2      no post (sl, ch): d
    link   c = (w + l - 2 pi d) / 3                  free chain: 3 strands, 2 half turns
    turning chain = height / c, rounded

Yarn overs: ch 1, sl 1, sc 2, hdc 3, dc 4, tr 6, dtr 8. So a flat round gains 3 stitches per yarn over: 6, 9, 12, 18, 24.

**Fitted:** d = 1.68 mm (from Booth's sc, 42 mm) and 0.955 (from 6 sc per round). **Chosen by reasoning, but after I had seen the data:** height = loops / 2, and the two half turns in a chain link. One half turn gives chains 1, 1, 2, 3, which is wrong, so the turning-chain result leans on that choice.

**Tried and dropped:** an extra strand climbing behind tall posts. It fits Booth's dc exactly (84.9 mm) but overshoots the other sources (tr 3.05 sc).

**Why sc uses most yarn per area:** yarn/area is proportional to l + w/(yarn overs). The sideways run w is paid once per stitch however tall it is, so short stitches pay it most often.

## Results
| | Predicted | Known | Error |
|---|---|---|---|
| ch, sl (mm) | 24.1 | 24 | +0.6 % |
| hdc | 59.9 | 62 | -3.5 % |
| dc | 77.7 | 85 | -8.6 % |
| hdc/sc, 4 data sets | 1.43 | 1.41 (1.29 to 1.48) | +1.1 % |
| dc/sc, 4 data sets | 1.85 | 1.92 (1.80 to 2.02) | -3.6 % |
| height/width sc, hdc, dc, tr | .955 1.43 1.91 2.86 | .90 1.39 1.95 3.0 | +6 +3 -2 -5 % |
| turning chains sc to dtr | 1.33 1.99 2.66 3.98 5.31 | 1 2 3 4 5 | all round right |
| tr swatch, scaled from the sc swatch | 410 in | 395 in | +4 % |
| sc/dc yarn per area | 1.08 | 1.26 | -15 % |
| sc width, 3 swatches | 9.4 8.6 8.6 mm | 7.9 7.8 8.5 | +19 +10 +2 % |

## Where it is weak
- dc/sc yarn (1.85) is low against Booth (2.02) and Interweave (2.00) but level with FayDH (1.86, 1.80). The size of the sc-to-dc gap per area is too small; only the ranking is safe.
- Absolute width runs 2 to 19 % too big. Use the ratios, or measure a swatch.
- Tall stitches come out a little wider in one swatch (hdc 1.08, dc 1.12 of an sc, Interweave). The table keeps w = 1; its h is really height / own width. Counted in sc rows, dc measures 2.2 to 2.5 rows, not 2.0.
- Guesses, no data: post stitch height and extra yarn, picot height, length of the loop-stitch loop (4 w), puff and popcorn yarn, all bobble-type heights once squeezed in a row of sc, blo and flo same height as sc.
- The treble yarn check is one person's swatch. dtr yarn is unchecked.
- No friction, stretch, twist or yarn splitting. Unravelling says what is free to come out, not how easily.
- The machine treats a loop round a post or chain space as not locking it. Left-handed work is a mirror image and not modelled.
- Test limits (5 to 20 %) were set by me with the scatter between sources in mind. They are not statistical bounds.

## Sources
Measured: M. Booth, tomrocksmaths.com (yarn per stitch; stitches measured by hand). Interweave, interweave.com/article/knitting/yarn-usage-knitting-vs-crochet-experiment (20 x 20 swatches, size and weight). FayDH, faydhdesigns.com/predicting-how-variegated-yarn-will-work-up (yarn per stitch, 2 hooks). Crafty With Ashy, craftywithashy.com/what-crochet-stitch-uses-the-least-yarn-to-complete-a-project (4 in swatches with treble). Crochetville topic 87764 (4 in swatches).
Method: planetjune.com/invdec; dummies.com (popcorn, reverse sc, loop stitch); crochetspot.com/?p=9984 and amigurumi.com/stitches/loop-stitch (loop stitch, both strands); ummibycrochets.blogspot.com turning chain chart (0, 1, 1-2, 3, 4, 5).
The flat-circle rule (6 single crochet a round) and the slip stitch height are taken as given.

## Use
`run(program)` returns `{ok, error, counts, trace, stitches, links, machine}`; `steps(type)`, `yarn(type,{d,D})`, `size(type,{d,D})`, `turningChain(type)`, `STITCH`. `takes` / `makes` in STITCH = stitches used up / tops made. For composite types (shell, V-stitch) w is the sum of the tops. The program language is explained at the top of `stitches.js`. `app_counts.json` is test data copied from the app's `stitchanim.js`; the module does not need it.
