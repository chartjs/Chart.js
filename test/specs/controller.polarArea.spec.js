describe('Chart.controllers.polarArea', function() {
  it('should update the scale correctly when data visibility is changed', function() {
    var expectedScaleMax = 1;
    var chart = window.acquireChart({
      type: 'polarArea',
      data: {
        datasets: [
          {data: [100]}
        ],
        labels: ['x']
      }
    });

    chart.toggleDataVisibility(0);
    chart.update();

    expect(chart.scales.r.max).toBe(expectedScaleMax);
  });

  it('should be registered as dataset controller', function() {
    expect(typeof Chart.controllers.polarArea).toBe('function');
  });

  it('should be constructed', function() {
    var chart = window.acquireChart({
      type: 'polarArea',
      data: {
        datasets: [
          {data: []},
          {data: []}
        ],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.type).toEqual('polarArea');
    expect(meta.data).toEqual([]);
    expect(meta.hidden).toBe(null);
    expect(meta.controller).not.toBe(undefined);
    expect(meta.controller.index).toBe(1);

    meta.controller.updateIndex(0);
    expect(meta.controller.index).toBe(0);
  });

  it('should create arc elements for each data item during initialization', function() {
    var chart = window.acquireChart({
      type: 'polarArea',
      data: {
        datasets: [
          {data: []},
          {data: [10, 15, 0, -4]}
        ],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.data.length).toBe(4); // 4 arcs created
    expect(meta.data[0] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[1] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[2] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[3] instanceof Chart.elements.ArcElement).toBe(true);
  });

  it('should default arc spacingMode to proportional', function() {
    var chart = window.acquireChart({
      type: 'polarArea',
      data: {
        datasets: [{
          data: [10, 20]
        }],
        labels: ['a', 'b']
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta.data[0].options.spacingMode).toBe('proportional');
    expect(meta.data[1].options.spacingMode).toBe('proportional');
  });

  it('should respect chart-level spacingMode override', function() {
    var chart = window.acquireChart({
      type: 'polarArea',
      data: {
        datasets: [{
          data: [10, 20]
        }],
        labels: ['a', 'b']
      },
      options: {
        spacing: 12,
        spacingMode: 'parallel'
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta.data[0].options.spacingMode).toBe('parallel');
    expect(meta.data[1].options.spacingMode).toBe('parallel');
    expect(meta.data[0].options.spacing).toBe(12);
    expect(meta.data[1].options.spacing).toBe(12);
  });

  it('should draw all elements', function() {
    var chart = window.acquireChart({
      type: 'polarArea',
      data: {
        datasets: [{
          data: [10, 15, 0, -4],
          label: 'dataset2'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      }
    });

    var meta = chart.getDatasetMeta(0);

    vi.spyOn(meta.data[0], 'draw').mockImplementation(() => {});
    vi.spyOn(meta.data[1], 'draw').mockImplementation(() => {});
    vi.spyOn(meta.data[2], 'draw').mockImplementation(() => {});
    vi.spyOn(meta.data[3], 'draw').mockImplementation(() => {});

    chart.update();

    expect(meta.data[0].draw.mock.calls.length).toBe(1);
    expect(meta.data[1].draw.mock.calls.length).toBe(1);
    expect(meta.data[2].draw.mock.calls.length).toBe(1);
    expect(meta.data[3].draw.mock.calls.length).toBe(1);
  });

  it('should update elements when modifying data', function() {
    var chart = window.acquireChart({
      type: 'polarArea',
      data: {
        datasets: [{
          data: [10, 15, 0, -4],
          label: 'dataset2'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        showLine: true,
        plugins: {
          legend: false,
          title: false
        },
        elements: {
          arc: {
            backgroundColor: 'rgb(255, 0, 0)',
            borderColor: 'rgb(0, 255, 0)',
            borderWidth: 1.2
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta.data.length).toBe(4);

    [
      {o: 174, s: -0.5 * Math.PI, e: 0},
      {o: 236, s: 0, e: 0.5 * Math.PI},
      {o: 51, s: 0.5 * Math.PI, e: Math.PI},
      {o: 0, s: Math.PI, e: 1.5 * Math.PI}
    ].forEach(function(expected, i) {
      expect(meta.data[i].x, `${i}`).toBeCloseToPixel(256);
      expect(meta.data[i].y, `${i}`).toBeCloseToPixel(256);
      expect(meta.data[i].innerRadius, `${i}`).toBeCloseToPixel(0);
      expect(meta.data[i].outerRadius, `${i}`).toBeCloseToPixel(expected.o);
      expect(meta.data[i].startAngle, `${i}`).toBe(expected.s);
      expect(meta.data[i].endAngle, `${i}`).toBe(expected.e);
      expect(meta.data[i].options, `${i}`).toEqual(expect.objectContaining({
        backgroundColor: 'rgb(255, 0, 0)',
        borderColor: 'rgb(0, 255, 0)',
        borderWidth: 1.2
      }));
    });

    // arc styles
    chart.data.datasets[0].backgroundColor = 'rgb(128, 129, 130)';
    chart.data.datasets[0].borderColor = 'rgb(56, 57, 58)';
    chart.data.datasets[0].borderWidth = 1.123;

    chart.update();

    for (var i = 0; i < 4; ++i) {
      expect(meta.data[i].options.backgroundColor).toBe('rgb(128, 129, 130)');
      expect(meta.data[i].options.borderColor).toBe('rgb(56, 57, 58)');
      expect(meta.data[i].options.borderWidth).toBe(1.123);
    }

    chart.update();

    expect(meta.data[0].x).toBeCloseToPixel(256);
    expect(meta.data[0].y).toBeCloseToPixel(256);
    expect(meta.data[0].innerRadius).toBeCloseToPixel(0);
    expect(meta.data[0].outerRadius).toBeCloseToPixel(174);
  });

  it('should update elements with start angle from options', function() {
    var chart = window.acquireChart({
      type: 'polarArea',
      data: {
        datasets: [{
          data: [10, 15, 0, -4],
          label: 'dataset2'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        showLine: true,
        plugins: {
          legend: false,
          title: false,
        },
        scales: {
          r: {
            startAngle: 90, // default is 0
          }
        },
        elements: {
          arc: {
            backgroundColor: 'rgb(255, 0, 0)',
            borderColor: 'rgb(0, 255, 0)',
            borderWidth: 1.2
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta.data.length).toBe(4);

    [
      {o: 174, s: 0, e: 0.5 * Math.PI},
      {o: 236, s: 0.5 * Math.PI, e: Math.PI},
      {o: 51, s: Math.PI, e: 1.5 * Math.PI},
      {o: 0, s: 1.5 * Math.PI, e: 2.0 * Math.PI}
    ].forEach(function(expected, i) {
      expect(meta.data[i].x, `${i}`).toBeCloseToPixel(256);
      expect(meta.data[i].y, `${i}`).toBeCloseToPixel(256);
      expect(meta.data[i].innerRadius, `${i}`).toBeCloseToPixel(0);
      expect(meta.data[i].outerRadius, `${i}`).toBeCloseToPixel(expected.o);
      expect(meta.data[i].startAngle, `${i}`).toBe(expected.s);
      expect(meta.data[i].endAngle, `${i}`).toBe(expected.e);
      expect(meta.data[i].options, `${i}`).toEqual(expect.objectContaining({
        backgroundColor: 'rgb(255, 0, 0)',
        borderColor: 'rgb(0, 255, 0)',
        borderWidth: 1.2
      }));
    });
  });

  it('should handle number of data point changes in update', function() {
    var chart = window.acquireChart({
      type: 'polarArea',
      data: {
        datasets: [{
          data: [10, 15, 0, -4],
          label: 'dataset2'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        showLine: true,
        elements: {
          arc: {
            backgroundColor: 'rgb(255, 0, 0)',
            borderColor: 'rgb(0, 255, 0)',
            borderWidth: 1.2
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta.data.length).toBe(4);

    // remove 2 items
    chart.data.labels = ['label1', 'label2'];
    chart.data.datasets[0].data = [1, 2];
    chart.update();

    expect(meta.data.length).toBe(2);
    expect(meta.data[0] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[1] instanceof Chart.elements.ArcElement).toBe(true);

    // add 3 items
    chart.data.labels = ['label1', 'label2', 'label3', 'label4', 'label5'];
    chart.data.datasets[0].data = [1, 2, 3, 4, 5];
    chart.update();

    expect(meta.data.length).toBe(5);
    expect(meta.data[0] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[1] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[2] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[3] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[4] instanceof Chart.elements.ArcElement).toBe(true);
  });

  describe('Stacking', function() {
    function acquireStackedChart(datasets, scale) {
      return window.acquireChart({
        type: 'polarArea',
        data: {datasets, labels: ['a', 'b', 'c', 'd']},
        options: {scales: {r: {stacked: true, ...scale}}}
      });
    }

    function getValuesOfRadii(chart) {
      const scale = chart.scales.r;
      return chart.data.datasets.map((_dataset, i) => chart.getDatasetMeta(i).data.map((arc) =>
        [arc.innerRadius, arc.outerRadius].map((radius) => +scale.getValueForDistanceFromCenter(radius).toFixed(6))
      ));
    }

    it('should draw each arc on top of the arcs of the datasets below', function() {
      const chart = acquireStackedChart([{data: [10, 20]}, {data: [5, 10]}, {data: [1, 2]}]);

      expect(chart.scales.r.max).toBeGreaterThanOrEqual(32);
      expect(getValuesOfRadii(chart)).toEqual([
        [[0, 10], [0, 20]],
        [[10, 15], [20, 30]],
        [[15, 16], [30, 32]]
      ]);

      chart.hide(1);
      expect(getValuesOfRadii(chart)[2]).toEqual([[10, 11], [20, 22]]);
    });

    it('should follow a change of the option', function() {
      const chart = acquireStackedChart([{data: [10]}, {data: [5]}], {stacked: false});
      expect(getValuesOfRadii(chart)).toEqual([[[0, 10]], [[0, 5]]]);

      chart.options.scales.r.stacked = true;
      chart.update();
      expect(getValuesOfRadii(chart)).toEqual([[[0, 10]], [[10, 15]]]);
    });

    it('should stack only the datasets of the same group', function() {
      const chart = acquireStackedChart([{data: [10], stack: 'a'}, {data: [5], stack: 'b'}, {data: [1], stack: 'a'}]);
      expect(getValuesOfRadii(chart)).toEqual([[[0, 10]], [[0, 5]], [[10, 11]]]);
    });

    it('should stack negative values separately, unless the mode is single', function() {
      const datasets = [{data: [5]}, {data: [-3]}, {data: [2]}];
      expect(getValuesOfRadii(acquireStackedChart(datasets))).toEqual([[[0, 5]], [[-3, 0]], [[5, 7]]]);

      const chart = acquireStackedChart(datasets, {stacked: 'single'});
      expect(getValuesOfRadii(chart)).toEqual([[[0, 5]], [[2, 5]], [[2, 4]]]);
      expect(chart.scales.r.min).toBe(0);
      expect(chart.scales.r.max).toBe(5);
    });

    it('should collapse the arcs of a dataset that gets hidden', function() {
      const chart = acquireStackedChart([{data: [10]}, {data: [5]}], {reverse: true, max: 20});
      const arc = chart.getDatasetMeta(1).data[0];

      chart.hide(1);
      expect([arc.innerRadius, arc.outerRadius]).toEqual([0, 0]);

      chart.hide(0);
      expect(chart.getDatasetMeta(0).data[0].endAngle).toBeCloseTo(1.5 * Math.PI);
    });

    it('should collapse the arcs of a slice that gets hidden', function() {
      const chart = acquireStackedChart([{data: [10, 20]}, {data: [5, 10]}]);
      const arc = chart.getDatasetMeta(1).data[0];

      chart.toggleDataVisibility(0);
      chart.update();
      expect([arc.innerRadius, arc.outerRadius]).toEqual([0, 0]);
      expect(getValuesOfRadii(chart)[1][1]).toEqual([20, 30]);
    });

    it('should have an inner radius for a value that is null', function() {
      const chart = acquireStackedChart([{data: [10, null]}, {data: [5, 10]}]);
      expect(chart.getDatasetMeta(0).data[1].innerRadius).toBe(0);
      expect(getValuesOfRadii(chart)[1]).toEqual([[10, 15], [0, 10]]);
    });

    it('should have an inner radius on a scale without a range', function() {
      const chart = acquireStackedChart([{data: [5]}, {data: [5]}], {min: 5, max: 5});
      expect(chart.getDatasetMeta(1).data[0].innerRadius).toBe(0);
    });

    it('should start the animation of the scale at the center', function() {
      const chart = acquireStackedChart([{data: [10]}, {data: [5]}]);
      const arc = chart.getDatasetMeta(1).data[0];

      chart.options.animation = {animateScale: true};
      chart.update('none');
      chart.reset();
      expect([arc.innerRadius, arc.outerRadius]).toEqual([0, 0]);
    });

    it('should draw no arc below the minimum of the scale', function() {
      const chart = acquireStackedChart([{data: [5]}, {data: [10]}], {min: 8});
      expect(getValuesOfRadii(chart)).toEqual([[[8, 8]], [[8, 15]]]);
    });

    it('should stack from the outside on a reversed scale', function() {
      const chart = acquireStackedChart([{data: [10]}, {data: [5]}], {reverse: true, max: 20});
      expect(getValuesOfRadii(chart)).toEqual([[[10, 0]], [[15, 10]]]);
    });

    it('should draw objects that are added after another dataset is cut', function() {
      const chart = window.acquireChart({
        type: 'polarArea',
        data: {labels: ['a', 'b', 'c', 'd'], datasets: [{data: [{r: 10}, {r: 20}]}, {data: [{r: 5}, {r: 6}]}]},
        options: {parsing: false, animation: {duration: 0}, scales: {r: {stacked: true}}}
      });

      chart.data.datasets[1].data.length = 1;
      chart.data.datasets[0].data.push({r: 30});
      chart.update('none');
      expect(getValuesOfRadii(chart)).toEqual([[[0, 10], [0, 20], [0, 30]], [[10, 15]]]);
    });

    it('should align the slices of datasets with a different number of values', function() {
      class CustomPolarArea extends Chart.controllers.polarArea {}
      CustomPolarArea.id = 'customPolarArea';
      Chart.register(CustomPolarArea);

      const chart = acquireStackedChart([{data: [1, 2, 3, 4]}, {data: [5, 6]}]);
      const customChart = window.acquireChart({...chart.config._config, type: 'customPolarArea'});
      Chart.unregister(CustomPolarArea);

      [chart, customChart].forEach((current) => {
        const [below, above] = [0, 1].map((i) => current.getDatasetMeta(i).data);
        expect(above.map(({startAngle, endAngle}) => [startAngle, endAngle]))
          .toEqual(below.slice(0, 2).map(({startAngle, endAngle}) => [startAngle, endAngle]));
      });
    });
  });

  describe('Interactions', function() {
    let chart;

    beforeEach(function() {
      chart = window.acquireChart({
        type: 'polarArea',
        data: {
          labels: ['label1', 'label2', 'label3', 'label4'],
          datasets: [{
            data: [10, 15, 0, 4]
          }]
        },
        options: {
          cutoutPercentage: 0,
          elements: {
            arc: {
              backgroundColor: 'rgb(100, 150, 200)',
              borderColor: 'rgb(50, 100, 150)',
              borderWidth: 2,
            }
          }
        }
      });
    });

    it('should handle default hover styles', async function() {
      var arc = chart.getDatasetMeta(0).data[0];

      await triggerMouseEvent(chart, 'mousemove', arc);
      expect(arc.options.backgroundColor).toBe('#3187DD');
      expect(arc.options.borderColor).toBe('#175A9D');
      expect(arc.options.borderWidth).toBe(2);

      await triggerMouseEvent(chart, 'mouseout', arc);
      expect(arc.options.backgroundColor).toBe('rgb(100, 150, 200)');
      expect(arc.options.borderColor).toBe('rgb(50, 100, 150)');
      expect(arc.options.borderWidth).toBe(2);
    });

    it('should handle hover styles defined via dataset properties', async function() {
      var arc = chart.getDatasetMeta(0).data[0];

      Chart.helpers.merge(chart.data.datasets[0], {
        hoverBackgroundColor: 'rgb(200, 100, 150)',
        hoverBorderColor: 'rgb(150, 50, 100)',
        hoverBorderWidth: 8.4,
      });

      chart.update();

      await triggerMouseEvent(chart, 'mousemove', arc);
      expect(arc.options.backgroundColor).toBe('rgb(200, 100, 150)');
      expect(arc.options.borderColor).toBe('rgb(150, 50, 100)');
      expect(arc.options.borderWidth).toBe(8.4);

      await triggerMouseEvent(chart, 'mouseout', arc);
      expect(arc.options.backgroundColor).toBe('rgb(100, 150, 200)');
      expect(arc.options.borderColor).toBe('rgb(50, 100, 150)');
      expect(arc.options.borderWidth).toBe(2);
    });

    it('should handle hover styles defined via element options', async function() {
      var arc = chart.getDatasetMeta(0).data[0];

      Chart.helpers.merge(chart.options.elements.arc, {
        hoverBackgroundColor: 'rgb(200, 100, 150)',
        hoverBorderColor: 'rgb(150, 50, 100)',
        hoverBorderWidth: 8.4,
      });

      chart.update();

      await triggerMouseEvent(chart, 'mousemove', arc);
      expect(arc.options.backgroundColor).toBe('rgb(200, 100, 150)');
      expect(arc.options.borderColor).toBe('rgb(150, 50, 100)');
      expect(arc.options.borderWidth).toBe(8.4);

      await triggerMouseEvent(chart, 'mouseout', arc);
      expect(arc.options.backgroundColor).toBe('rgb(100, 150, 200)');
      expect(arc.options.borderColor).toBe('rgb(50, 100, 150)');
      expect(arc.options.borderWidth).toBe(2);
    });
  });

  it('should not override tooltip title and label callbacks', async() => {
    const chart = window.acquireChart({
      type: 'polarArea',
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
});
