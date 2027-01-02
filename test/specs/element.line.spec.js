// Tests for the line element
describe('Chart.elements.LineElement', function() {
  it('should be constructed', function() {
    var line = new Chart.elements.LineElement({
      points: [1, 2, 3, 4]
    });

    expect(line).not.toBe(undefined);
    expect(line.points).toEqual([1, 2, 3, 4]);
  });

  it('should not cache path when animations are enabled', async function() {
    var done;
    var complete = new Promise((resolve) => {
      done = resolve;
    });
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: [0, -1, 0],
          label: 'dataset1',
        }],
        labels: ['label1', 'label2', 'label3']
      },
      options: {
        animation: {
          duration: 50,
          onComplete: () => {
            expect(chart.getDatasetMeta(0).dataset._path).toBeUndefined();
            done();
          }
        }
      }
    });
    await complete;
  });

  describe('path without tension, stepping or dashes', function() {
    function createLine() {
      // The first three points share the truncated x-coordinate 0
      return new Chart.elements.LineElement({
        points: [{x: 0, y: 10}, {x: 0.25, y: 30}, {x: 0.5, y: 20}, {x: 5, y: 5}, {x: 10, y: 15}],
        options: {borderDash: [], cubicInterpolationMode: 'default', spanGaps: false, stepped: false, tension: 0}
      });
    }

    function recordPath(draw) {
      const calls = [];
      draw({
        moveTo: (x, y) => calls.push(['moveTo', x, y]),
        lineTo: (x, y) => calls.push(['lineTo', x, y])
      });
      return calls;
    }

    it('should draw the extent of points that share an x-coordinate', function() {
      const line = createLine();

      expect(recordPath((ctx) => line.path(ctx))).toEqual([
        ['moveTo', 0, 10],
        ['lineTo', 0, 10],
        ['lineTo', 0.375, 30],
        ['lineTo', 0.375, 10],
        ['lineTo', 0.375, 20],
        ['lineTo', 5, 5],
        ['lineTo', 10, 15]
      ]);
    });

    it('should draw a segment in reverse', function() {
      const line = createLine();
      const segment = line.segments[0];

      expect(recordPath((ctx) => line.pathSegment(ctx, segment, {reverse: true}))).toEqual([
        ['moveTo', 10, 15],
        ['lineTo', 10, 15],
        ['lineTo', 5, 5],
        ['lineTo', 0.5, 20],
        ['lineTo', 0.125, 30],
        ['lineTo', 0.125, 10],
        ['lineTo', 0.125, 10]
      ]);
      expect(recordPath((ctx) => line.pathSegment(ctx, segment, {reverse: true, move: false}))[0]).toEqual(['lineTo', 10, 15]);
    });
  });

  describe('stepped', function() {
    // The corners of the drawn line as [index, value] pairs
    function corners(type, indexAxis, stepped, params) {
      const valueAxis = indexAxis === 'x' ? 'y' : 'x';
      const points = [[0, 2], [2, 8], [4, 4]];
      const chart = window.acquireChart({
        type,
        data: {
          datasets: [{
            data: points.map(([index, value]) => ({[indexAxis]: index, [valueAxis]: value})),
            showLine: true,
            stepped
          }]
        },
        options: {
          indexAxis,
          scales: {
            [indexAxis]: {type: 'linear', min: 0, max: 4},
            [valueAxis]: {type: 'linear', min: 0, max: 10}
          }
        }
      });
      const line = chart.getDatasetMeta(0).dataset;
      const result = [];
      const add = (x, y) => result.push([indexAxis, valueAxis].map((axis) =>
        Math.round(chart.scales[axis].getValueForPixel(axis === 'x' ? x : y) * 100) / 100));

      line.pathSegment({moveTo: add, lineTo: add}, line.segments[0], params);
      return result;
    }

    const before = [[0, 2], [2, 2], [2, 8], [4, 8], [4, 4]];
    const middle = [[0, 2], [1, 2], [1, 8], [2, 8], [3, 8], [3, 4], [4, 4]];
    const after = [[0, 2], [0, 8], [2, 8], [2, 4], [4, 4]];

    describe.each(['line', 'scatter'])('in a %s chart', function(type) {
      it.each([
        ['x', true, before],
        ['x', 'before', before],
        ['x', 'middle', middle],
        ['x', 'after', after],
        ['y', true, before],
        ['y', 'before', before],
        ['y', 'middle', middle],
        ['y', 'after', after],
      ])('should step along index axis %s with %s', function(indexAxis, stepped, expected) {
        expect(corners(type, indexAxis, stepped)).toEqual(expected);
        expect(corners(type, indexAxis, stepped, {reverse: true})).toEqual(expected.slice().reverse());
      });
    });

    it.each(['x', 'y'])('should interpolate a point on the middle step along index axis %s', function(indexAxis) {
      const valueAxis = indexAxis === 'x' ? 'y' : 'x';
      const line = new Chart.elements.LineElement({
        points: [{[indexAxis]: 0, [valueAxis]: 2}, {[indexAxis]: 4, [valueAxis]: 8}],
        options: {stepped: 'middle'},
        _indexAxis: indexAxis
      });

      expect([1, 3].map((index) => line.interpolate({[indexAxis]: index}, indexAxis)[valueAxis])).toEqual([2, 8]);
    });
  });
});
