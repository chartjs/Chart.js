function createChart(label, display, y2Ticks, yTicks) {
  const ctx = createMockContext();
  const measureText = ctx.measureText.bind(ctx);
  ctx.measureText = function(text) {
    const line = String(text);
    const {width} = measureText(line);
    const offset = ctx.textAlign === 'right' ? width : ctx.textAlign === 'center' ? width / 2 : 0;
    return {
      width,
      actualBoundingBoxLeft: offset - (width - measureText(line.trimStart()).width),
      actualBoundingBoxRight: measureText(line.trimEnd()).width - offset,
    };
  };
  const canvas = {width: 400, height: 240, getContext: () => ctx};
  ctx.canvas = canvas;
  ctx.resetTransform = vi.fn();

  return new Chart(canvas, {
    type: 'line',
    data: {
      labels: ['Jan', 'Feb'],
      datasets: [
        {data: [0, 1000]},
        {data: [0, 10], yAxisID: 'y2'}
      ]
    },
    options: {
      responsive: false,
      plugins: {legend: false},
      scales: {
        x: {display},
        y: {
          position: 'left',
          stack: 'units',
          ticks: {callback: () => label, ...yTicks}
        },
        y2: {position: 'left', stack: 'units', ticks: y2Ticks}
      }
    }
  });
}

describe('Chart.layouts', function() {
  it.each([true, false])('should fit long tick labels on stacked y axes when x display is %s', function(display) {
    const label = '1000 widgets/hour';
    const chart = createChart(label, display);
    const {y, y2} = chart.scales;
    const labelWidth = chart.ctx.measureText(label).width;
    const [{options: {translation: [labelX]}}] = y.getLabelItems();
    const {left} = chart.chartArea;
    const {x} = chart.getDatasetMeta(0).data[0];
    chart.destroy();

    expect(labelX - labelWidth).toBeGreaterThanOrEqual(y.left);
    expect(y2.width).toBe(y.width);
    expect(left).toBe(y.right);
    expect(x).toBe(y.right);
  });

  it('should keep the layout of rotated tick labels', function() {
    const chart = createChart('1000 widgets/hour', false, undefined, {minRotation: 30});
    const widths = [chart.scales.y.width, chart.scales.y2.width];
    chart.destroy();

    expect(widths).toEqual([100, 100]);
  });

  it('should measure each repeated tick label once per fit', function() {
    const label = '1000 widgets/hour';
    const chart = createChart(label, false, undefined, {stepSize: 10, autoSkip: false});
    const {ctx} = chart;
    const measureText = ctx.measureText;
    let calls = 0;
    ctx.measureText = function(text) {
      calls += text === label ? 1 : 0;
      return measureText.call(this, text);
    };
    try {
      chart.update('none');
      expect(chart.scales.y.ticks.length).toBe(101);
      expect(calls).toBeLessThanOrEqual(4);
    } finally {
      chart.destroy();
    }
  });

  it('should preserve the layout when only leading spaces are clipped', function() {
    const y2Ticks = {callback: () => '12345678', padding: 6};
    const control = createChart('123', false, y2Ticks);
    const padded = createChart('123'.padStart(17), false, y2Ticks);
    const widths = chart => [chart.scales.y.width, chart.scales.y2.width];
    try {
      expect(widths(control)).toEqual([100, 100]);
      expect(widths(padded)).toEqual(widths(control));
      expect(padded.chartArea).toEqual(control.chartArea);
    } finally {
      control.destroy();
      padded.destroy();
    }
  });
});
