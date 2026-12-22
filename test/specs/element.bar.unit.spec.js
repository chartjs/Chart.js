// Test the bar element

describe('Bar element tests', function() {
  it('should skip zero-length bars but draw half-pixel bars', function() {
    for (const horizontal of [false, true]) {
      const ctx = createMockContext();
      const bar = new Chart.elements.BarElement({
        horizontal,
        x: horizontal ? 20 : 10,
        y: horizontal ? 10 : 20,
        base: 20,
        width: horizontal ? 0 : 8,
        height: horizontal ? 8 : 0,
        inflateAmount: 0.33,
        borderSkipped: {},
        options: {borderWidth: 0, borderRadius: 0, backgroundColor: 'red'}
      });

      bar.draw(ctx);
      expect(ctx.getCalls()).toEqual([]);

      bar[horizontal ? 'x' : 'y'] += 0.5;
      bar[horizontal ? 'width' : 'height'] = 0.5;
      bar.draw(ctx);
      expect(ctx.getCalls().some(call => call.name === 'fill')).toBe(true);
    }
  });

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
});
