describe('Plugin.colors defaults and overrides', function() {
  const red = 'rgb(255, 0, 0)';
  const blue = 'rgb(0, 0, 255)';

  function createMockChart(config) {
    const ctx = createMockContext();
    const canvas = {
      width: 300,
      height: 150,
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
        animation: false,
        responsive: false,
        ...config.options,
        plugins: {
          colors: {enabled: true},
          ...(config.options && config.options.plugins),
        },
      },
      platform: Chart.platforms.BasicPlatform,
    });
  }

  it('respects colors set in Chart.defaults.datasets[type]', function() {
    Chart.defaults.datasets.bar.backgroundColor = red;
    try {
      const chart = createMockChart({
        type: 'bar',
        data: {labels: ['a', 'b'], datasets: [{data: [1, 2]}]},
      });

      expect(chart.getDatasetMeta(0).data[0].options.backgroundColor).toBe(red);
      expect(chart.data.datasets[0].backgroundColor).toBeUndefined();
      expect(chart.data.datasets[0].borderColor).toBeUndefined();
      chart.destroy();

      const otherChart = createMockChart({
        type: 'line',
        data: {labels: ['a', 'b'], datasets: [{data: [1, 2]}]},
      });
      expect(otherChart.data.datasets[0].backgroundColor).toBe('rgba(54, 162, 235, 0.5)');
      otherChart.destroy();
    } finally {
      delete Chart.defaults.datasets.bar.backgroundColor;
    }
  });

  it('respects colors set on a mixed dataset type in Chart.defaults.datasets[type]', function() {
    Chart.defaults.datasets.line.borderColor = blue;
    try {
      const chart = createMockChart({
        type: 'bar',
        data: {
          labels: ['a', 'b'],
          datasets: [{type: 'line', data: [1, 2]}],
        },
      });

      expect(chart.getDatasetMeta(0).dataset.options.borderColor).toBe(blue);
      expect(chart.data.datasets[0].backgroundColor).toBeUndefined();
      expect(chart.data.datasets[0].borderColor).toBeUndefined();
      chart.destroy();
    } finally {
      delete Chart.defaults.datasets.line.borderColor;
    }
  });

  it('respects colors set in Chart.defaults.elements[element] while ignoring built-in defaults', function() {
    const doughnut = createMockChart({
      type: 'doughnut',
      data: {labels: ['a', 'b'], datasets: [{data: [1, 2]}]},
    });
    // ArcElement defines built-in borderColor: '#fff', which must not disable colors plugin
    expect(doughnut.data.datasets[0].backgroundColor).toEqual([
      'rgb(54, 162, 235)',
      'rgb(255, 99, 132)',
    ]);
    doughnut.destroy();

    Chart.defaults.elements.bar.backgroundColor = red;
    try {
      const bar = createMockChart({
        type: 'bar',
        data: {labels: ['a', 'b'], datasets: [{data: [1, 2]}]},
      });
      expect(bar.getDatasetMeta(0).data[0].options.backgroundColor).toBe(red);
      expect(bar.data.datasets[0].backgroundColor).toBeUndefined();
      bar.destroy();
    } finally {
      Chart.defaults.elements.bar.backgroundColor = undefined;
    }

    const origArcBorder = Chart.defaults.elements.arc.borderColor;
    Chart.defaults.elements.arc.borderColor = blue;
    try {
      const customArc = createMockChart({
        type: 'doughnut',
        data: {labels: ['a', 'b'], datasets: [{data: [1, 2]}]},
      });
      expect(customArc.getDatasetMeta(0).data[0].options.borderColor).toBe(blue);
      expect(customArc.data.datasets[0].backgroundColor).toBeUndefined();
      customArc.destroy();
    } finally {
      Chart.defaults.elements.arc.borderColor = origArcBorder;
    }
  });

  it('respects colors set in Chart.overrides[type]', function() {
    Chart.overrides.bar.backgroundColor = red;
    try {
      const chart = createMockChart({
        type: 'bar',
        data: {labels: ['a', 'b'], datasets: [{data: [1, 2]}]},
      });
      expect(chart.getDatasetMeta(0).data[0].options.backgroundColor).toBe(red);
      expect(chart.data.datasets[0].backgroundColor).toBeUndefined();
      expect(chart.data.datasets[0].borderColor).toBeUndefined();
      chart.destroy();

      const otherChart = createMockChart({
        type: 'line',
        data: {labels: ['a', 'b'], datasets: [{data: [1, 2]}]},
      });
      expect(otherChart.data.datasets[0].backgroundColor).toBe('rgba(54, 162, 235, 0.5)');
      otherChart.destroy();
    } finally {
      delete Chart.overrides.bar.backgroundColor;
    }

    Chart.overrides.bar.elements = {bar: {borderColor: blue}};
    try {
      const chart = createMockChart({
        type: 'bar',
        data: {labels: ['a', 'b'], datasets: [{data: [1, 2]}]},
      });
      expect(chart.getDatasetMeta(0).data[0].options.borderColor).toBe(blue);
      expect(chart.data.datasets[0].borderColor).toBeUndefined();
      chart.destroy();
    } finally {
      delete Chart.overrides.bar.elements;
    }
  });

  it('still applies palette when forceOverride is true', function() {
    Chart.defaults.datasets.bar.backgroundColor = red;
    try {
      const chart = createMockChart({
        type: 'bar',
        data: {labels: ['a', 'b'], datasets: [{data: [1, 2]}]},
        options: {plugins: {colors: {enabled: true, forceOverride: true}}},
      });
      expect(chart.data.datasets[0].backgroundColor).toBe('rgba(54, 162, 235, 0.5)');
      chart.destroy();
    } finally {
      delete Chart.defaults.datasets.bar.backgroundColor;
    }
  });
});
