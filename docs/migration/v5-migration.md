# 5.x Migration Guide

Chart.js 5.0 introduces a number of breaking changes. We tried keeping the amount of breaking changes to a minimum. For some features and bug fixes it was necessary to break backwards compatibility, but we aimed to do so only when worth the benefit.

## End user migration

### Options

A number of changes were made to the configuration options passed to the `Chart` constructor. Those changes are documented below.

#### Specific changes

* `scales[id].border.dash` and `scales[id].border.dashOffset` dash the border line of the axis only, and no longer dash the grid lines. To dash the grid lines, use the new `scales[id].grid.dash` and `scales[id].grid.dashOffset`. This applies to the grid circles and polygons of the radial linear scale too.
