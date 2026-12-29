describe('prototype.js compatibility', function() {
  // prototype.js replaces Array.from with $A, which only copies array-likes
  // and returns an empty array for Sets (chartjs/Chart.js#11201).
  function withPrototypeArrayFrom(callback) {
    const originalFrom = Array.from;
    Array.from = function(iterable) {
      if (!iterable) {
        return [];
      }
      if ('toArray' in Object(iterable)) {
        return iterable.toArray();
      }
      let length = iterable.length || 0;
      const results = new Array(length);
      while (length--) {
        results[length] = iterable[length];
      }
      return results;
    };
    try {
      return callback();
    } finally {
      Array.from = originalFrom;
    }
  }

  it('should create, update and resolve options when Array.from does not support Sets', function() {
    const result = withPrototypeArrayFrom(() => {
      const resolver = Chart.helpers._createResolver([{option: true}]);
      const resolverKeys = Object.keys(resolver);
      const resolverHasOption = 'option' in resolver;
      const unique = Chart.helpers._arrayUnique([1, 2, 1]);

      const ctx = createMockContext();
      const canvas = {
        width: 400,
        height: 200,
        style: {},
        getContext() {
          return ctx;
        }
      };
      ctx.canvas = canvas;
      ctx.setTransform = ctx.setTransform || (() => {});
      ctx.resetTransform = ctx.resetTransform || (() => {});

      const chart = new Chart(canvas, {
        type: 'pie',
        data: {
          labels: ['0', '1', '2', '3'],
          datasets: [{data: [0, 1, 2, 3]}, {data: [0, 1, 2, 3]}]
        },
        options: {
          responsive: false,
          animation: false,
          plugins: {
            legend: {display: false}
          }
        },
        platform: Chart.platforms.BasicPlatform
      });

      chart.toggleDataVisibility(3);
      chart.data.labels.splice(1, 1);
      chart.data.datasets[0].data.splice(1, 1);
      chart.data.datasets[1].data.splice(1, 1);
      chart.update();
      const afterSplice = [0, 1, 2, 3].map(i => chart.getDataVisibility(i));

      chart.data.labels.unshift('-1', '-2');
      chart.data.datasets[0].data.unshift(-1, -2);
      chart.data.datasets[1].data.unshift(-1, -2);
      chart.update();
      const afterUnshift = [0, 1, 2, 3, 4].map(i => chart.getDataVisibility(i));
      const chartOptionKeys = Object.keys(chart.options);

      chart.destroy();
      return {resolverKeys, resolverHasOption, unique, afterSplice, afterUnshift, chartOptionKeys};
    });

    expect(result.resolverKeys).toEqual(['option']);
    expect(result.resolverHasOption).toBe(true);
    expect(result.unique).toEqual([1, 2]);
    expect(result.afterSplice).toEqual([true, true, false, true]);
    expect(result.afterUnshift).toEqual([true, true, true, true, false]);
    expect(result.chartOptionKeys).toContain('responsive');
  });
});
