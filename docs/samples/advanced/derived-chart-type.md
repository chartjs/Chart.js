# Derived Chart Type

```js chart-editor
// <block:setup:1>
const DATA_COUNT = 7;
const NUMBER_CFG = {count: DATA_COUNT, min: -100, max: 100, rmin: 1, rmax: 20};
const data = {
  datasets: [
    {
      label: 'My First dataset',
      backgroundColor: Utils.transparentize(Utils.CHART_COLORS.blue, 0.5),
      borderColor: Utils.CHART_COLORS.blue,
      borderWidth: 1,
      boxStrokeStyle: 'red',
      data: Utils.bubbles(NUMBER_CFG)
    }
  ],
};
// </block:setup>

// <block:config:0>
const config = {
  type: 'derivedBubble',
  data: data,
  options: {
    responsive: true,
    plugins: {
      title: {
        display: true,
        text: 'Derived Chart Type'
      },
    }
  }
};

// </block:config>

module.exports = {
  actions: [],
  config: config,
};
```

## Component registration

The docs sample runner registers the built-in components before creating the chart in this
example. If you copy it into an app that imports from `chart.js`, register
`PointElement` and `LinearScale` along with `Custom` before creating the chart.
Register `Title`, `Legend`, and `Tooltip` as well to display the title, legend,
and tooltip shown in this example.
Components already registered in the same chart registry can be reused.

If you import `Chart` from `chart.js/auto`, the built-in components are already
registered. You still need to call `Chart.register(Custom)`. See the
[Integration guide](../../getting-started/integration.md#bundle-optimization)
for both import styles.

## DerivedBubble Implementation

<<< @/scripts/derived-bubble.js

## Docs
* [Bubble Chart](../../charts/bubble.md)
* [New Charts](../../developers/charts.md)
