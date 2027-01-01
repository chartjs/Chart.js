describe('Chart.controllers.radar', function() {
  it('should be registered as dataset controller', function() {
    expect(typeof Chart.controllers.radar).toBe('function');
  });

  it('Should be constructed', function() {
    var chart = window.acquireChart({
      type: 'radar',
      data: {
        datasets: [{
          data: []
        }],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta.type).toBe('radar');
    expect(meta.controller).not.toBe(undefined);
    expect(meta.controller.index).toBe(0);
    expect(meta.data).toEqual([]);

    meta.controller.updateIndex(1);
    expect(meta.controller.index).toBe(1);
  });

  it('Should create arc elements for each data item during initialization', function() {
    var chart = window.acquireChart({
      type: 'radar',
      data: {
        datasets: [{
          data: [10, 15, 0, 4]
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta.dataset instanceof Chart.elements.LineElement).toBe(true); // line element
    expect(meta.data.length).toBe(4); // 4 points created
    expect(meta.data[0] instanceof Chart.elements.PointElement).toBe(true);
    expect(meta.data[1] instanceof Chart.elements.PointElement).toBe(true);
    expect(meta.data[2] instanceof Chart.elements.PointElement).toBe(true);
    expect(meta.data[3] instanceof Chart.elements.PointElement).toBe(true);
  });

  it('should draw all elements', function() {
    var chart = window.acquireChart({
      type: 'radar',
      data: {
        datasets: [{
          data: [10, 15, 0, 4]
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      }
    });

    var meta = chart.getDatasetMeta(0);

    vi.spyOn(meta.dataset, 'draw').mockImplementation(() => {});
    vi.spyOn(meta.data[0], 'draw').mockImplementation(() => {});
    vi.spyOn(meta.data[1], 'draw').mockImplementation(() => {});
    vi.spyOn(meta.data[2], 'draw').mockImplementation(() => {});
    vi.spyOn(meta.data[3], 'draw').mockImplementation(() => {});

    chart.update();

    expect(meta.dataset.draw.mock.calls.length).toBe(1);
    expect(meta.data[0].draw.mock.calls.length).toBe(1);
    expect(meta.data[1].draw.mock.calls.length).toBe(1);
    expect(meta.data[2].draw.mock.calls.length).toBe(1);
    expect(meta.data[3].draw.mock.calls.length).toBe(1);
  });

  it.each([
    ['without gaps', [20, 5, 18, 8, 15], false],
    ['with a gap', [20, 5, null, 8, 15], false],
    ['with a spanned gap', [20, 5, null, 8, 15], true]
  ])('should curve the line without the filler plugin (%s)', function(_, data, spanGaps) {
    const [withFiller, withoutFiller] = [{}, false].map((filler) => window.acquireChart({
      type: 'radar',
      data: {
        labels: ['a', 'b', 'c', 'd', 'e'],
        datasets: [{data, spanGaps, borderColor: 'red', fill: false, tension: 2}]
      },
      options: {
        animation: false,
        layout: {padding: 50},
        plugins: {filler}
      }
    }));

    expect(withFiller.getDatasetMeta(0).data[1].cp1x).toBeDefined();
    expect(withoutFiller.toBase64Image()).toBe(withFiller.toBase64Image());
  });

  it('should curve an animated line without the filler plugin', async function() {
    const [withFiller, withoutFiller] = await Promise.all([{}, false].map((filler) => new Promise((resolve) => {
      const chart = window.acquireChart({
        type: 'radar',
        data: {
          labels: ['a', 'b', 'c', 'd', 'e'],
          datasets: [{data: [20, 5, 18, 8, 15], borderColor: 'red', fill: false, tension: 2}]
        },
        options: {
          animation: {duration: 60, onComplete: () => resolve(chart)},
          plugins: {filler}
        }
      });
    })));

    expect(withoutFiller.toBase64Image()).toBe(withFiller.toBase64Image());
  });

  it.each([
    ['straight', {tension: 0}],
    ['curved', {tension: 0.4}],
    ['curved, with a gap', {tension: 0.4, data: [20, 5, null, 8, 15]}],
    ['curved, with a spanned gap', {tension: 0.4, data: [20, 5, null, 8, 15], spanGaps: true}],
    ['filled', {tension: 0.4, fill: true}],
    ['with the indexAxis of the chart set', {tension: 0.4}, {indexAxis: 'y'}]
  ])('should draw a line with monotone interpolation like one with the default interpolation (%s)', function(_, options, chartOptions) {
    const [monotone, normal] = ['monotone', 'default'].map((cubicInterpolationMode) => window.acquireChart({
      type: 'radar',
      data: {
        labels: ['a', 'b', 'c', 'd', 'e'],
        datasets: [{data: [20, 5, 18, 8, 15], borderColor: 'red', fill: false, cubicInterpolationMode, ...options}]
      },
      options: {
        animation: false,
        ...chartOptions
      }
    }));

    expect(monotone.toBase64Image()).toBe(normal.toBase64Image());
  });

  it('should draw the line when the first update of a dataset is a resize', function() {
    const chart = window.acquireChart({
      type: 'radar',
      data: {
        labels: ['a', 'b', 'c'],
        datasets: [{data: [1, 2, 3], tension: 0.4}]
      },
      options: {
        animation: false
      }
    });

    chart.data.datasets.push({data: [3, 1, 2], tension: 0.4});

    chart.resize(300, 300);
    const resized = chart.toBase64Image();
    chart.update();

    expect(resized).toBe(chart.toBase64Image());
  });

  it('should draw all elements with object notation and default key', function() {
    var chart = window.acquireChart({
      type: 'radar',
      data: {
        datasets: [{
          data: [{r: 10}, {r: 20}, {r: 15}]
        }],
        labels: ['label1', 'label2', 'label3']
      }
    });

    var meta = chart.getDatasetMeta(0);

    vi.spyOn(meta.dataset, 'draw').mockImplementation(() => {});
    vi.spyOn(meta.data[0], 'draw').mockImplementation(() => {});
    vi.spyOn(meta.data[1], 'draw').mockImplementation(() => {});
    vi.spyOn(meta.data[2], 'draw').mockImplementation(() => {});

    chart.update();

    expect(meta.dataset.draw.mock.calls.length).toBe(1);
    expect(meta.data[0].draw.mock.calls.length).toBe(1);
    expect(meta.data[1].draw.mock.calls.length).toBe(1);
    expect(meta.data[2].draw.mock.calls.length).toBe(1);
  });

  it('should update elements', function() {
    var chart = window.acquireChart({
      type: 'radar',
      data: {
        datasets: [{
          data: [10, 15, 0, 4]
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        showLine: true,
        plugins: {
          legend: false,
          title: false,
        },
        elements: {
          line: {
            backgroundColor: 'rgb(255, 0, 0)',
            borderCapStyle: 'round',
            borderColor: 'rgb(0, 255, 0)',
            borderDash: [],
            borderDashOffset: 0.1,
            borderJoinStyle: 'bevel',
            borderWidth: 1.2,
            fill: true,
            tension: 0.1,
          },
          point: {
            backgroundColor: Chart.defaults.backgroundColor,
            borderWidth: 1,
            borderColor: Chart.defaults.borderColor,
            hitRadius: 1,
            hoverRadius: 4,
            hoverBorderWidth: 1,
            radius: 3,
            pointStyle: 'circle'
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(0);

    chart.reset(); // reset first

    // Line element
    expect(meta.dataset.options).toEqual(expect.objectContaining({
      backgroundColor: 'rgb(255, 0, 0)',
      borderCapStyle: 'round',
      borderColor: 'rgb(0, 255, 0)',
      borderDash: [],
      borderDashOffset: 0.1,
      borderJoinStyle: 'bevel',
      borderWidth: 1.2,
      fill: true,
      tension: 0.1,
    }));

    [
      {x: 256, y: 256},
      {x: 256, y: 256},
      {x: 256, y: 256},
      {x: 256, y: 256},
    ].forEach(function(expected, i) {
      expect(meta.data[i].x, `${i}`).toBeCloseToPixel(expected.x);
      expect(meta.data[i].y, `${i}`).toBeCloseToPixel(expected.y);
      expect(meta.data[i].options, `${i}`).toEqual(expect.objectContaining({
        backgroundColor: Chart.defaults.backgroundColor,
        borderWidth: 1,
        borderColor: Chart.defaults.borderColor,
        hitRadius: 1,
        radius: 3,
        pointStyle: 'circle',
      }));
    });

    chart.update();

    [
      {x: 256, y: 122, cppx: 246, cppy: 122, cpnx: 272, cpny: 122},
      {x: 457, y: 256, cppx: 457, cppy: 249, cpnx: 457, cpny: 262},
      {x: 256, y: 256, cppx: 277, cppy: 256, cpnx: 250, cpny: 256},
      {x: 202, y: 256, cppx: 202, cppy: 260, cpnx: 202, cpny: 246},
    ].forEach(function(expected, i) {
      expect(meta.data[i].x, `${i}`).toBeCloseToPixel(expected.x);
      expect(meta.data[i].y, `${i}`).toBeCloseToPixel(expected.y);
      expect(meta.data[i].cp1x, `${i}`).toBeCloseToPixel(expected.cppx);
      expect(meta.data[i].cp1y, `${i}`).toBeCloseToPixel(expected.cppy);
      expect(meta.data[i].cp2x, `${i}`).toBeCloseToPixel(expected.cpnx);
      expect(meta.data[i].cp2y, `${i}`).toBeCloseToPixel(expected.cpny);
      expect(meta.data[i].options, `${i}`).toEqual(expect.objectContaining({
        backgroundColor: Chart.defaults.backgroundColor,
        borderWidth: 1,
        borderColor: Chart.defaults.borderColor,
        hitRadius: 1,
        radius: 3,
        pointStyle: 'circle',
      }));
    });

    // Use dataset level styles for lines & points
    chart.data.datasets[0].tension = 0;
    chart.data.datasets[0].backgroundColor = 'rgb(98, 98, 98)';
    chart.data.datasets[0].borderColor = 'rgb(8, 8, 8)';
    chart.data.datasets[0].borderWidth = 0.55;
    chart.data.datasets[0].borderCapStyle = 'butt';
    chart.data.datasets[0].borderDash = [2, 3];
    chart.data.datasets[0].borderDashOffset = 7;
    chart.data.datasets[0].borderJoinStyle = 'miter';
    chart.data.datasets[0].fill = false;

    // point styles
    chart.data.datasets[0].pointRadius = 22;
    chart.data.datasets[0].hitRadius = 3.3;
    chart.data.datasets[0].pointBackgroundColor = 'rgb(128, 129, 130)';
    chart.data.datasets[0].pointBorderColor = 'rgb(56, 57, 58)';
    chart.data.datasets[0].pointBorderWidth = 1.123;

    chart.update();

    expect(meta.dataset.options).toEqual(expect.objectContaining({
      backgroundColor: 'rgb(98, 98, 98)',
      borderCapStyle: 'butt',
      borderColor: 'rgb(8, 8, 8)',
      borderDash: [2, 3],
      borderDashOffset: 7,
      borderJoinStyle: 'miter',
      borderWidth: 0.55,
      fill: false,
      tension: 0,
    }));

    // Since tension is now 0, we don't care about the control points
    [
      {x: 256, y: 122},
      {x: 457, y: 256},
      {x: 256, y: 256},
      {x: 202, y: 256},
    ].forEach(function(expected, i) {
      expect(meta.data[i].x, `${i}`).toBeCloseToPixel(expected.x);
      expect(meta.data[i].y, `${i}`).toBeCloseToPixel(expected.y);
      expect(meta.data[i].options, `${i}`).toEqual(expect.objectContaining({
        backgroundColor: 'rgb(128, 129, 130)',
        borderWidth: 1.123,
        borderColor: 'rgb(56, 57, 58)',
        hitRadius: 3.3,
        radius: 22,
        pointStyle: 'circle'
      }));
    });
  });

  describe('Stacking', function() {
    function acquireStackedChart(datasets, scale, parsing) {
      return window.acquireChart({
        type: 'radar',
        data: {datasets, labels: ['a', 'b', 'c']},
        options: {parsing, scales: {r: {stacked: true, beginAtZero: true, ...scale}}}
      });
    }

    function getValuesOfPoints(chart) {
      const {xCenter, yCenter} = chart.scales.r;
      return chart.data.datasets.map((_dataset, i) => chart.getDatasetMeta(i).data.map(({x, y}) =>
        +chart.scales.r.getValueForDistanceFromCenter(Math.hypot(x - xCenter, y - yCenter)).toFixed(6)
      ));
    }

    it('should draw each point at the total of its value and the values below', function() {
      const chart = acquireStackedChart([{data: [10, 30, 5]}, {data: [1, 2, 3]}]);

      expect(getValuesOfPoints(chart)).toEqual([[10, 30, 5], [11, 32, 8]]);
      expect(chart.scales.r.max).toBeGreaterThanOrEqual(32);
    });

    it('should include the total of a value that is below the minimum of the scale', function() {
      const chart = acquireStackedChart([{data: [8, 8, 8]}, {data: [3, 3, 3]}], {min: 5});
      expect(chart.scales.r.max).toBeGreaterThanOrEqual(11);
    });

    it('should stack negative values separately, unless the mode is single', function() {
      const datasets = [{data: [10, 10, 10]}, {data: [-8, -8, -8]}, {data: [5, 5, 5]}];
      const chart = acquireStackedChart(datasets);
      expect(getValuesOfPoints(chart)).toEqual([[10, 10, 10], [-8, -8, -8], [15, 15, 15]]);
      expect([chart.scales.r.min, chart.scales.r.max]).toEqual([-10, 15]);

      chart.options.scales.r.stacked = 'single';
      chart.update();
      expect(getValuesOfPoints(chart)).toEqual([[10, 10, 10], [2, 2, 2], [7, 7, 7]]);
    });

    it('should skip points without a value', function() {
      const chart = acquireStackedChart([{data: [1, null, 3]}, {data: [4, 5, null]}]);
      expect(getValuesOfPoints(chart)).toEqual([[1, NaN, 3], [5, 5, NaN]]);
      expect(chart.getDatasetMeta(1).data.map(({skip}) => skip)).toEqual([false, false, true]);
    });

    it.each([true, false])('should stack added and removed data when parsing is %s', function(parsing) {
      const toData = (values) => parsing ? values : values.map((r) => ({r}));
      const chart = acquireStackedChart([{data: toData([1, 2])}, {data: toData([10, 20])}], {}, parsing);

      chart.data.datasets.forEach(({data}) => data.push(...toData([3])));
      chart.update();
      expect(getValuesOfPoints(chart)).toEqual([[1, 2, 3], [11, 22, 6]]);

      chart.data.datasets.forEach(({data}) => data.shift());
      chart.update();
      expect(getValuesOfPoints(chart)).toEqual([[2, 3], [22, 6]]);

      chart.data.datasets.forEach(({data}) => data.splice(1, 0, ...toData([7])));
      chart.update();
      expect(getValuesOfPoints(chart)).toEqual([[2, 7, 3], [22, 14, 6]]);
    });

    it.each([
      [true, 'shift'], [true, 'pop'], [true, 'splice', 1, 1], [false, 'shift'], [false, 'pop'], [false, 'splice', 1, 1]
    ])('should not stack on removed data below a longer dataset when parsing is %s: %s', function(parsing, method, ...args) {
      const toData = (values) => parsing ? values : values.map((r) => ({r}));
      const chart = acquireStackedChart([{data: toData([1, 1, 1])}, {data: toData([10, 20, 30])}], {}, parsing);

      chart.data.datasets[0].data[method](...args);
      chart.update();
      expect(getValuesOfPoints(chart)).toEqual([[1, 1], [11, 21, 30]]);

      chart.data.datasets[0].data.length = 1;
      chart.update();
      expect(getValuesOfPoints(chart)).toEqual([[1], [11, 20, 30]]);
    });

    it('should move the points of a dataset that gets hidden to zero, or to a minimum above zero', function() {
      const chart = acquireStackedChart([{data: [5, null, 7]}, {data: [3, 4, 5]}], {beginAtZero: false, min: 2});

      chart.hide(0);
      expect(getValuesOfPoints(chart)).toEqual([[2, NaN, 2], [3, 4, 5]]);

      chart.options.scales.r.min = -10;
      chart.update();
      expect(getValuesOfPoints(chart)).toEqual([[0, NaN, 0], [3, 4, 5]]);
    });

    it.each([true, false])('should stack data that is added below a longer dataset when parsing is %s', function(parsing) {
      const toData = (values) => parsing ? values : values.map((r) => ({r}));
      const chart = acquireStackedChart([{data: toData([1])}, {data: toData([10, 20, 30])}], {}, parsing);

      chart.data.datasets[0].data.push(...toData([2]));
      chart.update();
      expect(getValuesOfPoints(chart)).toEqual([[1, 2], [11, 22, 30]]);
    });

    it('should stack a value that is set at a new index', function() {
      const chart = acquireStackedChart([{data: [1, 2]}, {data: [10, 20]}]);

      chart.data.datasets.forEach(({data}) => {
        data[2] = 3;
      });
      chart.update();
      expect(getValuesOfPoints(chart)).toEqual([[1, 2, 3], [11, 22, 6]]);
    });
  });

  describe('Interactions', function() {
    let chart;

    beforeEach(function() {
      chart = window.acquireChart({
        type: 'radar',
        data: {
          labels: ['label1', 'label2', 'label3', 'label4'],
          datasets: [{
            data: [10, 15, 0, 4]
          }]
        },
        options: {
          elements: {
            point: {
              backgroundColor: 'rgb(100, 150, 200)',
              borderColor: 'rgb(50, 100, 150)',
              borderWidth: 2,
              radius: 3
            }
          }
        }
      });
    });

    it('should handle default hover styles', async function() {
      var point = chart.getDatasetMeta(0).data[0];

      await triggerMouseEvent(chart, 'mousemove', point);
      expect(point.options.backgroundColor).toBe('#3187DD');
      expect(point.options.borderColor).toBe('#175A9D');
      expect(point.options.borderWidth).toBe(1);
      expect(point.options.radius).toBe(4);

      await triggerMouseEvent(chart, 'mouseout', point);
      expect(point.options.backgroundColor).toBe('rgb(100, 150, 200)');
      expect(point.options.borderColor).toBe('rgb(50, 100, 150)');
      expect(point.options.borderWidth).toBe(2);
      expect(point.options.radius).toBe(3);
    });

    it('should handle hover styles defined via dataset properties', async function() {
      var point = chart.getDatasetMeta(0).data[0];

      Chart.helpers.merge(chart.data.datasets[0], {
        hoverBackgroundColor: 'rgb(200, 100, 150)',
        hoverBorderColor: 'rgb(150, 50, 100)',
        hoverBorderWidth: 8.4,
        hoverRadius: 4.2
      });

      chart.update();

      await triggerMouseEvent(chart, 'mousemove', point);
      expect(point.options.backgroundColor).toBe('rgb(200, 100, 150)');
      expect(point.options.borderColor).toBe('rgb(150, 50, 100)');
      expect(point.options.borderWidth).toBe(8.4);
      expect(point.options.radius).toBe(4.2);

      await triggerMouseEvent(chart, 'mouseout', point);
      expect(point.options.backgroundColor).toBe('rgb(100, 150, 200)');
      expect(point.options.borderColor).toBe('rgb(50, 100, 150)');
      expect(point.options.borderWidth).toBe(2);
      expect(point.options.radius).toBe(3);
    });

    it('should handle hover styles defined via element options', async function() {
      var point = chart.getDatasetMeta(0).data[0];

      Chart.helpers.merge(chart.options.elements.point, {
        hoverBackgroundColor: 'rgb(200, 100, 150)',
        hoverBorderColor: 'rgb(150, 50, 100)',
        hoverBorderWidth: 8.4,
        hoverRadius: 4.2
      });

      chart.update();

      await triggerMouseEvent(chart, 'mousemove', point);
      expect(point.options.backgroundColor).toBe('rgb(200, 100, 150)');
      expect(point.options.borderColor).toBe('rgb(150, 50, 100)');
      expect(point.options.borderWidth).toBe(8.4);
      expect(point.options.radius).toBe(4.2);

      await triggerMouseEvent(chart, 'mouseout', point);
      expect(point.options.backgroundColor).toBe('rgb(100, 150, 200)');
      expect(point.options.borderColor).toBe('rgb(50, 100, 150)');
      expect(point.options.borderWidth).toBe(2);
      expect(point.options.radius).toBe(3);
    });
  });

  it('should allow pointBorderWidth to be set to 0', function() {
    var chart = window.acquireChart({
      type: 'radar',
      data: {
        datasets: [{
          data: [10, 15, 0, 4],
          pointBorderWidth: 0
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      }
    });

    var meta = chart.getDatasetMeta(0);
    var point = meta.data[0];
    expect(point.options.borderWidth).toBe(0);
  });

  it('should use the pointRadius setting over the radius setting', function() {
    var chart = window.acquireChart({
      type: 'radar',
      data: {
        datasets: [{
          data: [10, 15, 0, 4],
          pointRadius: 10,
          radius: 15,
        }, {
          data: [20, 20, 20, 20],
          radius: 20
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      }
    });

    var meta0 = chart.getDatasetMeta(0);
    var meta1 = chart.getDatasetMeta(1);
    expect(meta0.data[0].options.radius).toBe(10);
    expect(meta1.data[0].options.radius).toBe(20);
  });

  it('should return id for value scale', function() {
    var chart = window.acquireChart({
      type: 'radar',
      data: {
        datasets: [{
          data: [10, 15, 0, 4],
          pointBorderWidth: 0
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        scales: {
          test: {
            axis: 'r'
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta.vScale.id).toBe('test');
  });

  it('should not override tooltip title and label callbacks', async() => {
    const chart = window.acquireChart({
      type: 'radar',
      data: {
        labels: ['Label 1', 'Label 2'],
        datasets: [{
          data: [21, 79],
          label: 'Dataset 1'
        }, {
          data: [33, 67],
          label: 'Dataset 2'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
      }
    });
    const {tooltip} = chart;
    const point = chart.getDatasetMeta(0).data[0];

    await triggerMouseEvent(chart, 'mousemove', point);

    expect(tooltip.title).toEqual(['Label 1']);
    expect(tooltip.body).toEqual([{
      before: [],
      lines: ['Dataset 1: 21'],
      after: []
    }]);

    chart.options.plugins.tooltip = {mode: 'dataset'};
    chart.update();
    await triggerMouseEvent(chart, 'mousemove', point);

    expect(tooltip.title).toEqual(['Dataset 1']);
    expect(tooltip.body).toEqual([{
      before: [],
      lines: ['Label 1: 21'],
      after: []
    }, {
      before: [],
      lines: ['Label 2: 79'],
      after: []
    }]);
  });

  it('should cover all values with the r axis when parsing is disabled', () => {
    const chart = window.acquireChart({
      type: 'radar',
      data: {
        labels: ['a', 'b', 'c', 'd'],
        datasets: [{
          data: [{r: 3}, {r: 9}, {r: 1}, {r: 5}]
        }]
      },
      options: {
        parsing: false
      }
    });
    const {r} = chart.scales;

    expect([r.min, r.max]).toEqual([1, 9]);

    chart.data.labels.push('e', 'f');
    chart.data.datasets[0].data.push({r: 10}, {r: 5});
    chart.update();

    expect([r.min, r.max]).toEqual([1, 10]);
  });
});
