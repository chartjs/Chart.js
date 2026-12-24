# Data Decimation

The decimation plugin can be used with line charts to automatically decimate data at the start of the chart lifecycle. Before enabling this plugin, review the [requirements](#requirements) to ensure that it will work with the chart you want to create.

## Configuration Options

Namespace: `options.plugins.decimation`, the global options for the plugin are defined in `Chart.defaults.plugins.decimation`.

| Name | Type | Default | Description
| ---- | ---- | ------- | -----------
| `enabled` | `boolean` | `false` | Is decimation enabled?
| `algorithm` | `string` | `'min-max'` | Decimation algorithm to use. See the [more...](#decimation-algorithms)
| `samples` | `number` | | If the `'lttb'` algorithm is used, this is the number of samples in the output dataset. Defaults to the canvas width to pick 1 sample per pixel.
| `threshold` | `number` | | If the number of samples in the current axis range is above this value, the decimation will be triggered. Defaults to 4 times the canvas width.<br />The number of point after decimation can be higher than the `threshold` value.

## Decimation Algorithms

Decimation algorithm to use for data. Options are:

* `'lttb'`
* `'min-max'`

### Largest Triangle Three Bucket (LTTB) Decimation

[LTTB](https://github.com/sveinn-steinarsson/flot-downsample) decimation reduces the number of data points significantly. This is most useful for showing trends in data using only a few data points.

### Min/Max Decimation

[Min/max](https://digital.ni.com/public.nsf/allkb/F694FFEEA0ACF282862576020075F784) decimation will preserve peaks in your data but could require up to 4 points for each pixel. This type of decimation would work well for a very noisy signal where you need to see data peaks.

## Requirements

To use the decimation plugin, the following requirements must be met:

1. The dataset must have an [`indexAxis`](../charts/line.md#general) of `'x'`
2. The dataset must be a line
3. The X axis for the dataset must be either a [`'linear'`](../axes/cartesian/linear.md) or [`'time'`](../axes/cartesian/time.md) type axis
4. Data must not need parsing, i.e. [`parsing`](../general/data-structures.md#dataset-configuration) must be `false`
5. The dataset object must be mutable. The plugin stores the original data as `dataset._data` and then defines a new `data` property on the dataset. While decimation is active, `dataset.data` returns the sample drawn on the chart. Calling `push` or `unshift` on the sample also updates the full dataset. Calling `pop` or `shift` on the sample updates the full dataset only when the removed sample point is the matching endpoint of the full dataset (for example, on a zoomed or bounded axis it leaves an off-screen raw endpoint untouched). For other changes such as `splice`, assigning `data[i]`, or removing off-screen points, mutate your retained original array or set `dataset.data` to a new array containing the full updated data. A dataset object that is not extensible (frozen, sealed or `Object.preventExtensions`) is left undecimated.
6. There must be more points on the chart than the threshold value. Take a look at the Configuration Options for more information.

### Appending Live Data

Because `dataset.data.length` is the rendered sample count while decimation is active, do **not** use `dataset.data.length` as the starting index when appending from an external source array. For example, with 1,000 raw points and a 201-point min-max sample, starting a loop at `dataset.data.length` after adding one new source point re-appends points `201..999` after `x=999` (producing 1,800 raw points).

Track incoming points with an independent cursor (or append directly to your retained original array once) and perform a single write per incoming point. If you previously worked around [#11929](https://github.com/chartjs/Chart.js/issues/11929) by writing to both `dataset.data` and `dataset._data`, switch to a single write to avoid duplicates:

```js
const source = [];
const rawData = [];
let nextSourceIndex = 0;

// ... create chart with datasets: [{ data: rawData }] ...

function appendIncomingPoints(chart) {
  for (; nextSourceIndex < source.length; nextSourceIndex++) {
    chart.data.datasets[0].data.push(source[nextSourceIndex]);
  }
  chart.update();
}
```

## Related Samples

* [Data Decimation Sample](../samples/advanced/data-decimation)
