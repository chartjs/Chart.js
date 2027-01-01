// Test the bar element

describe('Bar element tests', function() {
  it('Should correctly identify as in range', function() {
    var bar = new Chart.elements.BarElement({
      base: 0,
      width: 4,
      x: 10,
      y: 15
    });

    expect(bar.inRange(10, 15)).toBe(true);
    expect(bar.inRange(10, 10)).toBe(true);
    expect(bar.inRange(10, 16)).toBe(false);
    expect(bar.inRange(5, 5)).toBe(false);

    // Test when the y is below the base (negative bar)
    var negativeBar = new Chart.elements.BarElement({
      base: 0,
      width: 4,
      x: 10,
      y: -15
    });

    expect(negativeBar.inRange(10, -16)).toBe(false);
    expect(negativeBar.inRange(10, 1)).toBe(false);
    expect(negativeBar.inRange(10, -5)).toBe(true);
  });

  it('should get the correct tooltip position', function() {
    var bar = new Chart.elements.BarElement({
      base: 0,
      width: 4,
      x: 10,
      y: 15
    });

    expect(bar.tooltipPosition()).toEqual({
      x: 10,
      y: 15,
    });

    // Test when the y is below the base (negative bar)
    var negativeBar = new Chart.elements.BarElement({
      base: -10,
      width: 4,
      x: 10,
      y: -15
    });

    expect(negativeBar.tooltipPosition()).toEqual({
      x: 10,
      y: -15,
    });
  });

  it('should get the center', function() {
    var bar = new Chart.elements.BarElement({
      base: 0,
      width: 4,
      x: 10,
      y: 15
    });

    expect(bar.getCenterPoint()).toEqual({x: 10, y: 7.5});
  });

  describe('draw', function() {
    // The rectangles and the fill styles, in the order in which they are used
    function draw(options, props, context) {
      const ctx = Object.assign(createMockContext(), {globalAlpha: 1, globalCompositeOperation: 'source-over'}, context);
      const bar = new Chart.elements.BarElement({
        x: 10,
        y: 0,
        base: 20,
        width: 10,
        inflateAmount: 0,
        borderSkipped: {bottom: true},
        options: {backgroundColor: 'blue', borderColor: 'red', borderWidth: 2, ...options},
        ...props
      });

      bar.draw(ctx);

      return ctx.getCalls().filter(({name}) => name === 'rect' || name === 'setFillStyle').map(({args}) => args);
    }

    it('should continue the border under an opaque background', function() {
      expect(draw()).toEqual([[5, 0, 10, 20], [8, 3, 4, 17], ['red'], [7, 2, 6, 18], ['blue']]);
    });

    it.each([
      ['a translucent color', 'rgba(0, 0, 255, 0.5)', {}],
      ['a gradient', {}, {}],
      ['a color that can not be parsed', 'var(--blue)', {}],
      ['an empty color', '', {}],
      ['no color', null, {}],
      ['a global alpha', 'blue', {globalAlpha: 0.5}],
      ['a blend mode', 'blue', {globalCompositeOperation: 'multiply'}]
    ])('should not continue the border under a background with %s', function(_, backgroundColor, context) {
      expect(draw({backgroundColor}, {}, context)).toEqual([[5, 0, 10, 20], [7, 2, 6, 18], ['red'], [7, 2, 6, 18], [backgroundColor]]);
    });

    it('should not continue the border along a side without one because of a rounding error', function() {
      // 4.1 + 16.2 is not exactly 2.1 + 18.2
      const vertical = draw({}, {y: 2.1, base: 20.3});
      const horizontal = draw({}, {horizontal: true, x: 2.1, y: 10, base: 20.3, height: 10, borderSkipped: {right: true}});

      expect(vertical).toEqual([[5, 2.1, 10, 18.2], [8, 5.1, 4, 15.2], ['red'], [7, 4.1, 6, 16.2], ['blue']]);
      expect(horizontal).toEqual([[2.1, 5, 18.2, 10], [5.1, 8, 15.2, 4], ['red'], [4.1, 7, 16.2, 6], ['blue']]);
    });

    it.each([
      ['left and right', {left: 20, right: 20}, [10, 0, 0, 20]],
      ['top and bottom', {top: 20, bottom: 20}, [5, 10, 10, 0]]
    ])('should not turn a thick border on the %s inside out', function(_, borderWidth, inner) {
      expect(draw({borderWidth}, {borderSkipped: {}})).toEqual([[5, 0, 10, 20], inner, ['red'], inner, ['blue']]);
    });

    it('should only use the inflateAmount when there is one', function() {
      expect(draw({}, {inflateAmount: 0.5})).toEqual([[4.5, -0.5, 11, 20.5], [7.5, 2.5, 5, 17.5], ['red'], [6.5, 1.5, 7, 19], ['blue']]);
    });
  });
});
