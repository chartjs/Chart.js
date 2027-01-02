describe('Chart.controllers.bar', function() {
  function createBarChart(datasets, options = {}) {
    const ctx = createMockContext();
    const canvas = {
      width: 460,
      height: 340,
      style: {},
      getContext() {
        return ctx;
      },
    };
    ctx.canvas = canvas;
    ctx.setTransform = () => {};
    ctx.resetTransform = () => {};
    return new Chart(canvas, {
      type: 'bar',
      data: {
        labels: ['A', 'B', 'C', 'D'],
        datasets,
      },
      options: {
        responsive: false,
        animation: false,
        plugins: {legend: false, title: false},
        scales: {
          x: {type: 'category'},
          y: {type: 'linear', min: -4, max: 6},
        },
        ...options,
      },
      platform: Chart.platforms.BasicPlatform,
    });
  }

  it('should not flip borderSkipped for floating bars crossing zero or ending at zero when |min| > |max|', function() {
    const chart = createBarChart([{
      data: [[-2, 0], [-2, 1], [-2, 3], [-2, 4]],
      borderWidth: 4,
      borderRadius: 10,
      borderSkipped: 'start',
    }]);

    const bars = chart.getDatasetMeta(0).data;
    for (const bar of bars) {
      expect(bar.borderSkipped).toEqual({bottom: true});
    }
    chart.destroy();
  });

  it('should respect explicit borderSkipped top/bottom consistently across zero-crossing floating bars', function() {
    for (const edge of ['top', 'bottom']) {
      const chart = createBarChart([{
        data: [[-2, 0], [-2, 1], [-2, 3], [-2, 4]],
        borderSkipped: edge,
      }]);

      const bars = chart.getDatasetMeta(0).data;
      for (const bar of bars) {
        expect(bar.borderSkipped).toEqual({[edge]: true});
      }
      chart.destroy();
    }
  });

  it('should keep negative floating bars anchored toward zero', function() {
    const chart = createBarChart([{
      data: [[-10, -2], [0, -2]],
      borderSkipped: 'start',
    }], {
      scales: {
        x: {type: 'category'},
        y: {type: 'linear', min: -12, max: 2},
      },
    });

    const bars = chart.getDatasetMeta(0).data;
    expect(bars[0].borderSkipped).toEqual({top: true});
    expect(bars[1].borderSkipped).toEqual({top: true});
    chart.destroy();
  });
});
