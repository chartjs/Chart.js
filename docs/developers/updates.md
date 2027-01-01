# Updating Charts

It's pretty common to want to update charts after they've been created. When the chart data or options are changed, Chart.js will animate to the new data values and options.

## Adding or Removing Data

Adding and removing data is supported by changing the data array. To add data, just add data into the data array as seen in this example, to remove it you can pop it again.

```javascript
function addData(chart, label, newData) {
    chart.data.labels.push(label);
    chart.data.datasets.forEach((dataset) => {
        dataset.data.push(newData);
    });
    chart.update();
}

function removeData(chart) {
    chart.data.labels.pop();
    chart.data.datasets.forEach((dataset) => {
        dataset.data.pop();
    });
    chart.update();
}
```

If your dataset stores [object points](../general/data-structures.md) on a [time axis](../axes/cartesian/time.md), put the timestamp in the new point's `x` property (or the key your `parsing` options name). Such a dataset does not read `chart.data.labels`: pushing a label and a plain number, as `addData` does, adds a point without an x value, which is not drawn. For the timestamp, use milliseconds since the Unix epoch, or, with parsing enabled, a value accepted by your date adapter. This example appends a point to the first dataset of a chart with a time x-axis and a date adapter.

```javascript
function addTimePoint(chart, timestamp, value) {
    chart.data.datasets[0].data.push({x: timestamp, y: value});
    chart.update();
}

addTimePoint(myChart, Date.UTC(2026, 0, 2), 42);
```

## Updating Options

To update the options, mutating the `options` property in place or passing in a new options object are supported.

- If the options are mutated in place, other option properties would be preserved, including those calculated by Chart.js.
- If created as a new object, it would be like creating a new chart with the options - old options would be discarded.

```javascript
function updateConfigByMutating(chart) {
    chart.options.plugins.title.text = 'new title';
    chart.update();
}

function updateConfigAsNewObject(chart) {
    chart.options = {
        responsive: true,
        plugins: {
            title: {
                display: true,
                text: 'Chart.js'
            }
        },
        scales: {
            x: {
                display: true
            },
            y: {
                display: true
            }
        }
    };
    chart.update();
}
```

When you change a scale default, call `chart.update()` to apply it to existing charts. Values you set on a scale take precedence. Use `chart.options.scales` to read or change nested options such as `grid.color`, since `chart.config.options.scales` may omit values supplied by defaults.

Scales can be updated separately without changing other options.
To update the scales, pass in an object containing all the customization including those unchanged ones.

Variables referencing any one from `chart.scales` would be lost after updating scales with a new `id` or the changed `type`.

```javascript
function updateScales(chart) {
    let xScale = chart.scales.x;
    let yScale = chart.scales.y;
    // the datasets have to use the new id
    chart.data.datasets.forEach((dataset) => {
        dataset.xAxisID = 'newId';
    });
    chart.options.scales = {
        newId: {
            display: true
        },
        y: {
            display: true,
            type: 'logarithmic'
        }
    };
    chart.update();
    // need to update the reference
    xScale = chart.scales.newId;
    yScale = chart.scales.y;
}
```

You can update a specific scale by its id as well.

```javascript
function updateScale(chart) {
    chart.options.scales.y = {
        type: 'logarithmic'
    };
    chart.update();
}
```

Code sample for updating options can be found in [line-datasets.html](https://www.chartjs.org/docs/latest/samples/area/line-datasets.html).

## Preventing Animations

Sometimes when a chart updates, you may not want an animation. To achieve this you can call `update` with `'none'` as mode.

```javascript
myChart.update('none');
```
