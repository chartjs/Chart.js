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

  it('cancels active shared option animations and applies direct updates in "none" and "reset" modes', function() {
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

    expect(staleRadiusAnim.active()).toBe(false);
    expect(sharedOptions.radius).toBe(4);
    chart.destroy();
  });
});
