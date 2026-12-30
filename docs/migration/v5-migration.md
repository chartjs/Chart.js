# 5.x Migration Guide

Chart.js 5.0 introduces a number of breaking changes. We tried keeping the amount of breaking changes to a minimum. For some features and bug fixes it was necessary to break backwards compatibility, but we aimed to do so only when worth the benefit.

## End user migration

### Options

A number of changes were made to the configuration options passed to the `Chart` constructor. Those changes are documented below.

#### Grid line and border dashes

In 4.x, `scales[id].border.dash` and `scales[id].border.dashOffset` dashed the grid lines, and the border line of the axis could not be dashed. In 5.0 they dash the border line only, and the new `scales[id].grid.dash` and `scales[id].grid.dashOffset` dash the grid lines. This applies to the grid circles and polygons of the radial linear scale too.

A chart that set `border.dash` to dash its grid lines gets solid grid lines after the upgrade. If the axis draws its border line, that line is dashed instead. The radial linear scale has no border line, so `border.dash` does nothing there. Move the dash to `grid`, and keep it in `border` only if the border line should be dashed too:

```javascript
// 4.x: dashed grid lines, solid axis line
const options = {
  scales: {
    y: {
      border: {
        dash: [4, 4]
      }
    }
  }
};
```

```javascript
// 5.0: the same chart
const options = {
  scales: {
    y: {
      grid: {
        dash: [4, 4]
      }
    }
  }
};
```

A scriptable `border.dash` or `border.dashOffset` now gets the [scale context](../general/options.md#scale), which has no `tick` and no `index`, and it is called only when the border line is drawn. A function that depends on them has to move: `(ctx) => ctx.tick.major ? [2, 2] : [4, 4]` throws in 5.0, and `(ctx) => ctx.index % 2 === 0 ? [6, 3] : []` draws a solid line without an error. On the radial linear scale, or when the border is hidden, the function is not called, so nothing throws there either. Per-line logic moves to `grid.dash` and `grid.dashOffset`, which are called for each grid line with the context that `border.dash` got in 4.x:

```javascript
// 4.x
border: {
  dash: (ctx) => ctx.tick.major ? [2, 2] : [4, 4]
}

// 5.0
grid: {
  dash: (ctx) => ctx.tick.major ? [2, 2] : [4, 4]
}
```

In TypeScript, the context of `border.dash` and `border.dashOffset` is typed as `Omit<ScriptableScaleContext, 'index' | 'tick'>`. With `strictFunctionTypes`, a function whose parameter is annotated with `ScriptableScaleContext` no longer compiles there, even when it reads neither. Remove the annotation or change it to the new type.

The tick marks beside the axis are unaffected: they are dashed by `grid.tickBorderDash` and `grid.tickBorderDashOffset`, as in 4.x.
