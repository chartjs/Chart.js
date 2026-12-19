describe('Chart.DatasetController direct shared option updates', function() {
  it('keeps updated colors after an interrupted animation completes', function() {
    for (const spec of [
      {type: 'line', prop: 'pointBackgroundColor'},
      {type: 'bar', prop: 'backgroundColor'},
      {type: 'doughnut', prop: 'backgroundColor'},
    ]) {
      const chart = acquireChart({
        type: spec.type,
        data: {
          labels: ['a', 'b'],
          datasets: [{data: [10, 20], [spec.prop]: 'blue'}],
        },
        options: {
          responsive: false,
          animation: {duration: 800},
        },
      });
      const meta = chart.getDatasetMeta(0);
      expect(meta.data[0].options).toBe(meta.data[1].options);

      chart.data.datasets[0][spec.prop] = 'red';
      chart.update();
      Chart.animator._update(Date.now() + 150);
      expect(meta.controller._sharedOptions.$animations.backgroundColor.active()).toBe(true);

      chart.data.datasets[0][spec.prop] = 'green';
      chart.update('none');
      expect(meta.data[0].options.backgroundColor).toBe('green');
      expect(meta.data[1].options.backgroundColor).toBe('green');

      Chart.animator._update(Date.now() + 1100);
      expect(meta.data[0].options.backgroundColor).toBe('green');
      expect(meta.data[1].options.backgroundColor).toBe('green');
      chart.destroy();
    }
  });

  it('repaints after cancelling a running shared color animation', function() {
    const chart = acquireChart({
      type: 'bar',
      data: {labels: ['a', 'b'], datasets: [{data: [10, 20], backgroundColor: 'blue'}]},
      options: {animation: {duration: 1000}},
    });
    Chart.animator._update(Date.now() + 1500);

    chart.data.datasets[0].backgroundColor = 'red';
    chart.update();
    Chart.animator._update(Date.now() + 150);
    const draw = vi.spyOn(chart, 'draw');

    chart.data.datasets[0].data = [20, 2];
    chart.data.datasets[0].backgroundColor = 'green';
    chart.update('none');
    Chart.animator._update(Date.now() + 1100);

    expect(draw).toHaveBeenCalled();
    expect(chart.getDatasetMeta(0).data[0].options.backgroundColor).toBe('green');
    chart.destroy();
  });

  it('animates shared colors after new data is appended', function() {
    const chart = acquireChart({
      type: 'bar',
      data: {labels: ['a', 'b'], datasets: [{data: [10, 20], backgroundColor: 'blue'}]},
      options: {animation: {duration: 1000}},
    });
    Chart.animator._update(Date.now() + 1500);

    const dataset = chart.data.datasets[0];
    dataset.backgroundColor = 'red';
    chart.data.labels.push('c');
    dataset.data.push(30);
    chart.update();

    const sharedOptions = chart.getDatasetMeta(0).controller._sharedOptions;
    expect(sharedOptions.$animations.backgroundColor.active()).toBe(true);
    expect(sharedOptions.backgroundColor).not.toBe('red');
    chart.destroy();
  });

  it('keeps looping shared options animations running after update("none")', function() {
    const chart = acquireChart({
      type: 'line',
      data: {labels: ['a', 'b'], datasets: [{data: [10, 20], pointRadius: 2}]},
      options: {
        animation: {duration: 500},
        animations: {radius: {duration: 300, from: 2, to: 10, loop: true}},
      },
    });
    const sharedOptions = chart.getDatasetMeta(0).controller._sharedOptions;
    const radiusAnimation = sharedOptions.$animations.radius;
    expect(radiusAnimation._loop).toBe(true);
    expect(radiusAnimation.active()).toBe(true);

    chart.update('none');

    expect(radiusAnimation.active()).toBe(true);
    chart.destroy();
  });
});
