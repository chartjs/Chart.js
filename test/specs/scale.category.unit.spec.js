import CategoryScale from '../../src/scales/scale.category.js';

describe('CategoryScale.getLabelForValue', function() {
  it('should not use a string label as a tick index', function() {
    const scale = Object.create(CategoryScale.prototype);
    scale.getLabels = function() {
      return ['first', 'second', '1', 'fourth'];
    };

    expect(scale.getLabelForValue(2)).toBe('1');
    expect(scale.getLabelForValue('1')).toBe('1');
  });
});
