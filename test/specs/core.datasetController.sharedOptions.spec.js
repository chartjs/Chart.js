describe('Chart.DatasetController direct shared option updates', function() {
  it('keeps updated colors after an interrupted animation completes', async function() {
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
      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(meta.controller._sharedOptions.$animations.backgroundColor.active()).toBe(true);

      chart.data.datasets[0][spec.prop] = 'green';
      chart.update('none');
      expect(meta.data[0].options.backgroundColor).toBe('green');
      expect(meta.data[1].options.backgroundColor).toBe('green');

      await new Promise((resolve) => setTimeout(resolve, 900));
      expect(meta.data[0].options.backgroundColor).toBe('green');
      expect(meta.data[1].options.backgroundColor).toBe('green');
      chart.destroy();
    }
  });
});
