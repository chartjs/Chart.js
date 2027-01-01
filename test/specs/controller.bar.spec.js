describe('Chart.controllers.bar', function() {
  describe('value scale bounds with hidden bars', function() {
    it('should exclude bars hidden by index and include them again when shown', function() {
      const chart = window.acquireChart({
        type: 'bar',
        data: {labels: ['a', 'b'], datasets: [{data: [10, 100]}]},
        options: {animation: false}
      });
      const {x, y} = chart.scales;

      expect(y.max).toBe(100);
      chart.toggleDataVisibility(1);
      chart.update();
      expect(y.max).toBe(10);
      expect(x.ticks.map(tick => tick.label)).toEqual(['a', 'b']);

      chart.toggleDataVisibility(1);
      chart.update();
      expect(y.max).toBe(100);
    });

    it('should exclude both ends of a hidden horizontal floating bar', function() {
      const chart = window.acquireChart({
        type: 'bar',
        data: {labels: ['a', 'b'], datasets: [{data: [[2, 8], [-50, 100]]}]},
        options: {indexAxis: 'y', animation: false}
      });
      const {x} = chart.scales;

      chart.hide(0, 1);
      expect(x.min).toBe(0);
      expect(x.max).toBe(8);
      expect(chart.getDatasetMeta(0).data[1].width).toBe(0);

      chart.show(0, 1);
      expect(x.min).toBeLessThanOrEqual(-50);
      expect(x.max).toBeGreaterThanOrEqual(100);
    });

    it.each([
      ['above', [200, 210], 'top'],
      ['below', [-60, -50], 'bottom']
    ])('should keep a hidden floating bar %s the scale inside the chart area', function(_position, hidden, edge) {
      const chart = window.acquireChart({
        type: 'bar',
        data: {labels: ['a', 'b'], datasets: [{data: [[10, 90], hidden]}]},
        options: {animation: false}
      });

      chart.toggleDataVisibility(1);
      chart.update();

      expect(chart.getDatasetMeta(0).data[1].base).toBeCloseToPixel(chart.chartArea[edge]);
    });

    it.each([true, false])('should keep hidden bars out of the stack when data grows (parsing: %s)', function(parsing) {
      const chart = window.acquireChart({
        type: 'bar',
        data: {datasets: [
          {data: [{x: 0, y: 5}, {x: 1, y: 100}, {x: 7, y: 2}]},
          {data: [{x: 0, y: 1}, {x: 1, y: 10}]}
        ]},
        options: {animation: false, parsing, scales: {x: {type: 'linear'}, y: {stacked: true}}}
      });
      const [first, second] = chart.data.datasets;

      chart.toggleDataVisibility(0);
      chart.update();
      first.data = first.data.concat({x: 2, y: 500});
      second.data = second.data.concat({x: 2, y: 20});
      chart.update();

      const {y} = chart.scales;
      const bars = chart.getDatasetMeta(1).data;
      expect(bars[2].y).toBeCloseToPixel(y.getPixelForValue(520));
      expect(bars[0].y).toBeCloseToPixel(y.getPixelForValue(1));
    });

    it('should keep the linear index axis range', function() {
      const chart = window.acquireChart({
        type: 'bar',
        data: {datasets: [{data: [{x: 0, y: 1}, {x: 1, y: 2}, {x: 7, y: 3}]}]},
        options: {animation: false, scales: {x: {type: 'linear'}}}
      });
      const max = chart.scales.x.max;

      chart.toggleDataVisibility(2);
      chart.update();

      expect(chart.scales.x.max).toBe(max);
    });

    it.each([
      ['toggleDataVisibility', (chart) => {
        chart.toggleDataVisibility(0);
        chart.update();
      }],
      ['hide', (chart) => chart.hide(0, 0)]
    ])('should exclude a zero hidden with %s from a logarithmic scale', function(_method, hideZero) {
      const chart = window.acquireChart({
        type: 'bar',
        data: {labels: ['a', 'b', 'c'], datasets: [{data: [0, 10, 100]}]},
        options: {animation: false, scales: {y: {type: 'logarithmic', beginAtZero: false}}}
      });
      const {y} = chart.scales;

      expect(y.min).toBe(1);
      hideZero(chart);
      expect(y.min).toBe(10);
    });

    it('should keep a hidden zero on a logarithmic index axis', function() {
      const chart = window.acquireChart({
        type: 'bar',
        data: {datasets: [{data: [{x: 0, y: 1}, {x: 10, y: 2}, {x: 100, y: 3}]}]},
        options: {animation: false, scales: {x: {type: 'logarithmic'}}}
      });
      const {x} = chart.scales;

      expect(x.min).toBe(1);
      chart.hide(0, 0);
      expect(x.min).toBe(1);
    });

    it.each([true, false])('should remove a hidden bar from the stack and scale bounds (parsing: %s)', function(parsing) {
      const chart = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['a', 'b'],
          datasets: [
            {data: [{x: 0, y: 5}, {x: 1, y: 100}], minBarLength: 8},
            {data: [{x: 1, y: 10}]}
          ]
        },
        options: {animation: false, parsing, scales: {x: {type: 'linear'}, y: {stacked: true}}}
      });
      const {y} = chart.scales;
      const bar = chart.getDatasetMeta(1).data[0];

      expect(y.max).toBeGreaterThanOrEqual(110);
      chart.toggleDataVisibility(1);
      chart.update();
      expect(y.max).toBe(10);
      expect(bar.y).toBeCloseToPixel(y.getPixelForValue(10));

      chart.toggleDataVisibility(1);
      chart.update();
      expect(bar.y).toBeCloseToPixel(y.getPixelForValue(110));

      chart.hide(0, 1);
      expect(y.max).toBe(10);
      expect(bar.y).toBeCloseToPixel(y.getPixelForValue(10));
      chart.show(0, 1);
      expect(bar.y).toBeCloseToPixel(y.getPixelForValue(110));
    });

    it('should stack a line without a hidden bar', function() {
      const chart = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['a', 'b'],
          datasets: [
            {data: [10, 100], stack: 's'},
            {type: 'line', data: [5, 30], stack: 's'}
          ]
        },
        options: {animation: false, scales: {y: {stacked: true}}}
      });
      const {y} = chart.scales;
      const point = chart.getDatasetMeta(1).data[1];

      expect(point.y).toBeCloseToPixel(y.getPixelForValue(130));
      chart.hide(0, 1);
      expect(y.max).toBe(30);
      expect(point.y).toBeCloseToPixel(y.getPixelForValue(30));
    });

    it('should keep line chart bounds when individual data are hidden', function() {
      const chart = window.acquireChart({
        type: 'line',
        data: {labels: ['a', 'b'], datasets: [{data: [10, 100]}]},
        options: {animation: false}
      });

      chart.toggleDataVisibility(1);
      chart.update();
      chart.hide(0, 1);
      expect(chart.scales.y.max).toBe(100);
    });
  });

  describe('per-bar base', function() {
    it('should avoid creating per-bar resolvers for default and scalar bases', function() {
      [undefined, -3].forEach(function(base) {
        var chart = window.acquireChart({
          type: 'bar',
          data: {labels: ['a', 'b'], datasets: [{data: [10, -10], base}]},
          options: {animation: false}
        });
        var controller = chart.getDatasetMeta(0).controller;
        var context = vi.spyOn(controller, 'getContext');
        controller._calculateBarValuePixels(0);
        controller._calculateBarValuePixels(1);
        expect(context).not.toHaveBeenCalled();
      });
    });

    it('should create no per-bar context for a numeric base from options.datasets.bar', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {labels: ['a', 'b'], datasets: [{data: [10, 15]}]},
        options: {animation: false, datasets: {bar: {base: 3}}}
      });
      var meta = chart.getDatasetMeta(0);
      var context = vi.spyOn(meta.controller, 'getContext');
      meta.controller._calculateBarValuePixels(0);
      meta.controller._calculateBarValuePixels(1);
      expect(context).not.toHaveBeenCalled();
      meta.data.forEach(function(bar) {
        expect(bar.base).toBeCloseToPixel(meta.vScale.getPixelForValue(3));
      });
    });

    it('should read a changed base at the next update', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {labels: ['a', 'b'], datasets: [{data: [12, 19], base: 3}]},
        options: {animation: false, scales: {y: {min: -5, max: 20}}}
      });
      var meta = chart.getDatasetMeta(0);
      var expectBases = function(bases) {
        bases.forEach(function(base, index) {
          expect(meta.data[index].base).toBeCloseToPixel(meta.vScale.getPixelForValue(base));
        });
      };
      expectBases([3, 3]);
      chart.data.datasets[0].base = 6;
      chart.update();
      expectBases([6, 6]);
      chart.data.datasets[0].base = [2, -3];
      chart.update();
      expectBases([2, -3]);
      chart.data.datasets[0].base = 4;
      chart.update();
      expectBases([4, 4]);
    });

    it('should read base from the options of a controller derived from the bar controller', function() {
      class DerivedBarController extends Chart.BarController {}
      DerivedBarController.id = 'derivedBar';
      DerivedBarController.defaults = Chart.BarController.defaults;
      Chart.register(DerivedBarController);
      try {
        var chart = window.acquireChart({
          type: 'derivedBar',
          data: {labels: ['a', 'b'], datasets: [{data: [12, 19]}]},
          options: {animation: false, datasets: {derivedBar: {base: 4}}, scales: {y: {min: -5, max: 20}}}
        });
        var meta = chart.getDatasetMeta(0);
        meta.data.forEach(function(bar) {
          expect(bar.base).toBeCloseToPixel(meta.vScale.getPixelForValue(4));
        });
      } finally {
        Chart.unregister(DerivedBarController);
      }
    });

    it('should resolve a numeric base once per dataset per update, and an array base per bar', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['a', 'b', 'c'],
          datasets: [{data: [12, 19, 7], base: 3}, {data: [12, 19, 7], base: [2, 5, -3]}]
        },
        options: {animation: false, scales: {y: {min: -5, max: 20}}}
      });
      var spy = vi.spyOn(chart.config, 'resolveNamedOptions');
      chart.update();
      var baseCalls = function() {
        return spy.mock.calls.filter(function(args) {
          return args[1].length === 1 && args[1][0] === 'base';
        });
      };
      var calls = baseCalls();
      var numeric = calls.filter(function(args) {
        return args[0][0] === chart.data.datasets[0];
      });
      var array = calls.filter(function(args) {
        return args[0][0] === chart.data.datasets[1];
      });
      expect(numeric.length).toBe(1);
      expect(array.length).toBe(3);
      spy.mockClear();
      chart.update();
      expect(baseCalls().length).toBe(4);
    });

    it('should resolve a base array from options.datasets.bar per bar', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {labels: ['a', 'b', 'c', 'd'], datasets: [{data: [12, 19, 7, 15]}]},
        options: {
          animation: false,
          datasets: {bar: {base: [2, 5, -3]}},
          scales: {y: {min: -5, max: 20}}
        }
      });
      var meta = chart.getDatasetMeta(0);
      [2, 5, -3, 2].forEach(function(base, index) {
        expect(meta.data[index].base).toBeCloseToPixel(meta.vScale.getPixelForValue(base));
      });
    });

    it('should resolve a base array per bar in a dataset other than the first', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['a', 'b', 'c'],
          datasets: [{data: [1, 1, 1]}, {data: [12, 19, 7], base: [2, 5, -3]}]
        },
        options: {animation: false, scales: {y: {min: -5, max: 20}}}
      });
      var meta = chart.getDatasetMeta(1);
      [2, 5, -3].forEach(function(base, index) {
        expect(meta.data[index].base).toBeCloseToPixel(meta.vScale.getPixelForValue(base));
      });
    });

    it('should call a base function with each bar\'s context and options', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['a', 'b', 'c'],
          datasets: [{
            data: [30, 30, 30],
            borderWidth: 2,
            base: (ctx, opts) => ctx.dataIndex * 10 + opts.borderWidth
          }]
        },
        options: {animation: false, scales: {y: {min: 0, max: 40}}}
      });
      var meta = chart.getDatasetMeta(0);
      [2, 12, 22].forEach(function(base, index) {
        expect(meta.data[index].base).toBeCloseToPixel(meta.vScale.getPixelForValue(base));
      });
    });

    describe.each(['x', 'y'])('with indexAxis %s', function(indexAxis) {
      it('should cycle short base arrays and retain minBarLength', function() {
        var chart = window.acquireChart({
          type: 'bar',
          data: {
            labels: ['a', 'b', 'c', 'd'],
            datasets: [{data: [0, -2, 0, -2], base: [0, -2], minBarLength: 10}]
          },
          options: {
            animation: false,
            indexAxis,
            scales: {[indexAxis === 'x' ? 'y' : 'x']: {min: -20, max: 20, grid: {display: false}}}
          }
        });
        var meta = chart.getDatasetMeta(0);
        meta.data.forEach(function(bar, index) {
          var head = bar[indexAxis === 'x' ? 'y' : 'x'];
          expect(Math.abs(head - bar.base)).toBeCloseTo(10, 5);
          expect((head + bar.base) / 2).toBeCloseToPixel(meta.vScale.getPixelForValue([0, -2][index % 2]));
        });
        chart.data.datasets[0].data = [10, -10, 10, -10];
        chart.update();
        meta.data.forEach(function(bar, index) {
          expect(bar.base).toBeCloseToPixel(meta.vScale.getPixelForValue([0, -2][index % 2]));
        });
      });

      it('should resolve callback context and sibling options for floating bars', function() {
        var indices = [];
        var chart = window.acquireChart({
          type: 'bar',
          data: {
            labels: ['a', 'b'],
            datasets: [{
              data: [[-5, 12], [-10, -2]],
              borderWidth: (context) => context.dataIndex + 1,
              base: (context, options) => {
                if (context.type === 'data') {
                  indices.push(context.dataIndex);
                  expect(context.datasetIndex).toBe(0);
                  expect(context.raw).toEqual(context.dataset.data[context.dataIndex]);
                  expect(options.borderWidth).toBe(context.dataIndex + 1);
                }
                return 100;
              }
            }]
          },
          options: {animation: false, indexAxis}
        });
        var meta = chart.getDatasetMeta(0);
        [-5, -2].forEach(function(base, index) {
          expect(meta.data[index].base).toBeCloseToPixel(meta.vScale.getPixelForValue(base));
        });
        expect(indices).toContain(0);
        expect(indices).toContain(1);
      });
    });

    it('should preserve scalar, default, floating and stacked bases', function() {
      [undefined, 3].forEach(function(base) {
        var chart = window.acquireChart({
          type: 'bar',
          data: {
            labels: ['a', 'b'],
            datasets: [{data: [10, 15], base}]
          },
          options: {animation: false}
        });
        var meta = chart.getDatasetMeta(0);
        meta.data.forEach(function(bar) {
          expect(bar.base).toBeCloseToPixel(meta.vScale.getPixelForValue(base || 0));
        });
      });
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['a', 'b'],
          datasets: [{data: [[2, 12], [5, 19]], base: [8, 9]}]
        },
        options: {animation: false}
      });
      var meta = chart.getDatasetMeta(0);
      [2, 5].forEach(function(base, index) {
        expect(meta.data[index].base).toBeCloseToPixel(meta.vScale.getPixelForValue(base));
      });
      var stacked = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['a', 'b'],
          datasets: [{data: [2, 5]}, {data: [10, 15]}]
        },
        options: {animation: false, scales: {x: {stacked: true}, y: {stacked: true}}}
      });
      var stackedMeta = stacked.getDatasetMeta(1);
      [2, 5].forEach(function(base, index) {
        expect(stackedMeta.data[index].base).toBeCloseToPixel(stackedMeta.vScale.getPixelForValue(base));
      });
    });

    describe.each(['x', 'y'])('with indexAxis %s', function(indexAxis) {
      it.each([false, true])('should resolve bases when scriptable is %s', function(scriptable) {
        var bases = [2, 5, -3];
        var chart = window.acquireChart({
          type: 'bar',
          data: {
            labels: ['a', 'b', 'c'],
            datasets: [{
              data: [12, 19, 7],
              base: scriptable ? (context) => bases[context.dataIndex] : bases
            }]
          },
          options: {
            animation: false,
            indexAxis,
            scales: {
              [indexAxis === 'x' ? 'y' : 'x']: {min: -5, max: 20}
            }
          }
        });
        var meta = chart.getDatasetMeta(0);
        bases.forEach(function(base, index) {
          expect(meta.data[index].base).toBeCloseToPixel(meta.vScale.getPixelForValue(base));
        });
        chart.data.datasets[0].base = scriptable ? (context) => bases[context.dataIndex] + 1 : bases.map(base => base + 1);
        chart.update();
        bases.forEach(function(base, index) {
          expect(meta.data[index].base).toBeCloseToPixel(meta.vScale.getPixelForValue(base + 1));
        });
      });
    });
  });

  it('should be registered as dataset controller', function() {
    expect(typeof Chart.controllers.bar).toBe('function');
  });

  it('should be constructed', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: []},
          {data: []}
        ],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.type).toEqual('bar');
    expect(meta.data).toEqual([]);
    expect(meta.hidden).toBe(null);
    expect(meta.controller).not.toBe(undefined);
    expect(meta.controller.index).toBe(1);
    expect(meta.xAxisID).not.toBe(null);
    expect(meta.yAxisID).not.toBe(null);

    meta.controller.updateIndex(0);
    expect(meta.controller.index).toBe(0);
  });

  it('should set null bars to the reset state', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [10, null, 0, -4],
          label: 'dataset1',
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      }
    });

    var meta = chart.getDatasetMeta(0);
    var bar = meta.data[1];
    var {x, y, base} = bar.getProps(['x', 'y', 'base'], true);
    expect(isNaN(x)).toBe(false);
    expect(isNaN(y)).toBe(false);
    expect(isNaN(base)).toBe(false);
  });

  it('should use the first scale IDs if the dataset does not specify them', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: []},
          {data: []}
        ],
        labels: []
      },
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.xAxisID).toBe('x');
    expect(meta.yAxisID).toBe('y');
  });

  it('should correctly count the number of stacks ignoring datasets of other types and hidden datasets', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [], type: 'line'},
          {data: [], hidden: true},
          {data: []},
          {data: []}
        ],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.controller._getStackCount()).toBe(2);
  });

  it('should correctly count the number of stacks when a group is not specified', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: []},
          {data: []},
          {data: []},
          {data: []}
        ],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.controller._getStackCount()).toBe(4);
  });

  describe.each([undefined, false])('when the bars are no longer stacked and parsing is %s', function(parsing) {
    function createChart(stack, stacked) {
      return acquireChart({
        type: 'bar',
        data: {
          labels: ['a', 'b'],
          datasets: [1, 2, 3].map(value => ({
            data: parsing === false ? [{x: 0, y: value}, {x: 1, y: value}] : [value, value],
            borderRadius: 10,
            stack
          }))
        },
        options: {
          parsing,
          scales: {x: {stacked}, y: {stacked}}
        }
      });
    }

    function roundedBars(chart) {
      return chart.data.datasets.map((_, i) => chart.getDatasetMeta(i).data.map(bar => bar.enableBorderRadius));
    }

    const onlyTop = [[false, false], [false, false], [true, true]];
    const all = [[true, true], [true, true], [true, true]];

    it('should round all the bars after the stacked option is turned off', function() {
      const chart = createChart(undefined, true);
      expect(roundedBars(chart)).toEqual(onlyTop);

      chart.options.scales.x.stacked = false;
      chart.options.scales.y.stacked = false;
      chart.update();
      expect(roundedBars(chart)).toEqual(all);

      chart.update();
      expect(roundedBars(chart)).toEqual(all);

      chart.options.scales.x.stacked = true;
      chart.options.scales.y.stacked = true;
      chart.update();
      expect(roundedBars(chart)).toEqual(onlyTop);
    });

    it('should round all the bars after the stack is removed from the datasets', function() {
      const chart = createChart('s', undefined);
      expect(roundedBars(chart)).toEqual(onlyTop);

      chart.data.datasets.forEach(dataset => delete dataset.stack);
      chart.update();
      expect(roundedBars(chart)).toEqual(all);
    });
  });

  it('should round all the bars when the data is replaced in the update that unstacks them', function() {
    const chart = acquireChart({
      type: 'bar',
      data: {
        labels: ['a'],
        datasets: [1, 2].map(value => ({data: [{x: 0, y: value}], borderRadius: 10}))
      },
      options: {
        parsing: false,
        scales: {x: {stacked: true}, y: {stacked: true}}
      }
    });

    chart.data.datasets.forEach(dataset => {
      dataset.data = dataset.data.slice();
    });
    chart.options.scales.x.stacked = false;
    chart.options.scales.y.stacked = false;
    chart.update();

    expect([0, 1].map(i => chart.getDatasetMeta(i).data[0].enableBorderRadius)).toEqual([true, true]);
  });

  it('should not throw when a dataset that shares its data is no longer stacked', function() {
    const data = [{x: 0, y: 1}, {x: 1, y: 2}];
    const chart = acquireChart({
      type: 'bar',
      data: {
        labels: ['a', 'b'],
        datasets: [{data, stack: 's'}, {data, stack: 's'}]
      },
      options: {parsing: false}
    });

    delete chart.data.datasets[1].stack;
    expect(() => chart.update()).not.toThrow();
  });

  it('should correctly count the number of stacks when a group is not specified and the scale is stacked', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: []},
          {data: []},
          {data: []},
          {data: []}
        ],
        labels: []
      },
      options: {
        scales: {
          x: {
            stacked: true
          },
          y: {
            stacked: true
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.controller._getStackCount()).toBe(1);
  });

  it('should correctly count the number of stacks when a group is not specified and the scale is not stacked', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: []},
          {data: []},
          {data: []},
          {data: []}
        ],
        labels: []
      },
      options: {
        scales: {
          x: {
            stacked: false
          },
          y: {
            stacked: false
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.controller._getStackCount()).toBe(4);
  });

  it('should correctly count the number of stacks when a group is specified for some', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack1'},
          {data: []},
          {data: []}
        ],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(3);
    expect(meta.controller._getStackCount()).toBe(3);
  });

  it('should correctly count the number of stacks when a group is specified for some and the scale is stacked', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack1'},
          {data: []},
          {data: []}
        ],
        labels: []
      },
      options: {
        scales: {
          x: {
            stacked: true
          },
          y: {
            stacked: true
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(3);
    expect(meta.controller._getStackCount()).toBe(2);
  });

  it('should correctly count the number of stacks when a group is specified for some and the scale is not stacked', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack1'},
          {data: []},
          {data: []}
        ],
        labels: []
      },
      options: {
        scales: {
          x: {
            stacked: false
          },
          y: {
            stacked: false
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(3);
    expect(meta.controller._getStackCount()).toBe(4);
  });

  it('should correctly count the number of stacks when a group is specified for all', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack2'},
          {data: [], stack: 'stack2'}
        ],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(3);
    expect(meta.controller._getStackCount()).toBe(2);
  });

  it('should correctly count the number of stacks when a group is specified for all and the scale is stacked', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack2'},
          {data: [], stack: 'stack2'}
        ],
        labels: []
      },
      options: {
        scales: {
          x: {
            stacked: true
          },
          y: {
            stacked: true
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(3);
    expect(meta.controller._getStackCount()).toBe(2);
  });

  it('should correctly count the number of stacks when a group is specified for all and the scale is not stacked', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack2'},
          {data: [], stack: 'stack2'}
        ],
        labels: []
      },
      options: {
        scales: {
          x: {
            stacked: false
          },
          y: {
            stacked: false
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(3);
    expect(meta.controller._getStackCount()).toBe(4);
  });

  it('should correctly get the stack index accounting for datasets of other types and hidden datasets', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: []},
          {data: [], hidden: true},
          {data: [], type: 'line'},
          {data: []}
        ],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.controller._getStackIndex(0)).toBe(0);
    expect(meta.controller._getStackIndex(3)).toBe(1);
  });

  describe('stack order with hidden datasets', function() {
    it('should keep the stack order when the first dataset of a stack is hidden', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          datasets: [
            {data: [10, 20], stack: 'stack1'},
            {data: [10, 20], stack: 'stack2'},
            {data: [10, 20], stack: 'stack1'},
            {data: [10, 20], stack: 'stack2'}
          ],
          labels: ['a', 'b']
        },
        options: {
          scales: {
            x: {
              stacked: true
            },
            y: {
              stacked: true
            }
          }
        }
      });

      var getX = (datasetIndex) => chart.getDatasetMeta(datasetIndex).data[0].getProps(['x'], true).x;
      expect(getX(2)).toBeLessThan(getX(3));

      chart.hide(0);

      var meta = chart.getDatasetMeta(1);
      expect(meta.controller._getStackCount()).toBe(2);
      expect(meta.controller._getStackIndex(1, 'stack2')).toBe(1);
      expect(meta.controller._getStackIndex(2, 'stack1')).toBe(0);
      expect(meta.controller._getStackIndex(3, 'stack2')).toBe(1);
      expect(getX(2)).toBeLessThan(getX(3));
    });

    it('should keep the stack order with skipNull when the hidden dataset has a null', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          datasets: [
            {data: [1, null], stack: 'stack1'},
            {data: [1, 2], stack: 'stack2'},
            {data: [1, 2], stack: 'stack1'}
          ],
          labels: ['a', 'b']
        },
        options: {
          skipNull: true,
          scales: {
            x: {
              stacked: true
            },
            y: {
              stacked: true
            }
          }
        }
      });

      var getX = (datasetIndex) => chart.getDatasetMeta(datasetIndex).data[1].getProps(['x'], true).x;
      var before = [getX(1), getX(2)];
      expect(before[0]).toBeLessThan(before[1]);

      chart.hide(0);

      expect([getX(1), getX(2)]).toEqual(before);
    });

    it('should not keep a place for a stack whose visible bars are null with skipNull', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          datasets: [
            {data: [1, 2], stack: 'stack1'},
            {data: [1, 2], stack: 'stack2'},
            {data: [1, null], stack: 'stack1'}
          ],
          labels: ['a', 'b']
        },
        options: {
          skipNull: true,
          scales: {
            x: {
              stacked: true
            },
            y: {
              stacked: true
            }
          }
        }
      });

      chart.hide(0);

      var controller = chart.getDatasetMeta(1).controller;
      expect(controller._getStackCount(0)).toBe(2);
      expect(controller._getStackCount(1)).toBe(1);
    });

    it('should not keep a place for hidden datasets when the index axis is not stacked', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          datasets: [
            {data: [1, 2], stack: 'stack1'},
            {data: [1, 2], stack: 'stack1'},
            {data: [1, 2], stack: 'stack1'}
          ],
          labels: ['a', 'b']
        },
        options: {
          scales: {
            x: {
              stacked: false
            }
          }
        }
      });

      chart.hide(0);

      expect(chart.getDatasetMeta(1).controller._getStackCount()).toBe(2);
    });
  });

  it('should correctly get the stack index when a group is not specified', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: []},
          {data: []},
          {data: []},
          {data: []}
        ],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.controller._getStackIndex(0)).toBe(0);
    expect(meta.controller._getStackIndex(1)).toBe(1);
    expect(meta.controller._getStackIndex(2)).toBe(2);
    expect(meta.controller._getStackIndex(3)).toBe(3);
  });

  it('should correctly get the stack index when a group is not specified and the scale is stacked', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: []},
          {data: []},
          {data: []},
          {data: []}
        ],
        labels: []
      },
      options: {
        scales: {
          x: {
            stacked: true
          },
          y: {
            stacked: true
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.controller._getStackIndex(0)).toBe(0);
    expect(meta.controller._getStackIndex(1)).toBe(0);
    expect(meta.controller._getStackIndex(2)).toBe(0);
    expect(meta.controller._getStackIndex(3)).toBe(0);
  });

  it('should correctly get the stack index when a group is not specified and the scale is not stacked', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: []},
          {data: []},
          {data: []},
          {data: []}
        ],
        labels: []
      },
      options: {
        scales: {
          x: {
            stacked: false
          },
          y: {
            stacked: false
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.controller._getStackIndex(0)).toBe(0);
    expect(meta.controller._getStackIndex(1)).toBe(1);
    expect(meta.controller._getStackIndex(2)).toBe(2);
    expect(meta.controller._getStackIndex(3)).toBe(3);
  });

  it('should correctly get the stack index when a group is specified for some', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack1'},
          {data: []},
          {data: []}
        ],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.controller._getStackIndex(0)).toBe(0);
    expect(meta.controller._getStackIndex(1)).toBe(0);
    expect(meta.controller._getStackIndex(2)).toBe(1);
    expect(meta.controller._getStackIndex(3)).toBe(2);
  });

  it('should correctly get the stack index when a group is specified for some and the scale is stacked', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack1'},
          {data: []},
          {data: []}
        ],
        labels: []
      },
      options: {
        scales: {
          x: {
            stacked: true
          },
          y: {
            stacked: true
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.controller._getStackIndex(0)).toBe(0);
    expect(meta.controller._getStackIndex(1)).toBe(0);
    expect(meta.controller._getStackIndex(2)).toBe(1);
    expect(meta.controller._getStackIndex(3)).toBe(1);
  });

  it('should correctly get the stack index when a group is specified for some and the scale is not stacked', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack1'},
          {data: []},
          {data: []}
        ],
        labels: []
      },
      options: {
        scales: {
          x: {
            stacked: false
          },
          y: {
            stacked: false
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.controller._getStackIndex(0)).toBe(0);
    expect(meta.controller._getStackIndex(1)).toBe(1);
    expect(meta.controller._getStackIndex(2)).toBe(2);
    expect(meta.controller._getStackIndex(3)).toBe(3);
  });

  it('should correctly get the stack index when a group is specified for all', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack2'},
          {data: [], stack: 'stack2'}
        ],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.controller._getStackIndex(0)).toBe(0);
    expect(meta.controller._getStackIndex(1)).toBe(0);
    expect(meta.controller._getStackIndex(2)).toBe(1);
    expect(meta.controller._getStackIndex(3)).toBe(1);
  });

  it('should correctly get the stack index when a group is specified for all and the scale is stacked', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack2'},
          {data: [], stack: 'stack2'}
        ],
        labels: []
      },
      options: {
        scales: {
          x: {
            stacked: true
          },
          y: {
            stacked: true
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.controller._getStackIndex(0)).toBe(0);
    expect(meta.controller._getStackIndex(1)).toBe(0);
    expect(meta.controller._getStackIndex(2)).toBe(1);
    expect(meta.controller._getStackIndex(3)).toBe(1);
  });

  it('should correctly get the stack index when a group is specified for all and the scale is not stacked', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack1'},
          {data: [], stack: 'stack2'},
          {data: [], stack: 'stack2'}
        ],
        labels: []
      },
      options: {
        scales: {
          x: {
            stacked: false
          },
          y: {
            stacked: false
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.controller._getStackIndex(0)).toBe(0);
    expect(meta.controller._getStackIndex(1)).toBe(1);
    expect(meta.controller._getStackIndex(2)).toBe(2);
    expect(meta.controller._getStackIndex(3)).toBe(3);
  });

  it('should create bar elements for each data item during initialization', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [
          {data: []},
          {data: [10, 15, 0, -4]}
        ],
        labels: []
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.data.length).toBe(4); // 4 bars created
    expect(meta.data[0] instanceof Chart.elements.BarElement).toBe(true);
    expect(meta.data[1] instanceof Chart.elements.BarElement).toBe(true);
    expect(meta.data[2] instanceof Chart.elements.BarElement).toBe(true);
    expect(meta.data[3] instanceof Chart.elements.BarElement).toBe(true);
  });

  it('should update elements when modifying data', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [1, 2],
          label: 'dataset1'
        }, {
          data: [10, 15, 0, -4],
          label: 'dataset2',
          borderColor: 'blue'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        plugins: {
          legend: false,
          title: false
        },
        elements: {
          bar: {
            backgroundColor: 'red',
            borderSkipped: 'top',
            borderColor: 'green',
            borderWidth: 2,
          }
        },
        scales: {
          x: {
            type: 'category',
            display: false
          },
          y: {
            type: 'linear',
            display: false,
            beginAtZero: false
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(1);
    expect(meta.data.length).toBe(4);

    chart.data.datasets[1].data = [1, 2]; // remove 2 items
    chart.data.datasets[1].borderWidth = 1;
    chart.update();

    expect(meta.data.length).toBe(2);
    expect(meta._parsed.length).toBe(2);

    [
      {x: 89, y: 512},
      {x: 217, y: 0}
    ].forEach(function(expected, i) {
      expect(meta.data[i].x).toBeCloseToPixel(expected.x);
      expect(meta.data[i].y).toBeCloseToPixel(expected.y);
      expect(meta.data[i].base).toBeCloseToPixel(1024);
      expect(meta.data[i].width).toBeCloseToPixel(46);
      expect(meta.data[i].options).toEqual(expect.objectContaining({
        backgroundColor: 'red',
        borderSkipped: 'top',
        borderColor: 'blue',
        borderWidth: 1
      }));
    });

    chart.data.datasets[1].data = [1, 2, 3]; // add 1 items
    chart.update();

    expect(meta.data.length).toBe(3); // should add a new meta data item
  });

  it('should get the correct bar points when datasets of different types exist', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [1, 2],
          label: 'dataset1'
        }, {
          type: 'line',
          data: [4, 6],
          label: 'dataset2'
        }, {
          data: [8, 10],
          label: 'dataset3'
        }],
        labels: ['label1', 'label2']
      },
      options: {
        plugins: {
          legend: false,
          title: false
        },
        scales: {
          x: {
            type: 'category',
            display: false
          },
          y: {
            type: 'linear',
            display: false,
            beginAtZero: false
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(2);
    expect(meta.data.length).toBe(2);

    var bar1 = meta.data[0];
    var bar2 = meta.data[1];

    expect(bar1.x).toBeCloseToPixel(179);
    expect(bar1.y).toBeCloseToPixel(117);
    expect(bar2.x).toBeCloseToPixel(431);
    expect(bar2.y).toBeCloseToPixel(4);
  });

  it('should get the bar points for hidden dataset', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [1, 2],
          label: 'dataset1',
          hidden: true
        }],
        labels: ['label1', 'label2']
      },
      options: {
        plugins: {
          legend: false,
          title: false
        },
        scales: {
          x: {
            type: 'category',
            display: false
          },
          y: {
            type: 'linear',
            min: 0,
            max: 2,
            display: false
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta.data.length).toBe(2);

    var bar1 = meta.data[0];
    var bar2 = meta.data[1];

    expect(bar1.x).toBeCloseToPixel(128);
    expect(bar1.y).toBeCloseToPixel(256);
    expect(bar2.x).toBeCloseToPixel(384);
    expect(bar2.y).toBeCloseToPixel(0);
  });


  it('should update elements when the scales are stacked', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [10, -10, 10, -10],
          label: 'dataset1'
        }, {
          data: [10, 15, 0, -4],
          label: 'dataset2'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        plugins: {
          legend: false,
          title: false
        },
        scales: {
          x: {
            type: 'category',
            display: false
          },
          y: {
            type: 'linear',
            display: false,
            stacked: true
          }
        }
      }
    });

    var meta0 = chart.getDatasetMeta(0);

    [
      {b: 293, w: 92 / 2, x: 38, y: 146},
      {b: 293, w: 92 / 2, x: 166, y: 439},
      {b: 293, w: 92 / 2, x: 295, y: 146},
      {b: 293, w: 92 / 2, x: 422, y: 439}
    ].forEach(function(values, i) {
      expect(meta0.data[i].base).toBeCloseToPixel(values.b);
      expect(meta0.data[i].width).toBeCloseToPixel(values.w);
      expect(meta0.data[i].x).toBeCloseToPixel(values.x);
      expect(meta0.data[i].y).toBeCloseToPixel(values.y);
    });

    var meta1 = chart.getDatasetMeta(1);

    [
      {b: 146, w: 92 / 2, x: 89, y: 0},
      {b: 293, w: 92 / 2, x: 217, y: 73},
      {b: 146, w: 92 / 2, x: 345, y: 146},
      {b: 439, w: 92 / 2, x: 473, y: 497}
    ].forEach(function(values, i) {
      expect(meta1.data[i].base).toBeCloseToPixel(values.b);
      expect(meta1.data[i].width).toBeCloseToPixel(values.w);
      expect(meta1.data[i].x).toBeCloseToPixel(values.x);
      expect(meta1.data[i].y).toBeCloseToPixel(values.y);
    });
  });

  it('should update elements when the scales are stacked and the y axis has a user defined minimum', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [50, 20, 10, 100],
          label: 'dataset1'
        }, {
          data: [50, 80, 90, 0],
          label: 'dataset2'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        plugins: {
          legend: false,
          title: false
        },
        scales: {
          x: {
            type: 'category',
            display: false
          },
          y: {
            type: 'linear',
            display: false,
            stacked: true,
            min: 50,
            max: 100
          }
        }
      }
    });

    var meta0 = chart.getDatasetMeta(0);

    [
      {b: 1024, w: 92 / 2, x: 38, y: 512},
      {b: 1024, w: 92 / 2, x: 166, y: 819},
      {b: 1024, w: 92 / 2, x: 294, y: 922},
      {b: 1024, w: 92 / 2, x: 422.5, y: 0}
    ].forEach(function(values, i) {
      expect(meta0.data[i].base).toBeCloseToPixel(values.b);
      expect(meta0.data[i].width).toBeCloseToPixel(values.w);
      expect(meta0.data[i].x).toBeCloseToPixel(values.x);
      expect(meta0.data[i].y).toBeCloseToPixel(values.y);
    });

    var meta1 = chart.getDatasetMeta(1);

    [
      {b: 512, w: 92 / 2, x: 89, y: 0},
      {b: 819.2, w: 92 / 2, x: 217, y: 0},
      {b: 921.6, w: 92 / 2, x: 345, y: 0},
      {b: 0, w: 92 / 2, x: 473.5, y: 0}
    ].forEach(function(values, i) {
      expect(meta1.data[i].base).toBeCloseToPixel(values.b);
      expect(meta1.data[i].width).toBeCloseToPixel(values.w);
      expect(meta1.data[i].x).toBeCloseToPixel(values.x);
      expect(meta1.data[i].y).toBeCloseToPixel(values.y);
    });
  });

  it('should update elements when only the category scale is stacked', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [20, -10, 10, -10],
          label: 'dataset1'
        }, {
          data: [10, 15, 0, -14],
          label: 'dataset2'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        plugins: {
          legend: false,
          title: false
        },
        scales: {
          x: {
            type: 'category',
            display: false,
            stacked: true
          },
          y: {
            type: 'linear',
            display: false
          }
        }
      }
    });

    var meta0 = chart.getDatasetMeta(0);

    [
      {b: 293, w: 92, x: 64, y: 0},
      {b: 293, w: 92, x: 192, y: 439},
      {b: 293, w: 92, x: 320, y: 146},
      {b: 293, w: 92, x: 448, y: 439}
    ].forEach(function(values, i) {
      expect(meta0.data[i].base).toBeCloseToPixel(values.b);
      expect(meta0.data[i].width).toBeCloseToPixel(values.w);
      expect(meta0.data[i].x).toBeCloseToPixel(values.x);
      expect(meta0.data[i].y).toBeCloseToPixel(values.y);
    });

    var meta1 = chart.getDatasetMeta(1);

    [
      {b: 293, w: 92, x: 64, y: 146},
      {b: 293, w: 92, x: 192, y: 73},
      {b: 293, w: 92, x: 320, y: 293},
      {b: 293, w: 92, x: 448, y: 497}
    ].forEach(function(values, i) {
      expect(meta1.data[i].base).toBeCloseToPixel(values.b);
      expect(meta1.data[i].width).toBeCloseToPixel(values.w);
      expect(meta1.data[i].x).toBeCloseToPixel(values.x);
      expect(meta1.data[i].y).toBeCloseToPixel(values.y);
    });
  });

  it('should update elements when the scales are stacked and data is strings', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: ['10', '-10', '10', '-10'],
          label: 'dataset1'
        }, {
          data: ['10', '15', '0', '-4'],
          label: 'dataset2'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        plugins: {
          legend: false,
          title: false
        },
        scales: {
          x: {
            type: 'category',
            display: false
          },
          y: {
            type: 'linear',
            display: false,
            stacked: true
          }
        }
      }
    });

    var meta0 = chart.getDatasetMeta(0);

    [
      {b: 293, w: 92 / 2, x: 38, y: 146},
      {b: 293, w: 92 / 2, x: 166, y: 439},
      {b: 293, w: 92 / 2, x: 295, y: 146},
      {b: 293, w: 92 / 2, x: 422, y: 439}
    ].forEach(function(values, i) {
      expect(meta0.data[i].base).toBeCloseToPixel(values.b);
      expect(meta0.data[i].width).toBeCloseToPixel(values.w);
      expect(meta0.data[i].x).toBeCloseToPixel(values.x);
      expect(meta0.data[i].y).toBeCloseToPixel(values.y);
    });

    var meta1 = chart.getDatasetMeta(1);

    [
      {b: 146, w: 92 / 2, x: 89, y: 0},
      {b: 293, w: 92 / 2, x: 217, y: 73},
      {b: 146, w: 92 / 2, x: 345, y: 146},
      {b: 439, w: 92 / 2, x: 473, y: 497}
    ].forEach(function(values, i) {
      expect(meta1.data[i].base).toBeCloseToPixel(values.b);
      expect(meta1.data[i].width).toBeCloseToPixel(values.w);
      expect(meta1.data[i].x).toBeCloseToPixel(values.x);
      expect(meta1.data[i].y).toBeCloseToPixel(values.y);
    });
  });

  it('should get the correct bar points for grouped stacked chart if the group name is same', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [10, -10, 10, -10],
          label: 'dataset1',
          stack: 'stack1'
        }, {
          data: [10, 15, 0, -4],
          label: 'dataset2',
          stack: 'stack1'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        plugins: {
          legend: false,
          title: false
        },
        scales: {
          x: {
            type: 'category',
            display: false
          },
          y: {
            type: 'linear',
            display: false,
            stacked: true
          }
        }
      }
    });

    var meta0 = chart.getDatasetMeta(0);

    [
      {b: 293, w: 92, x: 64, y: 146},
      {b: 293, w: 92, x: 192, y: 439},
      {b: 293, w: 92, x: 320, y: 146},
      {b: 293, w: 92, x: 448, y: 439}
    ].forEach(function(values, i) {
      expect(meta0.data[i].base).toBeCloseToPixel(values.b);
      expect(meta0.data[i].width).toBeCloseToPixel(values.w);
      expect(meta0.data[i].x).toBeCloseToPixel(values.x);
      expect(meta0.data[i].y).toBeCloseToPixel(values.y);
    });

    var meta = chart.getDatasetMeta(1);

    [
      {b: 146, w: 92, x: 64, y: 0},
      {b: 293, w: 92, x: 192, y: 73},
      {b: 146, w: 92, x: 320, y: 146},
      {b: 439, w: 92, x: 448, y: 497}
    ].forEach(function(values, i) {
      expect(meta.data[i].base).toBeCloseToPixel(values.b);
      expect(meta.data[i].width).toBeCloseToPixel(values.w);
      expect(meta.data[i].x).toBeCloseToPixel(values.x);
      expect(meta.data[i].y).toBeCloseToPixel(values.y);
    });
  });

  it('should get the correct bar points for grouped stacked chart if the group name is different', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [1, 2],
          stack: 'stack1'
        }, {
          data: [1, 2],
          stack: 'stack2'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        plugins: {
          legend: false,
          title: false
        },
        scales: {
          x: {
            type: 'category',
            display: false
          },
          y: {
            type: 'linear',
            display: false,
            stacked: true,
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(1);

    [
      {x: 89, y: 256},
      {x: 217, y: 0}
    ].forEach(function(values, i) {
      expect(meta.data[i].base).toBeCloseToPixel(512);
      expect(meta.data[i].width).toBeCloseToPixel(46);
      expect(meta.data[i].x).toBeCloseToPixel(values.x);
      expect(meta.data[i].y).toBeCloseToPixel(values.y);
    });
  });

  it('should get the correct bar points for grouped stacked chart', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [1, 2],
          stack: 'stack1'
        }, {
          data: [0.5, 1],
          stack: 'stack2'
        }, {
          data: [0.5, 1],
          stack: 'stack2'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        plugins: {
          legend: false,
          title: false
        },
        scales: {
          x: {
            type: 'category',
            display: false
          },
          y: {
            type: 'linear',
            display: false,
            stacked: true
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(2);

    [
      {b: 384, x: 89, y: 256},
      {b: 256, x: 217, y: 0}
    ].forEach(function(values, i) {
      expect(meta.data[i].base).toBeCloseToPixel(values.b);
      expect(meta.data[i].width).toBeCloseToPixel(46);
      expect(meta.data[i].x).toBeCloseToPixel(values.x);
      expect(meta.data[i].y).toBeCloseToPixel(values.y);
    });
  });

  it('should draw all bars', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [],
        }, {
          data: [10, 15, 0, -4],
          label: 'dataset2'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      }
    });

    var meta = chart.getDatasetMeta(1);

    vi.spyOn(meta.data[0], 'draw').mockImplementation(() => {});
    vi.spyOn(meta.data[1], 'draw').mockImplementation(() => {});
    vi.spyOn(meta.data[2], 'draw').mockImplementation(() => {});
    vi.spyOn(meta.data[3], 'draw').mockImplementation(() => {});

    chart.update();

    expect(meta.data[0].draw.mock.calls.length).toBe(1);
    expect(meta.data[1].draw.mock.calls.length).toBe(1);
    expect(meta.data[2].draw.mock.calls.length).toBe(1);
    expect(meta.data[3].draw.mock.calls.length).toBe(1);
  });

  it('should set hover styles on bars', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [],
        }, {
          data: [10, 15, 0, -4],
          label: 'dataset2'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        elements: {
          bar: {
            backgroundColor: 'rgb(255, 0, 0)',
            borderColor: 'rgb(0, 0, 255)',
            borderWidth: 2,
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(1);
    var bar = meta.data[0];

    meta.controller.setHoverStyle(bar, 1, 0);
    expect(bar.options.backgroundColor).toBe('#E60000');
    expect(bar.options.borderColor).toBe('#0000E6');
    expect(bar.options.borderWidth).toBe(2);

    // Set a dataset style
    chart.data.datasets[1].hoverBackgroundColor = 'rgb(128, 128, 128)';
    chart.data.datasets[1].hoverBorderColor = 'rgb(0, 0, 0)';
    chart.data.datasets[1].hoverBorderWidth = 5;
    chart.update();

    meta.controller.setHoverStyle(bar, 1, 0);
    expect(bar.options.backgroundColor).toBe('rgb(128, 128, 128)');
    expect(bar.options.borderColor).toBe('rgb(0, 0, 0)');
    expect(bar.options.borderWidth).toBe(5);

    // Should work with array styles so that we can set per bar
    chart.data.datasets[1].hoverBackgroundColor = ['rgb(255, 255, 255)', 'rgb(128, 128, 128)'];
    chart.data.datasets[1].hoverBorderColor = ['rgb(9, 9, 9)', 'rgb(0, 0, 0)'];
    chart.data.datasets[1].hoverBorderWidth = [2.5, 5];
    chart.update();

    meta.controller.setHoverStyle(bar, 1, 0);
    expect(bar.options.backgroundColor).toBe('rgb(255, 255, 255)');
    expect(bar.options.borderColor).toBe('rgb(9, 9, 9)');
    expect(bar.options.borderWidth).toBe(2.5);
  });

  it('should remove a hover style from a bar', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [],
        }, {
          data: [10, 15, 0, -4],
          label: 'dataset2'
        }],
        labels: ['label1', 'label2', 'label3', 'label4']
      },
      options: {
        elements: {
          bar: {
            backgroundColor: 'rgb(255, 0, 0)',
            borderColor: 'rgb(0, 0, 255)',
            borderWidth: 2,
          }
        }
      }
    });

    var meta = chart.getDatasetMeta(1);
    var bar = meta.data[0];
    var helpers = window.Chart.helpers;

    // Change default
    chart.options.elements.bar.backgroundColor = 'rgb(128, 128, 128)';
    chart.options.elements.bar.borderColor = 'rgb(15, 15, 15)';
    chart.options.elements.bar.borderWidth = 3.14;

    chart.update();
    expect(bar.options.backgroundColor).toBe('rgb(128, 128, 128)');
    expect(bar.options.borderColor).toBe('rgb(15, 15, 15)');
    expect(bar.options.borderWidth).toBe(3.14);
    meta.controller.setHoverStyle(bar, 1, 0);
    expect(bar.options.backgroundColor).toBe(helpers.getHoverColor('rgb(128, 128, 128)'));
    expect(bar.options.borderColor).toBe(helpers.getHoverColor('rgb(15, 15, 15)'));
    expect(bar.options.borderWidth).toBe(3.14);
    meta.controller.removeHoverStyle(bar);
    expect(bar.options.backgroundColor).toBe('rgb(128, 128, 128)');
    expect(bar.options.borderColor).toBe('rgb(15, 15, 15)');
    expect(bar.options.borderWidth).toBe(3.14);

    // Should work with array styles so that we can set per bar
    chart.data.datasets[1].backgroundColor = ['rgb(255, 255, 255)', 'rgb(128, 128, 128)'];
    chart.data.datasets[1].borderColor = ['rgb(9, 9, 9)', 'rgb(0, 0, 0)'];
    chart.data.datasets[1].borderWidth = [2.5, 5];

    chart.update();
    expect(bar.options.backgroundColor).toBe('rgb(255, 255, 255)');
    expect(bar.options.borderColor).toBe('rgb(9, 9, 9)');
    expect(bar.options.borderWidth).toBe(2.5);
    meta.controller.setHoverStyle(bar, 1, 0);
    expect(bar.options.backgroundColor).toBe(helpers.getHoverColor('rgb(255, 255, 255)'));
    expect(bar.options.borderColor).toBe(helpers.getHoverColor('rgb(9, 9, 9)'));
    expect(bar.options.borderWidth).toBe(2.5);
    meta.controller.removeHoverStyle(bar);
    expect(bar.options.backgroundColor).toBe('rgb(255, 255, 255)');
    expect(bar.options.borderColor).toBe('rgb(9, 9, 9)');
    expect(bar.options.borderWidth).toBe(2.5);
  });

  describe('Bar width', function() {
    let data;
    let config;

    beforeEach(function() {
      // 2 datasets
      data = {
        labels: ['January', 'February', 'March', 'April', 'May', 'June', 'July'],
        datasets: [{
          data: [10, 20, 30, 40, 50, 60, 70],
        }, {
          data: [10, 20, 30, 40, 50, 60, 70],
        }]
      };
    });

    afterEach(function() {
      var chart = window.acquireChart(config);
      var meta = chart.getDatasetMeta(0);
      var xScale = chart.scales[meta.xAxisID];
      var options = Chart.defaults.datasets.bar;

      var categoryPercentage = options.categoryPercentage;
      var barPercentage = options.barPercentage;
      var stacked = xScale.options.stacked;

      var totalBarWidth = 0;
      for (var i = 0; i < chart.data.datasets.length; i++) {
        var bars = chart.getDatasetMeta(i).data;
        for (var j = xScale.min; j <= xScale.max; j++) {
          totalBarWidth += bars[j].width;
        }
        if (stacked) {
          break;
        }
      }

      var actualValue = totalBarWidth;
      var expectedValue = xScale.width * categoryPercentage * barPercentage;
      expect(actualValue).toBeCloseToPixel(expectedValue);

    });

    it('should correctly set bar width when min and max option is set.', function() {
      config = {
        type: 'bar',
        data: data,
        options: {
          scales: {
            x: {
              min: 'March',
              max: 'May',
            }
          }
        }
      };
    });

    it('should correctly set bar width when scale are stacked with min and max options.', function() {
      config = {
        type: 'bar',
        data: data,
        options: {
          scales: {
            x: {
              min: 'March',
              max: 'May',
            },
            y: {
              stacked: true
            }
          }
        }
      };
    });
  });

  it('should ignore points past a wide axis when sizing the bars', function() {
    const chart = window.acquireChart({
      type: 'bar',
      data: {
        labels: ['a', 'b', 'c', 'd'],
        datasets: [{data: [1, 2, 3, 4]}]
      },
      options: {
        responsive: false,
        scales: {x: {min: 'b', max: 'b'}}
      }
    }, {canvas: {width: 40000, height: 100}});
    const bar = chart.getDatasetMeta(0).data[1];

    // the only category in view, so the bar gets the whole axis
    expect(bar.width).toBeCloseTo(chart.scales.x.width * 0.8 * 0.9);
  });

  it('should not give a slot to a line dataset on a second index axis', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        labels: ['a', 'b', 'c'],
        datasets: [{
          data: [1, 2, 3]
        }, {
          type: 'line',
          xAxisID: 'x2',
          data: [3, 2, 1]
        }]
      },
      options: {
        scales: {
          x: {type: 'category'},
          x2: {type: 'category', position: 'top'}
        }
      }
    });
    var xScale = chart.scales.x;
    var options = Chart.defaults.datasets.bar;
    var categoryWidth = xScale.width / 3;
    var expectedWidth = categoryWidth * options.categoryPercentage * options.barPercentage;

    expect(chart.scales.x2.width).toBe(xScale.width);
    chart.getDatasetMeta(0).data.forEach(function(bar, i) {
      expect(bar.width).toBeCloseToPixel(expectedWidth);
      expect(bar.x).toBeCloseToPixel(xScale.getPixelForValue(i));
    });
  });

  it('should not give a slot to an untyped dataset of a line chart on a second index axis', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        labels: ['a', 'b', 'c'],
        datasets: [{
          type: 'bar',
          data: [1, 2, 3]
        }, {
          xAxisID: 'x2',
          data: [3, 2, 1]
        }]
      },
      options: {
        scales: {
          x: {type: 'category'},
          x2: {type: 'category', position: 'top'}
        }
      }
    });
    var xScale = chart.scales.x;
    var options = Chart.defaults.datasets.bar;
    var categoryWidth = xScale.width / 3;
    var expectedWidth = categoryWidth * options.categoryPercentage * options.barPercentage;

    expect(chart.scales.x2.width).toBe(xScale.width);
    chart.getDatasetMeta(0).data.forEach(function(bar, i) {
      expect(bar.width).toBeCloseToPixel(expectedWidth);
      expect(bar.x).toBeCloseToPixel(xScale.getPixelForValue(i));
    });
  });

  describe('Bar height (horizontal type)', function() {
    let data;
    let config;

    beforeEach(function() {
      // 2 datasets
      data = {
        labels: ['January', 'February', 'March', 'April', 'May', 'June', 'July'],
        datasets: [{
          data: [10, 20, 30, 40, 50, 60, 70],
        }, {
          data: [10, 20, 30, 40, 50, 60, 70],
        }]
      };
    });

    afterEach(function() {
      var chart = window.acquireChart(config);
      var meta = chart.getDatasetMeta(0);
      var yScale = chart.scales[meta.yAxisID];

      var options = meta.controller.options;
      var categoryPercentage = options.categoryPercentage;
      var barPercentage = options.barPercentage;
      var stacked = yScale.options.stacked;

      var totalBarHeight = 0;
      for (var i = 0; i < chart.data.datasets.length; i++) {
        var bars = chart.getDatasetMeta(i).data;
        for (var j = yScale.min; j <= yScale.max; j++) {
          totalBarHeight += bars[j].height;
        }
        if (stacked) {
          break;
        }
      }

      var actualValue = totalBarHeight;
      var expectedValue = yScale.height * categoryPercentage * barPercentage;
      expect(actualValue).toBeCloseToPixel(expectedValue);

    });

    it('should correctly set bar height when min and max option is set.', function() {
      config = {
        type: 'bar',
        data: data,
        options: {
          indexAxis: 'y',
          scales: {
            y: {
              min: 'March',
              max: 'May',
            }
          }
        }
      };
    });

    it('should correctly set bar height when scale are stacked with min and max options.', function() {
      config = {
        type: 'bar',
        data: data,
        options: {
          indexAxis: 'y',
          scales: {
            x: {
              stacked: true
            },
            y: {
              min: 'March',
              max: 'May',
            }
          }
        }
      };
    });
  });

  describe('Bar thickness with a category scale', function() {
    describe.each([undefined, 20])('When barThickness is %s', function(barThickness) {
      let chart;

      beforeEach(function() {
        chart = window.acquireChart({
          type: 'bar',
          data: {
            datasets: [{
              data: [1, 2]
            }, {
              data: [1, 2]
            }],
            labels: ['label1', 'label2', 'label3']
          },
          options: {
            legend: false,
            title: false,
            datasets: {
              bar: {
                barThickness: barThickness
              }
            },
            scales: {
              x: {
                id: 'x',
                type: 'category',
              },
              y: {
                type: 'linear',
              }
            }
          }
        });
      });

      it('should correctly set bar width', function() {
        var expected, i, ilen, meta;

        if (barThickness) {
          expected = barThickness;
        } else {
          var scale = chart.scales.x;
          var options = Chart.defaults.datasets.bar;
          var categoryPercentage = options.categoryPercentage;
          var barPercentage = options.barPercentage;
          var tickInterval = scale.getPixelForTick(1) - scale.getPixelForTick(0);

          expected = tickInterval * categoryPercentage / 2 * barPercentage;
        }

        for (i = 0, ilen = chart.data.datasets.length; i < ilen; ++i) {
          meta = chart.getDatasetMeta(i);
          expect(meta.data[0].width).toBeCloseToPixel(expected);
          expect(meta.data[1].width).toBeCloseToPixel(expected);
        }
      });

      it('should correctly set bar width if maxBarThickness is specified', function() {
        var i, ilen, meta;

        chart.data.datasets[0].maxBarThickness = 10;
        chart.data.datasets[1].maxBarThickness = 10;
        chart.update();

        for (i = 0, ilen = chart.data.datasets.length; i < ilen; ++i) {
          meta = chart.getDatasetMeta(i);
          expect(meta.data[0].width).toBeCloseToPixel(10);
          expect(meta.data[1].width).toBeCloseToPixel(10);
        }
      });
    });
  });

  it('minBarLength settings should be used on Y axis on bar chart', function() {
    var minBarLength = 4;
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          minBarLength: minBarLength,
          data: [0.05, -0.05, 10, 15, 20, 25, 30, 35]
        }]
      }
    });

    var data = chart.getDatasetMeta(0).data;
    var halfBaseLine = chart.scales.y.getLineWidthForValue(0) / 2;

    expect(data[0].base - minBarLength + halfBaseLine).toEqual(data[0].y);
    expect(data[1].base + minBarLength - halfBaseLine).toEqual(data[1].y);
  });

  it('minBarLength settings should be used on X axis on horizontal bar chart', function() {
    var minBarLength = 4;
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          indexAxis: 'y',
          minBarLength: minBarLength,
          data: [0.05, -0.05, 10, 15, 20, 25, 30, 35]
        }]
      }
    });

    var data = chart.getDatasetMeta(0).data;
    var halfBaseLine = chart.scales.x.getLineWidthForValue(0) / 2;

    expect(data[0].base + minBarLength - halfBaseLine).toEqual(data[0].x);
    expect(data[1].base - minBarLength + halfBaseLine).toEqual(data[1].x);
  });

  it.each(['x', 'y'])('should grow a zero bar towards higher values with minBarLength on a reversed scale with indexAxis %s', function(indexAxis) {
    const valueAxis = indexAxis === 'x' ? 'y' : 'x';
    const chart = window.acquireChart({
      type: 'bar',
      data: {
        labels: ['a', 'b'],
        datasets: [{data: [0, 10], minBarLength: 10}]
      },
      options: {
        indexAxis,
        scales: {
          [valueAxis]: {reverse: true, min: 0, max: 10, grid: {lineWidth: 0}}
        }
      }
    });
    const scale = chart.scales[valueAxis];
    const zero = scale.getPixelForValue(0);
    const direction = Math.sign(scale.getPixelForValue(10) - zero);
    const bar = chart.getDatasetMeta(0).data[0];

    expect(bar.base).toBeCloseTo(zero);
    expect(bar[valueAxis]).toBeCloseTo(zero + direction * 10);
  });

  it('should keep a lengthened bar inside the chart area on a vertical category value scale', function() {
    const chart = window.acquireChart({
      type: 'bar',
      data: {
        labels: ['a', 'b'],
        datasets: [{data: ['lo', 'hi'], minBarLength: 10}]
      },
      options: {
        scales: {
          y: {type: 'category', labels: ['lo', 'mid', 'hi'], grid: {lineWidth: 0}}
        }
      }
    });
    const zero = chart.scales.y.getPixelForValue(0);
    const bar = chart.getDatasetMeta(0).data[0];

    expect(bar.base).toBeCloseTo(zero);
    expect(bar.y).toBeCloseTo(zero + 10);
  });

  it('should respect the data visibility settings', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [1, 2, 3, 4]
        }],
        labels: ['A', 'B', 'C', 'D']
      },
      options: {
        plugins: {
          legend: false,
          title: false
        },
        scales: {
          x: {
            type: 'category',
            display: false
          },
          y: {
            type: 'linear',
            display: false,
          }
        }
      }
    });

    var data = chart.getDatasetMeta(0).data;
    expect(data[0].base).toBeCloseToPixel(512);
    expect(data[0].y).toBeCloseToPixel(384);

    chart.toggleDataVisibility(0);
    chart.update();

    data = chart.getDatasetMeta(0).data;
    expect(data[0].base).toBeCloseToPixel(512);
    expect(data[0].y).toBeCloseToPixel(512);
  });

  it('should hide bar dataset beneath the chart for correct animations', function() {
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [1, 2, 3, 4]
        }, {
          data: [1, 2, 3, 4]
        }],
        labels: ['A', 'B', 'C', 'D']
      },
      options: {
        plugins: {
          legend: false,
          title: false
        },
        scales: {
          x: {
            type: 'category',
            display: false,
            stacked: true,
          },
          y: {
            type: 'linear',
            display: false,
            stacked: true,
          }
        }
      }
    });

    var data = chart.getDatasetMeta(0).data;
    expect(data[0].base).toBeCloseToPixel(512);
    expect(data[0].y).toBeCloseToPixel(448);

    chart.setDatasetVisibility(0, false);
    chart.update();

    data = chart.getDatasetMeta(0).data;
    expect(data[0].base).toBeCloseToPixel(640);
    expect(data[0].y).toBeCloseToPixel(512);
  });

  describe('Float bar', function() {
    it('Should return correct values from getMinMax', function() {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['a'],
          datasets: [{
            data: [[10, -10]]
          }]
        }
      });

      expect(chart.scales.y.getMinMax()).toEqual({min: -10, max: 10});
    });
  });

  describe('clip', function() {
    it('Should not use ctx.clip when clip=false', function() {
      var ctx = window.createMockContext();
      ctx.resetTransform = function() {};

      var chart = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['a', 'b', 'c'],
          datasets: [{
            data: [1, 2, 3],
            clip: false
          }]
        }
      });
      var orig = chart.ctx;

      // Draw on mock context
      chart.ctx = ctx;
      chart.draw();

      chart.ctx = orig;

      expect(ctx.getCalls().filter(x => x.name === 'clip').length).toEqual(0);
    });
  });

  describe('skipNull', function() {
    it('should not crash with skipNull and uneven datasets', function() {
      function unevenChart() {
        window.acquireChart({
          type: 'bar',
          data: {
            labels: [1, 2],
            datasets: [
              {data: [1, 2]},
              {data: [1, 2, 3]},
            ]
          },
          options: {
            skipNull: true,
          }
        });
      }

      expect(unevenChart).not.toThrow();
    });

    it('should correctly count the number of stacks when skipNull and different order datasets', function() {

      const chart = window.acquireChart({
        type: 'bar',
        data: {
          datasets: [
            {
              id: '1',
              label: 'USA',
              data: [
                {
                  xScale: 'First',
                  Country: 'USA',
                  yScale: 524
                },
                {
                  xScale: 'Second',
                  Country: 'USA',
                  yScale: 325
                }
              ],

              yAxisID: 'yScale',
              xAxisID: 'xScale',

              parsing: {
                yAxisKey: 'yScale',
                xAxisKey: 'xScale'
              }
            },
            {
              id: '2',
              label: 'BRA',
              data: [
                {
                  xScale: 'Second',
                  Country: 'BRA',
                  yScale: 183
                },
                {
                  xScale: 'First',
                  Country: 'BRA',
                  yScale: 177
                }
              ],

              yAxisID: 'yScale',
              xAxisID: 'xScale',

              parsing: {
                yAxisKey: 'yScale',
                xAxisKey: 'xScale'
              }
            },
            {
              id: '3',
              label: 'DEU',
              data: [
                {
                  xScale: 'First',
                  Country: 'DEU',
                  yScale: 162
                }
              ],

              yAxisID: 'yScale',
              xAxisID: 'xScale',

              parsing: {
                yAxisKey: 'yScale',
                xAxisKey: 'xScale'
              }
            }
          ]
        },
        options: {
          skipNull: true
        }
      });

      var meta = chart.getDatasetMeta(0);
      expect(meta.controller._getStackCount(0)).toBe(3);
      expect(meta.controller._getStackCount(1)).toBe(2);

    });

    it('should look up the other datasets by position with skipNull and sorted data', function() {
      const chart = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['a', 'b', 'c', 'd'],
          datasets: [
            {data: [1, null, 3, 4]},
            {data: [1, 2, null, 4]},
            {data: [null, 2, 3, 4]}
          ]
        },
        options: {
          skipNull: true
        }
      });

      const spies = chart.data.datasets.map((_, i) => vi.spyOn(chart.getDatasetMeta(i)._parsed, 'find'));
      chart.update();

      spies.forEach(spy => expect(spy).not.toHaveBeenCalled());
      expect(chart.getDatasetMeta(0).controller._getStackCount(1)).toBe(2);
      expect(chart.getDatasetMeta(0).controller._getStackCount(2)).toBe(2);
      expect(chart.getDatasetMeta(0).controller._getStackCount(3)).toBe(3);
    });

    it('should take the first entry at an index value with skipNull', function() {
      const chart = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['a', 'b'],
          datasets: [
            {data: [{x: 'a', y: 1}, {x: 'b', y: 1}, {x: 'b', y: 1}]},
            {data: [{x: 'a', y: 1}, {x: 'b', y: null}, {x: 'b', y: 2}]}
          ]
        },
        options: {
          skipNull: true
        }
      });

      const controller = chart.getDatasetMeta(0).controller;
      expect(controller._getStackCount(0)).toBe(2);
      expect(controller._getStackCount(1)).toBe(1);
      expect(controller._getStackCount(2)).toBe(1);
    });

    it('should find the entry of a dataset that starts later with skipNull', function() {
      const chart = window.acquireChart({
        type: 'bar',
        data: {
          labels: ['a', 'b', 'c'],
          datasets: [
            {data: [1, 2, 3]},
            {data: [{x: 'b', y: null}, {x: 'c', y: 2}]}
          ]
        },
        options: {
          skipNull: true
        }
      });

      const spy = vi.spyOn(chart.getDatasetMeta(1)._parsed, 'find');
      const controller = chart.getDatasetMeta(0).controller;
      expect(controller._getStackCount(1)).toBe(1);
      expect(controller._getStackCount(2)).toBe(2);
      expect(spy).not.toHaveBeenCalled();
    });
  });

  it('should not override tooltip title and label callbacks', async() => {
    const chart = window.acquireChart({
      type: 'bar',
      data: {
        labels: ['Label 1', 'Label 2'],
        datasets: [{
          data: [21, 79],
          label: 'Dataset 1'
        }, {
          data: [33, 67],
          label: 'Dataset 2'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
      }
    });
    const {tooltip} = chart;
    const point = chart.getDatasetMeta(0).data[0];

    await triggerMouseEvent(chart, 'mousemove', point);

    expect(tooltip.title).toEqual(['Label 1']);
    expect(tooltip.body).toEqual([{
      before: [],
      lines: ['Dataset 1: 21'],
      after: []
    }]);

    chart.options.plugins.tooltip = {mode: 'dataset'};
    chart.update();
    await triggerMouseEvent(chart, 'mousemove', point);

    expect(tooltip.title).toEqual(['Dataset 1']);
    expect(tooltip.body).toEqual([{
      before: [],
      lines: ['Label 1: 21'],
      after: []
    }, {
      before: [],
      lines: ['Label 2: 79'],
      after: []
    }]);
  });

  it('should size non-grouped flex bars from the neighboring points', function() {
    const chart = window.acquireChart({
      type: 'bar',
      data: {datasets: [{data: [{x: 0, y: 1}, {x: 1, y: 1}, {x: 4, y: 1}], barThickness: 'flex', grouped: false}]},
      options: {scales: {x: {type: 'linear'}}}
    });
    const scale = chart.scales.x;
    const [a, b, c] = [0, 1, 4].map(value => scale.getPixelForValue(value));
    // each bar reaches halfway to its neighbors, an end bar as far outwards as inwards
    const spans = [b - a, (c - a) / 2, c - b];
    // the middle bar is centered on its range, which is off its value when unevenly spaced
    const centers = [a, b + (a - 2 * b + c) / 4 * 0.8, c];

    chart.getDatasetMeta(0).data.forEach((bar, i) => {
      expect(bar.width).toBeCloseTo(spans[i] * 0.8 * 0.9, 6);
      expect(bar.x).toBeCloseTo(centers[i], 6);
    });

    chart.data.datasets[0].maxBarThickness = 10;
    chart.update();

    chart.getDatasetMeta(0).data.forEach(bar => expect(bar.width).toBe(10));
  });

  describe('indexAxis set on the dataset with several value axes', function() {
    const createChart = ({datasetOptions, options}) => window.acquireChart({
      type: 'bar',
      data: {
        labels: ['a', 'b'],
        datasets: [
          {data: [1, 2], xAxisID: 'x', ...datasetOptions},
          {data: [3, 4], xAxisID: 'x2', ...datasetOptions}
        ]
      },
      options: {
        animation: false,
        ...options,
        scales: {
          x: {type: 'linear'},
          x2: {type: 'linear'}
        }
      }
    });
    const getBars = chart => [0, 1].map(i => chart.getDatasetMeta(i).data.map(({y, height}) => ({y, height})));

    it('should place the bars as with indexAxis in the chart options', function() {
      const expected = getBars(createChart({options: {indexAxis: 'y'}}));

      expect(getBars(createChart({datasetOptions: {indexAxis: 'y'}}))).toEqual(expected);
      expect(getBars(createChart({options: {datasets: {bar: {indexAxis: 'y'}}}}))).toEqual(expected);
    });
  });
});
