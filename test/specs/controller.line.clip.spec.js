describe('Clipping of the points of line and scatter charts', function() {
  const RADIUS = 10;

  function createChart(type, dataset, options = {}) {
    return window.acquireChart({
      type,
      data: {
        datasets: [{
          showLine: true,
          borderColor: 'blue',
          borderWidth: 2,
          pointRadius: RADIUS,
          pointHoverRadius: RADIUS,
          pointBorderWidth: 0,
          pointHoverBorderWidth: 0,
          pointBackgroundColor: 'red',
          pointHoverBackgroundColor: 'red',
          ...dataset
        }]
      },
      options: {
        animation: false,
        events: [],
        layout: {padding: 30, autoPadding: false},
        plugins: {legend: false, tooltip: false},
        ...options,
        scales: {
          x: {type: 'linear', display: false, ...options.x},
          y: {display: false, ...options.y}
        }
      }
    }, {canvas: {width: 300, height: 300}});
  }

  // The color drawn at a position in the canvas: 'red' for a point, 'blue' for a line, '' for nothing
  function colorAt(chart, x, y) {
    const ratio = chart.currentDevicePixelRatio;
    const [r, , b, a] = chart.ctx.getImageData(Math.round(x * ratio), Math.round(y * ratio), 1, 1).data;
    return a < 128 ? '' : r > b ? 'red' : 'blue';
  }

  const getPoint = (chart, index) => chart.getDatasetMeta(0).data[index];

  // The colors drawn past the middle of the point, on each side of it
  function colorsAround(chart, index) {
    const {x, y} = getPoint(chart, index);
    const distance = RADIUS * 0.7;
    return {
      top: colorAt(chart, x, y - distance),
      right: colorAt(chart, x + distance, y),
      bottom: colorAt(chart, x, y + distance),
      left: colorAt(chart, x - distance, y)
    };
  }

  const whole = {top: 'red', right: 'red', bottom: 'red', left: 'red'};

  describe.each(['line', 'scatter'])('%s', function(type) {
    // https://github.com/chartjs/Chart.js/issues/9372
    it('should draw a point on the min or max of a scale whole', function() {
      const chart = createChart(type, {data: [{x: 0, y: 5}, {x: 5, y: 10}, {x: 7, y: 0}, {x: 10, y: 5}]}, {
        x: {min: 0, max: 10},
        y: {min: 0, max: 10}
      });

      expect([0, 1, 2, 3].map((index) => colorsAround(chart, index))).toEqual([whole, whole, whole, whole]);
    });

    // https://github.com/chartjs/Chart.js/issues/11336
    it('should draw a hovered point whole when points have no radius', function() {
      const chart = createChart(type, {data: [{x: 0, y: 0}, {x: 5, y: 10}, {x: 10, y: 0}], pointRadius: 0});

      chart.setActiveElements([{datasetIndex: 0, index: 1}]);
      chart.draw();

      expect(getPoint(chart, 1).y).toBeCloseTo(chart.chartArea.top);
      expect(colorsAround(chart, 1)).toEqual(whole);
    });

    it('should not draw the line outside of the chart area', function() {
      const chart = createChart(type, {data: [{x: 0, y: 0}, {x: 5, y: 10}, {x: 10, y: 20}]}, {y: {min: 0, max: 10}});
      const {top} = chart.chartArea;
      const {x, y} = getPoint(chart, 1);
      const {x: x2, y: y2} = getPoint(chart, 2);
      const lineAt = (yPixel) => x + (x2 - x) * (yPixel - y) / (y2 - y);

      expect(y).toBeCloseTo(top);
      expect(colorAt(chart, lineAt(top - 15), top - 15)).toBe('');
      expect(colorAt(chart, lineAt(top + 15), top + 15)).toBe('blue');
    });

    it('should clip a point with its center outside of the chart area', function() {
      const chart = createChart(type, {data: [{x: 0, y: 0}, {x: 5, y: 10.1}, {x: 10, y: 0}]}, {y: {min: 0, max: 10}});
      const {top} = chart.chartArea;
      const {x, y} = getPoint(chart, 1);

      expect(y).toBeLessThan(top - 1);
      expect(y).toBeGreaterThan(top - RADIUS / 2);
      expect(colorAt(chart, x, top - 2)).toBe('');
      expect(colorAt(chart, x, top + 2)).toBe('red');
    });

    it('should clip points to the `clip` option', function() {
      const chart = createChart(type, {data: [{x: 0, y: 0}, {x: 5, y: 10}, {x: 10, y: 0}], clip: 0}, {y: {min: 0, max: 10}});

      expect(colorsAround(chart, 1)).toEqual({...whole, top: ''});
    });
  });
});
