# Elements

While chart types provide settings to configure the styling of each dataset, you sometimes want to style **all datasets the same way**. A common example would be to give all the bars in a bar chart the same border colour but change the fill per dataset. Options can be configured for four different types of elements: **[arc](#arc-configuration)**, **[lines](#line-configuration)**, **[points](#point-configuration)**, and **[bars](#bar-configuration)**. When set, these options apply to all objects of that type unless specifically overridden by the configuration attached to a dataset.

## Global Configuration

The element options can be specified per chart or globally. The global options for elements are defined in `Chart.defaults.elements`. For example, to set the border width of all bar charts globally, you would do:

```javascript
Chart.defaults.elements.bar.borderWidth = 2;
```

## Point Configuration

Point elements are used to represent the points in a line, radar or bubble chart.

Namespace: `options.elements.point`, global point options: `Chart.defaults.elements.point`.

To vary the radius by point, set `options.elements.point.radius` to `[2, 7]` to alternate between radii of 2 and 7 pixels. If there are more points than values, the values repeat.

| Name | Type | [Scriptable](../general/options.md#scriptable-options) | [Indexable](../general/options.md#indexable-options) | Default | Description
| ---- | ---- | :----: | :----: | ------- | -----------
| `radius` | `number` | Yes | Yes | `3` | Point radius.
| [`pointStyle`](#point-styles) | [`pointStyle`](#types) | Yes | Yes | `'circle'` | Point style.
| `rotation` | `number` | Yes | Yes | `0` | Point rotation (in degrees).
| `backgroundColor` | [`Color`](../general/colors.md) | Yes | Yes | `Chart.defaults.backgroundColor` | Point fill color.
| `borderWidth` | `number` | Yes | Yes | `1` | Point stroke width.
| `borderColor` | [`Color`](../general/colors.md) | Yes | Yes | `Chart.defaults.borderColor` | Point stroke color.
| `hitRadius` | `number` | Yes | Yes | `1` | Extra radius added to point radius for hit detection.
| `hoverBackgroundColor` | [`Color`](../general/colors.md) | Yes | Yes | `Chart.defaults.hoverBackgroundColor` | Point fill color when hovered.
| `hoverBorderColor` | [`Color`](../general/colors.md) | Yes | Yes | `Chart.defaults.hoverBorderColor` | Point stroke color when hovered.
| `hoverRadius` | `number` | Yes | Yes | `4` | Point radius when hovered.
| `hoverBorderWidth` | `number` | Yes | Yes | `1` | Stroke width when hovered.

### Point Styles

#### Types

The `pointStyle` option accepts a supported string, an `HTMLImageElement`, an `HTMLCanvasElement`, or the boolean `false`.

#### Info
When a string is provided, the following values are supported:

- `'circle'`
- `'cross'`
- `'crossRot'`
- `'dash'`
- `'line'`
- `'rect'`
- `'rectRounded'`
- `'rectRot'`
- `'star'`
- `'triangle'`

Set `pointStyle` to `false` to hide the point.

If the value is an image or a canvas element, that image or canvas element is drawn on the canvas using [drawImage](https://developer.mozilla.org/en/docs/Web/API/CanvasRenderingContext2D/drawImage).

## Line Configuration

Line elements are used to represent the line in a line chart.

Namespace: `options.elements.line`, global line options: `Chart.defaults.elements.line`.

| Name | Type | Default | Description
| ---- | ---- | ------- | -----------
| `tension` | `number` | `0` | Bézier curve tension (`0` for no Bézier curves).
| `backgroundColor` | [`Color`](/general/colors.md) | `Chart.defaults.backgroundColor` | Line fill color.
| `borderWidth` | `number` | `3` | Line stroke width.
| `borderColor` | [`Color`](/general/colors.md) | `Chart.defaults.borderColor` | Line stroke color.
| `borderCapStyle` | `string` | `'butt'` | Line cap style. See [MDN](https://developer.mozilla.org/en/docs/Web/API/CanvasRenderingContext2D/lineCap).
| `borderDash` | `number[]` | `[]` | Line dash. See [MDN](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/setLineDash).
| `borderDashOffset` | `number` | `0.0` | Line dash offset. See [MDN](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/lineDashOffset).
| `borderJoinStyle` | `'round'`\|`'bevel'`\|`'miter'` | `'miter'` | Line join style. See [MDN](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/lineJoin).
| `capBezierPoints` | `boolean` | `true` | `true` to keep Bézier control inside the chart, `false` for no restriction.
| `cubicInterpolationMode` | `string` | `'default'` |  Interpolation mode to apply. [See more...](/charts/line.md#cubicinterpolationmode)
| `fill` | `boolean`\|`string` | `false` | How to fill the area under the line. See [area charts](/charts/area.md#filling-modes).
| `spanGaps` | `boolean` | `false` | Whether to connect the line across missing data. Set [dataset `spanGaps`](../charts/line.md#line-styling) to a number to limit the maximum gap length. |
| `stepped` | `boolean` | `false` | `true` to show the line as a stepped line (`tension` will be ignored).

## Bar Configuration

Bar elements are used to represent the bars in a bar chart.

Namespace: `options.elements.bar`, global bar options: `Chart.defaults.elements.bar`.

| Name | Type | Default | Description
| ---- | ---- | ------- | -----------
| `backgroundColor` | [`Color`](/general/colors.md) | `Chart.defaults.backgroundColor` | Bar fill color.
| `borderWidth` | `number` | `0` | Bar border width (in pixels).
| `borderColor` | [`Color`](/general/colors.md) | `Chart.defaults.borderColor` | Bar border color.
| `borderSkipped` | `string` | `'start'` | Skipped (excluded) border: `'start'`, `'end'`, `'middle'`, `'bottom'`, `'left'`, `'top'`, `'right'` or `false`.
| `borderRadius` | `number`\|`object` | `0` | The bar border radius (in pixels).
| `inflateAmount` | `number`\|`'auto'` | `'auto'` | The amount of pixels to inflate the bar rectangle(s) when drawing.
| [`pointStyle`](#point-styles) | `string`\|`Image`\|`HTMLCanvasElement` | `'circle'` | Style of the point for legend.
| `hoverBackgroundColor` | [`Color`](/general/colors.md) | `Chart.defaults.hoverBackgroundColor` | Bar fill color when hovered.
| `hoverBorderColor` | [`Color`](/general/colors.md) | `Chart.defaults.hoverBorderColor` | Bar border color when hovered.
| `hoverBorderWidth` | `number` | `borderWidth` | Bar border width when hovered.
| `hoverBorderRadius` | `number`\|`object` | `borderRadius` | Bar border radius when hovered.

## Arc Configuration

Arcs are used in the polar area, doughnut and pie charts.

Namespace: `options.elements.arc`, global arc options: `Chart.defaults.elements.arc`.

| Name | Type | Default | Description
| ---- | ---- | ------- | -----------
| `angle` - for polar only | `number` | `circumference / (arc count)` | Arc angle to cover.
| `backgroundColor` | [`Color`](/general/colors.md) | `Chart.defaults.backgroundColor` | Arc fill color.
| `borderAlign` | `'center'`\|`'inner'` | `'center'` | Arc stroke alignment.
| `borderColor` | [`Color`](/general/colors.md) | `'#fff'` | Arc stroke color.
| `borderDash` | `number[]` | `[]` | Arc line dash. See [MDN](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/setLineDash).
| `borderDashOffset` | `number` | `0.0` | Arc line dash offset. See [MDN](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/lineDashOffset).
| `borderJoinStyle` | `'round'`\|`'bevel'`\|`'miter'` | `'bevel'`\|`'round'` | Line join style. See [MDN](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/lineJoin). The default is `'round'` when `borderAlign` is `'inner'`
| `borderRadius` | `number`\|`object` | `0` | Arc corner radius in pixels. An [object](../charts/doughnut.md#border-radius) sets each corner separately. |
| `borderWidth` | `number` | `2` | Arc stroke width.
| `circular` | `boolean` | `true` | By default the Arc is curved. If `circular: false` the Arc will be flat
| `offset` | `number` | `0` | Arc offset in pixels. |
| `spacing` | `number` | `0` | Space between adjacent arcs in pixels. |
| `spacingMode` | `'angular'`\|`'proportional'`\|`'parallel'` | `'angular'` | Geometry used to apply arc spacing. `'angular'` trims the arc by an angle based on its average radius, `'proportional'` scales the trim with the arc angle, and `'parallel'` trims the inner and outer edges separately for a constant separator width. |
| `selfJoin` | `boolean` | `false` | Draw a full circular arc without a visible seam. Use with zero `borderRadius` and a `borderJoinStyle` other than `'miter'`. |
