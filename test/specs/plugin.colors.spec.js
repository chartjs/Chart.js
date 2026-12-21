describe('Plugin.colors', () => {
  for (const [type, data, expected] of [
    ['doughnut', new Uint8Array([1, 2]), ['rgb(54, 162, 235)', 'rgb(255, 99, 132)']],
    ['polarArea', new Float32Array([1, 2]), ['rgba(54, 162, 235, 0.5)', 'rgba(255, 99, 132, 0.5)']]
  ]) {
    it(`should assign colors to ${type} arcs with typed array data`, () => {
      const chart = window.acquireChart({
        type,
        data: {labels: ['A', 'B'], datasets: [{data}]},
        options: {plugins: {colors: {enabled: true}}}
      });

      const arcs = chart.getDatasetMeta(0).data;
      expect(arcs.map(arc => arc.options.backgroundColor)).toEqual(expected);
    });
  }

  describe('Plugin.colors.chartDefaults', () => {
    beforeAll(() => {
      Chart.defaults.backgroundColor = ['green', 'yellow'];
    });

    afterAll(() => {
      Chart.defaults.backgroundColor = 'rgba(0,0,0,0.1)';
    });

    it('should not use colors plugin when chart defaults are given', () => {
      const chart = window.acquireChart({
        type: 'bar',
        data: {
          datasets: [{
            data: [1, 10],
            label: 'dataset1'
          }],
          labels: ['label1', 'label2']
        },
        options: {
          plugins: {
            colors: {
              enabled: true
            }
          }
        }
      });

      const meta = chart.getDatasetMeta(0);
      expect(meta.data[0].options.backgroundColor).toBe('green');
      expect(meta.data[1].options.backgroundColor).toBe('yellow');
    });
  });
});
