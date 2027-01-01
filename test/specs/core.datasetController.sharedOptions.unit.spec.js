describe('DatasetController shared options transitions', function() {
  beforeEach(function() {
    vi.spyOn(Chart.animator, '_refresh').mockImplementation(() => {});
  });

  class AnimatedPlatform extends Chart.BasePlatform {
    acquireContext(item) {
      return item && item.getContext && item.getContext('2d') || null;
    }
  }

  function createChart(config) {
    const ctx = createMockContext();
    const canvas = {
      width: 300,
      height: 150,
      getContext: () => ctx
    };
    ctx.canvas = canvas;
    ctx.resetTransform = () => {};
    return new Chart(canvas, Object.assign({platform: AnimatedPlatform}, config));
  }

  async function finishAnimations(chart) {
    const anims = Chart.animator._getAnims(chart);
    anims.running = true;
    const future = Date.now() + 10000;
    Chart.animator._update(future);
    Chart.animator._update(future);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  it('should reset bar options to defaults after updating from array options with animations enabled', async function() {
    const chart = createChart({
      type: 'bar',
      data: {
        labels: ['A', 'B', 'C'],
        datasets: [{
          label: 'Dataset 1',
          data: [1, 2, 3]
        }]
      },
      options: {
        responsive: false,
        animation: {duration: 100}
      }
    });

    try {
      expect(chart._animationsDisabled).toBe(false);
      await finishAnimations(chart);

      const meta = chart.getDatasetMeta(0);
      const controller = meta.controller;
      const defaultBg = meta.data[0].options.backgroundColor;
      const defaultBorder = meta.data[0].options.borderColor;
      expect(controller._sharedOptions).toBeDefined();
      expect(meta.data[0].options).toBe(controller._sharedOptions);

      // Update dataset to per-element array options
      const ds = chart.data.datasets[0];
      ds.backgroundColor = ['red', 'blue', 'yellow'];
      ds.borderColor = ['darkred', 'darkblue', 'orange'];
      ds.borderWidth = 3;
      chart.update();
      await finishAnimations(chart);

      expect(meta.data.map((el) => el.options.backgroundColor)).toEqual(['red', 'blue', 'yellow']);
      expect(meta.data.map((el) => el.options.borderColor)).toEqual(['darkred', 'darkblue', 'orange']);
      expect(controller._sharedOptions).toBeUndefined();

      // Reset dataset back to defaults by deleting array properties
      delete ds.backgroundColor;
      delete ds.borderColor;
      delete ds.borderWidth;
      chart.update();
      await finishAnimations(chart);

      expect(controller._sharedOptions).toBeDefined();
      for (let i = 0; i < meta.data.length; i++) {
        expect(meta.data[i].options.backgroundColor).toBe(defaultBg);
        expect(meta.data[i].options.borderColor).toBe(defaultBorder);
        expect(meta.data[i].options).toBe(controller._sharedOptions);
      }
    } finally {
      chart.destroy();
    }
  });

  it('should update bar options when setting array properties to undefined or null with animations enabled', async function() {
    const chart = createChart({
      type: 'bar',
      data: {
        labels: ['A', 'B', 'C'],
        datasets: [{
          label: 'Dataset 1',
          data: [1, 2, 3]
        }]
      },
      options: {
        responsive: false,
        animation: {duration: 100}
      }
    });

    try {
      await finishAnimations(chart);

      const meta = chart.getDatasetMeta(0);
      const controller = meta.controller;
      const defaultBg = meta.data[0].options.backgroundColor;
      const defaultBorder = meta.data[0].options.borderColor;

      const ds = chart.data.datasets[0];
      ds.backgroundColor = ['red', 'blue', 'yellow'];
      ds.borderColor = ['darkred', 'darkblue', 'orange'];
      chart.update();
      await finishAnimations(chart);

      expect(controller._sharedOptions).toBeUndefined();
      expect(meta.data.map((el) => el.options.backgroundColor)).toEqual(['red', 'blue', 'yellow']);

      ds.backgroundColor = null;
      ds.borderColor = undefined;
      chart.update();
      await finishAnimations(chart);

      expect(controller._sharedOptions).toBeDefined();
      for (let i = 0; i < meta.data.length; i++) {
        expect(meta.data[i].options.backgroundColor).toBe(null);
        expect(meta.data[i].options.borderColor).toBe(defaultBorder);
        expect(meta.data[i].options).toBe(controller._sharedOptions);
      }

      ds.backgroundColor = undefined;
      chart.update();
      await finishAnimations(chart);
      for (let i = 0; i < meta.data.length; i++) {
        expect(meta.data[i].options.backgroundColor).toBe(defaultBg);
        expect(meta.data[i].options).toBe(controller._sharedOptions);
      }
    } finally {
      chart.destroy();
    }
  });

  it('should update bar options from array values to a single value and continue sharing on subsequent updates', async function() {
    const chart = createChart({
      type: 'bar',
      data: {
        labels: ['A', 'B', 'C'],
        datasets: [{
          data: [1, 2, 3]
        }]
      },
      options: {
        responsive: false,
        animation: {duration: 100}
      }
    });

    try {
      await finishAnimations(chart);

      const meta = chart.getDatasetMeta(0);
      const controller = meta.controller;
      const ds = chart.data.datasets[0];

      // Shared -> array
      ds.backgroundColor = ['red', 'green', 'blue'];
      chart.update();
      await finishAnimations(chart);
      expect(meta.data.map((el) => el.options.backgroundColor)).toEqual(['red', 'green', 'blue']);

      // Array -> single value
      ds.backgroundColor = 'purple';
      chart.update();
      await finishAnimations(chart);
      expect(controller._sharedOptions).toBeDefined();
      for (let i = 0; i < meta.data.length; i++) {
        expect(meta.data[i].options.backgroundColor).toBe('purple');
        expect(meta.data[i].options).toBe(controller._sharedOptions);
      }

      // Single value -> another single value (still shares _sharedOptions)
      ds.backgroundColor = 'orange';
      chart.update();
      await finishAnimations(chart);
      for (let i = 0; i < meta.data.length; i++) {
        expect(meta.data[i].options.backgroundColor).toBe('orange');
        expect(meta.data[i].options).toBe(controller._sharedOptions);
      }
    } finally {
      chart.destroy();
    }
  });

  it('should update options from scriptable function back to shared value', async function() {
    const chart = createChart({
      type: 'bar',
      data: {
        labels: ['A', 'B', 'C'],
        datasets: [{
          data: [1, 2, 3],
          backgroundColor: 'blue'
        }]
      },
      options: {
        responsive: false,
        animation: {duration: 100}
      }
    });

    try {
      await finishAnimations(chart);

      const meta = chart.getDatasetMeta(0);
      const controller = meta.controller;
      const ds = chart.data.datasets[0];

      ds.backgroundColor = (ctx) => ctx.dataIndex === 0 ? 'red' : 'green';
      chart.update();
      await finishAnimations(chart);
      expect(meta.data.map((el) => el.options.backgroundColor)).toEqual(['red', 'green', 'green']);
      expect(controller._sharedOptions).toBeUndefined();

      ds.backgroundColor = 'yellow';
      chart.update();
      await finishAnimations(chart);
      expect(controller._sharedOptions).toBeDefined();
      for (let i = 0; i < meta.data.length; i++) {
        expect(meta.data[i].options.backgroundColor).toBe('yellow');
        expect(meta.data[i].options).toBe(controller._sharedOptions);
      }
    } finally {
      chart.destroy();
    }
  });

  it('should update all existing elements when switching from array to shared options while pushing new data', async function() {
    const chart = createChart({
      type: 'bar',
      data: {
        labels: ['A', 'B', 'C'],
        datasets: [{
          data: [1, 2, 3],
          backgroundColor: ['red', 'green', 'yellow']
        }]
      },
      options: {
        responsive: false,
        animation: {duration: 100}
      }
    });

    try {
      await finishAnimations(chart);

      const meta = chart.getDatasetMeta(0);
      const controller = meta.controller;
      const ds = chart.data.datasets[0];
      expect(controller._sharedOptions).toBeUndefined();
      expect(meta.data.map((el) => el.options.backgroundColor)).toEqual(['red', 'green', 'yellow']);

      // Switch to shared options AND push a new element in the same update
      delete ds.backgroundColor;
      chart.data.labels.push('D');
      ds.data.push(4);
      chart.update();
      await finishAnimations(chart);

      expect(controller._sharedOptions).toBeDefined();
      expect(meta.data.length).toBe(4);
      const defaultBg = Chart.defaults.backgroundColor;
      for (let i = 0; i < meta.data.length; i++) {
        expect(meta.data[i].options.backgroundColor).toBe(defaultBg);
        expect(meta.data[i].options).toBe(controller._sharedOptions);
      }
    } finally {
      chart.destroy();
    }
  });

  it('should update all existing elements when switching from array to shared options while unshifting new data', async function() {
    const chart = createChart({
      type: 'bar',
      data: {
        labels: ['B', 'C'],
        datasets: [{
          data: [2, 3],
          backgroundColor: ['red', 'green']
        }]
      },
      options: {
        responsive: false,
        animation: {duration: 100}
      }
    });

    try {
      await finishAnimations(chart);

      const meta = chart.getDatasetMeta(0);
      const controller = meta.controller;
      const ds = chart.data.datasets[0];

      // Switch to shared options AND unshift a new element in the same update
      ds.backgroundColor = 'blue';
      chart.data.labels.unshift('A');
      ds.data.unshift(1);
      chart.update();
      await finishAnimations(chart);

      expect(controller._sharedOptions).toBeDefined();
      expect(meta.data.length).toBe(3);
      for (let i = 0; i < meta.data.length; i++) {
        expect(meta.data[i].options.backgroundColor).toBe('blue');
        expect(meta.data[i].options).toBe(controller._sharedOptions);
      }
    } finally {
      chart.destroy();
    }
  });

  it('should not clear data element _sharedOptions when removing dataset hover style on a line chart', async function() {
    const chart = createChart({
      type: 'line',
      data: {
        labels: ['A', 'B', 'C'],
        datasets: [{
          data: [1, 2, 3],
          pointBackgroundColor: 'blue'
        }]
      },
      options: {
        responsive: false,
        animation: {duration: 100}
      }
    });

    try {
      await finishAnimations(chart);

      const meta = chart.getDatasetMeta(0);
      const controller = meta.controller;
      const sharedBefore = controller._sharedOptions;
      expect(sharedBefore).toBeDefined();

      controller._setDatasetHoverStyle();
      controller._removeDatasetHoverStyle();
      await finishAnimations(chart);

      expect(controller._sharedOptions).toBe(sharedBefore);
      for (let i = 0; i < meta.data.length; i++) {
        expect(meta.data[i].options).toBe(sharedBefore);
      }
    } finally {
      chart.destroy();
    }
  });

  for (const config of [
    {type: 'line', prop: 'pointBackgroundColor', data: [1, 2, 3], optKey: 'backgroundColor'},
    {type: 'doughnut', prop: 'backgroundColor', data: [1, 2, 3], optKey: 'backgroundColor'}
  ]) {
    it(`should reset ${config.type} options from array back to single value with animations enabled`, async function() {
      const chart = createChart({
        type: config.type,
        data: {
          labels: ['A', 'B', 'C'],
          datasets: [{
            data: config.data,
            [config.prop]: 'blue'
          }]
        },
        options: {
          responsive: false,
          animation: {duration: 100}
        }
      });

      try {
        await finishAnimations(chart);

        const meta = chart.getDatasetMeta(0);
        const controller = meta.controller;
        const ds = chart.data.datasets[0];
        expect(controller._sharedOptions).toBeDefined();

        ds[config.prop] = ['red', 'green', 'yellow'];
        chart.update();
        await finishAnimations(chart);
        expect(meta.data[0].options[config.optKey]).toBe('red');
        expect(meta.data[1].options[config.optKey]).toBe('green');
        expect(controller._sharedOptions).toBeUndefined();

        ds[config.prop] = 'purple';
        chart.update();
        await finishAnimations(chart);
        expect(controller._sharedOptions).toBeDefined();
        for (let i = 0; i < meta.data.length; i++) {
          expect(meta.data[i].options[config.optKey]).toBe('purple');
          expect(meta.data[i].options).toBe(controller._sharedOptions);
        }
      } finally {
        chart.destroy();
      }
    });
  }
});
