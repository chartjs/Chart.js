describe('Chart.controllers.doughnut', function() {
  it('should be registered as dataset controller', function() {
    expect(typeof Chart.controllers.doughnut).toBe('function');
    expect(typeof Chart.controllers.pie).toBe('function');
  });

  it('should be constructed', function() {
    var chart = window.acquireChart({
      type: 'doughnut',
      data: {
        datasets: [{
          data: []
        }],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta.type).toBe('doughnut');
    expect(meta.controller).not.toBe(undefined);
    expect(meta.controller.index).toBe(0);
    expect(meta.data).toEqual([]);

    meta.controller.updateIndex(1);
    expect(meta.controller.index).toBe(1);
  });

  it('should create arc elements for each data item during initialization', function() {
    var chart = window.acquireChart({
      type: 'doughnut',
      data: {
        datasets: [{
          data: [10, 15, 0, 4]
        }],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta.data.length).toBe(4); // 4 arcs created
    expect(meta.data[0] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[1] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[2] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[3] instanceof Chart.elements.ArcElement).toBe(true);
  });

  it('should default arc spacingMode to angular', function() {
    var chart = window.acquireChart({
      type: 'doughnut',
      data: {
        datasets: [{
          data: [10, 20]
        }],
        labels: ['a', 'b']
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta.data[0].options.spacingMode).toBe('angular');
    expect(meta.data[1].options.spacingMode).toBe('angular');
  });

  it('should ignore the stack option', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [10, 15],
          stack: 'a'
        }],
        labels: ['a', 'b']
      }
    });

    chart.config.type = 'doughnut';
    chart.update();

    var meta = chart.getDatasetMeta(0);
    expect(meta.type).toBe('doughnut');
    expect(meta.data.length).toBe(2);

    chart.data.datasets[0].stack = 'b';
    chart.data.datasets[0].data.pop();
    chart.update();
    expect(meta.data.length).toBe(1);
  });

  it ('should reset and update elements', function() {
    var chart = window.acquireChart({
      type: 'doughnut',
      data: {
        datasets: [{
          data: [1, 2, 3, 4],
          hidden: true
        }, {
          data: [5, 6, 0, 7]
        }, {
          data: [8, 9, 10, 11]
        }],
        labels: ['label0', 'label1', 'label2', 'label3']
      },
      options: {
        plugins: {
          legend: false,
          title: false,
        },
        animation: {
          duration: 0,
          animateRotate: true,
          animateScale: false
        },
        cutout: '50%',
        rotation: 0,
        circumference: 360,
        elements: {
          arc: {
            backgroundColor: 'rgb(255, 0, 0)',
            borderColor: 'rgb(0, 0, 255)',
            borderWidth: 2
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(1);

    meta.controller.reset(); // reset first

    expect(meta.data.length).toBe(4);

    [
      {c: 0},
      {c: 0},
      {c: 0},
      {c: 0}
    ].forEach(function(expected, i) {
      expect(meta.data[i].x).toBeCloseToPixel(256);
      expect(meta.data[i].y).toBeCloseToPixel(256);
      expect(meta.data[i].outerRadius).toBeCloseToPixel(256);
      expect(meta.data[i].innerRadius).toBeCloseToPixel(192);
      expect(meta.data[i].circumference).toBeCloseTo(expected.c, 8);
      expect(meta.data[i].startAngle).toBeCloseToPixel(Math.PI * -0.5);
      expect(meta.data[i].endAngle).toBeCloseToPixel(Math.PI * -0.5);
      expect(meta.data[i].options).toEqual(expect.objectContaining({
        backgroundColor: 'rgb(255, 0, 0)',
        borderColor: 'rgb(0, 0, 255)',
        borderWidth: 2
      }));
    });

    chart.update();

    [
      {c: 1.7453292519, s: -1.5707963267, e: 0.1745329251},
      {c: 2.0943951023, s: 0.1745329251, e: 2.2689280275},
      {c: 0, s: 2.2689280275, e: 2.2689280275},
      {c: 2.4434609527, s: 2.2689280275, e: 4.7123889803}
    ].forEach(function(expected, i) {
      expect(meta.data[i].x).toBeCloseToPixel(256);
      expect(meta.data[i].y).toBeCloseToPixel(256);
      expect(meta.data[i].outerRadius).toBeCloseToPixel(256);
      expect(meta.data[i].innerRadius).toBeCloseToPixel(192);
      expect(meta.data[i].circumference).toBeCloseTo(expected.c, 8);
      expect(meta.data[i].startAngle).toBeCloseTo(expected.s, 8);
      expect(meta.data[i].endAngle).toBeCloseTo(expected.e, 8);
      expect(meta.data[i].options).toEqual(expect.objectContaining({
        backgroundColor: 'rgb(255, 0, 0)',
        borderColor: 'rgb(0, 0, 255)',
        borderWidth: 2
      }));
    });

    // Change the amount of data and ensure that arcs are updated accordingly
    chart.data.datasets[1].data = [1, 2]; // remove 2 elements from dataset 0
    chart.update();

    expect(meta.data.length).toBe(2);
    expect(meta.data[0] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[1] instanceof Chart.elements.ArcElement).toBe(true);

    // Add data
    chart.data.datasets[1].data = [1, 2, 3, 4];
    chart.update();

    expect(meta.data.length).toBe(4);
    expect(meta.data[0] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[1] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[2] instanceof Chart.elements.ArcElement).toBe(true);
    expect(meta.data[3] instanceof Chart.elements.ArcElement).toBe(true);
  });

  it ('should rotate and limit circumference', function() {
    var chart = window.acquireChart({
      type: 'doughnut',
      data: {
        datasets: [{
          data: [2, 4],
          hidden: true
        }, {
          data: [1, 3]
        }, {
          data: [1, 0]
        }],
        labels: ['label0', 'label1', 'label2']
      },
      options: {
        plugins: {
          legend: false,
          title: false,
        },
        cutout: '50%',
        rotation: 270,
        circumference: 90,
        elements: {
          arc: {
            backgroundColor: 'rgb(255, 0, 0)',
            borderColor: 'rgb(0, 0, 255)',
            borderWidth: 2
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(1);

    expect(meta.data.length).toBe(2);

    // Only startAngle, endAngle and circumference should be different.
    [
      {c: Math.PI / 8, s: Math.PI, e: Math.PI + Math.PI / 8},
      {c: 3 * Math.PI / 8, s: Math.PI + Math.PI / 8, e: Math.PI + Math.PI / 2}
    ].forEach(function(expected, i) {
      expect(meta.data[i].x).toBeCloseToPixel(512);
      expect(meta.data[i].y).toBeCloseToPixel(512);
      expect(meta.data[i].outerRadius).toBeCloseToPixel(512);
      expect(meta.data[i].innerRadius).toBeCloseToPixel(384);
      expect(meta.data[i].circumference).toBeCloseTo(expected.c, 8);
      expect(meta.data[i].startAngle).toBeCloseTo(expected.s, 8);
      expect(meta.data[i].endAngle).toBeCloseTo(expected.e, 8);
    });
  });

  describe('cutout in pixels', function() {
    function createArc(options) {
      var chart = window.acquireChart({
        type: 'doughnut',
        data: {
          datasets: [{
            data: [1]
          }],
          labels: ['label0']
        },
        options: {
          plugins: {
            legend: false,
            title: false
          },
          elements: {
            arc: {
              borderWidth: 0
            }
          },
          ...options
        }
      });

      return chart.getDatasetMeta(0).data[0];
    }

    it('should be the inner radius of a full circle', function() {
      var arc = createArc({cutout: 100});

      expect(arc.outerRadius).toBeCloseToPixel(256);
      expect(arc.innerRadius).toBeCloseToPixel(100);
    });

    it('should be the inner radius when the circumference is limited', function() {
      var arc = createArc({cutout: 100, rotation: 270, circumference: 90});

      expect(arc.outerRadius).toBeCloseToPixel(512);
      expect(arc.innerRadius).toBeCloseToPixel(100);
    });

    it('should be the inner radius when the radius is set', function() {
      var arc = createArc({cutout: 100, radius: '60%'});

      expect(arc.outerRadius).toBeCloseToPixel(154);
      expect(arc.innerRadius).toBeCloseToPixel(100);
    });

    it('should not be larger than the outer radius', function() {
      var arc = createArc({cutout: 200, radius: 150});

      expect(arc.outerRadius).toBeCloseToPixel(150);
      expect(arc.innerRadius).toBeCloseToPixel(150);
    });

    it('should fill the chart area with a narrow arc', function() {
      var arc = createArc({cutout: 120, rotation: -10, circumference: 20});

      expect(arc.innerRadius).toBeCloseToPixel(120);
      expect(arc.y - arc.outerRadius).toBeCloseToPixel(0);
      expect(arc.y - arc.innerRadius * Math.cos(Math.PI / 18)).toBeCloseToPixel(512);
    });

    it.each([2000, '200%'])('should limit a cutout of %s to the outer radius of a narrow arc', function(cutout) {
      var arc = createArc({cutout, rotation: 30, circumference: 30});

      expect(arc.outerRadius).toBeCloseToPixel(512 / (Math.cos(Math.PI / 6) - Math.cos(Math.PI / 3)));
      expect(arc.innerRadius).toBeCloseToPixel(arc.outerRadius);
    });
  });

  it('should treat negative values as positive', function() {
    var chart = window.acquireChart({
      type: 'doughnut',
      data: {
        datasets: [{
          data: [-1, -3]
        }],
        labels: ['label0', 'label1']
      },
      options: {
        plugins: {
          legend: false,
          title: false
        },
        cutout: '50%',
        rotation: 270,
        circumference: 90,
        elements: {
          arc: {
            backgroundColor: 'rgb(255, 0, 0)',
            borderColor: 'rgb(0, 0, 255)',
            borderWidth: 2
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(0);

    expect(meta.data.length).toBe(2);

    // Only startAngle, endAngle and circumference should be different.
    [
      {c: Math.PI / 8, s: Math.PI, e: Math.PI + Math.PI / 8},
      {c: 3 * Math.PI / 8, s: Math.PI + Math.PI / 8, e: Math.PI + Math.PI / 2}
    ].forEach(function(expected, i) {
      expect(meta.data[i].circumference).toBeCloseTo(expected.c, 8);
      expect(meta.data[i].startAngle).toBeCloseTo(expected.s, 8);
      expect(meta.data[i].endAngle).toBeCloseTo(expected.e, 8);
    });
  });

  it ('should draw all arcs', function() {
    var chart = window.acquireChart({
      type: 'doughnut',
      data: {
        datasets: [{
          data: [10, 15, 0, 4]
        }],
        labels: ['label0', 'label1', 'label2', 'label3']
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

  it ('should calculate radiuses based on the border widths of the visible outermost dataset', function() {
    var chart = window.acquireChart({
      type: 'doughnut',
      data: {
        datasets: [{
          data: [2, 4],
          borderWidth: 4,
          hidden: true
        }, {
          data: [1, 3],
          borderWidth: 8
        }, {
          data: [1, 0],
          borderWidth: 12
        }],
        labels: ['label0', 'label1']
      },
      options: {
        plugins: {
          legend: false,
          title: false
        }
      }
    });

    chart.update();

    var controller = chart.getDatasetMeta(0).controller;
    expect(chart.chartArea.bottom - chart.chartArea.top).toBe(512);

    expect(controller.getMaxBorderWidth()).toBe(8);
    expect(controller.outerRadius).toBe(252);
    expect(controller.innerRadius).toBe(189);

    controller = chart.getDatasetMeta(1).controller;
    expect(controller.getMaxBorderWidth()).toBe(8);
    expect(controller.outerRadius).toBe(252);
    expect(controller.innerRadius).toBe(189);

    controller = chart.getDatasetMeta(2).controller;
    expect(controller.getMaxBorderWidth()).toBe(8);
    expect(controller.outerRadius).toBe(189);
    expect(controller.innerRadius).toBe(126);
  });

  it.each(['doughnut', 'pie'])('should draw a %s arc hidden by hide(datasetIndex, dataIndex) until its animation ends', function(type) {
    const chart = window.acquireChart({
      type,
      data: {
        labels: ['a', 'b', 'c'],
        datasets: [{data: [1, 2, 3]}]
      },
      options: {
        animation: {duration: 1000, easing: 'linear'}
      }
    });
    chart.stop();
    chart.update('none');

    const arc = chart.getDatasetMeta(0).data[1];
    const circumference = arc.circumference;
    const fill = vi.spyOn(chart.ctx, 'fill');
    const drawAt = (position) => {
      chart.getDatasetMeta(0).data.forEach((element) => {
        Object.values(element.$animations).forEach((animation) => {
          animation.tick(animation._start + animation._duration * position);
        });
      });
      fill.mockClear();
      chart.getDatasetMeta(0).controller.draw();
      return fill.mock.calls.length;
    };

    chart.hide(0, 1);
    expect(drawAt(0.5)).toBe(3);
    expect(arc.circumference).toBeCloseTo(circumference / 2);

    expect(drawAt(1)).toBe(2);
    expect(arc.circumference).toBe(0);

    chart.show(0, 1);
    expect(drawAt(0.5)).toBe(3);
    expect(arc.circumference).toBeCloseTo(circumference / 2);
    chart.stop();
  });

  it('should not draw an arc hidden by hide(datasetIndex, dataIndex) when animations are disabled', function() {
    const chart = window.acquireChart({
      type: 'doughnut',
      data: {
        labels: ['a', 'b', 'c'],
        datasets: [{data: [1, 2, 3]}]
      },
      options: {animation: false}
    });
    const fill = vi.spyOn(chart.ctx, 'fill');

    chart.hide(0, 1);
    fill.mockClear();
    chart.getDatasetMeta(0).controller.draw();

    expect(fill).toHaveBeenCalledTimes(2);
  });

  describe('Interactions', function() {
    let chart;

    beforeEach(function() {
      chart = window.acquireChart({
        type: 'doughnut',
        data: {
          labels: ['label1', 'label2', 'label3', 'label4'],
          datasets: [{
            data: [10, 15, 0, 4]
          }]
        },
        options: {
          cutout: '50%',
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

    it ('should handle default hover styles', async function() {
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

    it ('should handle hover styles defined via dataset properties', async function() {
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

    it ('should handle hover styles defined via element options', async function() {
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

  describe('hover offset', function() {
    function createChart(...datasets) {
      return window.acquireChart({
        type: 'doughnut',
        data: {
          labels: ['a', 'b', 'c'],
          datasets: datasets.map((dataset) => ({data: [30, 5, 10], ...dataset}))
        },
        options: {animation: false}
      });
    }

    function getRadii(chart) {
      return chart.data.datasets.map((_, i) => {
        const {innerRadius, outerRadius} = chart.getDatasetMeta(i).controller;
        return {innerRadius, outerRadius};
      });
    }

    const none = {};
    const offset = {offset: 30};
    const hoverOffset = {hoverOffset: 30};

    it.each([
      ['a number', [hoverOffset], [offset]],
      ['an array', [{hoverOffset: [0, 30, 0]}], [offset]],
      ['a function', [{hoverOffset: () => 30}], [offset]],
      ['a hover offset smaller than the offset', [{offset: 30, hoverOffset: 10}], [offset]],
      ['the outer dataset only', [hoverOffset, none], [offset, offset]],
      ['the inner dataset only', [none, hoverOffset], [offset, offset]],
      ['a hidden dataset', [none, {...hoverOffset, hidden: true}], [none, {hidden: true}]],
    ])('should reserve the same space as offset for %s', function(_, datasets, expected) {
      expect(getRadii(createChart(...datasets))).toEqual(getRadii(createChart(...expected)));
    });

    it('should not change the radius when hovered', function() {
      const chart = createChart(hoverOffset, none);
      const radii = getRadii(chart);

      chart.setActiveElements([{datasetIndex: 0, index: 0}]);
      chart.update();

      expect(chart.getDatasetMeta(0).data[0].options.offset).toBe(30);
      expect(getRadii(chart)).toEqual(radii);
    });

    it.each([
      ['a changed option', [none, offset], (chart) => {
        chart.data.datasets[1].offset = 10;
        chart.update();
      }, [none, {offset: 10}]],
      ['an added option', [none, none], (chart) => {
        chart.data.datasets[1].hoverOffset = 30;
        chart.update();
      }, [none, hoverOffset]],
      ['removed data', [none, {hoverOffset: [0, 0, 30]}], (chart) => {
        chart.data.datasets[1].data.pop();
        chart.update();
      }, [none, none]],
      ['a dataset hidden and shown again', [none, hoverOffset], (chart) => {
        chart.hide(1);
        chart.data.datasets[1].hoverOffset = 10;
        chart.show(1);
      }, [none, {hoverOffset: 10}]],
    ])('should reserve the current space after %s', function(_, datasets, change, expected) {
      const chart = createChart(...datasets);
      change(chart);
      expect(getRadii(chart)).toEqual(getRadii(createChart(...expected)));
    });

    it('should reserve the current space after a resize', function() {
      const chart = createChart(none, {hoverOffset: (ctx) => ctx.chart.width / 10});
      const expected = createChart(none, {hoverOffset: 20});

      chart.resize(200, 200);
      expected.resize(200, 200);

      expect(getRadii(chart)).toEqual(getRadii(expected));
    });

    it('should reserve the current space when only one controller is updated', function() {
      let size = 0;
      const chart = createChart(none, {hoverOffset: () => size});

      size = 30;
      chart.getDatasetMeta(1).controller.update();

      expect(getRadii(chart)[1]).toEqual(getRadii(createChart(none, hoverOffset))[1]);
    });

    it('should not resolve the other hover options before the hover', function() {
      const hoverBackgroundColor = vi.fn(() => 'red');
      createChart({...hoverOffset, hoverBackgroundColor});

      expect(hoverBackgroundColor).not.toHaveBeenCalled();
    });
  });

  it('should keep an arc hovered up to the edge that hoverOffset moves outward', async() => {
    const chart = window.acquireChart({
      type: 'doughnut',
      data: {
        labels: ['a', 'b', 'c'],
        datasets: [{data: [1, 1, 2], hoverOffset: 60}]
      },
      options: {animation: false, radius: 150}
    });
    const arc = chart.getDatasetMeta(0).data[2];
    const pointAt = (radius) => ({x: arc.x - radius, y: arc.y});
    const {innerRadius, outerRadius} = arc;

    await triggerMouseEvent(chart, 'mousemove', pointAt(outerRadius + 10));
    expect(chart.getActiveElements()).toEqual([]);

    // The hovered arc is drawn from innerRadius + 30 to outerRadius + 30.
    for (const radius of [outerRadius - 5, outerRadius + 10, outerRadius + 25, innerRadius + 5]) {
      await triggerMouseEvent(chart, 'mousemove', pointAt(radius));
      expect(chart.getActiveElements(), `${radius}`).toEqual([expect.objectContaining({index: 2})]);
    }

    await triggerMouseEvent(chart, 'mousemove', pointAt(outerRadius + 35));
    expect(chart.getActiveElements()).toEqual([]);
  });

  it('should not override tooltip title and label callbacks', async() => {
    const chart = window.acquireChart({
      type: 'doughnut',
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
