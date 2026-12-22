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

  describe('colors set in the defaults and overrides', () => {
    function createChart(type = 'bar') {
      return window.acquireChart({
        type,
        data: {labels: ['A', 'B'], datasets: [{data: [1, 2]}]},
        options: {plugins: {colors: {enabled: true}}}
      });
    }

    const red = 'rgb(255, 0, 0)';

    for (const [name, get] of [
      ['defaults.datasets.bar', () => Chart.defaults.datasets.bar],
      ['defaults.elements.bar', () => Chart.defaults.elements.bar],
      ['overrides.bar', () => Chart.overrides.bar],
    ]) {
      it(`should not use colors plugin when ${name} has a color`, () => {
        const target = get();
        target.backgroundColor = red;
        const chart = createChart();
        const color = chart.getDatasetMeta(0).data[0].options.backgroundColor;
        // undefined, not delete: element colors are accessors that fall back to Chart.defaults
        target.backgroundColor = undefined;

        expect(color).toBe(red);
        expect(chart.data.datasets[0].backgroundColor).toBeUndefined();
        expect(chart.data.datasets[0].borderColor).toBeUndefined();
      });
    }

    it('should use colors plugin with the built-in element colors', () => {
      expect(Chart.defaults.elements.arc.borderColor).toBe('#fff');
      expect(createChart().data.datasets[0].backgroundColor).toBe('rgba(54, 162, 235, 0.5)');
    });

    it('should use colors plugin when only another chart type has a color', () => {
      Chart.defaults.datasets.line.borderColor = red;
      const chart = createChart();
      delete Chart.defaults.datasets.line.borderColor;

      expect(chart.data.datasets[0].backgroundColor).toBe('rgba(54, 162, 235, 0.5)');
    });

    it('should use colors plugin when only an element of another chart type has a color', () => {
      Chart.defaults.elements.line.borderColor = red;
      const chart = createChart();
      Chart.defaults.elements.line.borderColor = undefined;

      expect(chart.data.datasets[0].backgroundColor).toBe('rgba(54, 162, 235, 0.5)');
    });
  });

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
