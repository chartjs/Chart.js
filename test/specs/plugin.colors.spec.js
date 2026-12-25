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

  describe('colors set in the options', () => {
    function createChart(options) {
      return window.acquireChart({
        type: 'bar',
        data: {labels: ['A', 'B'], datasets: [{data: [1, 2]}]},
        options: {...options, plugins: {colors: {enabled: true}}}
      });
    }

    for (const key of ['datasets', 'elements']) {
      it(`should not use colors plugin when options.${key} has a color`, () => {
        const chart = createChart({[key]: {bar: {backgroundColor: 'rgb(255, 0, 0)'}}});

        expect(chart.getDatasetMeta(0).data[0].options.backgroundColor).toBe('rgb(255, 0, 0)');
        expect(chart.data.datasets[0].backgroundColor).toBeUndefined();
        expect(chart.data.datasets[0].borderColor).toBeUndefined();
      });
    }

    it('should not use colors plugin when options.datasets has a border color for a later dataset', () => {
      const chart = window.acquireChart({
        type: 'bar',
        data: {labels: ['A', 'B'], datasets: [{data: [1, 2]}, {type: 'line', data: [2, 1]}]},
        options: {datasets: {line: {borderColor: 'rgb(255, 0, 0)'}}, plugins: {colors: {enabled: true}}}
      });

      expect(chart.data.datasets[0].backgroundColor).toBeUndefined();
    });

    it('should use colors plugin when options.datasets has a color for an unused type', () => {
      const chart = createChart({datasets: {line: {borderColor: 'rgb(255, 0, 0)'}}});

      expect(chart.data.datasets[0].backgroundColor).toBe('rgba(54, 162, 235, 0.5)');
    });

    it('should fill a doughnut from the palette when options.datasets only has a border color', () => {
      const chart = window.acquireChart({
        type: 'doughnut',
        data: {labels: ['A', 'B'], datasets: [{data: [1, 2]}]},
        options: {datasets: {doughnut: {borderColor: '#fff'}}, plugins: {colors: {enabled: true}}}
      });

      expect(chart.getDatasetMeta(0).data[0].options.backgroundColor).toBe('rgb(54, 162, 235)');
    });

    it('should not use colors plugin when options.datasets has a color for a point element', () => {
      const chart = window.acquireChart({
        type: 'line',
        data: {labels: ['A', 'B'], datasets: [{data: [1, 2]}]},
        options: {datasets: {line: {elements: {point: {borderColor: 'rgb(255, 0, 0)'}}}}, plugins: {colors: {enabled: true}}}
      });

      expect(chart.data.datasets[0].borderColor).toBeUndefined();
    });

    it('should use colors plugin when options.elements has an undefined entry', () => {
      const chart = createChart({elements: {bar: undefined}});

      expect(chart.data.datasets[0].backgroundColor).toBe('rgba(54, 162, 235, 0.5)');
    });

    it('should not use colors plugin when options.datasets has a color for an element', () => {
      const chart = createChart({datasets: {bar: {elements: {bar: {backgroundColor: 'rgb(255, 0, 0)'}}}}});

      expect(chart.getDatasetMeta(0).data[0].options.backgroundColor).toBe('rgb(255, 0, 0)');
      expect(chart.data.datasets[0].backgroundColor).toBeUndefined();
    });

    for (const [name, bar] of [
      ['has no color', {barPercentage: 0.5}],
      ['has an undefined entry', undefined],
      ['has undefined elements', {elements: undefined}]
    ]) {
      it(`should use colors plugin when options.datasets ${name}`, () => {
        const chart = createChart({datasets: {bar}});

        expect(chart.data.datasets[0].backgroundColor).toBe('rgba(54, 162, 235, 0.5)');
      });
    }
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

  describe('colors set in the defaults and overrides', () => {
    const red = 'rgb(255, 0, 0)';
    const palette = 'rgba(54, 162, 235, 0.5)';

    function createChart(type = 'bar', datasetType = type) {
      return window.acquireChart({
        type,
        data: {labels: ['A', 'B'], datasets: [{type: datasetType, data: [1, 2]}]},
        options: {plugins: {colors: {enabled: true}}}
      });
    }

    function withColor(target, key, fn) {
      target[key] = red;
      try {
        return fn();
      } finally {
        // undefined, not delete: element colors are accessors that fall back to Chart.defaults
        target[key] = undefined;
      }
    }

    // Puts `values` at `path` of `target` and removes them after `fn`
    function withScope(target, path, values, fn) {
      const [key, ...rest] = path;
      const had = key in target;
      const previous = target[key];

      if (!rest.length) {
        target[key] = {...previous, ...values};
      } else if (!had) {
        target[key] = {};
      }
      try {
        return rest.length ? withScope(target[key], rest, values, fn) : fn();
      } finally {
        if (had) {
          target[key] = previous;
        } else {
          delete target[key];
        }
      }
    }

    function expectKept(chart, options) {
      expect(options.borderColor).toBe(red);
      expect(chart.data.datasets[0].backgroundColor).toBeUndefined();
      expect(chart.data.datasets[0].borderColor).toBeUndefined();
    }

    for (const [name, get] of [
      ['defaults.datasets.bar', () => Chart.defaults.datasets.bar],
      ['defaults.elements.bar', () => Chart.defaults.elements.bar],
      ['overrides.bar', () => Chart.overrides.bar],
    ]) {
      for (const key of ['backgroundColor', 'borderColor']) {
        it(`should not use colors plugin when ${name}.${key} is set`, () => {
          withColor(get(), key, () => {
            const chart = createChart();

            expect(chart.getDatasetMeta(0).data[0].options[key]).toBe(red);
            expect(chart.data.datasets[0].backgroundColor).toBeUndefined();
            expect(chart.data.datasets[0].borderColor).toBeUndefined();
          });
        });
      }
    }

    it('should not use colors plugin when the element that draws the dataset has a color', () => {
      withColor(Chart.defaults.elements.line, 'borderColor', () => {
        const chart = createChart('line');

        expectKept(chart, chart.getDatasetMeta(0).dataset.options);
      });
    });

    for (const [root, path] of [
      ['defaults', ['datasets', 'line', 'elements', 'line']],
      ['overrides', ['bar', 'elements', 'line']],
      ['overrides', ['bar', 'datasets', 'line']],
      ['overrides', ['bar', 'datasets', 'line', 'elements', 'line']],
      ['overrides', ['bar']],
    ]) {
      it(`should not use colors plugin for a line dataset of a bar chart when ${root}.${path.join('.')} has a color`, () => {
        withScope(Chart[root], path, {borderColor: red}, () => {
          const chart = createChart('bar', 'line');

          expectKept(chart, chart.getDatasetMeta(0).dataset.options);
        });
      });
    }

    it('should use colors plugin in a mixed chart when the overrides of a dataset type have a color', () => {
      withColor(Chart.overrides.line, 'backgroundColor', () => {
        const chart = window.acquireChart({
          type: 'bar',
          data: {labels: ['A', 'B'], datasets: [{data: [1, 2]}, {type: 'line', data: [1, 2]}]},
          options: {plugins: {colors: {enabled: true}}}
        });

        expect(chart.data.datasets[0].backgroundColor).toBe(palette);
        expect(chart.data.datasets[1].backgroundColor).toBe('rgba(255, 99, 132, 0.5)');
      });
    });

    for (const [name, get] of [
      ['defaults.datasets.line', () => Chart.defaults.datasets.line],
      ['defaults.elements.line', () => Chart.defaults.elements.line],
      ['overrides.line', () => Chart.overrides.line],
    ]) {
      it(`should use colors plugin in a bar chart when only ${name} has a color`, () => {
        withColor(get(), 'borderColor', () => {
          expect(createChart().data.datasets[0].backgroundColor).toBe(palette);
        });
      });
    }

    it('should use colors plugin with forceOverride', () => {
      withColor(Chart.defaults.datasets.bar, 'backgroundColor', () => {
        const chart = window.acquireChart({
          type: 'bar',
          data: {labels: ['A', 'B'], datasets: [{data: [1, 2]}]},
          options: {plugins: {colors: {enabled: true, forceOverride: true}}}
        });

        expect(chart.data.datasets[0].backgroundColor).toBe(palette);
      });
    });

    it('should not use colors plugin when only a later dataset has a color', () => {
      withColor(Chart.defaults.datasets.line, 'borderColor', () => {
        const chart = window.acquireChart({
          type: 'bar',
          data: {labels: ['A', 'B'], datasets: [{data: [1, 2]}, {type: 'line', data: [1, 2]}]},
          options: {plugins: {colors: {enabled: true}}}
        });

        expect(chart.data.datasets[0].backgroundColor).toBeUndefined();
        expect(chart.data.datasets[1].borderColor).toBeUndefined();
      });
    });

    it('should not use colors plugin when only a later scatter dataset shows a line that has a color', () => {
      withColor(Chart.defaults.elements.line, 'borderColor', () => {
        const chart = window.acquireChart({
          type: 'scatter',
          data: {datasets: [{data: [1, 2]}, {showLine: true, data: [1, 2]}]},
          options: {plugins: {colors: {enabled: true}}}
        });

        expect(chart.data.datasets[0].backgroundColor).toBeUndefined();
        expect(chart.data.datasets[1].borderColor).toBeUndefined();
      });
    });

    for (const [root, path] of [
      ['defaults', ['elements', 'arc']],
      ['defaults', ['datasets', 'doughnut']],
      ['overrides', ['doughnut']],
    ]) {
      it(`should keep the palette fill of a doughnut when only the border color of ${root}.${path.join('.')} is set`, () => {
        withScope(Chart[root], path, {borderColor: red}, () => {
          const chart = createChart('doughnut');

          expect(chart.getDatasetMeta(0).data[0].options.borderColor).toBe(red);
          expect(chart.data.datasets[0].backgroundColor).toEqual(['rgb(54, 162, 235)', 'rgb(255, 99, 132)']);
        });
      });
    }

    it('should keep the palette fill of a polar area chart when only the arc border color is set', () => {
      withScope(Chart.overrides, ['polarArea'], {borderColor: red}, () => {
        expect(createChart('polarArea').data.datasets[0].backgroundColor.length).toBe(2);
      });
    });

    it('should not use colors plugin when the background color of a doughnut is set', () => {
      withScope(Chart.overrides, ['doughnut'], {backgroundColor: red}, () => {
        const chart = createChart('doughnut');

        expect(chart.getDatasetMeta(0).data[0].options.backgroundColor).toBe(red);
        expect(chart.data.datasets[0].backgroundColor).toBeUndefined();
      });
    });

    describe('built-in colors', () => {
      function withRegistered(items, fn) {
        Chart.register(...items);
        try {
          fn();
        } finally {
          Chart.unregister(...items);
        }
      }

      it('should use colors plugin with the built-in element colors', () => {
        expect(Chart.defaults.elements.arc.borderColor).toBe('#fff');
        expect(createChart('doughnut').data.datasets[0].backgroundColor).toEqual(['rgb(54, 162, 235)', 'rgb(255, 99, 132)']);
      });

      for (const [name, color] of [['color', '#000'], ['array of colors', ['#000', '#111']]]) {
        it(`should use colors plugin when a controller has a built-in ${name}`, () => {
          class CustomController extends Chart.controllers.bar {}
          CustomController.id = 'customBar';
          CustomController.defaults = {borderColor: color};
          CustomController.overrides = {...Chart.controllers.bar.overrides, backgroundColor: color};

          withRegistered([CustomController], () => {
            expect(createChart('customBar').data.datasets[0].backgroundColor).toBe(palette);
          });
        });
      }

      it('should not use colors plugin when the user changes a built-in color', () => {
        class CustomController extends Chart.controllers.bar {}
        CustomController.id = 'customBar';
        CustomController.defaults = {borderColor: '#000'};

        withRegistered([CustomController], () => {
          Chart.defaults.datasets.customBar.borderColor = red;
          const chart = createChart('customBar');

          expectKept(chart, chart.getDatasetMeta(0).data[0].options);
        });
      });

      it('should use colors plugin with a custom element that routes a color to another key', () => {
        class RoutedElement extends Chart.Element {
          draw() {}
        }
        RoutedElement.id = 'routed';
        RoutedElement.defaultRoutes = {backgroundColor: 'backgroundColor', borderColor: 'color'};
        class CustomController extends Chart.controllers.bar {}
        CustomController.id = 'routedBar';
        CustomController.defaults = {dataElementType: 'routed'};

        withRegistered([RoutedElement, CustomController], () => {
          expect(createChart('routedBar').data.datasets[0].backgroundColor).toBe(palette);
        });
      });

      it('should use colors plugin with a custom controller that routes a color to another key', () => {
        class CustomController extends Chart.controllers.bar {}
        CustomController.id = 'routedController';
        CustomController.defaultRoutes = {borderColor: 'color'};

        withRegistered([CustomController], () => {
          expect(createChart('routedController').data.datasets[0].backgroundColor).toBe(palette);
        });
      });

      it('should use colors plugin when an element inherits a built-in color', () => {
        class CustomArc extends Chart.elements.ArcElement {}
        CustomArc.id = 'customArc';
        CustomArc.defaults = {spacing: 1};
        class CustomController extends Chart.controllers.doughnut {}
        CustomController.id = 'customDoughnut';
        CustomController.defaults = {dataElementType: 'customArc'};

        withRegistered([CustomArc, CustomController], () => {
          const chart = createChart('customDoughnut');

          expect(chart.getDatasetMeta(0).data[0]).toBeInstanceOf(CustomArc);
          expect(Chart.defaults.elements.customArc.borderColor).toBe('#fff');
          expect(chart.data.datasets[0].backgroundColor).toEqual(['rgb(54, 162, 235)', 'rgb(255, 99, 132)']);
        });
      });
    });
  });
});
