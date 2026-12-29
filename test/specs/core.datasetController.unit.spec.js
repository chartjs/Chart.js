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

describe('Chart.DatasetController object data', function() {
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
        animation: false,
        plugins: {legend: false, title: false},
        ...config.options,
      },
      platform: Chart.platforms.BasicPlatform,
    });
  }

  it.each(['doughnut', 'pie'])('should parse object data for %s charts', function(type) {
    const chart = createMockChart({
      type,
      data: {
        datasets: [{
          data: {a: 1, b: 2},
        }],
      },
    });

    const meta = chart.getDatasetMeta(0);
    expect(meta.data.length).toBe(2);
    expect(meta._parsed).toEqual([1, 2]);
    expect(meta.total).toBe(3);
    expect(meta.data[0].circumference).toBeCloseTo(Math.PI * 2 / 3, 6);
    expect(meta.data[1].circumference).toBeCloseTo(Math.PI * 4 / 3, 6);
    chart.destroy();
  });

  it.each(['polarArea', 'radar'])('should parse object data for %s charts', function(type) {
    const chart = createMockChart({
      type,
      data: {
        datasets: [{
          data: {a: 1, b: 2},
        }],
      },
    });

    const meta = chart.getDatasetMeta(0);
    expect(meta.data.length).toBe(2);
    expect(meta._parsed).toEqual([{r: 1}, {r: 2}]);
    if (type === 'polarArea') {
      expect(meta.data[0].outerRadius).toBeGreaterThan(0);
      expect(meta.data[1].outerRadius).toBeGreaterThan(meta.data[0].outerRadius);
    } else {
      expect(meta.data[0].skip).toBe(false);
      expect(meta.data[1].skip).toBe(false);
    }
    chart.destroy();
  });

  it.each([
    ['doughnut', {a: {value: 1}, b: {value: 2}}, [1, 2]],
    ['pie', {a: {value: 1}, b: {value: 2}}, [1, 2]],
    ['polarArea', {a: {r: 1}, b: {r: 2}}, [{r: 1}, {r: 2}]],
    ['radar', {a: {r: 1}, b: {r: 2}}, [{r: 1}, {r: 2}]],
  ])('should parse nested object values for %s charts', function(type, data, expected) {
    const chart = createMockChart({
      type,
      data: {
        datasets: [{data}],
      },
    });

    expect(chart.getDatasetMeta(0)._parsed).toEqual(expected);
    chart.destroy();
  });

  it.each(['doughnut', 'pie', 'polarArea', 'radar'])('should handle empty object data for %s charts', function(type) {
    const chart = createMockChart({
      type,
      data: {
        datasets: [{data: {}}],
      },
    });

    const meta = chart.getDatasetMeta(0);
    expect(meta.data).toEqual([]);
    expect(meta._parsed).toEqual([]);
    chart.destroy();
  });

  it.each([
    ['doughnut', [0, 2]],
    ['pie', [0, 2]],
    ['polarArea', [{r: null}, {r: 2}]],
    ['radar', [{r: null}, {r: 2}]],
  ])('should handle null values in object data for %s charts', function(type, expected) {
    const chart = createMockChart({
      type,
      data: {
        datasets: [{data: {a: null, b: 2}}],
      },
    });

    expect(chart.getDatasetMeta(0)._parsed).toEqual(expected);
    chart.destroy();
  });

  it.each(['x', 'y'])('should preserve cartesian object data on bar chart with indexAxis %s', function(indexAxis) {
    const chart = createMockChart({
      type: 'bar',
      data: {
        datasets: [{data: {a: 1, b: 2}}],
      },
      options: {indexAxis},
    });

    const meta = chart.getDatasetMeta(0);
    const vAxis = indexAxis === 'x' ? 'y' : 'x';
    expect(meta._parsed).toEqual([
      {[indexAxis]: 0, [vAxis]: 1},
      {[indexAxis]: 1, [vAxis]: 2},
    ]);
    expect(meta.iScale.getLabels()).toEqual(['a', 'b']);
    chart.destroy();
  });
});
