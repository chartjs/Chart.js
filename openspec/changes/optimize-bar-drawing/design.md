## Context

All references are to `upstream/master` after #12572, which converted the bar element to `src/elements/element.bar.ts`. The bar controller is still `src/controllers/controller.bar.js`; rework-bar-chart P4 renames it to `.ts`.

**How a bar is drawn today.**

1. `BarElement.draw(ctx)` calls `boundingRects(this)`.
   - It builds the outer and inner rectangles through `getBarBounds`, `parseBorderWidth` (`toTRBL`) and `parseBorderRadius` (`toTRBLCorners`).
   - Each of these returns a new object.
2. `draw` calls `save()`.
3. For a bar with a border:
   - add the outer rectangle, grown by `inflateAmount` on its bordered sides;
   - call `clip()`;
   - add the inner rectangle, shrunk on the bordered sides;
   - fill the two with `'evenodd'` in the border colour.
4. For every bar: fill the inner rectangle, grown on all four sides, in the background colour.
5. `draw` calls `restore()`.

On a side with no border, the clip is what cuts the background's growth back. It also hides part of a line in the border colour that browsers draw there (D1).

**Readers.**

- **Callers of `draw`:**
  - `BarController.draw` (`src/controllers/controller.bar.js:676-688`) is the only caller of a bar's `draw` in `src`.
  - Nothing in `src` or `test` extends `BarElement`. It is a public export, so subclasses outside the repository may exist.
- **Hit testing:**
  - `inRange`, `inXRange` and `inYRange` use `getBarBounds(bar, useFinalPosition)`.
  - rework-bar-chart P16, not yet started, adds `_getAreaCenter` beside them and changes `tooltipPosition`.
- **Context state:**
  - `_drawDataset` (`src/core/core.controller.js:856-877`) wraps `controller.draw()` in `clipArea` (save + clip) and `unclipArea` (restore), but only when the dataset clip is on.
  - `PointElement.draw` sets `strokeStyle`, `lineWidth` and `fillStyle` without saving them. With `clip: false`, those styles already reach `afterDatasetDraw` and the next dataset.
  - In the sibling chart and plugin repositories, every fill or stroke that was read starts with `beginPath()` and sets its own styles. None reads a style or path left by a bar.
- **`addRoundedRectPath`** (`src/helpers/helpers.canvas.ts:500`) is shared with the legend, the tooltip and the radial scale. It is not changed.
- **Tests:**
  - `test/specs/element.bar.unit.spec.js` has no draw test.
  - `controller.bar.spec.js:1679-1703` counts `clip` calls for bars without a border.

**Measured.** Setup: 5000 bars on a 1600×800 canvas at `devicePixelRatio` 1. Each figure is the median frame of the bar controllers' `draw()`, with one browser process per variant. The scripts are in `bench/`.

| Bars | Engine | master | no clip, no save | `fillRect` |
|---|---|---|---|---|
| plain | Chromium headless | 8.1 ms | 5.9 ms | 3.7 ms |
| plain | Firefox | 9.0 ms | 7.0 ms | 4.0 ms |
| border 2 | Chromium headless | 59.2 ms | 29.8 ms | |
| border 2 | Firefox | 65 ms | 33 ms | |
| border 2, radius 6 | Chromium headless | 77.7 ms | 31.6 ms | |
| border 2, radius 6 | Firefox | 101 ms | 38 ms | |

- **Engines:** headed Chromium with GPU rasterisation gives the same ratios.
- **The clip is the cost of bordered bars.** For bordered bars, removing only the save left 56.5 ms; removing only the clip left 30.7 ms.
- **Plain bars after `fillRect`:**

  | Plain-bar variant | Time |
  |---|---|
  | `fillRect`, geometry in locals, no save | 3.7 ms |
  | `fillRect`, with save/restore kept | 5.1 ms |
  | `fillRect`, today's allocating geometry | 4.9 ms |

- **Bordered bars:** the allocating geometry is noise (30.1 against 29.4 ms).
- **Garbage:**
  - Master allocates about 630 B per bar per draw for a plain bar, and about 1010 B for a bordered, rounded one.
  - Over 300 frames of 5000 bordered bars, master runs 348 scavenges and 10 mark-compacts; geometry kept in locals runs none.

**Pixels.** `fillRect` for plain bars changes no Chromium fixture. What bordered bars look like without the clip is in D1.

## Goals / Non-Goals

**Goals**

- Plain bars as one `fillRect`.
- No save/restore for a bar without a border; one per bar dataset, in the controller.
- No allocation in `draw` for numeric borders and radii.

**Non-Goals**

- **Bordered bars without a clip.** No way to draw them was found that is as good in every browser (D1).
- **Batching bars into one path.** One path per dataset took 245 ms against 8.1 ms.
- **Caching `fillStyle`.** Skipping a write of an unchanged colour gained nothing (3.6 against 3.7 ms).
- **Hit testing without allocation.** `getBarBounds` keeps returning a new object (D4).
- **Changing context state for other chart types** (review, D3). Only the bar controller changes.
- **#12094, #9906, #10477.** These are gaps and seams between border and fill, or between bars without borders, and a Safari-only line. No piece changes how bordered bars look, and none closes these.
- **Stroked or dashed borders, and a radius for the whole stack.** These stay non-goals, as rework-bar-chart says.

## Decisions

### D1. Bordered bars keep the clip

The first version of this design drew the ring with `'evenodd'` and no clip, as piece P4. That piece is dropped. That is the maintainer's choice (2027-01-01): a replacement must work with semi-transparent colours and without aligning bars to pixels, and if none is better than today's drawing, today's drawing stays.

**Why the clip is there.** It came with per-side border widths in #6077. On a side without a border the ring's outer and inner edges coincide, and browsers draw a faint line in the border colour there. The clip was kept to hide it.

**What is wrong today.** Both faults come from pixels that an edge divides. `devicePixelRatio` changes which bars have such edges and how wide the fault is, but not that it happens: it was there at 1, 1.25, 1.5, 2 and 3.
- **The line on a side without a border.** The clip hides only part of it in Safari, and none of it in Chromium.
- **A gap between the border and the background.** Each covers its share of the pixel, and drawing one over the other leaves up to a quarter of what is behind showing through. It is easiest to see when both have the same colour.

**What was tried.** Measured on master 1061a0e35, in Safari 26.6.2, Chromium with GPU rasterisation, and Firefox, on macOS. Times are for repeated draws (40 or 50) of a whole chart with 100 bordered bars, against master; each range covers square and rounded bars.

| Way of drawing | Line | Gap | Time against master |
|---|---|---|---|
| No clip (the dropped P4) | as today in Chromium, worse in Safari | as today | 0.7 to 0.8 in Chromium, 0.5 to 0.6 in Firefox, 0.9 to 1.0 in Safari |
| No clip, and the border as a path that has no edge on a side without a border | gone in all three | as today | about the same as no clip |
| The same, with the background first and reaching one device pixel under the border | not counted separately | gone, but a darker line with a semi-transparent border | not measured |
| A canvas with twice the pixels in each direction, scaled down | about half as strong | about half as strong | 1.4 to 2.1 |
| Adding the shares up: `destination-out`, then the border and the background with `lighter` | square bars: gone in Safari, nearly gone in Firefox, errors remain in Chromium | the same | 1.9 to 2.8 in Chromium, 2.3 to 3.6 in Firefox, 1.2 to 1.4 in Safari |
| No clip, with the bar's edges and border widths rounded to device pixels | gone on straight sides | gone on straight sides, also with semi-transparent colours | 0.7 in Chromium, 0.3 to 0.4 in Firefox, 0.1 to 0.4 in Safari |

- **Counts for the line**, over 11,200 sides without a border per browser (eight border settings, square and rounded, the five ratios): master 4903 in Safari, 4310 in Chromium, 0 in Firefox; without the clip 6350, 4310 and 0; with the border path 0 in all three.
- **Chromium draws rounded bars without either fault** in these tests, also on master. Its errors are on square bars.
- **Scaling down** was computed by averaging pixels, not measured on a screen.
- **Rounding to device pixels** is the only way that is both cleaner and faster, but it moves every bar by up to half a device pixel and changes 26 fixtures. Rounded corners keep a fault in Safari and Firefox. Aligning is an option of the scale (`alignToPixels`, off by default), and drawing must not depend on it. Today that option aligns a bar's base and end, not its sides or its border widths.

**If this is taken up again**, a way of drawing has to pass on all three engines, including real Safari, with opaque and semi-transparent colours and at whole and fractional ratios. Chromium must be measured with the GPU and a canvas larger than 256 by 256 pixels; headless Chromium and small canvases do not show the line.

### D2. Plain bars use `fillRect`

A bar without a border and without a radius is one `fillRect` of the inner rectangle grown on all sides. No path is built. This changed none of the 670 fixtures in Chromium.

### D3. The bar controller saves and restores the context once per dataset

The `save()` and `restore()` of a bar without a border go: they add 1.4 ms to a 3.7 ms plain frame. A bar with a border keeps its own, because its clip needs them (D1). `BarController.draw` calls `save()` before its loop over the bars and `restore()` after it. That is the user's choice (2026-11-28, Q1).

- **Inside a chart.** Nothing a bar sets leaks out of the dataset draw, with or without the dataset clip. That holds as long as the controller wraps the bars' draws.
- **Outside a chart.** Code that calls a bar's `draw(ctx)` directly, or a subclass that draws after `super.draw(ctx)`, finds `fillStyle` set to the bar's fill colour when the bar has no border.
- **The current path.** A plain bar builds no path, so after P3 the current path is whatever was current before the bar; today it is the last bar's rectangle. The path is not part of the saved state, so the controller's restore does not change this.

The controller file is held by open pull requests (#12334, #12566, #12335) and is renamed by rework-bar-chart P4, which waits for them. The controller change is therefore its own small piece (P2), placed after rework-bar-chart P4.

Alternatives:
- **Nothing beyond the dataset clip, as points do.** This was the recommendation. With `clip: false`, `fillStyle` would leak to `afterDatasetDraw`.
- **`_drawDataset` saves and restores also with `clip: false`.** This changes what `afterDatasetDraw` and the next dataset see for every chart type with `clip: false`. Today they see the last point's styles; after it, the defaults (review).
- **Keep the per-bar save:** 27 % of a plain frame.

### D4. Geometry is not allocated in `draw`

`draw` keeps the outer, inner and temporary rectangles in locals or in module-level objects of the same shape.
- `draw` is synchronous, and scriptable options are resolved before it runs. So shared module objects are safe from re-entry.
- The "inflate into" step keeps today's `!==` side comparisons, so the coordinates are the same bit for bit.
- A numeric border or radius takes a fast path. An object still goes through `toTRBL` or `toTRBLCorners`, so the x/y shorthands and the "missing side is 0" rule hold.
- The props arrays become module constants.
- A private `writeBarBounds(bar, final, out)` does the orientation math. `getBarBounds(bar, final)` keeps its signature and returns `writeBarBounds(bar, final, {})`, so `inRange` and rework-bar-chart P16 build on today's contract.

The gain is 1.2 ms of a 4.9 ms plain frame, plus about one minor collection per frame at 5000 bars; for bordered bars it is the collections only (review).

Alternative: hit testing in scratch storage too. That changes what P16 builds on, for a path that runs once per pointer event, not once per frame.

### D5. Withdrawn

It gave one Firefox fixture its own tolerance, which only the dropped P4 needed.

### D6. The capability is specified

`bar-drawing` records the covered areas and the context state after a bar dataset is drawn.

The spec promises nothing about the line or the gap in D1, or about seams between stacked segments.

### D7. What the plan review changed

- The core `_drawDataset` change was dropped (D3). It would have changed context state for every chart type with `clip: false`. The user chose the bar controller instead.
- The spec's context-state requirement now covers bar datasets only. The spec no longer writes the leftover `fillStyle` of direct callers into a SHALL, and no longer promises the seam.
- D3 now says the current path changes for plain bars.
- The release lines name `BarElement` subclasses.
- Keeping the per-bar save, and keeping the allocating geometry, were both measured (D3, D4) before deciding.
- The controller's save/restore is its own piece (P2), so that the element pieces do not wait on the controller file longer than they must.
- The bench was cut to one runner and one collection counter.

## Risks / Trade-offs

- **Leftover context state.** Direct `draw(ctx)` callers and `BarElement` subclasses find `fillStyle` set by a bar without a border (P3), and a plain bar leaves the previous path current (P3). P3's release line says so. No reader in this repository or in the sibling repositories depends on either.
- **The controller file is contended.** P2 waits on rework-bar-chart P4. After that, rework-bar-chart P5 and later pieces keep editing `controller.bar.ts`; P2 is a few lines in `draw`, which none of them changes, so whichever lands second rebases.
- **rework-bar-chart P16** edits `element.bar.ts` in another region. Whichever lands second rebases. `getBarBounds` keeps its contract (D4), and `tooltipPosition` is not touched here.
- **Measurement coverage.** The numbers come from headless and headed Chromium and from Firefox on macOS. Safari was measured for D1 only. The builder repeats `bench/` before and after each piece on its own machine and puts the numbers in the pull request.

## Pieces

| Piece | Builds | Files | Fails without it | Size | Waits on | Advances | Completes |
|---|---|---|---|---|---|---|---|
| P1 | refactor: bar draw geometry without allocation; `writeBarBounds` shared with `getBarBounds` (D4) | `src/elements/element.bar.ts`, `test/specs/element.bar.unit.spec.js` | None, since this is a refactor. A new "draw calls" spec on the mock context asserts exact call names and arguments for six cases: plain, rounded, bordered with `borderSkipped: {bottom: true}`, bordered and rounded, partial `borderWidth: {top: 2}`, object radius. It gives the same result on master and after, and every fixture is unchanged. `bench/gc.cjs` gives 0 collections over 300 frames of 5000 bordered bars (master: about 340). | ~200 | | | |
| P2 | refactor: the bar controller saves and restores the context once around its bars (D3) | `src/controllers/controller.bar.ts`, `test/specs/controller.bar.spec.js` | A bar dataset with `clip: false` on a real canvas. The spec wraps `BarElement.prototype.draw` so that it sets `ctx.fillStyle = '#ff0000'` after the original draw, as a bar without its own save does. A plugin's `afterDatasetDraw` reads `chart.ctx.fillStyle`: `'#ff0000'` on master; expect `'#000000'`. No fixture changes. | ~40 | rework-bar-chart P4 | | |
| P3 | perf: bars without a border are one fill, without save/restore (D2, D3) | `element.bar.ts`, unit spec, `docs/general/performance.md` | Plain bar (x 10, y 0, base 20, width 10, `inflateAmount` 0.5): master records `save, beginPath, rect(4.5, -0.5, 11, 21), setFillStyle, fill, restore`; expect `setFillStyle, fillRect(4.5, -0.5, 11, 21)`. Rounded bar without a border: master's calls without `save` and `restore`. P2's spec still passes. No fixture changes. | ~40 | P1, P2 | | |

**Parallel.** P1 (element) and P2 (controller) can be built in parallel; P1 can start now, and P2 once rework-bar-chart P4 has merged. P3 waits on both.

**Release lines.** All are patch lines.
- **P1 and P2:** none; they are refactors.
- **P3:** bars without a border draw about twice as fast. Direct `draw(ctx)` callers and `BarElement` subclasses find `fillStyle` set to the fill colour of a bar without a border, and a plain bar no longer leaves its rectangle as the current path.

## Contracts

- **P1 → P3:**
  - the geometry storage and `writeBarBounds(bar, final, out)`;
  - `getBarBounds(bar, final)` returns a new `{left, top, right, bottom}`, as before;
  - the "draw calls" spec lists every case P3 changes.
- **P2 → P3:** `BarController.draw` saves the context before drawing its bars and restores it after, so a bar without a border need not.
- **rework-bar-chart P4 → P2:** `src/controllers/controller.bar.ts` exists.
- **This change → rework-bar-chart P16:** `getBarBounds` keeps its signature and result, and `tooltipPosition` is not changed.

## Open Questions

None. Q1 (where the context is restored) was answered: the bar controller (D3). Whether bordered bars can drop their clip was answered: no (D1).
