describe('Plugin.decimation', function() {
  function decimatePoints(data, algorithm) {
    const chart = window.acquireChart({
      type: 'line',
      data: {datasets: [{data}]},
      options: {
        parsing: false,
        animation: false,
        scales: {x: {type: 'linear'}},
        plugins: {decimation: {enabled: true, algorithm}}
      }
    }, {canvas: {width: 200, height: 100}, wrapper: {width: 200, height: 100}});
    return chart.data.datasets[0].data;
  }

  describe('min-max', function() {
    function points(data) {
      const chart = window.acquireChart({
        type: 'line',
        data: {datasets: [{data}]},
        options: {
          parsing: false,
          scales: {x: {type: 'linear'}},
          plugins: {
            decimation: {enabled: true, algorithm: 'min-max', threshold: 2}
          }
        }
      }, {
        canvas: {height: 100, width: 20},
        wrapper: {height: 100, width: 20}
      });
      return chart.data.datasets[0].data;
    }

    function values(data) {
      return points(data).map(point => point.y);
    }

    it('preserves final bucket extrema and endpoint', function() {
      const data = [
        {x: 0, y: 0}, {x: 10, y: 2}, {x: 10, y: 100},
        {x: 10, y: -20}, {x: 10, y: 3}
      ];
      expect(values(data)).toEqual([0, 2, 100, -20, 3]);
    });

    it('preserves extrema when x values are identical', function() {
      const data = [
        {x: 10, y: 0}, {x: 10, y: 3}, {x: 10, y: 40},
        {x: 10, y: -10}, {x: 10, y: 4}
      ];
      expect(values(data)).toEqual([0, 40, -10, 4]);
    });

    it('keeps the first tied extrema in source order', function() {
      const data = [
        {x: 10, y: 0, id: 'start'},
        {x: 10, y: -30, id: 'first-min'},
        {x: 10, y: -30, id: 'second-min'},
        {x: 10, y: 50, id: 'first-max'},
        {x: 10, y: 50, id: 'second-max'},
        {x: 10, y: 5, id: 'end'}
      ];
      const decimated = points(data);

      expect(decimated.map(point => point.id)).toEqual(['start', 'first-min', 'first-max', 'end']);
      expect(decimated[3]).toBe(data[5]);
    });

    it('keeps the last point when the chart width is fractional', function() {
      const data = Array.from({length: 1001}, (_, x) => ({x, y: 0}));
      const chart = window.acquireChart({
        type: 'line',
        data: {datasets: [{data}]},
        options: {
          responsive: true,
          maintainAspectRatio: false,
          parsing: false,
          scales: {x: {type: 'linear'}},
          plugins: {
            decimation: {enabled: true, algorithm: 'min-max', threshold: 2}
          }
        }
      }, {
        canvas: {style: ''},
        wrapper: {style: 'width: 100.5px; height: 100px; position: relative'}
      });

      expect(chart.width).toBe(100.5);
      expect(chart.data.datasets[0].data.at(-1)).toBe(data[1000]);
    });

    it.each([
      ['a single point', [0, 5, 10], [1, 2, 3], [1, 2, 3]],
      ['two points', [0, 10, 10], [1, 2, 3], [1, 2, 3]],
      ['flat points', [0, 10, 10, 10], [0, 1, 1, 1], [0, 1, 1]],
      ['its extrema first and last', [0, 10, 10, 10], [0, -5, 0, 9], [0, -5, 9]],
      ['one value between missing ones', [0, 10, 10, 10], [0, null, 5, null], [0, null, 5, null]],
      ['one value after a missing one', [0, 10, 10], [0, null, 5], [0, null, 5]]
    ])('does not repeat a point when the final bucket has %s', function(_, x, y, expected) {
      expect(values(x.map((value, i) => ({x: value, y: y[i]})))).toEqual(expected);
    });

    it('places the final bucket extrema at the same x as in the other buckets', function() {
      const data = Array.from({length: 1001}, (_, x) => ({x, y: 0}));
      data[998].y = -5;
      data[999].y = 9;
      const chart = window.acquireChart({
        type: 'line',
        data: {datasets: [{data}]},
        options: {
          responsive: true,
          maintainAspectRatio: false,
          parsing: false,
          scales: {x: {type: 'linear'}},
          plugins: {
            decimation: {enabled: true, algorithm: 'min-max', threshold: 2}
          }
        }
      }, {
        canvas: {style: ''},
        wrapper: {style: 'width: 100.5px; height: 100px; position: relative'}
      });

      // The average of the x values after the starting point of the bucket
      expect(chart.data.datasets[0].data.slice(-4)).toEqual([
        data[996], {x: 998.5, y: -5}, {x: 998.5, y: 9}, data[1000]
      ]);
    });
  });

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

    it('should keep the last point at a repeated x-axis maximum', function() {
      const last = {x: 9, y: 42};
      const data = [...originalData, last, {x: 10, y: 10}];
      const config = decimatedConfig({data});
      config.options.scales.x.max = 9;
      const chart = window.acquireChart(config);
      const points = chart.data.datasets[0].data;

      expect(points.length).toBe(5);
      expect(points[points.length - 1]).toEqual(last);
    });

    it.each([
      {indexAxis: 'x', lineIndexAxis: 'y', expectedCount: 10},
      {indexAxis: 'y', lineIndexAxis: 'x', expectedCount: 5},
    ])('should use the line index axis $lineIndexAxis instead of the chart index axis $indexAxis', function({indexAxis, lineIndexAxis, expectedCount}) {
      const config = decimatedConfig({data: originalData});
      config.options.indexAxis = indexAxis;
      config.options.datasets = {line: {indexAxis: lineIndexAxis}};
      const chart = window.acquireChart(config);

      expect(chart.getDatasetMeta(0).data.length).toBe(expectedCount);
    });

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

    it('should restore the data on the update that makes a decimated dataset need parsing', function() {
      const dataset = {data: originalData, label: 'dataset1', parsing: false};
      const chart = window.acquireChart(decimatedConfig(dataset));
      expect(chart.getDatasetMeta(0).data.length).toBe(5);

      dataset.parsing = true;
      chart.update();

      expect(dataset.data).toBe(originalData);
      expect(chart.getDatasetMeta(0).data.length).toBe(10);
    });

    it('should draw object data set on a decimated dataset', function() {
      const dataset = {data: originalData, label: 'dataset1', parsing: false};
      const chart = window.acquireChart(decimatedConfig(dataset));
      expect(chart.getDatasetMeta(0).data.length).toBe(5);
      const data = {0: 1, 1: 2, 2: 3};

      dataset.data = data;
      chart.update();

      expect(dataset.data).toBe(data);
      expect(chart.getDatasetMeta(0).data.length).toBe(3);
    });

    it('should keep the new data of a copied dataset that needs parsing', function() {
      const chart = window.acquireChart(decimatedConfig({data: originalData, label: 'dataset1'}));
      expect(chart.getDatasetMeta(0).data.length).toBe(5);
      const data = originalData.slice(0, 8);
      const copy = {...chart.data.datasets[0], data, parsing: true};

      chart.data.datasets = [copy];
      chart.update();

      expect(copy.data).toBe(data);
      expect(chart.getDatasetMeta(0).data.length).toBe(8);
    });

    it('should use the dataset options of the line type in a mixed chart', function() {
      const config = decimatedConfig({type: 'line', data: originalData, label: 'dataset1'});
      delete config.options.parsing;
      config.type = 'bar';
      config.options.datasets = {line: {parsing: false}};
      const chart = window.acquireChart(config);

      expect(chart.getDatasetMeta(0).data.length).toBe(5);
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

    it.each([
      [null, 2012], [undefined, 2012], [NaN, 2012],
      [null, 2030], [undefined, 2030], [NaN, 2030],
    ])('should ignore %s at index %i and keep the real low point', function(missing, index) {
      const data = Array.from({length: 5000}, (_, x) => ({x, y: 100 + x % 7}));
      data[2010].y = 40;
      data[index].y = missing;
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[2010]);
      expect(points).not.toContain(data[index]);
    });

    it.each([
      [null, 0], [undefined, 0], [NaN, 0],
      [null, 1990], [undefined, 1990], [NaN, 1990],
    ])('should keep a low point after a gap of %s from index %i', function(missing, start) {
      const isGap = x => x >= start && x < start + 60;
      const data = Array.from({length: 5000}, (_, x) => ({x, y: isGap(x) ? missing : 100 + x % 7}));
      data[start + 67].y = 40;
      expect(decimatePoints(data, 'lttb')).toContain(data[start + 67]);
    });

    it('should keep a low point between two gaps', function() {
      const isGap = x => (x >= 1990 && x < 2050) || (x >= 2070 && x < 2130);
      const data = Array.from({length: 5000}, (_, x) => ({x, y: isGap(x) ? null : 100 + x % 7}));
      data[2052].y = 40;
      expect(decimatePoints(data, 'lttb')).toContain(data[2052]);
    });

    it.each([2510, 4998])('should keep a wide gap with a single null at index %i', function(index) {
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= index ? i : i + 5000, y: 100 + i % 7}));
      data[index].y = null;
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[index]);
      expect(points.length).toBe(200);
    });

    it.each([
      [null, 2505], [undefined, 2505], [NaN, 2505],
      [null, 2515], [undefined, 2515], [NaN, 2515],
    ])('should keep both a wide gap of a single %s and the peak next to it at index %i', function(missing, peak) {
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= 2510 ? i : i + 5000, y: 100 + i % 7}));
      data[2510].y = missing;
      data[peak].y = 1000;
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[2510]);
      expect(points).toContain(data[peak]);
      expect(points.length).toBe(200);
      expect(points.every((point, i) => i === 0 || point.x > points[i - 1].x)).toBe(true);
    });

    it('should keep a peak next to a wide gap before the last point', function() {
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= 4998 ? i : i + 5000, y: 100 + i % 7}));
      data[4998].y = null;
      data[4990].y = 1000;
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[4998]);
      expect(points).toContain(data[4990]);
      expect(points.every((point, i) => i === 0 || point.x > points[i - 1].x)).toBe(true);
    });

    it.each([2489, 2499])('should keep a peak at index %i in the bucket before a wide gap in noisy data', function(peak) {
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= 2510 ? i : i + 5000, y: 100 + i * 37 % 11}));
      data[2510].y = null;
      data[peak].y = 1000;
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[2510]);
      expect(points).toContain(data[peak]);
    });

    it.each([2500, 2510])('should keep a peak before a wide gap at index %i where the values change level', function(gap) {
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= gap ? i : i + 5000, y: i <= gap ? 100 : 500}));
      data[gap].y = null;
      data[2489].y = 160;
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[gap]);
      expect(points).toContain(data[2489]);
    });

    it('should keep equal peaks in neighboring buckets before a wide gap', function() {
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= 2523 ? i : i + 200, y: 100 + i % 7}));
      data[2449].y = 1000;
      data[2495].y = 1000;
      data[2523].y = null;
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[2449]);
      expect(points).toContain(data[2495]);
      expect(points).toContain(data[2523]);
    });

    it.each([
      {gaps: [[2440, 2475], [2510, 2510]], peak: 2505},
      {gaps: [[4940, 4980], [4998, 4998]], peak: 4990},
      {gaps: [[4980, 4980], [4998, 4998]], peak: 4600},
    ])('should select the same points for null and NaN with gaps $gaps', function({gaps, peak}) {
      const getIndices = missing => {
        const isGap = i => gaps.some(([from, to]) => i >= from && i <= to);
        const data = Array.from({length: 5000}, (_, i) => ({x: i + 5000 * gaps.filter(([, to]) => i > to).length, y: isGap(i) ? missing : 100 + i % 7}));
        data[peak].y = 1000;
        return decimatePoints(data, 'lttb').map(point => data.indexOf(point));
      };
      expect(getIndices(null)).toEqual(getIndices(NaN));
    });

    it('should keep the order of the points when the next bucket has an invalid x', function() {
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= 2524 ? i : i + 5000, y: 100 + i % 7}));
      data[2524].y = null;
      data[2525].y = 1000;
      data[2560].x = NaN;
      const indices = decimatePoints(data, 'lttb').map(point => data.indexOf(point));
      expect(indices).toContain(2524);
      expect(indices).toEqual([...indices].sort((a, b) => a - b));
    });

    it('should keep a low point before a level change and a wide gap at the end', function() {
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= 4998 ? i : i + 5000, y: (i < 4985 ? 100 : 500) + i % 7}));
      data[4958].y = 0;
      data[4998].y = null;
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[4958]);
      expect(points).toContain(data[4998]);
    });

    it.each([-500, 500])('should keep a peak before a wide gap in a curve around %i, when the next bucket has no values', function(level) {
      const isGap = i => i === 2510 || (i >= 2525 && i < 2560);
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= 2510 ? i : i + 5000, y: isGap(i) ? null : level + 400 * Math.sin((i + 140) / 600 * 2 * Math.PI)}));
      data[2492].y += 300;
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[2492]);
      expect(points).toContain(data[2510]);
    });

    it('should replace only the point of the same bucket by a wide gap in a flat line', function() {
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= 2510 ? i : i + 5000, y: 100}));
      data[2510].y = null;
      const points = decimatePoints(data, 'lttb');
      expect(points.filter(({x}) => x > 2440 && x < 2525).map(({x}) => x)).toEqual([2449, 2474, 2510]);
    });

    it('should keep a low point before a wide gap between buckets without values', function() {
      const isGap = i => (i >= 2440 && i < 2475) || (i >= 2525 && i < 2560);
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= 2510 ? i : i + 5000, y: isGap(i) ? NaN : 100 + i % 7}));
      data[2510].y = NaN;
      data[2485].y = 40;
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[2510]);
      expect(points).toContain(data[2485]);
    });

    it('should keep the first point before a wide gap', function() {
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= 10 ? i : i + 5000, y: 100}));
      data[10].y = null;
      data[15].y = 1000;
      const points = decimatePoints(data, 'lttb');
      expect(points[0]).toBe(data[0]);
      expect(points).toContain(data[10]);
    });

    it('should keep wide gaps in neighboring buckets', function() {
      const gaps = [2510, 2530, 2560, 2580];
      const data = Array.from({length: 5000}, (_, i) => ({x: i + 5000 * gaps.filter(gap => i > gap).length, y: 100 + i % 7}));
      gaps.forEach(gap => {
        data[gap].y = null;
      });
      const points = decimatePoints(data, 'lttb');
      gaps.forEach(gap => expect(points).toContain(data[gap]));
      expect(points.length).toBe(200);
    });

    it('should keep a long gap in the bucket before the last one and a wide gap before the last point', function() {
      const isGap = i => i >= 4940 && i <= 4980;
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= 4998 ? i : i + 5000, y: isGap(i) ? null : 100 + i % 7}));
      data[4998].y = null;
      const points = decimatePoints(data, 'lttb');
      expect(points.some(point => point.y === null && isGap(point.x))).toBe(true);
      expect(points).toContain(data[4998]);
    });

    it('should keep a peak between two wide gaps in the last bucket', function() {
      const data = Array.from({length: 5000}, (_, i) => ({x: i + 5000 * [4980, 4998].filter(gap => i > gap).length, y: 100 + i % 7}));
      data[4980].y = null;
      data[4998].y = null;
      data[4985].y = 1000;
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[4985]);
      expect(points).toContain(data[4998]);
      expect(points.length).toBe(200);
    });

    it('should keep the first point of a step before a wide gap instead of a small peak', function() {
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= 2510 ? i : i + 5000, y: i === 2470 || i >= 2475 ? 500 : 100}));
      data[2505].y = 750;
      data[2510].y = null;
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[2475]);
      expect(points).not.toContain(data[2505]);
    });

    it('should keep the values before missing values at the end', function() {
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= 4990 ? i : i + 5000, y: i >= 4990 ? null : 100 + i % 7}));
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[4977]);
      expect(points[points.length - 1]).toBe(data[4999]);
    });

    it('should keep the last of two wide gaps in a bucket', function() {
      const data = Array.from({length: 5000}, (_, i) => ({x: i + 5000 * [2503, 2515].filter(gap => i > gap).length, y: 100 + i % 7}));
      data[2503].y = null;
      data[2515].y = null;
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[2515]);
      expect(points).not.toContain(data[2503]);
    });

    it('should keep a peak in the bucket before a wide gap', function() {
      const data = Array.from({length: 5000}, (_, i) => ({x: i <= 2510 ? i : i + 5000, y: 100 + i % 7}));
      data[2510].y = null;
      data[2480].y = 1000;
      const points = decimatePoints(data, 'lttb');
      expect(points).toContain(data[2510]);
      expect(points).toContain(data[2480]);
    });

    it('should keep a low point next to a wide distance without missing values', function() {
      const data = Array.from({length: 5000}, (_, i) => ({x: i < 2510 ? i : i + 5000, y: 100 + i % 7}));
      data[2505].y = 40;
      expect(decimatePoints(data, 'lttb')).toContain(data[2505]);
    });

    it('should keep the values of sparse data', function() {
      const data = Array.from({length: 5000}, (_, x) => ({x, y: x % 40 ? null : 100}));
      const points = decimatePoints(data, 'lttb');
      expect(points.filter(point => point.y !== null).length).toBeGreaterThan(120);
    });

    it('should keep the values of descending data', function() {
      const data = Array.from({length: 5000}, (_, i) => ({x: 5000 - i, y: i % 25 === 3 ? null : 100}));
      const points = decimatePoints(data, 'lttb');
      expect(points.filter(point => point.y !== null).length).toBeGreaterThan(190);
    });

    it('should not replace a point after missing values at the start', function() {
      const data = Array.from({length: 5000}, (_, i) => ({x: i < 2 ? i : i + 10000, y: i < 2 ? null : 100 + i % 7}));
      data[10].y = 40;
      expect(decimatePoints(data, 'lttb')).toContain(data[10]);
    });

    it('should handle missing start points and all-null buckets', function() {
      const data = Array.from({length: 100}, (_, x) => ({x, y: x >= 20 && x <= 40 ? null : 100}));
      data[0].y = null;
      data[55].y = 40;
      const points = getSamples(data, 13);
      expect(points.length).toBe(13);
      expect(points.every(point => point !== undefined)).toBe(true);
      expect(points).toContain(data[55]);

      const beforeNull = Array.from({length: 100}, (_, x) => ({x, y: x >= 30 && x <= 45 ? null : 100}));
      beforeNull[25].y = 40;
      expect(getSamples(beforeNull, 13)).toContain(beforeNull[25]);
    });
  });

  describe('min-max', function() {
    it.each([
      [null, 100, 40, 2012], [undefined, 100, 40, 2012], [NaN, 100, 40, 2012],
      [null, -100, -40, 2012],
      [null, 100, 40, 2000], [undefined, 100, 40, 2000], [NaN, 100, 40, 2000],
    ])('should ignore %s with base %i and keep peak %i at index %i', function(missing, base, peak, index) {
      const data = Array.from({length: 5000}, (_, x) => ({x, y: base + x % 7}));
      const otherPeak = base < 0 ? base - 40 : base + 40;
      data[2010].y = peak;
      data[2015].y = otherPeak;
      data[index].y = missing;
      const points = decimatePoints(data, 'min-max');
      expect(points.some(point => point.y === peak)).toBe(true);
      expect(points.some(point => point.y === otherPeak)).toBe(true);
      if (index !== 2000) {
        expect(points.some(point => Object.is(point.y, missing))).toBe(false);
      }
    });

    it('should not duplicate a single finite point or add intermediate nulls', function() {
      const data = Array.from({length: 5000}, (_, x) => ({x, y: x >= 2000 && x <= 2024 ? null : 100 + x % 7}));
      const allNullPoints = decimatePoints(data, 'min-max').filter(point => point.x >= 2000 && point.x <= 2024);
      expect(allNullPoints.length).toBe(2);
      expect(allNullPoints.every(point => point.y === null)).toBe(true);

      data[2010].y = 40;
      expect(decimatePoints(data, 'min-max').filter(point => point.y === 40).length).toBe(1);
    });
  });
});
