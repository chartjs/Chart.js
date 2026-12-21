describe('Plugin.filler radial stack geometry', function() {
  const values = (value) => Array(8).fill(value);
  const stack = (data = values(8), options = {}) => ({data, fill: 'stack', backgroundColor: 'red', ...options});

  function radar(datasets, {reverse = false, circular = false, startAngle = 0, stacked = false, drawTime = 'beforeDatasetDraw', min = 0} = {}) {
    return window.acquireChart({
      type: 'radar',
      data: {labels: values(''), datasets: datasets.map((dataset) => ({fill: false, ...dataset}))},
      options: {
        animation: false,
        responsive: false,
        devicePixelRatio: 1,
        layout: {padding: 0},
        plugins: {legend: false, tooltip: false, filler: {drawTime}},
        elements: {line: {borderWidth: 0}, point: {radius: 0}},
        scales: {r: {display: false, min, max: 10, reverse, stacked, startAngle, grid: {circular}}},
      },
    }, {canvas: {width: 341, height: 341}});
  }

  function pixel(chart, index, fraction) {
    const scale = chart.scales.r;
    const point = scale.getPointPosition(0, fraction * scale.drawingArea, index * Math.PI / 4);
    return Array.from(chart.ctx.getImageData(Math.round(point.x), Math.round(point.y), 1, 1).data);
  }

  it('keeps a two-spoke non-circular target on its diameter', function() {
    const chart = window.acquireChart({
      type: 'radar',
      data: {labels: ['a', 'b'], datasets: [{data: [8, 5], fill: 'end', backgroundColor: 'red'}]},
      options: {
        responsive: false,
        devicePixelRatio: 1,
        animation: false,
        plugins: {legend: false, tooltip: false},
        elements: {line: {borderWidth: 0}, point: {radius: 0}},
        scales: {r: {min: 0, max: 10, display: false, grid: {circular: false}}}
      }
    });
    const {xCenter, yCenter} = chart.scales.r;
    expect(chart.ctx.getImageData(xCenter + 20, yCenter + 20, 1, 1).data[3]).toBe(0);
  });

  for (const circular of [true, false]) {
    it(`follows the visible scale spokes after hiding a label (circular=${circular})`, function() {
      const chart = window.acquireChart({
        type: 'radar',
        data: {labels: ['a', 'b', 'c', 'd'], datasets: [
          {data: [5, 5, 5, 5], fill: 'end', backgroundColor: 'red'},
          {type: 'polarArea', data: [1, 1, 1, 1], backgroundColor: 'transparent', borderWidth: 0}
        ]},
        options: {
          responsive: false,
          devicePixelRatio: 1,
          animation: false,
          plugins: {legend: false, tooltip: false},
          elements: {line: {borderWidth: 0}, point: {radius: 0}},
          scales: {r: {min: 0, max: 10, display: false, grid: {circular}}}
        }
      }, {canvas: {width: 341, height: 341}});
      chart.toggleDataVisibility(3);
      chart.update();

      const scale = chart.scales.r;
      const x = Math.round(scale.xCenter + 0.8 * scale.drawingArea);
      expect(chart.ctx.getImageData(x, scale.yCenter, 1, 1).data[3]).toBe(circular ? 255 : 0);
    });
  }

  for (const startAngle of [0, 37]) {
    it(`keeps the lower hole across the closing ray at startAngle ${startAngle}`, function() {
      const chart = radar([{data: values(4)}, stack()], {startAngle});
      for (const index of [-0.15, 0, 0.15, 3.5, 7.5]) {
        expect([0.15, 0.6, 0.94].map((radius) => pixel(chart, index, radius)[3])).toEqual([0, 255, 0]);
      }
    });
  }

  it('fills only the upper angular spans that exist', function() {
    const data = values(8);
    data[0] = null;
    const chart = radar([{data: values(4)}, stack(data)]);
    expect([pixel(chart, 0, 0.6)[3], pixel(chart, 3, 0.6)[3]]).toEqual([0, 255]);
  });

  for (const spanGaps of [false, true]) {
    it(`selects the lower path through a gap at the seam (spanGaps=${spanGaps})`, function() {
      const data = values(4);
      data[0] = null;
      const chart = radar([{data: values(2)}, {data, spanGaps}, stack()]);
      expect(pixel(chart, 0, 0.24)[3]).toBe(spanGaps ? 0 : 255);
      expect(pixel(chart, 0, 0.12)[3]).toBe(0);
      expect(pixel(chart, 2, 0.24)[3]).toBe(0);
    });
  }

  it('keeps the actual center boundary over consecutive points at the scale minimum', function() {
    const data = values(4);
    data[0] = 0;
    data[1] = 0;
    const chart = radar([{data: values(2)}, {data}, stack()]);
    expect(pixel(chart, 0.5, 0.1)[3]).toBe(255);
    expect(pixel(chart, 3, 0.1)[3]).toBe(0);
  });

  for (const circular of [false, true]) {
    it(`uses the value-scale minimum for a reversed radial scale (circular=${circular})`, function() {
      const chart = radar([stack()], {circular, reverse: true});
      expect(pixel(chart, 0.5, 0.1)[3]).toBe(0);
      expect(pixel(chart, 0.5, 0.55)[3]).toBe(255);
      expect(pixel(chart, 0.5, 0.96)[3]).toBe(circular ? 255 : 0);
    });
  }

  for (const geometry of [{tension: 0.45}, {stepped: true}, {stepped: 'middle'}, {stepped: 'after'}]) {
    it(`uses the drawn lower geometry (${JSON.stringify(geometry)})`, function() {
      const data = [4, 5, 3.5, 4.1, 5, 3.2, 4.5, 3.7];
      const lower = {data, ...geometry};
      const drawn = radar([lower, stack()]);
      const direct = radar([lower, stack(values(8), {fill: 0})]);
      const samples = (chart) => [0.2, 1.4, 3.5, 4.5, 6.7, 7.8].flatMap((index) => (
        [0.18, 0.31, 0.48, 0.6].map((radius) => pixel(chart, index, radius)[3] > 127)
      ));
      const expected = samples(direct);
      expect(expected).toContain(true);
      expect(expected).toContain(false);
      expect(samples(drawn)).toEqual(expected);
    });
  }

  for (const reverse of [false, true]) {
    for (const spanGaps of [false, true]) {
      it(`follows different tensions with gaps on every line (reverse=${reverse}, spanGaps=${spanGaps})`, function() {
        const datasets = [
          {data: [2.7, null, 2.9, 2.6, 2.4, 3.1, 3.2, 2.8], tension: 0.3},
          {data: [null, null, 4, 4.5, 5.3, 3.8, 4.8, 4.2], tension: 0.5, spanGaps},
          stack([7, 9, 6.5, 8.2, null, 6.6, 8.5, 7.7], {tension: 0.2, spanGaps}),
        ];
        const chart = radar(datasets, {reverse, startAngle: 31});
        const scale = chart.scales.r;
        const paths = datasets.map((_, dataset) => {
          const line = chart.getDatasetMeta(dataset).dataset;
          const path = new Path2D();
          for (const segment of line.segments) {
            if (!line.pathSegment(path, segment)) {
              path.lineTo(scale.xCenter, scale.yCenter);
            }
            path.closePath();
          }
          return path;
        });
        const baseline = new Path2D();
        for (let index = 0; index < datasets[0].data.length; index++) {
          const point = scale.getPointPositionForValue(index, scale.min);
          baseline.lineTo(point.x, point.y);
        }
        baseline.closePath();
        const contains = (path, point) => chart.ctx.isPointInPath(path, point.x, point.y);
        const pointAt = (angle, radius) => scale.getPointPosition(0, radius * scale.drawingArea, angle);
        const expected = (point) => {
          const angle = Math.atan2(point.y - scale.yCenter, point.x - scale.xCenter)
            - (scale.getIndexAngle(0) - Math.PI / 2);
          const nearCenter = pointAt(angle, 0.04);
          if (!contains(paths[2], nearCenter)) {
            return false;
          }
          const lower = [paths[1], paths[0]].find((path) => contains(path, nearCenter)) || baseline;
          return contains(paths[2], point) !== contains(lower, point);
        };
        let compared = 0;
        const mismatches = [];
        for (let i = 0; i < 80; i++) {
          for (const radius of [0.12, 0.24, 0.36, 0.48, 0.60, 0.72, 0.84, 0.96]) {
            const point = pointAt((i + 0.37) * Math.PI / 40, radius);
            const x = Math.floor(point.x);
            const y = Math.floor(point.y);
            const center = {x: x + 0.5, y: y + 0.5};
            const fill = expected(center);
            // Skip antialiased edge pixels, including joins at gap endpoints.
            if ([-1, 1].some((dx) => [-1, 1].some((dy) => expected({x: center.x + dx, y: center.y + dy}) !== fill))) {
              continue;
            }
            const alpha = chart.ctx.getImageData(x, y, 1, 1).data[3];
            if (alpha !== (fill ? 255 : 0)) {
              mismatches.push({i, radius, alpha, fill});
            }
            compared++;
          }
        }
        expect(compared).toBeGreaterThan(500);
        expect(mismatches).toEqual([]);
      });
    }
  }

  it('keeps the upper segment colors across the closing ray and a lower gap', function() {
    const data = values(4);
    data[0] = null;
    const chart = radar([
      {data: values(2), segment: {backgroundColor: 'green'}},
      {data, segment: {backgroundColor: 'yellow'}},
      stack(values(8), {
        tension: 0.3,
        segment: {backgroundColor: ({p0DataIndex}) => p0DataIndex < 4 ? 'red' : 'blue'},
      }),
    ], {startAngle: 19});
    const {segments} = chart.getDatasetMeta(2).dataset;
    expect(segments.map(({start, end, loop, style}) => [start, end, loop, style.backgroundColor]))
      .toEqual([[0, 4, false, 'red'], [4, 0, false, 'blue']]);
    expect(pixel(chart, 0.6, 0.31)).toEqual([255, 0, 0, 255]);
    expect(pixel(chart, 7.4, 0.31)).toEqual([0, 0, 255, 255]);
    expect(pixel(chart, 2.5, 0.31)[3]).toBe(0);
    expect(pixel(chart, 5.5, 0.31)[3]).toBe(0);
    expect(pixel(chart, 2.5, 0.6)).toEqual([255, 0, 0, 255]);
    expect(pixel(chart, 5.5, 0.6)).toEqual([0, 0, 255, 255]);
  });

  it('provides parsed and raw values for radar segment callbacks', function() {
    const data = [4, 5, 6, 7, 8, 7, 6, 5];
    const backgroundColor = vi.fn(({p0, p1}) => p0.parsed.r < p1.parsed.r ? 'red' : 'blue');
    const chart = radar([stack(data, {segment: {backgroundColor}})]);
    const closing = backgroundColor.mock.calls.map(([context]) => context)
      .find(({p0DataIndex, p1DataIndex}) => p0DataIndex === 7 && p1DataIndex === 0);
    expect(closing.p0.raw).toBe(5);
    expect(closing.p1.raw).toBe(4);
    expect(pixel(chart, 7.5, 0.3)).toEqual([0, 0, 255, 255]);
  });

  it('uses the same curved lower shape at beforeDraw', function() {
    const datasets = [{data: [4, 5, 3, 4, 5, 4, 3, 2], tension: 0.45}, stack()];
    const chart = radar(datasets);
    const early = radar(datasets, {drawTime: 'beforeDraw'});
    const sample = (target) => [0.28, 0.36, 0.48].map((radius) => pixel(target, 0.7, radius)[3]);
    expect(sample(early)).toEqual(sample(chart));
  });

  it('keeps translucent fills continuous at the seam and the lower gap edges', function() {
    const data = values(4);
    data[0] = null;
    data[3] = null;
    const chart = radar([{data}, stack(values(8), {backgroundColor: 'rgba(255, 0, 0, 0.5)'})], {startAngle: 19});
    const alphas = Array.from({length: 360}, (_, i) => pixel(chart, i / 45, 0.6)[3]);
    expect([...new Set(alphas)]).toEqual([128]);
  });

  it('uses the above and below colors on the two sides of the lower path', function() {
    const data = values(8);
    data[2] = 3;
    const chart = radar([
      {data: values(5)},
      stack(data, {fill: {target: 'stack', above: 'red', below: 'blue'}}),
    ]);
    expect(pixel(chart, 6, 0.6)).toEqual([255, 0, 0, 255]);
    expect(pixel(chart, 2, 0.4)).toEqual([0, 0, 255, 255]);
  });

  it('skips hidden datasets and lines from another configured stack', function() {
    const chart = radar([
      {data: values(4), stack: 'a'},
      {data: values(6), stack: 'b'},
      stack(values(8), {stack: 'a'}),
    ], {stacked: true});
    expect(pixel(chart, 2, 0.5)[3]).toBe(255);
    expect(pixel(chart, 2, 0.3)[3]).toBe(0);
    chart.hide(0);
    expect(pixel(chart, 2, 0.3)[3]).toBe(255);
  });

  for (const reverse of [false, true]) {
    it(`separates positive and negative radial bands (reverse=${reverse})`, function() {
      const chart = radar([{data: values(4)}, stack(values(-4))], {stacked: true, min: -10, reverse});
      const [negative, positive] = reverse ? [0.6, 0.4] : [0.4, 0.6];
      expect([pixel(chart, 2, negative)[3], pixel(chart, 2, positive)[3]]).toEqual([255, 0]);
    });
  }

  it('classifies a positive lower path against the polygonal zero boundary', function() {
    const chart = window.acquireChart({
      type: 'radar',
      data: {labels: ['a', 'b', 'c', 'd'], datasets: [
        {data: [1, 1, 1, 1], fill: false},
        {data: [8, 8, 8, 8], fill: 'stack', backgroundColor: 'red'}
      ]},
      options: {
        responsive: false,
        devicePixelRatio: 1,
        animation: false,
        plugins: {legend: false, tooltip: false},
        elements: {line: {borderWidth: 0}, point: {radius: 0}},
        scales: {r: {min: -10, max: 10, stacked: true, display: false, grid: {circular: false}}}
      }
    }, {canvas: {width: 341, height: 341}});
    expect(pixel(chart, 1, 0.368)[3]).toBe(0);
    expect(pixel(chart, 1, 0.45)[3]).toBe(255);
  });

  it('does not fill a zero-valued path toward either side of the stack', function() {
    const chart = radar([{data: values(-5)}, stack(values(0))], {stacked: true, min: -10});
    const {data} = chart.ctx.getImageData(0, 0, chart.width, chart.height);
    expect(data.some((value, index) => index % 4 === 3 && value > 0)).toBe(false);
  });

  it('clips a lower curve where it crosses the polygonal zero boundary', function() {
    const data = [-4, 2, 2, 2, 2, 2, 2, 2];
    const chart = radar([{data}, stack()], {stacked: true, min: -10});
    expect(pixel(chart, 0.9, 0.507)[3]).toBe(0);
    expect(pixel(chart, 0.9, 0.6)[3]).toBe(255);
  });

  it('lets a single stack use the lower path on the other side of zero', function() {
    const chart = radar([{data: values(4)}, stack(values(-4))], {stacked: 'single', min: -10});
    expect([0.2, 0.4, 0.6, 0.8].map((radius) => pixel(chart, 2, radius)[3])).toEqual([0, 255, 255, 0]);
  });
});
