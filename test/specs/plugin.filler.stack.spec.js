describe('Plugin.filler stack geometry', function() {
  function stackChart(axis, datasets, {reverseIndex = false, reverseValue = false, stacked = false, drawTime, min = 0} = {}) {
    const index = {type: 'linear', display: false, min: 0, max: 2, reverse: reverseIndex};
    const value = {type: 'linear', display: false, min, max: 25, reverse: reverseValue, stacked};
    return window.acquireChart({
      type: 'line',
      data: {datasets: datasets.map(({data, ...options}) => ({
        fill: false,
        ...options,
        data: data.map(([indexValue, valueValue]) => axis === 'x'
          ? {x: indexValue, y: valueValue}
          : {x: valueValue, y: indexValue})
      }))},
      options: {
        indexAxis: axis,
        responsive: false,
        devicePixelRatio: 1,
        animation: false,
        layout: {padding: 0},
        plugins: {legend: false, tooltip: false, filler: {drawTime: drawTime || 'beforeDatasetDraw'}},
        elements: {line: {borderWidth: 0}, point: {radius: 0}},
        scales: axis === 'x' ? {x: index, y: value} : {x: value, y: index}
      }
    }, {canvas: {width: 311, height: 233}});
  }

  function pixel(chart, index, value) {
    const [x, y] = chart.options.indexAxis === 'x' ? [index, value] : [value, index];
    return Array.from(chart.ctx.getImageData(
      Math.round(chart.scales.x.getPixelForValue(x)),
      Math.round(chart.scales.y.getPixelForValue(y)), 1, 1
    ).data);
  }

  function upper(data = [[0, 20], [2, 20]]) {
    return {data, fill: 'stack', backgroundColor: 'red'};
  }

  it('skips a fill value that the logarithmic scale cannot map', function() {
    const chart = window.acquireChart({
      type: 'line',
      data: {datasets: [{
        data: [{x: 0, y: 2}, {x: 1, y: 8}, {x: 2, y: 2}],
        fill: {value: -1},
        backgroundColor: 'red'
      }]},
      options: {
        responsive: false,
        devicePixelRatio: 1,
        animation: false,
        plugins: {legend: false, tooltip: false},
        elements: {line: {borderWidth: 0}, point: {radius: 0}},
        scales: {
          x: {type: 'linear', min: 0, max: 2, display: false},
          y: {type: 'logarithmic', min: 1, max: 10, display: false}
        }
      }
    });
    expect(pixel(chart, 1, 4)[3]).toBe(0);
  });

  it('cancels the fill for a line that retraces the same stroke', function() {
    const chart = stackChart('x', [
      {data: [[0, 5], [2, 5]]},
      upper([[0, 20], [2, 20], [0, 20]])
    ]);
    expect(pixel(chart, 1, 10)[3]).toBe(0);
  });

  it('honors negative clip offsets when filling between datasets', function() {
    const chart = stackChart('x', [
      {data: [[0, 5], [2, 5]]},
      {...upper(), fill: 0, clip: -40}
    ]);
    expect(pixel(chart, 0.1, 10)[3]).toBe(0);
    expect(pixel(chart, 1, 10)[3]).toBe(255);
  });

  it('composites overlapping segments separately when filling to a dataset', function() {
    const chart = stackChart('x', [
      {data: [[0, 0], [2, 0]]},
      {
        data: [[0, 5], [2, 5], [1, null], [0, 5], [2, 5]],
        fill: 0,
        backgroundColor: 'rgba(255, 0, 0, 0.5)'
      }
    ]);
    expect(pixel(chart, 1, 2)[3]).toBe(192);
  });

  it('paints source segment colors in stroke order across overlapping target runs', function() {
    const twoRuns = (first, last) => [[0, first], [2, first], [1, null], [0, last], [2, last]];
    const chart = stackChart('x', [
      {data: twoRuns(6, 4)},
      {
        data: twoRuns(8, 2),
        fill: 0,
        segment: {backgroundColor: ({p0DataIndex}) => p0DataIndex < 2 ? 'red' : 'blue'}
      }
    ]);
    expect(pixel(chart, 1, 5)).toEqual([0, 0, 255, 255]);
  });

  it('keeps the curve after clipping inside a lower Bézier segment', function() {
    const chart = stackChart('x', [
      {data: [[0, 2], [0.6, 14], [1.4, 5], [2, 11]], tension: 0.4},
      upper([[0.3, 21], [0.9, 21], [1.8, 21]])
    ]);
    // This pixel lies below the native lower curve and above the chord of the clipped piece.
    expect(pixel(chart, 0.39, 11.5)[3]).toBe(0);
    expect(pixel(chart, 0.39, 18)[3]).toBe(255);
  });

  for (const axis of ['x', 'y']) {
    describe(`indexAxis: ${axis}`, function() {
      it('composites overlapping segments separately across a gap', function() {
        const chart = stackChart(axis, [{
          data: [[0, 8], [2, 8], [1, null], [2, 6], [0, 6]],
          fill: 'origin',
          backgroundColor: 'rgba(255, 0, 0, 0.5)'
        }]);
        expect(pixel(chart, 1, 3)[3]).toBeGreaterThan(128);
      });

      it('keeps the lower step in place when the upper line adds an index sample', function() {
        const chart = stackChart(axis, [
          {data: [[0, 0], [2, 10]], stepped: 'middle'},
          upper([[0, 20], [0.5, 20], [2, 20]]),
        ]);
        expect(pixel(chart, 1.1, 3)[3]).toBe(0);
        expect(pixel(chart, 1.1, 12)[3]).toBe(255);
      });

      for (const reverseIndex of [false, true]) {
        for (const {stepped, x, y} of [
          {stepped: true, x: [255, 255], y: [0, 0]},
          {stepped: 'middle', x: [255, 0], y: [0, 0]},
          {stepped: 'after', x: [0, 0], y: [255, 255]},
        ]) {
          it(`follows the drawn ${stepped} step across clipped endpoints (reverse=${reverseIndex})`, function() {
            const chart = stackChart(axis, [
              {data: [[0, 0], [2, 10]], stepped},
              upper([[0.25, 20], [0.5, 20], [1.75, 20]]),
            ], {reverseIndex});
            expect([pixel(chart, 0.75, 2)[3], pixel(chart, 1.25, 2)[3]]).toEqual(axis === 'x' ? x : y);
            expect(pixel(chart, 1.25, 12)[3]).toBe(255);
          });
        }
      }

      it('includes lower vertices absent from the upper line', function() {
        const chart = stackChart(axis, [
          {data: [[0, 0], [1, 15], [2, 0]], stepped: 'middle'},
          upper(),
        ]);
        const alpha = [0.25, 0.9, 1.75].map((index) => pixel(chart, index, 5)[3]);
        expect(alpha).toEqual(axis === 'x' ? [255, 0, 255] : [0, 0, 0]);
        expect(pixel(chart, 0.9, 18)[3]).toBe(255);
      });

      it('keeps both sides of a repeated index value', function() {
        const chart = stackChart(axis, [
          {data: [[0, 0], [1, 0], [1, 10], [2, 10]], stepped: true},
          upper(),
        ]);
        expect([pixel(chart, 0.75, 5)[3], pixel(chart, 1.25, 5)[3]]).toEqual([255, 0]);
      });

      it('uses the first drawn run when the lower line turns back', function() {
        const chart = stackChart(axis, [
          {data: [[0, 0], [2, 10], [0, 18]], stepped: 'middle'},
          upper(),
        ]);
        expect(pixel(chart, 0.75, 8)[3]).toBe(255);
      });

      for (const deepLine of [false, true]) {
        it(`fills an unsampled gap to the ${deepLine ? 'deeper line' : 'value-scale minimum'}`, function() {
          const datasets = [
            {data: [[0, 10], [0.53, 10], [1, null], [1.53, 10], [2, 10]], stepped: true},
            upper(),
          ];
          if (deepLine) {
            datasets.unshift({data: [[0, 2], [2, 2]]});
          }
          const chart = stackChart(axis, datasets, {reverseValue: true});
          expect([pixel(chart, 0.25, 5)[3], pixel(chart, 1, 5)[3], pixel(chart, 1.75, 5)[3]]).toEqual([0, 255, 0]);
          expect(pixel(chart, 1, 1)[3]).toBe(deepLine ? 0 : 255);
        });
      }

      it('follows the lower line across a null value when spanGaps is enabled', function() {
        const chart = stackChart(axis, [
          {data: [[0, 10], [0.5, 10], [1, null], [1.5, 10], [2, 10]], stepped: true, spanGaps: true},
          upper(),
        ]);
        expect(pixel(chart, 1, 5)[3]).toBe(0);
        expect(pixel(chart, 1, 12)[3]).toBe(255);
      });

      it('keeps translucent fill continuous over fractional-pixel span joins', function() {
        const chart = stackChart(axis, [
          {data: [[0, 10], [0.53, 10], [1, null], [1.53, 10], [2, 10]], stepped: true},
          {...upper(), backgroundColor: 'rgba(255, 0, 0, 0.5)'},
        ]);
        const alongX = axis === 'x';
        const value = Math.round(chart.scales[alongX ? 'y' : 'x'].getPixelForValue(18));
        const data = (alongX
          ? chart.ctx.getImageData(1, value, chart.width - 2, 1)
          : chart.ctx.getImageData(value, 1, 1, chart.height - 2)).data;
        expect([...new Set(data.filter((_, index) => index % 4 === 3))]).toEqual([128]);
      });

      it('uses the controller stack key and skips hidden predecessors', function() {
        const chart = stackChart(axis, [
          {data: [[0, 8], [2, 8]], stack: 'a'},
          {data: [[0, 4], [2, 4]], stack: 'b'},
          {...upper([[0, 5], [2, 5]]), stack: 'a'},
        ], {stacked: true});
        expect(pixel(chart, 1, 6)[3]).toBe(0);
        expect(pixel(chart, 1, 10)[3]).toBe(255);
        chart.hide(0);
        expect(pixel(chart, 1, 3)[3]).toBe(255);
      });

      it('starts the negative band at zero when the preceding dataset is positive', function() {
        const chart = stackChart(axis, [
          {data: [[0, 8], [2, 8]]},
          upper([[0, -5], [2, -5]]),
        ], {stacked: true, min: -10, reverseValue: true});
        expect([pixel(chart, 1, -3)[3], pixel(chart, 1, 3)[3]]).toEqual([255, 0]);
      });

      it('keeps positive and negative contributions together in single mode', function() {
        const chart = stackChart(axis, [
          {data: [[0, 8], [2, 8]]},
          upper([[0, -5], [2, -5]]),
        ], {stacked: 'single', min: -10});
        expect([pixel(chart, 1, 4)[3], pixel(chart, 1, 1)[3]]).toEqual([255, 0]);
      });

      it('changes the selected stack when the source crosses zero', function() {
        const chart = stackChart(axis, [
          {data: [[0, 8], [2, 8]]},
          upper([[0, 5], [2, -5]]),
        ], {stacked: true, min: -10});
        expect([pixel(chart, 0.2, 10)[3], pixel(chart, 0.2, 2)[3]]).toEqual([255, 0]);
        expect([pixel(chart, 1.65, -1)[3], pixel(chart, 1.65, 3)[3]]).toEqual([255, 0]);
      });

      it('uses the upper segment colors across a change in the lower target', function() {
        const chart = stackChart(axis, [
          {data: [[0, 3], [2, 3]], segment: {backgroundColor: 'green'}},
          {
            data: [[0, 10], [0.55, 10], [1, null], [1.45, 10], [2, 10]],
            stepped: 'middle',
            segment: {backgroundColor: 'yellow'},
          },
          {
            ...upper([[0, 20], [1, 20], [2, 20]]),
            segment: {backgroundColor: ({p0DataIndex}) => p0DataIndex === 0 ? 'red' : 'blue'},
          },
        ]);
        expect(pixel(chart, 0.25, 6)[3]).toBe(0);
        expect(pixel(chart, 0.75, 6)).toEqual([255, 0, 0, 255]);
        expect(pixel(chart, 1.25, 6)).toEqual([0, 0, 255, 255]);
        expect(pixel(chart, 1.75, 6)[3]).toBe(0);
        expect(pixel(chart, 0.25, 15)).toEqual([255, 0, 0, 255]);
        expect(pixel(chart, 1.75, 15)).toEqual([0, 0, 255, 255]);
      });

      it('paints only the overlapping styled runs for a curved dataset fill', function() {
        const chart = stackChart(axis, [
          {
            data: [[0, 5], [0.6, 6], [1, null], [1.4, 8], [2, 9]],
            tension: 0.45,
            segment: {backgroundColor: 'green'},
          },
          {
            ...upper([[0, 20], [1, 21], [2, 20]]),
            fill: 0,
            tension: 0.3,
            segment: {backgroundColor: ({p0DataIndex}) => p0DataIndex === 0 ? 'red' : 'blue'},
          },
        ]);
        expect(pixel(chart, 0.3, 14)).toEqual([255, 0, 0, 255]);
        expect(pixel(chart, 1, 14)[3]).toBe(0);
        expect(pixel(chart, 1.7, 14)).toEqual([0, 0, 255, 255]);
        const fill = vi.spyOn(chart.ctx, 'fill');
        chart.draw();
        expect(fill).toHaveBeenCalledTimes(2);
      });

      it('keeps the native Bézier path when the filled line ends inside it', function() {
        const lower = {data: [[0, 2], [0.6, 14], [1.4, 5], [2, 11]], tension: 0.4};
        const source = {...upper([[0.3, 21], [0.9, 17], [1.8, 21]]), tension: 0.3};
        const stack = stackChart(axis, [lower, source]);
        const direct = stackChart(axis, [lower, {...source, fill: 0}]);
        // Use interior pixels so subpixel differences at the antialiased edge are irrelevant.
        const samples = (chart) => [0.4, 0.65, 1.1, 1.5, 1.7].flatMap((index) => (
          [5.5, 9, 12, 15, 23].map((value) => pixel(chart, index, value)[3])
        ));
        const expected = samples(direct);
        expect(expected).toContain(0);
        expect(expected).toContain(255);
        expect(samples(stack)).toEqual(expected);
      });

      it('draws the curved stack the same way when the filler runs before any dataset', function() {
        const datasets = [
          {data: [[0, 3], [0.7, 14], [2, 4]], tension: 0.4},
          upper(),
        ];
        const chart = stackChart(axis, datasets);
        const early = stackChart(axis, datasets, {drawTime: 'beforeDraw'});
        const sample = (target) => [5, 10, 15, 20, 23].map((value) => pixel(target, 0.85, value)[3]);
        const expected = sample(chart);
        expect(expected).toContain(0);
        expect(expected).toContain(255);
        expect(sample(early)).toEqual(expected);
      });

      it('applies separate colors on the two sides of the lower path', function() {
        const chart = stackChart(axis, [
          {data: [[0, 0], [1, 2], [2, 14]], stepped: 'middle'},
          {data: [[0, 5], [2, 5]], fill: {target: 'stack', above: 'red', below: 'blue'}},
        ]);
        expect(pixel(chart, 0.25, 3)).toEqual([255, 0, 0, 255]);
        expect(pixel(chart, 1.75, 6)).toEqual([0, 0, 255, 255]);
      });
    });
  }
});
