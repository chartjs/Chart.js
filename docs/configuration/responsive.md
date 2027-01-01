# Responsive Charts

When it comes to changing the chart size based on the window size, a major limitation is that the canvas *render* size (`canvas.width` and `.height`) can **not** be expressed with relative values, contrary to the *display* size (`canvas.style.width` and `.height`). Furthermore, these sizes are independent of each other and thus the canvas *render* size does not adjust automatically based on the *display* size, making the rendering inaccurate.

The following examples **do not work**:

- `<canvas height="40vh" width="80vw">`: **invalid** values, the canvas doesn't resize ([example](https://codepen.io/chartjs/pen/oWLZaR))
- `<canvas style="height:40vh; width:80vw">`: **invalid** behavior, the canvas is resized but becomes blurry ([example](https://codepen.io/chartjs/pen/WjxpmO))
- `<canvas style="margin: 0 auto;">`: **invalid** behavior, the canvas continually shrinks. Chart.js needs a dedicated container for each canvas and this styling should be applied there.

Chart.js provides a [few options](#configuration-options) to enable responsiveness and control the resize behavior of charts by detecting when the canvas *display* size changes and update the *render* size accordingly.

## Configuration Options

Namespace: `options`

| Name | Type | Default | Description
| ---- | ---- | ------- | -----------
| `responsive` | `boolean` | `true` | Resizes the chart canvas when its container does ([important note...](#important-note)).
| `maintainAspectRatio` | `boolean` | `true` | Maintain the original canvas aspect ratio `(width / height)` when resizing.
| `aspectRatio` | `number` | `1`\|`2` | Canvas aspect ratio (i.e. `width / height`, a value of 1 representing a square canvas). Note that this option is ignored if the height is explicitly defined either as attribute or via the style. The default value varies by chart type; Radial charts (doughnut, pie, polarArea, radar) default to `1` and others default to `2`.
| `onResize` | `function` | `null` | Called when a resize occurs. Gets passed two arguments: the chart instance and the new size.
| `resizeDelay` | `number` | `0` | Delay the resize update by the given amount of milliseconds. This can ease the resize process by debouncing the update of the elements.

## Important Note

Detecting when the canvas size changes can not be done directly from the `canvas` element. Chart.js uses its parent container to update the canvas *render* and *display* sizes. However, this method requires the container to be **relatively positioned** and **dedicated to the chart canvas only**. Responsiveness can then be achieved by setting relative values for the container size ([example](https://codepen.io/chartjs/pen/YVWZbz)):

```html
<div class="chart-container" style="position: relative; height:40vh; width:80vw">
    <canvas id="chart"></canvas>
</div>
```

The chart can also be programmatically resized by modifying the container size:

```javascript
chart.canvas.parentNode.style.height = '128px';
chart.canvas.parentNode.style.width = '128px';
```

Note that in order for the above code to correctly resize the chart height, the [`maintainAspectRatio`](#configuration-options) option must also be set to `false`.

## Size a Chart Relative to Its Container

To size a chart from the space available in its layout rather than from the viewport, set the dedicated container's width to `100%` and use CSS `aspect-ratio` to set its height from that width:

```html
<div class="chart-container" style="position: relative; width: 100%; aspect-ratio: 2 / 1; min-width: 0; min-height: 0">
    <canvas id="chart"></canvas>
</div>
```

The `min-width: 0` and `min-height: 0` declarations let the container shrink even if the canvas was previously larger. Keep `responsive` enabled and set [`maintainAspectRatio`](#configuration-options) to `false` in the chart options so it uses both dimensions of the container.

In a flexbox or grid layout, place this container inside the flex / grid item instead of using it as the item itself, since a flexbox can stretch or shrink its items regardless of `aspect-ratio`. The item needs a width from the layout, for example with `flex: 1`, and `min-width: 0` so that it can shrink:

```html
<div style="display: flex">
    <div style="flex: 1; min-width: 0">
        <div class="chart-container" style="position: relative; width: 100%; aspect-ratio: 2 / 1; min-width: 0; min-height: 0">
            <canvas id="chart"></canvas>
        </div>
    </div>
</div>
```

## Flexbox / Grid Layout

To prevent overflow issues when using flexbox / grid layout, you must set the flex / grid child element to have a `min-width` of `0`.
See [issue 4156](https://github.com/chartjs/Chart.js/issues/4156#issuecomment-295180128) for more details.

```html
<div class="grid-container" style="display: grid">
  <div class="chart-container" style="min-width: 0">
    <canvas id="chart"></canvas>
  </div>
</div>
```

## Printing Resizable Charts

CSS media queries allow changing styles when printing a page. The CSS applied from these media queries may change the size of a chart's container. However, the chart isn't resized automatically for printing. To keep charts within the width of their containers on paper, scale the canvas in the print styles. In this example, `chart-container` is the class of the container.

```css
@media print {
  .chart-container canvas {
    max-width: 100%;
    height: auto !important;
  }
}
```

This scales down the chart as it was drawn for the screen, including its text. `!important` is needed because Chart.js sets the height in the `style` attribute of the canvas.

To redraw a chart at another size for printing instead, pass an explicit size to `.resize()` in the [beforeprint](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeprint_event) event. Calling `.resize()` without a size there doesn't help, because the event fires before the print styles are applied. Then use an [afterprint](https://developer.mozilla.org/en-US/docs/Web/API/Window/afterprint_event) event to restore the automatic size when done.

```javascript
window.addEventListener('beforeprint', () => {
  myChart.resize(600, 600);
});
window.addEventListener('afterprint', () => {
  myChart.resize();
});
```
