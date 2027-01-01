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
      ['radar', 'stack', 'shift'],
      ['radar', 'stack', 'unshift'],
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
          scales: type === 'line' ? {x: {offset: true, min: 'b', max: 'c'}} : {r: {stacked: fill === 'stack'}}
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

  it('should fill a radar chart that is not stacked to the center', function() {
    const chart = window.acquireChart({
      type: 'radar',
      data: {
        labels: ['a', 'b', 'c'],
        datasets: [{data: [1, 1, 1]}, {data: [2, 2, 2], fill: 'stack', backgroundColor: 'black'}]
      },
      options: {
        elements: {point: {radius: 0}},
        scales: {r: {display: false, min: 0}}
      }
    });
    const {xCenter, yCenter} = chart.scales.r;

    expect(chart.ctx.getImageData(xCenter, yCenter, 1, 1).data[3]).toBe(255);
  });

  it.each([
    ['is not stacked', 'radar', {}], ['is on another scale', 'line', {stack: 'radar'}]
  ])('should fill a radar dataset to the center if the dataset below %s', function(_name, type, below) {
    const chart = window.acquireChart({
      type,
      data: {
        labels: ['a', 'b', 'c'],
        datasets: [{...below, data: [4, 4, 4]}, {type: 'radar', data: [2, 2, 2], stack: 'radar', fill: 'stack', backgroundColor: 'black'}]
      },
      options: {
        elements: {point: {radius: 0}},
        scales: {r: {type: 'radialLinear', display: false, min: 0}}
      }
    });
    const {xCenter, yCenter} = chart.scales.r;

    expect(chart.ctx.getImageData(xCenter, yCenter, 1, 1).data[3]).toBe(255);
  });

  describe('of a stacked radar chart', function() {
    const acquireStackedChart = (datasets, drawTime) => window.acquireChart({
      type: 'radar',
      data: {labels: ['a', 'b', 'c', 'd', 'e', 'f'], datasets},
      options: {
        elements: {point: {radius: 0}, line: {borderWidth: 0}},
        plugins: {legend: false, filler: {drawTime}},
        scales: {r: {display: false, stacked: true, min: 0, max: 10}}
      }
    });
    const bottom = {data: [4, 4, 4, 4, 4, 4], fill: false, tension: 0.4};
    const top = {data: [4, 4, 4, 4, 4, 4], fill: 'stack', backgroundColor: 'black'};
    const alphaAt = (chart, value) => {
      const {x, y} = chart.scales.r.getPointPositionForValue(1, value);
      return chart.ctx.getImageData(x, y, 1, 1).data[3];
    };

    it('should follow the curves of the dataset below, also if another dataset is between them', function() {
      const chart = acquireStackedChart([bottom, top]);
      const chartWithEmpty = acquireStackedChart([bottom, {data: []}, top]);

      expect(chartWithEmpty.canvas.toDataURL()).toBe(chart.canvas.toDataURL());
    });

    it.each(['stack', '-1'])('should follow the curves of the dataset below, also if drawTime is beforeDraw and fill is %s', function(fill) {
      const [early, late] = ['beforeDraw', 'beforeDatasetsDraw'].map((drawTime) => acquireStackedChart([bottom, {...top, fill}], drawTime));

      expect(alphaAt(early, 6)).toBe(255);
      expect(early.canvas.toDataURL()).toBe(late.canvas.toDataURL());
    });

    it('should not go to the center at a gap that the line spans', function() {
      const chart = acquireStackedChart([bottom, {...top, data: [4, null, 4, 4, 4, 4], spanGaps: true}]);

      expect(alphaAt(chart, 2)).toBe(0);
    });

    it.each([1, -1])('should not cross zero at a gap that the line spans when its values have the sign of %d', function(sign) {
      const values = (list) => list.map((value) => value && value * sign);
      const other = {data: values([-4, -4, -4, -4, -4, -4]), fill: false};
      const chart = acquireStackedChart([other, {...top, data: values([null, 4, 4, 4, 4, 4]), spanGaps: true}]);
      Object.assign(chart.options.scales.r, {min: -6, max: 6});
      chart.update();
      const {x, y} = chart.scales.r.getPointPositionForValue(0, -2 * sign);

      expect(chart.ctx.getImageData(x, y, 1, 1).data[3]).toBe(0);
    });

    it('should go to zero at a gap that the line spans between values with different signs', function() {
      const chart = acquireStackedChart([bottom, {...top, data: [4, null, -4, 4, 4, 4], spanGaps: true}]);
      chart.options.scales.r.min = -10;
      chart.update();

      expect(alphaAt(chart, 2)).toBe(0);
    });

    it.each([
      [[4, 4, 4, null, 4, 4], [-2, -2, -2, 2, -2, -2]], [[4, 4, 4, 4], [-2, -2, -2, -2, 2, 2]]
    ])('should follow the curves of the dataset below where the line is drawn: %j', function(data, between) {
      const chart = acquireStackedChart([bottom, {...top, data}]);
      const chartWithBetween = acquireStackedChart([bottom, {data: between, fill: false}, {...top, data}]);

      expect(chartWithBetween.canvas.toDataURL()).toBe(chart.canvas.toDataURL());
    });

    it.each([
      [[-4, -4, -4, -4, -4, -4], top.data], [[], top.data], [[null, 4, null, null, null, null], [4, null, 4, 4, 4, 4]]
    ])('should fill like origin on a circular grid if no dataset below fits: %j', function(below, data) {
      const [stack, origin] = ['stack', 'origin'].map((fill) => {
        const chart = acquireStackedChart([{data: below, fill: false}, {...top, data, fill}]);
        Object.assign(chart.options.scales.r, {min: -6, max: 6, grid: {circular: true}});
        chart.update();
        return chart.canvas.toDataURL();
      });

      expect(stack).toBe(origin);
    });

    it('should cross zero if the mode is single', function() {
      const chart = acquireStackedChart([bottom, {...top, data: [-6, -6, -6, -6, -6, -6]}]);
      Object.assign(chart.options.scales.r, {stacked: 'single', min: -10});
      chart.update();

      expect(alphaAt(chart, 2)).toBe(255);
    });

    it('should end a value of zero at the dataset that it is stacked on', function() {
      const negative = {data: [-2, -2, -2, -2, -2, -2], fill: false};
      const chart = acquireStackedChart([bottom, negative, {...top, data: [0, 0, 0, 0, 0, 0]}]);

      expect(alphaAt(chart, 3)).toBe(0);
    });
  });
});
