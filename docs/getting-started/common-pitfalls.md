# Common Pitfalls

This page collects mistakes that often come up in questions and bug reports, with the fix for each and a link to the part of the documentation that covers it.

## Setup

### Importing the default export of `chart.js`

The `chart.js` package has only named exports, so `import Chart from 'chart.js'` does not work. To get every component registered for you, import from `chart.js/auto`:

```javascript
import Chart from 'chart.js/auto';
```

For a smaller bundle, import `Chart` by name and register only the components you use. A chart that needs a component you did not register throws an error that names it, such as `"bar" is not a registered controller.` See [Bundle optimization](./integration.md#bundle-optimization) for the components each chart type needs.

### Using `fill` without the `Filler` plugin

The `fill` option of line and radar datasets is drawn by the `Filler` plugin. `chart.js/auto` registers it, but when you register components yourself, you need to add it:

```javascript
import {Chart, Filler} from 'chart.js';

Chart.register(Filler);
```

Without it, the chart is drawn without the fill and the console shows a warning that starts with `Tried to use the 'fill' option without the 'Filler' plugin enabled`.

### Installing `@types/chart.js`

Chart.js includes its own TypeScript types since version 3, so `@types/chart.js` is not needed. Its 2.x versions describe the old API and do not match the current one; remove the package if a project still has it.

## Configuration

### Options from Chart.js 2 examples

Many answers and examples online were written for Chart.js 2. Later versions ignore many of their renamed options, often without any message. The ones that come up most:

* `scales: {xAxes: [...], yAxes: [...]}`: each scale is now an object keyed by its ID, `scales: {x: {...}, y: {...}}`. For the old arrays, the console shows `Invalid scale configuration for scale: xAxes`.
* `options.legend`, `options.title` and `options.tooltips` are now `options.plugins.legend`, `options.plugins.title` and `options.plugins.tooltip`.

The [3.x Migration Guide](../migration/v3-migration.md) lists every change.

### The same key twice in one object

When an object literal has the same key twice, JavaScript keeps only the last value and reports no error. For example, if `options` has a `plugins` block with the title options and, further down, another `plugins` block with the tooltip options, the title is not shown. Keep all plugin options in one `plugins` object:

```javascript
const options = {
  plugins: {
    title: {
      display: true,
      text: 'Sales'
    },
    tooltip: {
      mode: 'index'
    }
  }
};
```

### Expecting the axis type to follow the data

Chart.js does not choose a scale type from your data. Line and bar charts use a `category` scale for the `x` axis by default. It places values by their label, one label after another at equal distances, so dates and numbers on it are not spaced by their value. Set the scale type that matches your data, such as `linear` for numbers or `time` for dates:

```javascript
const options = {
  scales: {
    x: {
      type: 'time'
    }
  }
};
```

The time scale also needs a date library and its adapter, see [Date Adapters](../axes/cartesian/time.md#date-adapters). Without one, creating the chart throws `This method is not implemented: Check that a complete date adapter is provided.`

## Data

### Turning off parsing for data in another format

With `parsing: false`, Chart.js uses the data as it is, so it must already be sorted and in the format that the chart type and its scales use internally (see [Data structures](../general/data-structures.md#dataset-configuration)). On a `category` scale, that value is the index of the label, not the label: `{x: 2, y: 10}` for the third label. Data in another format is not converted, and the chart can show it wrongly without an error. For example, with the labels `['a', 'b', 'c', '1']` and `parsing: false`, the point `{x: '1', y: 5}` is treated as the label at index 1, `'b'`. Keep parsing enabled, or pass label indices.

## Layout and styling

### Sizing the canvas instead of its container

A responsive chart takes its size from its parent element, so relative sizes set on the canvas itself do not work. Put each canvas in its own container that is relatively positioned, and set the size on the container. See [Responsive Charts](../configuration/responsive.md#important-note) for the details and for what goes wrong otherwise.

### Styling the chart with CSS

Chart.js draws on a `canvas`, so CSS rules do not reach the axes, labels, legend or data elements, and the chart does not take the page's fonts or text color. Set them with options instead, for example [fonts](../general/fonts.md) and [colors](../general/colors.md). If a part of the chart has to be HTML, the legend and the tooltip can be replaced with your own: see the [HTML legend](../samples/legend/html.md) sample and [External (Custom) Tooltips](../configuration/tooltip.md#external-custom-tooltips).

## Updating and interaction

### Creating a chart on a canvas that is in use

A canvas holds one chart at a time. Creating another chart on it throws an error such as `Canvas is already in use. Chart with ID '0' must be destroyed before the canvas with ID 'myChart' can be reused.` Call [`destroy()`](../developers/api.md#destroy) on the old chart first, or update the existing chart instead of creating a new one. `Chart.getChart(canvas)` returns the chart on a canvas, if there is one. In a framework component, destroy the chart when the component is removed: React's Strict Mode mounts components twice in development, which shows a missing cleanup.

### Limiting `events` to `click`

With `events: ['click']`, or any `events` list without `mouseout`, the chart is not told when the pointer leaves an element. The clicked element stays active and the tooltip stays open until the next click elsewhere. A second click on the same element changes nothing, so an [external tooltip](../configuration/tooltip.md#external-custom-tooltips) that your code has hidden does not come back on that click. To reset the chart, clear the active elements yourself:

```javascript
chart.setActiveElements([]);
chart.tooltip.setActiveElements([], {x: 0, y: 0});
chart.update();
```
