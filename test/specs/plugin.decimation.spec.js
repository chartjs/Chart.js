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

    [NaN, undefined].forEach(function(missing) {
      it('should keep a peak after leading ' + missing + ' values', function() {
        const data = Array.from({length: 100}, (_, x) => ({x, y: x < 20 ? missing : 50}));
        data[25].y = 100;

        const points = getSamples(data, 12);
        expect(points.length).toBe(12);
        expect(points[0]).toBe(data[0]);
        expect(points).toContain(data[25]);
      });
    });

    it('should keep a NaN gap that fills a bucket and the peaks next to it', function() {
      const data = Array.from({length: 100}, (_, x) => ({x, y: x >= 40 && x < 70 ? NaN : 50}));
      data[35].y = 100;
      data[75].y = 1;

      const points = getSamples(data, 12);
      expect(points.length).toBe(12);
      expect(new Set(points).size).toBe(12);
      expect(points).toContain(data[35]);
      expect(points).toContain(data[75]);
      expect(points.some(point => point.x >= 40 && point.x < 70)).toBe(true);
    });

    it('should keep a peak between leading NaN values and a NaN gap', function() {
      const data = Array.from({length: 100}, (_, x) => ({x, y: x < 22 || (x > 26 && x < 60) ? NaN : 50}));
      data[24].y = 100;

      expect(getSamples(data, 12)).toContain(data[24]);
    });

    it('should not count NaN values in the average of a bucket', function() {
      const data = Array.from({length: 100}, (_, x) => ({x, y: x >= 40 && x < 48 ? NaN : 50}));
      data[34].y = 55;
      data[35].y = 42;

      expect(getSamples(data, 12)).toContain(data[35]);
    });

    it('should not throw when all values are NaN', function() {
      const data = Array.from({length: 100}, (_, x) => ({x, y: NaN}));

      expect(getSamples(data, 12).length).toBe(12);
    });

    it('should keep a null gap that is shorter than a bucket', function() {
      const data = Array.from({length: 100}, (_, x) => ({x, y: 50}));
      data[44].y = null;

      expect(getSamples(data, 12)).toContain(data[44]);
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

  describe('min-max', function() {
    function getPoints(data) {
      const chart = window.acquireChart({
        type: 'line',
        data: {datasets: [{data}]},
        options: {
          parsing: false,
          scales: {x: {type: 'linear'}},
          plugins: {
            decimation: {
              enabled: true,
              algorithm: 'min-max',
              threshold: 50
            }
          }
        }
      }, {
        canvas: {width: 100, height: 100},
        wrapper: {width: 100, height: 100}
      });

      return chart.data.datasets[0].data;
    }

    // 20 points per pixel, so that the points 1000 to 1019 share a pixel
    function createData() {
      return Array.from({length: 2001}, (_, x) => ({x, y: 50}));
    }

    function getPixelValues(data) {
      return getPoints(data).filter(({x}) => x >= 1000 && x < 1020).map(({y}) => y);
    }

    [NaN, undefined].forEach(function(missing) {
      it('should keep the peaks of a pixel that starts with ' + missing, function() {
        const data = createData();
        data[1000].y = data[1001].y = missing;
        data[1007].y = 100;
        data[1012].y = 1;

        expect(getPixelValues(data)).toEqual([missing, 100, 1, 50]);
      });
    });

    it('should not repeat the only value of a pixel', function() {
      const data = createData();
      for (let i = 1000; i < 1020; i++) {
        data[i].y = i === 1007 ? 100 : NaN;
      }

      expect(getPixelValues(data)).toEqual([NaN, 100, NaN]);
    });

    it('should keep a null gap inside a pixel', function() {
      const data = createData();
      data[1010].y = null;

      expect(getPixelValues(data)).toEqual([50, null, 50]);
    });
  });
});
