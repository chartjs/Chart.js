# Line Shadow

This plugin draws an offset copy of the line path in `beforeDatasetDraw`. It restores the canvas state before Chart.js draws the dataset, so the dataset's points, the axes and the legend cast no shadow. A shadow can still overlap points from another dataset.

The shadow is a solid line with the dataset's `borderWidth`. It ignores `borderDash` and `segment` styles, so even a transparent segment casts a shadow. Browsers without canvas filter support, including older versions of Safari, draw the shadow without blur.

Try changing `config.type` to `'scatter'`. The same plugin works because the data uses `{x, y}` points and `showLine` is enabled.

```js chart-editor
// <block:data:2>
const data = {
  datasets: [{
    label: 'Temperature (°C)',
    data: [
      {x: 8, y: 14},
      {x: 10, y: 19},
      {x: 12, y: 17},
      {x: 14, y: 24},
      {x: 16, y: 21},
      {x: 18, y: 23},
      {x: 20, y: 16}
    ],
    showLine: true,
    tension: 0.3,
    borderColor: 'rgb(54, 162, 235)',
    pointBackgroundColor: 'white',
    pointRadius: 5
  }]
};
// </block:data>

// <block:plugin:1>
const lineShadow = {
  id: 'line-shadow',
  beforeDatasetDraw(chart, {meta}, options) {
    const line = meta.dataset;
    if ((meta.type !== 'line' && meta.type !== 'scatter') || !line || !line.options.borderWidth) {
      return;
    }

    const {ctx, chartArea} = chart;
    // Compute the control points before tracing a curved line.
    line.updateControlPoints(chartArea, meta.iScale.axis);

    ctx.save();
    ctx.beginPath();
    ctx.rect(chartArea.left, chartArea.top, chartArea.width, chartArea.height);
    ctx.clip();
    ctx.translate(0, options.offsetY);
    ctx.lineWidth = line.options.borderWidth;
    ctx.strokeStyle = options.color;
    // Canvas filters use device pixels.
    ctx.filter = 'blur(' + options.blur * chart.currentDevicePixelRatio + 'px)';
    ctx.beginPath();
    line.path(ctx);
    ctx.stroke();
    ctx.restore();
  }
};
// </block:plugin>

// <block:config:0>
const config = {
  type: 'line',
  data,
  options: {
    scales: {
      x: {
        type: 'linear',
        title: {display: true, text: 'Hour'}
      },
      y: {grace: '10%'}
    },
    plugins: {
      'line-shadow': {
        color: 'rgba(17, 53, 96, 0.4)',
        offsetY: 5,
        blur: 2
      }
    }
  },
  plugins: [lineShadow]
};
// </block:config>

module.exports = {config};
```

## Docs
* [Line](../../charts/line.md)
* [Scatter](../../charts/scatter.md)
* [Plugins](../../developers/plugins.md)
