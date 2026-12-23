import DatasetController from '../../src/core/core.datasetController.js';

describe('core.datasetController.parse', function() {
  function controllerFor(data) {
    const controller = Object.create(DatasetController.prototype);
    const scale = (axis) => ({
      axis,
      getLabels: () => [],
      parse: (value) => value === null || value === undefined ? null : value
    });
    controller._cachedMeta = {
      iScale: scale('x'),
      vScale: scale('y'),
      xScale: scale('x'),
      yScale: scale('y'),
      _parsed: [],
      _sorted: true,
      _stacked: false
    };
    controller._data = data;
    controller._parsing = {xAxisKey: 'x', yAxisKey: 'y'};
    return controller;
  }

  it('should parse a null item in object data as missing values', function() {
    const controller = controllerFor([{x: 1, y: 2}, null, {x: 3, y: 4}]);

    controller.parse(0, 3);

    expect(controller._cachedMeta._parsed[1]).toEqual({x: null, y: null});
    expect(controller._cachedMeta._parsed[2]).toEqual({x: 3, y: 4});
  });

  it('should parse a null item in array data as missing values', function() {
    const controller = controllerFor([[1, 2], null, [3, 4]]);

    controller.parse(0, 3);

    expect(controller._cachedMeta._parsed[1]).toEqual({x: null, y: null});
    expect(controller._cachedMeta._parsed[2]).toEqual({x: 3, y: 4});
  });
});

describe('Chart.DatasetController shared options', function() {
  function createMockChart(config) {
    const ctx = createMockContext();
    const canvas = {
      width: 400,
      height: 200,
      style: {},
      getContext() {
        return ctx;
      },
    };
    ctx.canvas = canvas;
    ctx.setTransform = ctx.setTransform || (() => {});
    ctx.resetTransform = ctx.resetTransform || (() => {});
    return new Chart(canvas, {
      ...config,
      options: {
        responsive: false,
        ...config.options,
      },
      platform: Chart.platforms.BasicPlatform,
    });
  }

  it('updates shared options when update("none") is called', function() {
    for (const spec of [
      {type: 'line', prop: 'pointBackgroundColor', initial: 'blue', updated: 'green'},
      {type: 'scatter', prop: 'pointBackgroundColor', initial: 'blue', updated: 'green'},
      {type: 'bar', prop: 'backgroundColor', initial: 'blue', updated: 'green'},
      {type: 'doughnut', prop: 'backgroundColor', initial: 'blue', updated: 'green'},
    ]) {
      const chart = createMockChart({
        type: spec.type,
        data: {
          labels: ['a', 'b'],
          datasets: [{
            data: spec.type === 'scatter' ? [{x: 1, y: 10}, {x: 2, y: 20}] : [10, 20],
            [spec.prop]: spec.initial,
          }],
        },
      });

      const meta = chart.getDatasetMeta(0);
      expect(meta.data[0].options.backgroundColor).toBe(spec.initial);
      if (spec.type !== 'scatter') {
        expect(meta.data[0].options).toBe(meta.data[1].options);
      }

      chart.data.datasets[0][spec.prop] = spec.updated;
      chart.update('none');

      expect(meta.data[0].options.backgroundColor).toBe(spec.updated);
      expect(meta.data[1].options.backgroundColor).toBe(spec.updated);
      if (spec.type !== 'scatter') {
        expect(meta.data[0].options).toBe(meta.data[1].options);
      }
      chart.destroy();
    }
  });

  it('cancels active shared option animations for update("none") without affecting reset mode', function() {
    const chart = createMockChart({
      type: 'line',
      data: {
        labels: ['a', 'b'],
        datasets: [{
          data: [10, 20],
          pointBackgroundColor: 'blue',
          pointRadius: 3,
        }],
      },
    });

    const controller = chart.getDatasetMeta(0).controller;
    const sharedOptions = controller._sharedOptions;
    const staleAnim = new Chart.Animation({duration: 500, type: 'color'}, sharedOptions, 'backgroundColor', 'red');
    sharedOptions.$animations = {backgroundColor: staleAnim};
    Chart.animator.add(chart, [staleAnim]);
    Chart.animator._getAnims(chart).running = true;

    expect(staleAnim.active()).toBe(true);

    controller.updateSharedOptions(sharedOptions, 'none', {backgroundColor: 'green', radius: 6, $shared: true});

    expect(staleAnim.active()).toBe(false);
    expect(sharedOptions.backgroundColor).toBe('green');
    expect(sharedOptions.radius).toBe(6);

    // Ensure a subsequent animator frame drops the cancelled animation instead of overwriting.
    Chart.animator._update(Date.now() + 250);
    expect(sharedOptions.backgroundColor).toBe('green');

    const staleRadiusAnim = new Chart.Animation({duration: 500}, sharedOptions, 'radius', 12);
    sharedOptions.$animations = {radius: staleRadiusAnim};
    controller.updateSharedOptions(sharedOptions, 'reset', {radius: 4, $shared: true});

    expect(staleRadiusAnim.active()).toBe(true);
    expect(sharedOptions.radius).toBe(6);
    chart.destroy();
  });
});
