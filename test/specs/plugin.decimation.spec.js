describe('Plugin.decimation', function() {

  describe('lttb', function() {
    const originalData = [
      {x: 0, y: 0},
      {x: 1, y: 1},
      {x: 2, y: 2},
      {x: 3, y: 3},
      {x: 4, y: 4},
      {x: 5, y: 5},
      {x: 6, y: 6},
      {x: 7, y: 7},
      {x: 8, y: 8},
      {x: 9, y: 9}];

    it('should draw all element if sample is greater than data based on canvas width', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: originalData,
            label: 'dataset1'
          }]
        },
        scales: {
          x: {
            type: 'linear',
            min: 0,
            max: 9
          }
        },
        options: {
          plugins: {
            decimation: {
              enabled: true,
              algorithm: 'lttb',
              samples: 100
            }
          }
        }
      }, {
        canvas: {
          height: 1,
          width: 1
        },
        wrapper: {
          height: 1,
          width: 1
        }
      });

      expect(chart.data.datasets[0].data.length).toBe(10);
    });

    it('should draw the specified number of elements based on canvas width', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: originalData,
            label: 'dataset1'
          }]
        },
        options: {
          parsing: false,
          scales: {
            x: {
              type: 'linear',
              min: 0,
              max: 9
            }
          },
          plugins: {
            decimation: {
              enabled: true,
              algorithm: 'lttb',
              samples: 7
            }
          }
        }
      }, {
        canvas: {
          height: 1,
          width: 1
        },
        wrapper: {
          height: 1,
          width: 1
        }
      });

      expect(chart.data.datasets[0].data.length).toBe(7);
    });

    it('should draw the specified number of elements based on threshold', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: originalData,
            label: 'dataset1'
          }]
        },
        options: {
          parsing: false,
          scales: {
            x: {
              type: 'linear'
            }
          },
          plugins: {
            decimation: {
              enabled: true,
              algorithm: 'lttb',
              samples: 5,
              threshold: 7
            }
          }
        }
      }, {
        canvas: {
          height: 100,
          width: 100
        },
        wrapper: {
          height: 100,
          width: 100
        }
      });

      expect(chart.data.datasets[0].data.length).toBe(5);
    });

    it('should draw all element only in range', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: originalData,
            label: 'dataset1'
          }]
        },
        options: {
          parsing: false,
          scales: {
            x: {
              type: 'linear',
              min: 3,
              max: 6
            }
          },
          plugins: {
            decimation: {
              enabled: true,
              algorithm: 'lttb',
              samples: 7
            }
          }
        }
      }, {
        canvas: {
          height: 1,
          width: 1
        },
        wrapper: {
          height: 1,
          width: 1
        }
      });

      // Data range is 4 (3->6) and the first point is added
      const expectedPoints = 5;
      expect(chart.data.datasets[0].data.length).toBe(expectedPoints);
      expect(chart.data.datasets[0].data[0].x).toBe(originalData[2].x);
      expect(chart.data.datasets[0].data[1].x).toBe(originalData[3].x);
      expect(chart.data.datasets[0].data[2].x).toBe(originalData[4].x);
      expect(chart.data.datasets[0].data[3].x).toBe(originalData[5].x);
      expect(chart.data.datasets[0].data[4].x).toBe(originalData[6].x);
    });

    function getSamples(data, samples, min) {
      const chart = window.acquireChart({
        type: 'line',
        data: {datasets: [{data}]},
        options: {
          parsing: false,
          scales: {x: {type: 'linear', min}},
          plugins: {
            decimation: {
              enabled: true,
              algorithm: 'lttb',
              samples,
              threshold: 50
            }
          }
        }
      });

      return chart.data.datasets[0].data;
    }

    it('should keep a spike at the end of the last bucket', function() {
      const data = Array.from({length: 100}, (_, x) => ({x, y: x === 98 ? 10 : 0}));
      const points = getSamples(data, 13);

      expect(points.length).toBe(13);
      expect(points.slice(-2)).toEqual([data[98], data[99]]);
    });

    it('should keep a spike in the last bucket with fractional samples', function() {
      const data = Array.from({length: 3500}, (_, x) => ({x, y: x === 3495 ? 10 : 0}));
      const points = getSamples(data, 600.8);

      expect(points.length).toBe(601);
      expect(points.slice(-2)).toEqual([data[3495], data[3499]]);
    });

    it('should round fractional bucket boundaries down', function() {
      const data = Array.from({length: 100}, (_, x) => ({x, y: 0}));
      data[8].y = 10;
      data[9].y = -10;

      const points = getSamples(data, 13);
      expect(points.slice(1, 3)).toEqual([data[8], data[9]]);
    });

    it('should start the buckets at the visible range', function() {
      const data = Array.from({length: 100}, (_, x) => ({x, y: 0}));
      const points = getSamples(data, 13, 10);

      expect(points.length).toBe(13);
      // The visible range includes the point just before the minimum.
      expect(points.every(point => point.x >= 9)).toBe(true);
    });

    it('should keep peaks on opposite sides of an interior bucket boundary', function() {
      const data = Array.from({length: 132}, (_, x) => ({x, y: 0}));
      // Bucket 27 ends at index 117 (27 * 130 / 30).
      data[117].y = 10;
      data[118].y = -10;

      const points = getSamples(data, 32);
      expect(points.slice(27, 29)).toEqual([data[117], data[118]]);
    });

    it('should not crash with uneven points', function() {
      const data = [];
      for (let i = 0; i < 15552; i++) {
        data.push({x: i, y: i});
      }

      function createChart() {
        return window.acquireChart({
          type: 'line',
          data: {
            datasets: [{
              data
            }]
          },
          options: {
            devicePixelRatio: 1.25,
            parsing: false,
            scales: {
              x: {
                type: 'linear'
              }
            },
            plugins: {
              decimation: {
                enabled: true,
                algorithm: 'lttb'
              }
            }
          }
        }, {
          canvas: {width: 511, height: 511},
        });
      }
      expect(createChart).not.toThrow();
    });

    function decimatedConfig(dataset) {
      return {
        type: 'line',
        data: {
          datasets: [dataset]
        },
        options: {
          parsing: false,
          scales: {
            x: {
              type: 'linear'
            }
          },
          plugins: {
            decimation: {
              enabled: true,
              algorithm: 'lttb',
              samples: 5,
              threshold: 7
            }
          }
        }
      };
    }

    it('should leave a frozen dataset undecimated', function() {
      const dataset = Object.freeze({data: originalData, label: 'dataset1'});
      let chart;

      expect(function() {
        chart = window.acquireChart(decimatedConfig(dataset));
      }).not.toThrow();
      expect(chart.getDatasetMeta(0).data.length).toBe(10);
    });

    it('should leave a sealed dataset undecimated', function() {
      const dataset = Object.seal({data: originalData, label: 'dataset1'});
      let chart;

      expect(function() {
        chart = window.acquireChart(decimatedConfig(dataset));
      }).not.toThrow();
      expect(chart.getDatasetMeta(0).data.length).toBe(10);
    });

    it('should decimate a dataset that disables parsing', function() {
      const config = decimatedConfig({data: originalData, label: 'dataset1', parsing: false});
      delete config.options.parsing;
      const chart = window.acquireChart(config);

      expect(chart.getDatasetMeta(0).data.length).toBe(5);
    });

    it('should decimate when the dataset options of the chart type disable parsing', function() {
      const config = decimatedConfig({data: originalData, label: 'dataset1'});
      delete config.options.parsing;
      config.options.datasets = {line: {parsing: false}};
      const chart = window.acquireChart(config);

      expect(chart.getDatasetMeta(0).data.length).toBe(5);
    });

    it('should leave a dataset that needs parsing undecimated', function() {
      const data = originalData.map(({x, y}) => ({x, value: y}));
      const dataset = {data, label: 'dataset1', parsing: {yAxisKey: 'value'}};
      let chart;

      expect(function() {
        chart = window.acquireChart(decimatedConfig(dataset));
      }).not.toThrow();
      expect(dataset.data).toBe(data);
      expect(chart.getDatasetMeta(0).data.length).toBe(10);
    });

    it('should decimate on the update that disables parsing of the dataset', function() {
      const dataset = {data: originalData, label: 'dataset1'};
      const config = decimatedConfig(dataset);
      delete config.options.parsing;
      const chart = window.acquireChart(config);
      expect(chart.getDatasetMeta(0).data.length).toBe(10);

      dataset.parsing = false;
      chart.update();

      expect(chart.getDatasetMeta(0).data.length).toBe(5);
    });

    it('should leave a dataset undecimated on the update that makes it need parsing', function() {
      const dataset = {data: [], label: 'dataset1'};
      const chart = window.acquireChart(decimatedConfig(dataset));
      const data = originalData.map(({x, y}) => ({x, value: y}));

      dataset.parsing = {yAxisKey: 'value'};
      dataset.data = data;

      expect(function() {
        chart.update();
      }).not.toThrow();
      expect(dataset.data).toBe(data);
      expect(chart.getDatasetMeta(0).data.length).toBe(10);
    });

    it('should not throw on destroy for a dataset frozen after decimation', function() {
      const dataset = {data: originalData, label: 'dataset1'};
      const chart = window.acquireChart(decimatedConfig(dataset));

      expect(dataset.data.length).toBe(5);
      Object.freeze(dataset);

      expect(function() {
        chart.destroy();
      }).not.toThrow();
    });

    it('should restore the original data when the chart is destroyed', function() {
      const dataset = {data: originalData, label: 'dataset1'};
      const chart = window.acquireChart(decimatedConfig(dataset));

      expect(dataset.data.length).toBe(5);

      chart.destroy();

      expect(dataset.data).toBe(originalData);
      expect(dataset._data).toBeUndefined();
      expect(dataset._decimated).toBeUndefined();
    });

    it('should restore the original data when decimation is turned off', function() {
      const dataset = {data: originalData, label: 'dataset1'};
      const chart = window.acquireChart(decimatedConfig(dataset));

      expect(dataset.data.length).toBe(5);

      chart.options.plugins.decimation = false;
      chart.update();

      expect(dataset.data).toBe(originalData);
      expect(dataset._data).toBeUndefined();
      expect(dataset._decimated).toBeUndefined();
    });
  });
});
