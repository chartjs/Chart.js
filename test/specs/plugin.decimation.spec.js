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

    it('should append data after decimation', function() {
      const data = originalData.slice();
      const point = {x: 10, y: 10};
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data,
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

      const sample = chart.data.datasets[0].data;
      expect(sample.length).toBe(5);
      sample.unshift({x: -1, y: -1});
      expect(data[0].x).toBe(-1);
      sample.shift();
      sample.push(point, {x: 11, y: 11});
      sample.pop();
      chart.update();

      // A previous sample must stop forwarding after the chart updates.
      sample.pop();
      expect(data).toEqual([...originalData, point]);
      expect(chart.data.datasets[0].data.length).toBe(5);
      const meta = chart.getDatasetMeta(0);
      const parsed = meta._parsed;
      expect(parsed[parsed.length - 1]).toBe(point);
      expect(meta.controller.getContext(parsed.length - 1).raw).toBe(point);

      chart.tooltip.setActiveElements([{datasetIndex: 0, index: parsed.length - 1}], {x: 0, y: 0});
      chart.update();
      expect(chart.tooltip.dataPoints[0].raw).toBe(point);
    });

    it('should not remove a different raw point on a bounded axis', function() {
      const data = Array.from({length: 20}, (_, x) => ({x, y: x}));
      const chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data,
            label: 'dataset1'
          }]
        },
        options: {
          parsing: false,
          scales: {
            x: {
              type: 'linear',
              min: 4,
              max: 13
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
      });

      const sample = chart.data.datasets[0].data;
      const firstX = sample[0].x;
      expect(firstX).toBeGreaterThan(0);
      expect(sample[sample.length - 1].x).toBe(13);

      expect(sample.pop().x).toBe(13);
      expect(data.length).toBe(20);
      expect(data[data.length - 1].x).toBe(19);

      chart.update();
      expect(chart.data.datasets[0].data[chart.data.datasets[0].data.length - 1].x).toBe(13);

      expect(chart.data.datasets[0].data.shift().x).toBe(firstX);
      expect(data.length).toBe(20);
      expect(data[0].x).toBe(0);

      chart.update();
      expect(chart.data.datasets[0].data[0].x).toBe(firstX);
    });

    it('should not forward pop or shift when the removed sample point is not the raw endpoint', function() {
      // Use spikes away from the raw endpoints so the adjacent LTTB samples are interior points.
      const data = Array.from({length: 12}, (_, x) => ({x, y: x === 2 || x === 9 ? 10 : 0}));
      const first = data[0];
      const last = data[11];
      const chart = window.acquireChart(decimatedConfig({data, label: 'dataset1'}));
      const sample = chart.data.datasets[0].data;

      expect(sample.length).toBe(5);
      expect(sample.pop()).toBe(last);
      expect(data.length).toBe(11);
      expect(data[10].x).toBe(10);

      const interiorTail = sample.pop();
      expect(interiorTail.x).toBeLessThan(10);
      expect(data.length).toBe(11);
      expect(data[10].x).toBe(10);

      expect(sample.shift()).toBe(first);
      expect(data.length).toBe(10);
      expect(data[0].x).toBe(1);

      const interiorHead = sample.shift();
      expect(interiorHead.x).toBeGreaterThan(1);
      expect(data.length).toBe(10);
      expect(data[0].x).toBe(1);
    });

    it('should detach sample forwarding when a dataset is removed and updated', function() {
      const data = originalData.slice();
      const dataset = {data, label: 'dataset1'};
      const chart = window.acquireChart(decimatedConfig(dataset));
      const sample = dataset.data;

      expect(sample.length).toBe(5);
      chart.data.datasets.splice(0, 1);
      chart.update();

      sample.pop();
      sample.shift();
      sample.push({x: 10, y: 10});
      sample.unshift({x: -1, y: -1});
      expect(data).toEqual(originalData);
      expect(sample._chartjs).toBeUndefined();
      expect(sample.pop).toBe(Array.prototype.pop);
      expect(sample.shift).toBe(Array.prototype.shift);

      chart.destroy();
      sample.pop();
      expect(data).toEqual(originalData);
    });

    it('should detach sample forwarding when a dataset is removed before destroy', function() {
      const data = originalData.slice();
      const dataset = {data, label: 'dataset1'};
      const chart = window.acquireChart(decimatedConfig(dataset));
      const sample = dataset.data;

      expect(sample.length).toBe(5);
      chart.data.datasets.splice(0, 1);
      chart.destroy();

      sample.pop();
      sample.shift();
      sample.push({x: 10, y: 10});
      sample.unshift({x: -1, y: -1});
      expect(data).toEqual(originalData);
      expect(sample._chartjs).toBeUndefined();
      expect(sample.pop).toBe(Array.prototype.pop);
      expect(sample.shift).toBe(Array.prototype.shift);
    });

    it('should detach sample forwarding when a dataset becomes ineligible', function() {
      const data = originalData.slice();
      const dataset = {data, label: 'dataset1'};
      const chart = window.acquireChart(decimatedConfig(dataset));
      const sample = dataset.data;

      expect(sample.length).toBe(5);
      chart.options.parsing = true;
      chart.update();

      sample.pop();
      sample.shift();
      sample.push({x: 10, y: 10});
      expect(data).toEqual(originalData);
    });

    it('should keep scriptable contexts aligned with the decimated sample', function() {
      const seen = [];
      window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: originalData.slice(),
            label: 'dataset1',
            pointRadius: (ctx) => {
              if (ctx.type === 'data') {
                seen.push(ctx.dataset.data[ctx.dataIndex] === ctx.raw);
              }
              return 3;
            }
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
      });

      expect(seen.length).toBeGreaterThan(0);
      expect(seen.every(Boolean)).toBe(true);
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
