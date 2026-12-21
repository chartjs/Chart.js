const {_boundSegment, _computeSegments} = Chart.helpers;

describe('helpers.segments', function() {
  describe('_boundSegment', function() {
    const points = [{x: 10, y: 1}, {x: 20, y: 2}, {x: 30, y: 3}];
    const segment = {start: 0, end: 2, loop: false};

    it('should not find segment from before the line', function() {
      expect(_boundSegment(segment, points, {property: 'x', start: 5, end: 9.99999})).toEqual([]);
    });

    it('should not find segment from after the line', function() {
      expect(_boundSegment(segment, points, {property: 'x', start: 30.00001, end: 800})).toEqual([]);
    });

    it('should find segment when starting before line', function() {
      expect(_boundSegment(segment, points, {property: 'x', start: 5, end: 15})).toEqual([{start: 0, end: 1, loop: false, style: undefined}]);
    });

    it('should find segment directly on point', function() {
      expect(_boundSegment(segment, points, {property: 'x', start: 10, end: 10})).toEqual([{start: 0, end: 0, loop: false, style: undefined}]);
    });

    it('should find segment from range between points', function() {
      expect(_boundSegment(segment, points, {property: 'x', start: 11, end: 14})).toEqual([{start: 0, end: 1, loop: false, style: undefined}]);
    });

    it('should find segment from point between points', function() {
      expect(_boundSegment(segment, points, {property: 'x', start: 22, end: 22})).toEqual([{start: 1, end: 2, loop: false, style: undefined}]);
    });

    it('should find whole segment', function() {
      expect(_boundSegment(segment, points, {property: 'x', start: 0, end: 50})).toEqual([{start: 0, end: 2, loop: false, style: undefined}]);
    });

    it('should find correct segment from near points', function() {
      expect(_boundSegment(segment, points, {property: 'x', start: 10.001, end: 29.999})).toEqual([{start: 0, end: 2, loop: false, style: undefined}]);
    });

    it('should find segment from after the line', function() {
      expect(_boundSegment(segment, points, {property: 'x', start: 25, end: 35})).toEqual([{start: 1, end: 2, loop: false, style: undefined}]);
    });

    it('should end the segment where the line leaves the bounds over the start bound', function() {
      const points2 = [{x: 10, y: 1}, {x: 0, y: 2}, {x: -10, y: 3}];
      expect(_boundSegment({start: 0, end: 2, loop: false}, points2, {property: 'x', start: 5, end: 15})).toEqual([{start: 0, end: 1, loop: false, style: undefined}]);
    });

    it('should find segment from angle bounds that wrap around zero', function() {
      const points2 = [{angle: 5.5}, {angle: 6}, {angle: 0.2}, {angle: 0.6}, {angle: 1}];
      expect(_boundSegment({start: 0, end: 4, loop: false}, points2, {property: 'angle', start: 5.8, end: 0.4})).toEqual([{start: 0, end: 3, loop: false, style: undefined}]);
    });

    it('should start the segment at a point on an angle bound a full turn away', function() {
      const points2 = [{angle: 0}, {angle: 0.4}, {angle: 0.8}, {angle: 1.2}];
      const bounds = {property: 'angle', start: 0.4 + Math.PI * 2, end: 1 + Math.PI * 2};
      expect(_boundSegment({start: 0, end: 3, loop: false}, points2, bounds)).toEqual([{start: 1, end: 3, loop: false, style: undefined}]);
    });

    it('should find multiple segments', function() {
      const points2 = [{x: 0, y: 100}, {x: 1, y: 50}, {x: 2, y: 70}, {x: 4, y: 80}, {x: 5, y: -100}];
      expect(_boundSegment({start: 0, end: 4, loop: false}, points2, {property: 'y', start: 60, end: 60})).toEqual([
        {start: 0, end: 1, loop: false, style: undefined},
        {start: 1, end: 2, loop: false, style: undefined},
        {start: 3, end: 4, loop: false, style: undefined},
      ]);
    });

    it('should find correct segments when there are multiple points with same property value', function() {
      const repeatedPoints = [{x: 1, y: 5}, {x: 1, y: 6}, {x: 2, y: 5}, {x: 2, y: 6}, {x: 3, y: 5}, {x: 3, y: 6}, {x: 3, y: 7}];
      expect(_boundSegment({start: 0, end: 6, loop: false}, repeatedPoints, {property: 'x', start: 1, end: 1.1})).toEqual([{start: 0, end: 2, loop: false, style: undefined}]);
      expect(_boundSegment({start: 0, end: 6, loop: false}, repeatedPoints, {property: 'x', start: 2, end: 2.1})).toEqual([{start: 2, end: 4, loop: false, style: undefined}]);
      expect(_boundSegment({start: 0, end: 6, loop: false}, repeatedPoints, {property: 'x', start: 2, end: 3.1})).toEqual([{start: 2, end: 6, loop: false, style: undefined}]);
      expect(_boundSegment({start: 0, end: 6, loop: false}, repeatedPoints, {property: 'x', start: 0, end: 8})).toEqual([{start: 0, end: 6, loop: false, style: undefined}]);
    });
  });

  describe('style resolution on a loop', function() {
    function styledLoop(color, {skipped = [], spanGaps = false} = {}) {
      const pairs = [];
      const line = {
        points: Array.from({length: 6}, (_, i) => ({skip: skipped.includes(i)})),
        options: {backgroundColor: 'black', spanGaps},
        _loop: true,
        _fullLoop: true,
        _chart: {getContext: () => ({})},
      };
      const segments = _computeSegments(line, {
        setContext(ctx) {
          pairs.push([ctx.p0DataIndex, ctx.p1DataIndex]);
          return {backgroundColor: color(ctx)};
        },
      }).map(({start, end, loop, style}) => [start, end, loop, style.backgroundColor]);

      return {pairs, segments};
    }

    it('evaluates the closing edge and leaves only a whole loop closed', function() {
      const split = styledLoop(({p0DataIndex}) => p0DataIndex < 3 ? 'red' : 'blue');
      expect(split.pairs).toContainEqual([5, 0]);
      expect(split.segments).toEqual([[0, 3, false, 'red'], [3, 0, false, 'blue']]);
      expect(styledLoop(() => 'blue').segments).toEqual([[0, 5, true, 'blue']]);
    });

    it('joins matching styles across the seam', function() {
      const {segments} = styledLoop(({p0DataIndex}) => p0DataIndex < 2 || p0DataIndex === 5 ? 'red' : 'blue');
      expect(segments).toEqual([[5, 2, false, 'red'], [2, 5, false, 'blue']]);
    });

    it('styles an open segment that wraps past the last point', function() {
      const {segments, pairs} = styledLoop(() => 'blue', {skipped: [2]});
      expect(pairs).toEqual([[3, 4], [4, 5], [5, 0], [0, 1]]);
      expect(segments).toEqual([[3, 1, false, 'blue']]);
    });

    it('styles a loop that spans a gap at the closing edge', function() {
      const {segments} = styledLoop(({p0, p1}) => p0.skip || p1.skip ? 'red' : 'blue',
        {skipped: [0, 5], spanGaps: true});
      expect(segments).toEqual([[1, 4, false, 'blue'], [4, 1, false, 'red']]);
    });

    it('has no style runs when all points are skipped', function() {
      expect(styledLoop(() => 'blue', {skipped: [0, 1, 2, 3, 4, 5], spanGaps: true})).toEqual({
        pairs: [], segments: [],
      });
    });
  });
});
