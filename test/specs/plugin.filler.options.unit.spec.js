import {describe, expect, it} from 'vitest';
import {_getTargetPixel} from '../../src/plugins/plugin.filler/filler.options.js';

describe('Cartesian fill boundaries', () => {
  it.each([
    ['start', true, 10],
    ['end', true, 210],
    ['start', false, 140],
    ['end', false, 20]
  ])('resolves %s with a horizontal scale of %s to pixel %i', (fill, horizontal, expected) => {
    const scale = {
      left: 10,
      right: 210,
      top: 20,
      bottom: 140,
      isHorizontal: () => horizontal
    };

    expect(_getTargetPixel(fill, scale)).toBe(expected);
  });
});
