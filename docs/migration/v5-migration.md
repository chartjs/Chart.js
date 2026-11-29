# 5.x Migration Guide

Chart.js 5.0 introduces a number of breaking changes. We tried keeping the amount of breaking changes to a minimum. For some features and bug fixes it was necessary to break backwards compatibility, but we aimed to do so only when worth the benefit.

## End user migration

### Options

A number of changes were made to the configuration options passed to the `Chart` constructor. Those changes are documented below.

#### Grid line and border dashes

In 4.x, `scales[id].border.dash` and `scales[id].border.dashOffset` dashed the grid lines, and the border line of the axis could not be dashed. In 5.0 they dash the border line only, and the new `scales[id].grid.dash` and `scales[id].grid.dashOffset` dash the grid lines. This applies to the grid circles and polygons of the radial linear scale too.

A chart that set `border.dash` to dash its grid lines gets solid grid lines and a dashed axis line after the upgrade. Move the dash to `grid`, and keep it in `border` only if the axis line should be dashed too:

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

A scriptable `border.dash` or `border.dashOffset` is now called once per draw with the [scale context](../general/options.md#scale), which has no `tick` and no `index`. A function that reads them, such as `(ctx) => ctx.tick.major ? [2, 2] : [4, 4]`, throws in 5.0. Per-line logic moves to `grid.dash` and `grid.dashOffset`, which are called for each grid line with the [tick context](../general/options.md#tick):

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

The tick marks beside the axis are unaffected: they are dashed by `grid.tickBorderDash` and `grid.tickBorderDashOffset`, as in 4.x.
