import {indexFillRuns} from '../../src/plugins/plugin.filler/filler.path.js';
import {radialGeometry} from '../../src/plugins/plugin.filler/filler.radial.js';

describe('Plugin.filler run overlap index', function() {
  const path = (start, end) => [[{x: start, y: start}, {x: end, y: end}]];

  it('finds enclosing runs and skips gaps and touching endpoints', function() {
    const wide = path(0, 12);
    const groups = [{color: 'red', runs: [wide, path(6, 7), path(5, 5)]}];
    const overlapping = indexFillRuns(groups, 'x');
    expect(overlapping(path(5, 6))).toEqual([{group: groups[0], runs: [wide]}]);
    expect(overlapping(path(7, 8))).toEqual([{group: groups[0], runs: [wide]}]);
    expect(overlapping(path(6, 6))).toEqual([]);
    expect(overlapping(path(12, 14))).toEqual([]);
  });

  it('preserves draw order and distinct groups that share a color', function() {
    const groups = [
      {color: 'red', runs: [path(7, 11), path(1, 3)]},
      {color: 'blue', runs: [path(4, 8)]},
      {color: 'red', runs: [path(2, 7)]},
    ];
    const overlapping = indexFillRuns(groups, 'y');
    expect(overlapping(path(2, 8))).toEqual(groups.map((group) => ({group, runs: group.runs})));
    expect(overlapping(path(3, 4))).toEqual([{group: groups[2], runs: groups[2].runs}]);
  });
});

describe('Plugin.filler exact radar curve splitting', function() {
  const scale = {
    xCenter: 0,
    yCenter: 0,
    getIndexAngle: () => Math.PI / 2,
    getDistanceFromCenterForValue: (value) => value,
    getLabels: () => [],
    options: {grid: {}}
  };
  const geometry = radialGeometry(scale, {left: -120, top: -120, right: 120, bottom: 120}, 0);

  function curves(start, end, draw) {
    const line = {
      points: [start, end],
      pathSegment: (ctx) => {
        ctx.moveTo(start.x, start.y);
        draw(ctx);
      }
    };
    return geometry.runs(line, {start: 0, end: 1}).flat().filter((edge) => edge.length === 4);
  }

  it('keeps exact cubic pieces on both sides of the seam and the angular turn', function() {
    const point = {x: 100, y: -20};
    const edges = curves(point, point, (ctx) => ctx.bezierCurveTo(100, 60, 100, 60, 100, -20));
    expect(edges).toHaveLength(4);
    expect(edges.flat().every(({x}) => x === 100)).toBe(true);
    const turns = edges.filter((edge) => Math.abs(edge[3].y - 40) < 1e-8);
    expect(turns).toHaveLength(2);
    for (const edge of turns) {
      expect(edge[2].y).toBeCloseTo(40, 8);
      expect(edge[3].angle).toBeCloseTo(Math.atan2(40, 100), 8);
    }
    const seams = edges.flatMap(([first, , , last]) => [first, last]).filter(({y}) => Math.abs(y) < 1e-8);
    expect(seams.filter(({angle}) => angle === 0)).toHaveLength(2);
    expect(seams.filter(({angle}) => angle === Math.PI * 2)).toHaveLength(2);

    const first = edges.find((edge) => edge[0].angle === 0);
    const [clipped] = geometry.slice([first], Math.atan2(12, 100), Math.atan2(30, 100));
    expect(clipped[0].y).toBeCloseTo(12, 8);
    expect(clipped[3].y).toBeCloseTo(30, 8);
  });

  it('splits a cubic exactly at the center when its tangent is off the seam', function() {
    const edges = curves({x: 80, y: 60}, {x: -110, y: -30}, (ctx) => ctx.bezierCurveTo(20, -20, -10, 10, -110, -30));
    const atCenter = ({x, y}) => Math.hypot(x, y) < 1e-8;
    const centerEnds = edges.flatMap(([first, a, b, last]) => [
      ...(atCenter(first) ? [a] : []),
      ...(atCenter(last) ? [b] : [])
    ]);
    expect(centerEnds).toHaveLength(2);
    const [below, above] = centerEnds.sort((a, b) => a.x - b.x);
    expect(below.x).toBeLessThan(0);
    expect(above.x).toBeGreaterThan(0);
    expect(Math.atan2(below.y, below.x) - Math.atan2(above.y, above.x)).toBeCloseTo(-Math.PI, 7);
  });

  it('finds a center crossing when the entire cubic lies on the seam line', function() {
    const edges = curves({x: 80, y: -30}, {x: -80, y: -30}, (ctx) => {
      ctx.lineTo(80, 0);
      ctx.bezierCurveTo(40, 0, -40, 0, -80, 0);
      ctx.lineTo(-80, -30);
    });
    expect(edges).toHaveLength(2);
    const expected = [[80, 60, 30, 0], [0, -30, -60, -80]];
    for (const [i, edge] of edges.entries()) {
      for (const [j, {x, y}] of edge.entries()) {
        expect(x).toBeCloseTo(expected[i][j], 8);
        expect(y).toBe(0);
      }
    }
  });
});
