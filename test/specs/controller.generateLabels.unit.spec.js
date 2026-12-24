describe('Controller legend generateLabels', function() {
  for (const type of ['doughnut', 'pie', 'polarArea']) {
    describe(type, function() {
      const generateLabels = Chart.overrides[type].plugins.legend.labels.generateLabels;

      function createStubChart(data) {
        return {
          data,
          legend: {
            options: {
              labels: {}
            }
          }
        };
      }

      it('should return an empty array when data is undefined', function() {
        expect(generateLabels(createStubChart(undefined))).toEqual([]);
      });

      it('should return an empty array when data.labels is undefined', function() {
        const chart = createStubChart({
          labels: undefined,
          datasets: [{data: [10, 20]}]
        });
        expect(generateLabels(chart)).toEqual([]);
      });

      it('should return an empty array when data.datasets is undefined', function() {
        const chart = createStubChart({
          labels: ['a', 'b'],
          datasets: undefined
        });
        expect(generateLabels(chart)).toEqual([]);
      });

      it('should return an empty array when data.labels is empty', function() {
        const chart = createStubChart({
          labels: [],
          datasets: [{data: [10, 20]}]
        });
        expect(generateLabels(chart)).toEqual([]);
      });

      it('should return an empty array when data.datasets is empty', function() {
        const chart = createStubChart({
          labels: ['a', 'b'],
          datasets: []
        });
        expect(generateLabels(chart)).toEqual([]);
      });

      it('should not throw on chart.update() when data.labels becomes undefined', function() {
        const ctx = createMockContext();
        const canvas = {
          width: 300,
          height: 150,
          getContext: () => ctx
        };
        ctx.canvas = canvas;
        ctx.resetTransform = () => {};
        const chart = new Chart(canvas, {
          type,
          data: {
            labels: ['a', 'b'],
            datasets: [{data: [10, 20]}]
          },
          options: {
            responsive: false,
            animation: false
          }
        });

        try {
          expect(chart.legend.legendItems.map((item) => item.text)).toEqual(['a', 'b']);

          chart.data.labels = undefined;
          expect(() => chart.update()).not.toThrow();
          expect(chart.legend.legendItems).toEqual([]);
        } finally {
          chart.destroy();
        }
      });
    });
  }
});
