import DatasetController from '../../src/core/core.datasetController.js';

describe('core.datasetController.parse', function() {
  function controllerFor(data) {
    const controller = Object.create(DatasetController.prototype);
    const scale = (axis) => ({
      axis,
      getLabels: () => [],
      parse: (value) => value === null || value === undefined ? null : value
    });
    controller._cachedMeta = {
      iScale: scale('x'),
      vScale: scale('y'),
      xScale: scale('x'),
      yScale: scale('y'),
      _parsed: [],
      _sorted: true,
      _stacked: false
    };
    controller._data = data;
    controller._parsing = {xAxisKey: 'x', yAxisKey: 'y'};
    return controller;
  }

  it('should parse a null item in object data as missing values', function() {
    const controller = controllerFor([{x: 1, y: 2}, null, {x: 3, y: 4}]);

    controller.parse(0, 3);

    expect(controller._cachedMeta._parsed[1]).toEqual({x: null, y: null});
    expect(controller._cachedMeta._parsed[2]).toEqual({x: 3, y: 4});
  });

  it('should parse a null item in array data as missing values', function() {
    const controller = controllerFor([[1, 2], null, [3, 4]]);

    controller.parse(0, 3);

    expect(controller._cachedMeta._parsed[1]).toEqual({x: null, y: null});
    expect(controller._cachedMeta._parsed[2]).toEqual({x: 3, y: 4});
  });
});
