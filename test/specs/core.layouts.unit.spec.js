function createChart(label, display) {
  const ctx = createMockContext();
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
          ticks: {callback: () => label}
        },
        y2: {position: 'left', stack: 'units'}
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
});
