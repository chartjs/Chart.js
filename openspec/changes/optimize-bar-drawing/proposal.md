## Why

Drawing bars is slower than it needs to be:
- Every bar wraps its drawing in `save()` and `restore()`, also when it has no border and sets no clip.
- Every draw allocates the bar's geometry anew. That is 600 to 1000 bytes per bar per frame, about one minor garbage collection per frame at 5000 bars.

A bar with a border also sets a clip of its own, which doubles the time of a whole frame in Chromium and Firefox. This design looked for a way to draw it without the clip and found none that is as good in every browser, so the clip stays (design.md, D1).

## What Changes

- **Plain bars.** A bar without a border or radius is drawn as one `fillRect`, without `save()` and `restore()`, and without allocating.
  - With 5000 bars a frame takes 3.7 ms instead of 8.1 ms in Chromium, and 4 ms instead of 9 ms in Firefox.
  - The image is unchanged.
- **Bordered bars.** They are drawn as today, with the clip. Only their geometry is no longer allocated on every draw. The image is unchanged.
- **Context state.**
  - A bar without a border no longer saves and restores the canvas context. A bar with a border still does, for its clip. The bar controller saves it once before drawing its bars and restores it once after, so a chart's context is left as it was, with or without the dataset clip.
  - Code that calls a bar's `draw(ctx)` directly, or a `BarElement` subclass that draws after `super.draw(ctx)`, finds `fillStyle` set to the bar's fill colour when the bar has no border.
  - A plain bar no longer leaves its rectangle as the current path.
- **Compatibility.** No option or type changes. The context state above is the only behaviour users can notice; it is named in its piece's release line.

## Capabilities

### New Capabilities

- `bar-drawing`: which areas a bar's border and background cover, and what the canvas context holds after bars are drawn.

### Modified Capabilities

None.

## Impact

- Code: `src/elements/element.bar.ts`, and `draw` in the bar controller (`src/controllers/controller.bar.ts` after rework-bar-chart P4).
- Tests: `test/specs/element.bar.unit.spec.js` and `test/specs/controller.bar.spec.js`. No fixture changes.
- Docs: a short bar section in `docs/general/performance.md`.
- No public API change; `etc/chart.js.api.md` is unchanged.
