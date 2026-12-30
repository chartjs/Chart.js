describe('Core.scale', function() {
  function createScale(options) {
    const labels = Array.from({length: 744}, (_, i) => String(i));
    const scale = new Chart.CategoryScale({chart: {data: {labels}}});
    scale.options = {offset: true, ...options};
    scale.min = 0;
    scale.max = labels.length - 1;
    scale.left = 0;
    scale.top = 0;
    scale.right = labels.length * 50;
    scale.bottom = labels.length * 50;
    scale.buildTicks();
    scale.configure();
    return scale;
  }

  it.each(['x', 'y'])('should keep categories distinct beyond pixel 32767 on the %s axis', function(axis) {
    const scale = createScale({axis});

    expect(scale.getPixelForValue(742)).toBeCloseTo(37125);
    expect(scale.getPixelForValue(743)).toBeCloseTo(37175);
    expect(scale.getValueForPixel(scale.getPixelForValue(743))).toBe(743);
    expect(scale.getPixelForValue(744)).toBeGreaterThan(axis === 'x' ? scale.right : scale.bottom);
  });

  it('should keep the first categories distinct beyond pixel 32767 on a reversed axis', function() {
    const scale = createScale({axis: 'x', reverse: true});

    expect(scale.getPixelForValue(0)).toBeCloseTo(37175);
    expect(scale.getPixelForValue(1)).toBeCloseTo(37125);
    expect(scale.getValueForPixel(scale.getPixelForValue(0))).toBe(0);
    expect(scale.getPixelForValue(-1)).toBeGreaterThan(scale.right);
  });

  it.each([
    [300, 32767],
    [33000, 65767]
  ])('should limit distant points on an axis that ends at pixel %i', function(right, limit) {
    const scale = createScale({axis: 'x'});
    scale.right = right;
    scale.configure();

    expect(scale.getPixelForDecimal(1e9)).toBe(limit);
    expect(scale.getPixelForDecimal(-1e9)).toBe(-32768);
  });
});
