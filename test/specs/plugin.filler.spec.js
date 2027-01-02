describe('Plugin.filler', function() {
  const fillerPluginRegisterWarning = 'Tried to use the \'fill\' option without the \'Filler\' plugin enabled. Please import and register the \'Filler\' plugin and make sure it is not disabled in the options';
  function decodedFillValues(chart) {
    return chart.data.datasets.map(function(dataset, index) {
      var meta = chart.getDatasetMeta(index) || {};
      expect(meta.$filler).toBeDefined();
      return meta.$filler.fill;
    });
  }

  describe('dataset.fill', function() {
    it('Should show a warning when trying to use the filler plugin in the dataset when it\'s not registered', function() {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      Chart.unregister(Chart.Filler);
      window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            fill: true
          }]
        }
      });

      expect(console.warn).toHaveBeenCalledWith(fillerPluginRegisterWarning);

      Chart.register(Chart.Filler);
    });

    it('Should show a warning when trying to use the filler plugin in the root options when it\'s not registered', function() {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      Chart.unregister(Chart.Filler);
      window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
          }]
        },
        options: {
          fill: true
        }
      });

      expect(console.warn).toHaveBeenCalledWith(fillerPluginRegisterWarning);

      Chart.register(Chart.Filler);
    });

    it('should support boundaries', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [
            {fill: 'origin'},
            {fill: 'start'},
            {fill: 'end'},
          ]
        }
      });

      expect(decodedFillValues(chart)).toEqual(['origin', 'start', 'end']);
    });

    it('should support absolute dataset index', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [
            {fill: 1},
            {fill: 3},
            {fill: 0},
            {fill: 2},
          ]
        }
      });

      expect(decodedFillValues(chart)).toEqual([1, 3, 0, 2]);
    });

    it('should support relative dataset index', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [
            {fill: '+3'},
            {fill: '-1'},
            {fill: '+1'},
            {fill: '-2'},
          ]
        }
      });

      expect(decodedFillValues(chart)).toEqual([
        3, // 0 + 3
        0, // 1 - 1
        3, // 2 + 1
        1, // 3 - 2
      ]);
    });

    it('should handle default fill when true (origin)', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [
            {fill: true},
            {fill: false},
          ]
        }
      });

      expect(decodedFillValues(chart)).toEqual(['origin', false]);
    });

    it('should ignore self dataset index', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [
            {fill: 0},
            {fill: '-0'},
            {fill: '+0'},
            {fill: 3},
          ]
        }
      });

      expect(decodedFillValues(chart)).toEqual([
        false, // 0 === 0
        false, // 1 === 1 - 0
        false, // 2 === 2 + 0
        false, // 3 === 3
      ]);
    });

    it('should ignore out of bounds dataset index', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [
            {fill: -2},
            {fill: 4},
            {fill: '-3'},
            {fill: '+1'},
          ]
        }
      });

      expect(decodedFillValues(chart)).toEqual([
        false, // 0 - 2 < 0
        false, // 1 + 4 > 3
        false, // 2 - 3 < 0
        false, // 3 + 1 > 3
      ]);
    });

    it('should ignore invalid values', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [
            {fill: 'foo'},
            {fill: '+foo'},
            {fill: '-foo'},
            {fill: '+1.1'},
            {fill: '-2.2'},
            {fill: 3.3},
            {fill: -4.4},
            {fill: NaN},
            {fill: Infinity},
            {fill: ''},
            {fill: null},
            {fill: []},
          ]
        }
      });

      expect(decodedFillValues(chart)).toEqual([
        false, // NaN (string)
        false, // NaN (string)
        false, // NaN (string)
        false, // float (string)
        false, // float (string)
        false, // float (number)
        false, // float (number)
        false, // NaN
        false, // !isFinite
        false, // empty string
        false, // null
        false, // array
      ]);
    });
  });

  describe('stack', function() {
    it('should keep the fill of a dataset whose point x differs from the dataset below by a tiny amount', function() {
      const chart = window.acquireChart({
        type: 'line',
        data: {
          labels: ['a', 'b', 'c', 'd', 'e'],
          datasets: [
            {data: [1, 2, 1, 2, 1], fill: 'stack', backgroundColor: 'rgb(0, 0, 255)', pointRadius: 0},
            {data: [1, 1, 1, 1, 1], fill: 'stack', backgroundColor: 'rgb(255, 128, 0)', pointRadius: 0},
          ],
        },
        options: {animation: false, scales: {y: {stacked: true}}}
      });

      chart.draw();
      const before = chart.canvas.toDataURL();

      chart.getDatasetMeta(1).data[2].x += 1e-9;
      chart.draw();
      const after = chart.canvas.toDataURL();

      expect(after).toBe(before);
    });
  });

  describe('relative dataset fill', function() {
    it('should draw the fill corner when the target matches two segments', function() {
      const chart = window.acquireChart({
        type: 'line',
        data: {
          labels: ['a', 'b', 'c', 'd', 'e'],
          datasets: [
            {data: [4, 5, 2, 6, 4], pointRadius: 0},
            {data: [null, 1, 4, 2, null], fill: '-1', backgroundColor: 'orange', pointRadius: 0},
          ],
        },
        options: {animation: false, scales: {y: {stacked: true}}}
      });

      const point = chart.getDatasetMeta(1).data[1];
      point.x += 1e-9;
      const matches = chart.getDatasetMeta(0).dataset.interpolate(point, 'x');
      expect(matches.length).toBeGreaterThan(1);

      const lineTo = vi.spyOn(chart.ctx, 'lineTo');
      chart.draw();

      expect(lineTo).toHaveBeenCalledWith(matches[0].x, matches[0].y);
      expect(lineTo).not.toHaveBeenCalledWith(undefined, undefined);
    });
  });

  describe('datasets changed before an update', function() {
    it.each([
      ['line', 'origin', 'pop'],
      ['line', 'origin', 'unshift'],
      ['radar', 'origin', 'pop'],
      ['radar', 'origin', 'unshift'],
      ['line', '+1', 'pop'],
      ['line', '-1', 'shift'],
      ['line', '-1', 'unshift']
    ])('should draw the same %s chart with fill %s after %s', function(type, fill, change) {
      const chart = window.acquireChart({
        type,
        data: {
          labels: ['a', 'b', 'c', 'd'],
          datasets: [{data: [1, 2, 3, 2]}, {data: [4, 6, 5, 4]}, {data: [9, 7, 8, 9]}]
        },
        options: {
          animation: false,
          elements: {line: {fill, backgroundColor: 'red'}},
          // the fill is clipped to the points inside the index scale
          scales: type === 'line' ? {x: {offset: true, min: 'b', max: 'c'}} : {}
        }
      });
      const before = chart.canvas.toDataURL();

      // only unshift uses the argument
      chart.data.datasets[change]({data: [2, 2, 2, 2]});
      chart.draw();
      expect(chart.canvas.toDataURL()).toBe(before);
    });
  });

  describe('options.plugins.filler.propagate', function() {
    it('should compute propagated fill targets if true', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [
            {fill: 'start', hidden: true},
            {fill: '-1', hidden: true},
            {fill: 1, hidden: true},
            {fill: '-2', hidden: true},
            {fill: '+1'},
            {fill: '+2'},
            {fill: '-1'},
            {fill: 'end', hidden: true},
          ]
        },
        options: {
          plugins: {
            filler: {
              propagate: true
            }
          }
        }
      });


      expect(decodedFillValues(chart)).toEqual([
        'start', // 'start'
        'start', // 1 - 1 -> 0 (hidden) -> 'start'
        'start', // 1 (hidden) -> 0 (hidden) -> 'start'
        'start', // 3 - 2 -> 1 (hidden) -> 0 (hidden) -> 'start'
        5,       // 4 + 1
        'end',   // 5 + 2 -> 7 (hidden) -> 'end'
        5,       // 6 - 1 -> 5
        'end',   // 'end'
      ]);
    });

    it('should preserve initial fill targets if false', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [
            {fill: 'start', hidden: true},
            {fill: '-1', hidden: true},
            {fill: 1, hidden: true},
            {fill: '-2', hidden: true},
            {fill: '+1'},
            {fill: '+2'},
            {fill: '-1'},
            {fill: 'end', hidden: true},
          ]
        },
        options: {
          plugins: {
            filler: {
              propagate: false
            }
          }
        }
      });

      expect(decodedFillValues(chart)).toEqual([
        'start', // 'origin'
        0,       // 1 - 1
        1,       // 1
        1,       // 3 - 2
        5,       // 4 + 1
        7,       // 5 + 2
        5,       // 6 - 1
        'end',   // 'end'
      ]);
    });

    it('should fill past a hidden dataset if true', function() {
      const draw = (fill) => window.acquireChart({
        type: 'line',
        data: {
          labels: ['a', 'b'],
          datasets: [
            {data: [1, 2]},
            {data: [3, 3], hidden: true, fill: '-1'},
            {data: [6, 5], fill, backgroundColor: 'red'}
          ]
        },
        options: {animation: false}
      }).canvas.toDataURL();

      expect(draw('-1')).toBe(draw(0));
      expect(draw('-1')).not.toBe(draw(false));
    });

    it.each([
      ['hidden', {hidden: true}],
      ['bar', {type: 'bar'}]
    ])('should not fill to a %s dataset if false', function(_name, options) {
      const draw = (fill) => window.acquireChart({
        type: 'line',
        data: {
          labels: ['a', 'b'],
          datasets: [{data: [1, 2], ...options}, {data: [4, 3], fill, backgroundColor: 'red'}]
        },
        options: {animation: false, plugins: {filler: {propagate: false}}}
      }).canvas.toDataURL();

      expect(draw('-1')).toBe(draw(false));
    });

    it('should prevent recursive propagation', function() {
      var chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [
            {fill: '+2', hidden: true},
            {fill: '-1', hidden: true},
            {fill: '-1', hidden: true},
            {fill: '-2'}
          ]
        },
        options: {
          plugins: {
            filler: {
              propagate: true
            }
          }
        }
      });

      expect(decodedFillValues(chart)).toEqual([
        false, // 0 + 2 -> 2 (hidden) -> 1 (hidden) -> 0 (loop)
        false, // 1 - 1 -> 0 (hidden) -> 2 (hidden) -> 1 (loop)
        false, // 2 - 1 -> 1 (hidden) -> 0 (hidden) -> 2 (loop)
        false, // 3 - 2 -> 1 (hidden) -> 0 (hidden) -> 2 (hidden) -> 1 (loop)
      ]);
    });
  });

  describe('boundary line', function() {
    function boundaryPointCount(xValues, xOptions) {
      const interpolate = vi.spyOn(Chart.elements.LineElement.prototype, 'interpolate');
      window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: xValues.map((x, i) => ({x, y: i + 1})),
            fill: true,
            segment: {
              borderColor: (ctx) => (ctx.p0DataIndex % 2 ? 'red' : 'blue')
            }
          }]
        },
        options: {
          scales: {
            x: {type: 'linear', ...xOptions}
          }
        }
      });
      return interpolate.mock.contexts.at(-1).points.length;
    }

    it('should only keep the ends when the line moves forward', function() {
      expect(boundaryPointCount([0, 1, 2, 3])).toBe(2);
    });

    it('should keep a pair of points for each segment when the line turns back', function() {
      expect(boundaryPointCount([0, 2, 1, 3])).toBe(6);
    });

    it('should keep a pair of points for each segment on a reversed scale', function() {
      expect(boundaryPointCount([0, 1, 2, 3], {reverse: true})).toBe(6);
    });
  });

  describe('start and end on each index axis', function() {
    // The alpha below and above a line at 3
    function fillAlpha(indexAxis, fill, reverse) {
      const valueAxis = indexAxis === 'x' ? 'y' : 'x';
      const chart = window.acquireChart({
        type: 'line',
        data: {
          labels: ['a', 'b', 'c'],
          datasets: [{data: [3, 3, 3], fill, backgroundColor: 'rgb(255, 0, 0)'}]
        },
        options: {
          animation: false,
          indexAxis,
          // Different on each side, so that no edge can stand in for another
          layout: {padding: {left: 5, right: 40, top: 15, bottom: 200}},
          elements: {line: {borderWidth: 0}, point: {radius: 0}},
          scales: {
            [indexAxis]: {display: false},
            [valueAxis]: {display: false, reverse, min: 0, max: 6}
          }
        }
      });
      const index = Math.round(chart.scales[indexAxis].getPixelForValue(1));

      return [0.5, 2.5, 3.5, 5.5].map((value) => {
        const pixel = Math.round(chart.scales[valueAxis].getPixelForValue(value));
        const [x, y] = indexAxis === 'x' ? [index, pixel] : [pixel, index];
        return chart.ctx.getImageData(x, y, 1, 1).data[3];
      });
    }

    it.each([
      {indexAxis: 'x', reverse: false},
      {indexAxis: 'x', reverse: true},
      {indexAxis: 'y', reverse: false},
      {indexAxis: 'y', reverse: true},
    ])('should fill \'start\' and \'end\' up to the edges of the chart area with indexAxis: $indexAxis and reverse: $reverse', function({indexAxis, reverse}) {
      const below = [255, 255, 0, 0];
      const above = [0, 0, 255, 255];
      expect(fillAlpha(indexAxis, 'start', reverse)).toEqual(reverse ? above : below);
      expect(fillAlpha(indexAxis, 'end', reverse)).toEqual(reverse ? below : above);
    });
  });

  describe('stack fill', function() {
    it.each([false, true])('should fill a horizontal stack with reverse: %s', function(reverse) {
      const chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [
            {data: [{x: 2, y: 1}, {x: 4, y: 3}]},
            {data: [{x: 3, y: 1}, {x: 3, y: 3}], fill: 'stack', backgroundColor: 'red'}
          ]
        },
        options: {
          indexAxis: 'y',
          animation: false,
          elements: {line: {borderWidth: 0}, point: {radius: 0}},
          scales: {
            x: {display: false, stacked: true, min: 0, max: 8, reverse},
            y: {display: false, type: 'linear', min: 0, max: 4}
          }
        }
      });
      const alpha = (x) => chart.ctx.getImageData(
        chart.scales.x.getPixelForValue(x), chart.scales.y.getPixelForValue(2), 1, 1).data[3];

      expect([alpha(1), alpha(4), alpha(7)]).toEqual([0, 255, 0]);
      chart.hide(0);
      expect([alpha(1), alpha(4), alpha(7)]).toEqual([255, 0, 0]);
    });

    it.each([
      {indexAxis: 'x', reverse: false},
      {indexAxis: 'x', reverse: true},
      {indexAxis: 'y', reverse: false},
      {indexAxis: 'y', reverse: true},
    ])('should fill gaps in lower datasets to the zero baseline with indexAxis: $indexAxis and reverse: $reverse', function({indexAxis, reverse}) {
      const valueAxis = indexAxis === 'x' ? 'y' : 'x';
      const point = (i, v) => ({[indexAxis]: i, [valueAxis]: v});
      const chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [
            {data: [point(1, null), point(2, 3), point(3, 2), point(4, 4), point(5, null)]},
            {data: [point(1, 3), point(2, 2), point(3, 4), point(4, 2), point(5, 3)], fill: 'stack', backgroundColor: 'rgb(255, 0, 0)'}
          ]
        },
        options: {
          indexAxis,
          animation: false,
          layout: {padding: 0},
          elements: {line: {borderWidth: 0}, point: {radius: 0}},
          scales: {
            [indexAxis]: {display: false, type: 'linear', min: 0, max: 6},
            [valueAxis]: {display: false, type: 'linear', stacked: true, min: 0, max: 10, reverse}
          }
        }
      });

      const alpha = (i, v) => {
        const iPixel = Math.round(chart.scales[indexAxis].getPixelForValue(i));
        const vPixel = Math.round(chart.scales[valueAxis].getPixelForValue(v));
        const [x, y] = indexAxis === 'x' ? [iPixel, vPixel] : [vPixel, iPixel];
        return chart.ctx.getImageData(x, y, 1, 1).data[3];
      };

      expect([alpha(1.5, 2), alpha(1.5, 8)]).toEqual([255, 0]);
      expect([alpha(3, 1), alpha(3, 4), alpha(3, 8)]).toEqual([0, 255, 0]);
      expect([alpha(4.5, 2), alpha(4.5, 8)]).toEqual([255, 0]);
    });

    it.each([
      {indexAxis: 'x', reverse: false, sign: 1},
      {indexAxis: 'x', reverse: true, sign: 1},
      {indexAxis: 'y', reverse: false, sign: 1},
      {indexAxis: 'y', reverse: true, sign: 1},
      {indexAxis: 'x', reverse: false, sign: -1},
      {indexAxis: 'x', reverse: true, sign: -1},
      {indexAxis: 'y', reverse: false, sign: -1},
      {indexAxis: 'y', reverse: true, sign: -1},
    ])('should fill gaps to the zero baseline on signed scales with indexAxis: $indexAxis, reverse: $reverse, sign: $sign', function({indexAxis, reverse, sign}) {
      const valueAxis = indexAxis === 'x' ? 'y' : 'x';
      const point = (i, v) => ({[indexAxis]: i, [valueAxis]: v === null ? null : sign * v});
      const chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [
            {data: [point(1, null), point(2, 2), point(3, 2), point(4, null)]},
            {data: [point(1, 3), point(2, 2), point(3, 2), point(4, 3)], fill: 'stack', backgroundColor: 'rgb(255, 0, 0)'}
          ]
        },
        options: {
          indexAxis,
          animation: false,
          layout: {padding: 0},
          elements: {line: {borderWidth: 0}, point: {radius: 0}},
          scales: {
            [indexAxis]: {display: false, type: 'linear', min: 0, max: 5},
            [valueAxis]: {display: false, type: 'linear', stacked: true, min: -6, max: 6, reverse}
          }
        }
      });

      const alpha = (i, v) => {
        const iPixel = Math.round(chart.scales[indexAxis].getPixelForValue(i));
        const vPixel = Math.round(chart.scales[valueAxis].getPixelForValue(v));
        const [x, y] = indexAxis === 'x' ? [iPixel, vPixel] : [vPixel, iPixel];
        return chart.ctx.getImageData(x, y, 1, 1).data[3];
      };

      expect([alpha(1.5, -3 * sign), alpha(1.5, 1.5 * sign), alpha(1.5, 5 * sign)]).toEqual([0, 255, 0]);
      expect([alpha(2.5, 1 * sign), alpha(2.5, 3 * sign), alpha(2.5, 5 * sign)]).toEqual([0, 255, 0]);
      expect([alpha(3.5, -3 * sign), alpha(3.5, 1.5 * sign), alpha(3.5, 5 * sign)]).toEqual([0, 255, 0]);
    });

    it.each([
      {indexAxis: 'x', reverse: false},
      {indexAxis: 'x', reverse: true},
      {indexAxis: 'y', reverse: false},
      {indexAxis: 'y', reverse: true},
    ])('should fill gaps to the nearest scale bound when zero is out of range with indexAxis: $indexAxis and reverse: $reverse', function({indexAxis, reverse}) {
      const valueAxis = indexAxis === 'x' ? 'y' : 'x';
      const point = (i, v) => ({[indexAxis]: i, [valueAxis]: v});
      const chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [
            {data: [point(1, null), point(2, -2), point(3, -2), point(4, null)]},
            {data: [point(1, -4), point(2, -3), point(3, -3), point(4, -4)], fill: 'stack', backgroundColor: 'rgb(255, 0, 0)'}
          ]
        },
        options: {
          indexAxis,
          animation: false,
          layout: {padding: 0},
          elements: {line: {borderWidth: 0}, point: {radius: 0}},
          scales: {
            [indexAxis]: {display: false, type: 'linear', min: 0, max: 5},
            [valueAxis]: {display: false, type: 'linear', stacked: true, min: -10, max: -1, reverse}
          }
        }
      });

      const alpha = (i, v) => {
        const iPixel = Math.round(chart.scales[indexAxis].getPixelForValue(i));
        const vPixel = Math.round(chart.scales[valueAxis].getPixelForValue(v));
        const [x, y] = indexAxis === 'x' ? [iPixel, vPixel] : [vPixel, iPixel];
        return chart.ctx.getImageData(x, y, 1, 1).data[3];
      };

      expect([alpha(1.5, -2.5), alpha(1.5, -7)]).toEqual([255, 0]);
      expect([alpha(2.5, -1.5), alpha(2.5, -3.5), alpha(2.5, -7)]).toEqual([0, 255, 0]);
      expect([alpha(3.5, -2.5), alpha(3.5, -7)]).toEqual([255, 0]);
    });

    it('should fill to the stepped line below', function() {
      const chart = window.acquireChart({
        type: 'line',
        data: {
          labels: ['a', 'b'],
          datasets: [
            {data: [0, 10], stepped: true},
            {data: [10, 10], stepped: true, fill: 'stack', backgroundColor: 'rgb(255, 0, 0)'},
          ]
        },
        options: {
          animation: false,
          layout: {padding: 0},
          elements: {line: {borderWidth: 0}, point: {radius: 0}},
          scales: {x: {display: false}, y: {display: false, stacked: true, min: 0, max: 20}}
        }
      });

      const x = Math.round(chart.scales.x.getPixelForValue(0.75));
      const y = Math.round(chart.scales.y.getPixelForValue(2));
      const [r, g, b, a] = chart.ctx.getImageData(x, y, 1, 1).data;

      expect([r, g, b, a]).toEqual([255, 0, 0, 255]);
    });

    function stackAlpha(datasets) {
      const chart = window.acquireChart({
        type: 'line',
        data: {
          labels: datasets[0].data.map((value, index) => String(index)),
          datasets: datasets.map((dataset, index) => index === datasets.length - 1
            ? {...dataset, fill: 'stack', backgroundColor: 'rgb(255, 0, 0)'}
            : dataset)
        },
        options: {
          animation: false,
          layout: {padding: 0},
          elements: {line: {borderWidth: 0}, point: {radius: 0}},
          scales: {x: {display: false}, y: {display: false, stacked: true, min: 0, max: 25}}
        }
      });

      return (index, value) => {
        const x = Math.round(chart.scales.x.getPixelForValue(index));
        const y = Math.round(chart.scales.y.getPixelForValue(value));
        return chart.ctx.getImageData(x, y, 1, 1).data[3];
      };
    }

    it.each([
      {stepped: true, filled: [[0.25, 2], [0.75, 2]], empty: []},
      {stepped: 'middle', filled: [[0.25, 2]], empty: [[0.75, 5]]},
      {stepped: 'after', filled: [[0.25, 11]], empty: [[0.25, 5]]},
    ])('should follow the nearest line below with stepped: $stepped', function({stepped, filled, empty}) {
      const alpha = stackAlpha([
        {data: [0, 0]},
        {data: [0, 10], stepped},
        {data: [10, 10]},
      ]);

      expect(filled.map(([index, value]) => alpha(index, value))).toEqual(filled.map(() => 255));
      expect(empty.map(([index, value]) => alpha(index, value))).toEqual(empty.map(() => 0));
    });

    it('should follow the straight line below a stepped line without points', function() {
      const alpha = stackAlpha([
        {data: [2, 12, 2]},
        {data: [null, null, null], stepped: true},
        {data: [5, 5, 5]},
      ]);

      expect(alpha(0.5, 9)).toBe(255);
      expect(alpha(0.5, 5)).toBe(0);
    });

    it('should follow the straight line below a gap in a stepped line', function() {
      const alpha = stackAlpha([
        {data: [2, 12, 2, 12, 2]},
        {data: [3, 3, null, 3, 3], stepped: true},
        {data: [5, 5, 5, 5, 5]},
      ]);

      expect(alpha(1.5, 9)).toBe(255);
      expect(alpha(1.5, 5)).toBe(0);
    });

    function linearAlpha(datasets) {
      const chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: datasets.map((dataset, index) => index === datasets.length - 1
            ? {...dataset, fill: 'stack', backgroundColor: 'rgb(255, 0, 0)'}
            : dataset)
        },
        options: {
          animation: false,
          layout: {padding: 0},
          elements: {line: {borderWidth: 0}, point: {radius: 0}},
          scales: {
            x: {type: 'linear', display: false, min: 0, max: 2},
            y: {display: false, min: 0, max: 25}
          }
        }
      });

      return (x, y) => chart.ctx.getImageData(
        Math.round(chart.scales.x.getPixelForValue(x)),
        Math.round(chart.scales.y.getPixelForValue(y)), 1, 1).data[3];
    }

    it('should not move the step of a stepped line on a different x grid', function() {
      const alpha = linearAlpha([
        {data: [{x: 0, y: 0}, {x: 2, y: 10}], stepped: 'middle'},
        {data: [{x: 0, y: 20}, {x: 0.5, y: 20}, {x: 2, y: 20}]},
      ]);

      expect(alpha(1.1, 3)).toBe(0);
    });

    it('should not move the step of a stepped line spanning a gap', function() {
      const alpha = linearAlpha([
        {data: [{x: 0, y: 0}, {x: 1, y: null}, {x: 2, y: 10}], stepped: 'middle', spanGaps: true},
        {data: [{x: 0, y: 20}, {x: 1, y: 20}, {x: 2, y: 20}]},
      ]);

      expect(alpha(0.6, 8)).toBe(255);
    });
  });
});
