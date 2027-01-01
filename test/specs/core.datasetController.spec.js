describe('Chart.DatasetController', function() {
  describe('visible stack indices', function() {
    function create(type, data) {
      return acquireChart({
        type,
        data: {labels: ['a', 'b', 'c'], datasets: [{data: [1, 2, 3]}, {data}]},
        options: {
          animation: false,
          scales: {x: {type: 'category', stacked: true}, y: {stacked: true}}
        }
      });
    }

    ['bar', 'line', 'scatter'].forEach(function(type) {
      it('should resolve the indices once per stacked ' + type + ' update', function() {
        const chart = create(type, [10, 20, 30]);
        const meta = chart.getDatasetMeta(1);
        const lookup = vi.spyOn(chart, '_getSortedDatasetMetas');

        meta.controller._update('none');
        expect(lookup.mock.calls.filter(([visible]) => visible)).toHaveLength(1);
        expect(meta.data[0].y).toBeCloseToPixel(chart.scales.y.getPixelForValue(11));

        chart.setDatasetVisibility(0, false);
        chart.update('none');
        expect(meta.data[0].y).toBeCloseToPixel(chart.scales.y.getPixelForValue(10));

        chart.setDatasetVisibility(0, true);
        chart.data.datasets[0].order = 2;
        chart.update('none');
        expect(meta.data[0].y).toBeCloseToPixel(chart.scales.y.getPixelForValue(10));
      });

      it('should skip the lookup for empty and null-only ' + type + ' updates', function() {
        [[], [null, null]].forEach(function(data) {
          const chart = create(type, data);
          const meta = chart.getDatasetMeta(1);
          const lookup = vi.spyOn(chart, '_getSortedDatasetMetas');
          meta.controller._update('none');
          meta.controller.updateElements(meta.data, 0, data.length, 'none');
          expect(lookup).not.toHaveBeenCalledWith(true);
        });
      });
    });

    it('should preserve an override with an optional fourth argument', function() {
      class CustomLine extends Chart.LineController {
        applyStack(scale, parsed, mode, transform = value => value) {
          return transform(super.applyStack(scale, parsed, mode));
        }
      }
      CustomLine.id = 'customStackedLine';
      CustomLine.defaults = Chart.LineController.defaults;
      Chart.register(CustomLine);
      try {
        const chart = create(CustomLine.id, [10, 20, 30]);
        expect(chart.getDatasetMeta(1).data[0].y).toBeCloseToPixel(chart.scales.y.getPixelForValue(11));
      } finally {
        Chart.unregister(CustomLine);
      }
    });

    it('should discard the indices if an update throws', function() {
      const chart = create('line', [10, 20, 30]);
      const meta = chart.getDatasetMeta(1);
      const controller = meta.controller;
      const parsed = controller.getParsed(0);
      vi.spyOn(controller, 'update').mockImplementationOnce(() => {
        controller.applyStack(meta.vScale, parsed, true);
        throw new Error('interrupted');
      });

      expect(() => controller._update('none')).toThrow('interrupted');
      const lookup = vi.spyOn(chart, '_getSortedDatasetMetas');
      expect(controller.applyStack(meta.vScale, parsed, true)).toBe(11);
      expect(lookup).toHaveBeenCalledWith(true);
    });
  });

  it('should listen for dataset data insertions or removals', function() {
    var data = [0, 1, 2, 3, 4, 5];
    var chart = acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: data
        }]
      }
    });

    var controller = chart.getDatasetMeta(0).controller;
    var methods = [
      '_onDataPush',
      '_onDataPop',
      '_onDataShift',
      '_onDataSplice',
      '_onDataUnshift'
    ];

    methods.forEach(function(method) {
      vi.spyOn(controller, method).mockImplementation(() => {});
    });

    data.push(6, 7, 8);
    data.push(9);
    data.pop();
    data.shift();
    data.shift();
    data.shift();
    data.splice(1, 4, 10, 11);
    data.unshift(12, 13, 14, 15);
    data.unshift(16, 17);

    [2, 1, 3, 1, 2].forEach(function(expected, index) {
      expect(controller[methods[index]].mock.calls.length).toBe(expected);
    });
  });

  it('should handle splice with a single argument', function() {
    var data = [0, 1, 2, 3, 4, 5];
    var chart = acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: data
        }]
      }
    });

    // splice(0) with no deleteCount should remove all elements from index 0
    // and not throw a RangeError due to negative newCount
    expect(function() {
      data.splice(0);
      chart.update();
    }).not.toThrow();

    expect(data.length).toBe(0);
  });

  it('should not try to delete non existent stacks', function() {
    function createAndUpdateChart() {
      var chart = acquireChart({
        data: {
          labels: ['q'],
          datasets: [
            {
              id: 'dismissed',
              label: 'Test before',
              yAxisID: 'count',
              data: [816],
              type: 'bar',
              stack: 'stack'
            }
          ]
        },
        options: {
          scales: {
            count: {
              axis: 'y',
              type: 'linear'
            }
          }
        }
      });

      chart.data = {
        datasets: [
          {
            id: 'tests',
            yAxisID: 'count',
            label: 'Test after',
            data: [38300],
            type: 'bar'
          }
        ],
        labels: ['q']
      };

      chart.update();
    }

    expect(createAndUpdateChart).not.toThrow();
  });

  describe('inextensible data', function() {
    it('should handle a frozen data object', function() {
      function createChart() {
        var data = Object.freeze([0, 1, 2, 3, 4, 5]);
        expect(Object.isExtensible(data)).toBeFalsy();

        var chart = acquireChart({
          type: 'line',
          data: {
            datasets: [{
              data: data
            }]
          }
        });

        var dataset = chart.data.datasets[0];
        dataset.data = Object.freeze([5, 4, 3, 2, 1, 0]);
        expect(Object.isExtensible(dataset.data)).toBeFalsy();
        chart.update();

        // Tests that the unlisten path also works for frozen objects
        chart.destroy();
      }

      expect(createChart).not.toThrow();
    });

    it('should handle a sealed data object', function() {
      function createChart() {
        var data = Object.seal([0, 1, 2, 3, 4, 5]);
        expect(Object.isExtensible(data)).toBeFalsy();

        var chart = acquireChart({
          type: 'line',
          data: {
            datasets: [{
              data: data
            }]
          }
        });

        var dataset = chart.data.datasets[0];
        dataset.data = Object.seal([5, 4, 3, 2, 1, 0]);
        expect(Object.isExtensible(dataset.data)).toBeFalsy();
        chart.update();

        // Tests that the unlisten path also works for frozen objects
        chart.destroy();
      }

      expect(createChart).not.toThrow();
    });

    it('should handle an unextendable data object', function() {
      function createChart() {
        var data = Object.preventExtensions([0, 1, 2, 3, 4, 5]);
        expect(Object.isExtensible(data)).toBeFalsy();

        var chart = acquireChart({
          type: 'line',
          data: {
            datasets: [{
              data: data
            }]
          }
        });

        var dataset = chart.data.datasets[0];
        dataset.data = Object.preventExtensions([5, 4, 3, 2, 1, 0]);
        expect(Object.isExtensible(dataset.data)).toBeFalsy();
        chart.update();

        // Tests that the unlisten path also works for frozen objects
        chart.destroy();
      }

      expect(createChart).not.toThrow();
    });
  });

  it('should parse data using correct scales', function() {
    const data1 = [0, 1, 2, 3, 4, 5];
    const data2 = ['a', 'b', 'c', 'd', 'a'];
    const chart = acquireChart({
      type: 'line',
      data: {
        datasets: [
          {data: data1},
          {data: data2, xAxisID: 'x2', yAxisID: 'y2'}
        ]
      },
      options: {
        scales: {
          x: {
            type: 'category',
            labels: ['one', 'two', 'three', 'four', 'five', 'six']
          },
          x2: {
            type: 'logarithmic',
            labels: ['1', '10', '100', '1000', '2000']
          },
          y: {
            type: 'linear'
          },
          y2: {
            type: 'category',
            labels: ['a', 'b', 'c', 'd', 'e']
          }
        }
      }
    });

    const meta1 = chart.getDatasetMeta(0);
    const parsedXValues1 = meta1._parsed.map(p => p.x);
    const parsedYValues1 = meta1._parsed.map(p => p.y);

    expect(meta1.data.length).toBe(6);
    expect(parsedXValues1).toEqual([0, 1, 2, 3, 4, 5]); // label indices
    expect(parsedYValues1).toEqual(data1);

    const meta2 = chart.getDatasetMeta(1);
    const parsedXValues2 = meta2._parsed.map(p => p.x);
    const parsedYValues2 = meta2._parsed.map(p => p.y);

    expect(meta2.data.length).toBe(5);
    expect(parsedXValues2).toEqual([1, 10, 100, 1000, 2000]); // logarithmic scale labels
    expect(parsedYValues2).toEqual([0, 1, 2, 3, 0]); // label indices
  });

  describe.each([
    ['doughnut', [2, 3, 1]],
    ['pie', [2, 3, 1]],
    ['polarArea', [{r: 2}, {r: 3}, {r: 1}]],
    ['radar', [{r: 2}, {r: 3}, {r: 1}]]
  ])('object data in %s charts', function(type, expected) {
    it.each([
      [{b: 2, c: 3, a: 1}, {}],
      [{b: {count: 2}, c: {count: 3}, a: {count: 1}}, {key: 'count'}]
    ])('should parse %j in key order and preserve raw values', function(data, parsing) {
      const chart = acquireChart({
        type,
        data: {
          labels: ['a', 'b', 'c'],
          datasets: [{data}]
        },
        options: {parsing}
      });

      const meta = chart.getDatasetMeta(0);
      expect(meta._parsed).toEqual(expected);
      expect(meta.controller.getContext(0).raw).toEqual(data.b);
    });
  });

  it('should parse using provided keys', function() {
    const chart = acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: [
            {x: 1, data: {key: 'one', value: 20}},
            {data: {key: 'two', value: 30}}
          ]
        }]
      },
      options: {
        parsing: {
          xAxisKey: 'data.key',
          yAxisKey: 'data.value'
        },
        scales: {
          x: {
            type: 'category',
            labels: ['one', 'two']
          },
          y: {
            type: 'linear'
          },
        }
      }
    });

    const meta = chart.getDatasetMeta(0);
    const parsedXValues = meta._parsed.map(p => p.x);
    const parsedYValues = meta._parsed.map(p => p.y);

    expect(meta.data.length).toBe(2);
    expect(parsedXValues).toEqual([0, 1]); // label indices
    expect(parsedYValues).toEqual([20, 30]);
  });

  describe('labels array synchronization', function() {
    const data1 = [
      {x: 'One', name: 'One', y: 1, value: 1},
      {x: 'Two', name: 'Two', y: 2, value: 2}
    ];
    const data2 = [
      {x: 'Three', name: 'Three', y: 3, value: 3},
      {x: 'Four', name: 'Four', y: 4, value: 4},
      {x: 'Five', name: 'Five', y: 5, value: 5}
    ];
    describe.each([
      true,
      false,
      {
        xAxisKey: 'name',
        yAxisKey: 'value'
      }
    ])('when parsing is %j', function(parsing) {
      it('should remove old labels when data is updated', function() {
        const chart = acquireChart({
          type: 'line',
          data: {
            datasets: [{
              data: data1
            }]
          },
          options: {
            parsing
          }
        });

        chart.data.datasets[0].data = data2;
        chart.update();

        const meta = chart.getDatasetMeta(0);
        const labels = meta.iScale.getLabels();
        expect(labels).toEqual(data2.map(n => n.x));
      });

      it('should not remove any user added labels', function() {
        const chart = acquireChart({
          type: 'line',
          data: {
            datasets: [{
              data: data1
            }]
          },
          options: {
            parsing
          }
        });

        chart.data.labels.push('user-added');
        chart.data.datasets[0].data = [];
        chart.update();

        const meta = chart.getDatasetMeta(0);
        const labels = meta.iScale.getLabels();
        expect(labels).toEqual(['user-added']);
      });

      it('should not remove any user defined labels', function() {
        const chart = acquireChart({
          type: 'line',
          data: {
            datasets: [{
              data: data1
            }],
            labels: ['user1', 'user2']
          },
          options: {
            parsing
          }
        });

        const meta = chart.getDatasetMeta(0);

        expect(meta.iScale.getLabels()).toEqual(['user1', 'user2'].concat(data1.map(n => n.x)));

        chart.data.datasets[0].data = data2;
        chart.update();

        expect(meta.iScale.getLabels()).toEqual(['user1', 'user2'].concat(data2.map(n => n.x)));
      });

      it('should keep up with multiple datasets', function() {
        const chart = acquireChart({
          type: 'line',
          data: {
            datasets: [{
              data: data1
            }, {
              data: data2
            }],
            labels: ['One', 'Three']
          },
          options: {
            parsing
          }
        });

        const scale = chart.scales.x;

        expect(scale.getLabels()).toEqual(['One', 'Three', 'Two', 'Four', 'Five']);

        chart.data.datasets[0].data = data2;
        chart.data.datasets[1].data = data1;
        chart.update();

        expect(scale.getLabels()).toEqual(['One', 'Three', 'Four', 'Five', 'Two']);
      });

    });
  });


  it('should synchronize metadata when data are inserted or removed and parsing is on', function() {
    const data = [0, 1, 2, 3, 4, 5];
    const chart = acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: data
        }]
      }
    });

    const meta = chart.getDatasetMeta(0);
    const parsedYValues = () => meta._parsed.map(p => p.y);
    let first, second, last;

    first = meta.data[0];
    last = meta.data[5];
    data.push(6, 7, 8);
    data.push(9);
    chart.update();
    expect(meta.data.length).toBe(10);
    expect(meta.data[0]).toBe(first);
    expect(meta.data[5]).toBe(last);
    expect(parsedYValues()).toEqual(data);

    last = meta.data[9];
    data.pop();
    chart.update();
    expect(meta.data.length).toBe(9);
    expect(meta.data[0]).toBe(first);
    expect(meta.data.indexOf(last)).toBe(-1);
    expect(parsedYValues()).toEqual(data);

    last = meta.data[8];
    data.shift();
    data.shift();
    data.shift();
    chart.update();
    expect(meta.data.length).toBe(6);
    expect(meta.data.indexOf(first)).toBe(-1);
    expect(meta.data[5]).toBe(last);
    expect(parsedYValues()).toEqual(data);

    first = meta.data[0];
    second = meta.data[1];
    last = meta.data[5];
    data.splice(1, 4, 10, 11);
    chart.update();
    expect(meta.data.length).toBe(4);
    expect(meta.data[0]).toBe(first);
    expect(meta.data[3]).toBe(last);
    expect(meta.data.indexOf(second)).toBe(-1);
    expect(parsedYValues()).toEqual(data);

    data.unshift(12, 13, 14, 15);
    data.unshift(16, 17);
    chart.update();
    expect(meta.data.length).toBe(10);
    expect(meta.data[6]).toBe(first);
    expect(meta.data[9]).toBe(last);
    expect(parsedYValues()).toEqual(data);
  });

  it('should synchronize metadata when data are inserted or removed and parsing is off', function() {
    var data = [{x: 0, y: 0}, {x: 1, y: 1}, {x: 2, y: 2}, {x: 3, y: 3}, {x: 4, y: 4}, {x: 5, y: 5}];
    var chart = acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: data
        }]
      },
      options: {
        parsing: false,
        scales: {
          x: {type: 'linear'},
          y: {type: 'linear'}
        }
      }
    });

    var meta = chart.getDatasetMeta(0);
    var controller = meta.controller;
    var first, last;

    first = controller.getParsed(0);
    last = controller.getParsed(5);
    data.push({x: 6, y: 6}, {x: 7, y: 7}, {x: 8, y: 8});
    data.push({x: 9, y: 9});
    chart.update();
    expect(meta.data.length).toBe(10);
    expect(controller.getParsed(0)).toBe(first);
    expect(controller.getParsed(5)).toBe(last);

    last = controller.getParsed(9);
    data.pop();
    chart.update();
    expect(meta.data.length).toBe(9);
    expect(controller.getParsed(0)).toBe(first);
    expect(controller.getParsed(9)).toBe(undefined);
    expect(controller.getParsed(8)).toEqual({x: 8, y: 8});

    last = controller.getParsed(8);
    data.shift();
    data.shift();
    data.shift();
    chart.update();
    expect(meta.data.length).toBe(6);
    expect(controller.getParsed(5)).toBe(last);

    first = controller.getParsed(0);
    last = controller.getParsed(5);
    data.splice(1, 4, {x: 10, y: 10}, {x: 11, y: 11});
    chart.update();
    expect(meta.data.length).toBe(4);
    expect(controller.getParsed(0)).toBe(first);
    expect(controller.getParsed(3)).toBe(last);
    expect(controller.getParsed(1)).toEqual({x: 10, y: 10});

    data.unshift({x: 12, y: 12}, {x: 13, y: 13}, {x: 14, y: 14}, {x: 15, y: 15});
    data.unshift({x: 16, y: 16}, {x: 17, y: 17});
    chart.update();
    expect(meta.data.length).toBe(10);
    expect(controller.getParsed(6)).toBe(first);
    expect(controller.getParsed(9)).toBe(last);
  });

  it('should synchronize insert before removal when parsing is off', function() {
    // https://github.com/chartjs/Chart.js/issues/9511
    const data = [{x: 0, y: 1}, {x: 2, y: 7}, {x: 3, y: 5}];
    var chart = acquireChart({
      type: 'scatter',
      data: {
        datasets: [{
          data: data,
        }],
      },
      options: {
        parsing: false,
        scales: {
          x: {
            type: 'linear',
            min: 0,
            max: 10,
          },
          y: {
            type: 'linear',
            min: 0,
            max: 10,
          },
        },
      },
    });

    var meta = chart.getDatasetMeta(0);
    var controller = meta.controller;

    data.push({
      x: 10,
      y: 6
    });
    data.splice(0, 1);
    chart.update();

    expect(meta.data.length).toBe(3);
    expect(controller.getParsed(0)).toBe(data[0]);
    expect(controller.getParsed(2)).toBe(data[2]);
  });

  describe('when data is changed in place before an update', function() {
    describe.each([true, false])('and parsing is %s', function(parsing) {
      function createChart() {
        return acquireChart({
          type: 'line',
          data: {
            labels: ['a', 'b', 'c'],
            datasets: [{data: [{x: 0, y: 1}, {x: 1, y: 2}]}]
          },
          options: {parsing}
        });
      }

      it('should keep the old elements on a push and a pop', function() {
        const chart = createChart();
        const meta = chart.getDatasetMeta(0);
        const [first, last] = meta.data;
        const data = chart.data.datasets[0].data;

        data.push({x: 2, y: 3});
        data.pop();
        chart.update();

        expect(meta.data.length).toBe(2);
        expect(meta.data[0]).toBe(first);
        expect(meta.data[1]).toBe(last);
      });

      it('should remove the old last element on a pop and a push', function() {
        const chart = createChart();
        const meta = chart.getDatasetMeta(0);
        const [first, last] = meta.data;
        const data = chart.data.datasets[0].data;

        data.pop();
        data.push({x: 1, y: 3});
        chart.update();

        expect(meta.data.length).toBe(2);
        expect(meta.data[0]).toBe(first);
        expect(meta.data.indexOf(last)).toBe(-1);
      });
    });

    it('should start an animated pushed point from its reset state', function() {
      const data = [1, 2];
      const chart = acquireChart({
        type: 'line',
        data: {
          labels: ['a', 'b', 'c'],
          datasets: [{data}]
        },
        options: {
          animation: {duration: 1000}
        }
      });
      const meta = chart.getDatasetMeta(0);
      const startX = chart.scales.x.getPixelForValue(2);
      const startY = chart.scales.y.getBasePixel();

      data.push(3);
      chart.update();

      expect(meta.data.length).toBe(3);
      expect(meta.data[2].x).toBeCloseToPixel(startX);
      expect(meta.data[2].y).toBeCloseToPixel(startY);
      chart.stop();
    });

    it('should start animated points from their reset state at their final index', function() {
      const data = [1, 2];
      const chart = acquireChart({
        type: 'line',
        data: {
          labels: ['a', 'b', 'c', 'd'],
          datasets: [{data}]
        },
        options: {
          animation: {duration: 1000}
        }
      });
      const meta = chart.getDatasetMeta(0);
      const startX = [0, 1, 2, 3].map(i => chart.scales.x.getPixelForValue(i));
      const startY = chart.scales.y.getBasePixel();

      data.push(3);
      data.unshift(0);
      chart.update();

      expect(meta.data.length).toBe(4);
      expect(meta.data[0].x).toBeCloseToPixel(startX[0]);
      expect(meta.data[0].y).toBeCloseToPixel(startY);
      expect(meta.data[3].x).toBeCloseToPixel(startX[3]);
      expect(meta.data[3].y).toBeCloseToPixel(startY);
      chart.stop();
    });

    describe('with several new points under animation', function() {
      let chart, data, meta, startX, startY;

      beforeEach(function() {
        data = [1, 2];
        chart = acquireChart({
          type: 'line',
          data: {
            labels: ['a', 'b', 'c', 'd', 'e', 'f'],
            datasets: [{data}]
          },
          options: {
            animation: {duration: 1000}
          }
        });
        meta = chart.getDatasetMeta(0);
        startX = [0, 1, 2, 3, 4, 5].map(i => chart.scales.x.getPixelForValue(i));
        startY = chart.scales.y.getBasePixel();
      });

      afterEach(function() {
        chart.stop();
      });

      function expectReset(indices) {
        for (const i of indices) {
          expect(meta.data[i].x, 'x of ' + i).toBeCloseToPixel(startX[i]);
          expect(meta.data[i].y, 'y of ' + i).toBeCloseToPixel(startY);
        }
      }

      it('should reset every point of a push', function() {
        data.push(3, 4);
        chart.update();

        expect(meta.data.length).toBe(4);
        expectReset([2, 3]);
      });

      it('should reset every point of a splice', function() {
        data.splice(1, 0, 5, 6);
        chart.update();

        expect(meta.data.length).toBe(4);
        expectReset([1, 2]);
      });

      it('should reset every point of two runs, but not the old points between them', function() {
        const old = meta.data.map(point => ({point, x: point.x, y: point.y}));

        data.unshift(-1, 0);
        data.push(3, 4);
        chart.update();

        expect(meta.data.length).toBe(6);
        expectReset([0, 1, 4, 5]);
        old.forEach(function({point, x, y}, i) {
          expect(meta.data[i + 2]).toBe(point);
          expect(point.x, 'x of old ' + i).toBeCloseToPixel(x);
          expect(point.y, 'y of old ' + i).toBeCloseToPixel(y);
        });
      });
    });

    describe.each(['bar', 'line'])('in a stacked %s chart', function(type) {
      function createChart() {
        return acquireChart({
          type,
          data: {
            labels: ['a', 'b', 'c'],
            datasets: [{data: [1, 2]}, {data: [10, 20, 30]}]
          },
          options: {
            scales: {
              x: {stacked: true},
              y: {stacked: true}
            }
          }
        });
      }

      function stackValues(chart) {
        const stacks = chart._stacks['x.y.' + type];
        return Object.keys(stacks).map(key => [stacks[key][0], stacks[key][1]]);
      }

      it('should look up visible datasets once per stacked parse', function() {
        const chart = createChart();
        const controller = chart.getDatasetMeta(0).controller;
        const lookup = vi.spyOn(chart.scales.y, 'getMatchingVisibleMetas');

        chart.data.datasets[0].data[1] = -2;
        controller.parse(0, 2);

        expect(lookup).toHaveBeenCalledTimes(1);
        const stacks = chart._stacks['x.y.' + type];
        expect(stacks[0]).toMatchObject({_top: 1, _bottom: null});
        expect(stacks[1]).toMatchObject({_top: 1, _bottom: 0});

        chart.setDatasetVisibility(1, false);
        chart.update();
        expect(stacks[0]).toMatchObject({_top: 0, _bottom: null});
        expect(stacks[1]).toMatchObject({_top: null, _bottom: 0});
      });

      it('should stack a pushed value', function() {
        const chart = createChart();
        chart.data.datasets[0].data.push(3);
        chart.update();
        expect(stackValues(chart)).toEqual([[1, 10], [2, 20], [3, 30]]);
      });

      it('should stack an unshifted value', function() {
        const chart = createChart();
        chart.data.datasets[0].data.unshift(0);
        chart.update();
        expect(stackValues(chart)).toEqual([[0, 10], [1, 20], [2, 30]]);
      });

      it('should stack a spliced value', function() {
        const chart = createChart();
        chart.data.datasets[0].data.splice(1, 0, 5);
        chart.update();
        expect(stackValues(chart)).toEqual([[1, 10], [5, 20], [2, 30]]);
      });

      it('should handle a push and a pop', function() {
        const chart = createChart();
        const data = chart.data.datasets[0].data;
        data.push(3);
        data.pop();
        chart.update();
        expect(chart.getDatasetMeta(0).data.length).toBe(2);
        expect(stackValues(chart)).toEqual([[1, 10], [2, 20], [undefined, 30]]);
      });

      it('should handle a push and a splice that removes the pushed value', function() {
        const chart = createChart();
        const data = chart.data.datasets[0].data;
        data.push(3);
        data.splice(2, 1);
        chart.update();
        expect(chart.getDatasetMeta(0).data.length).toBe(2);
        expect(stackValues(chart)).toEqual([[1, 10], [2, 20], [undefined, 30]]);
      });

      it('should handle an unshift and a shift', function() {
        const chart = createChart();
        const data = chart.data.datasets[0].data;
        data.unshift(0);
        data.shift();
        chart.update();
        expect(chart.getDatasetMeta(0).data.length).toBe(2);
        expect(stackValues(chart)).toEqual([[1, 10], [2, 20], [undefined, 30]]);
      });

      it('should handle a splice that removes an inserted value', function() {
        const chart = createChart();
        const data = chart.data.datasets[0].data;
        data.splice(1, 0, 5);
        data.splice(1, 1);
        chart.update();
        expect(chart.getDatasetMeta(0).data.length).toBe(2);
        expect(stackValues(chart)).toEqual([[1, 10], [2, 20], [undefined, 30]]);
      });
    });
  });

  it('should re-synchronize metadata when the data object reference changes', function() {
    var data0 = [0, 1, 2, 3, 4, 5];
    var data1 = [6, 7, 8];
    var data2 = [1, 2, 3, 4, 5, 6, 7, 8];

    var chart = acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: data0
        }]
      }
    });

    var meta = chart.getDatasetMeta(0);

    expect(meta.data.length).toBe(6);
    expect(meta._parsed.map(p => p.y)).toEqual(data0);
    const point0 = meta.data[0];

    chart.data.datasets[0].data = data1;
    chart.update();

    expect(meta.data.length).toBe(3);
    expect(meta._parsed.map(p => p.y)).toEqual(data1);
    expect(meta.data[0]).toEqual(point0);

    data1.push(9);
    chart.update();
    expect(meta.data.length).toBe(4);

    chart.data.datasets[0].data = data0;
    chart.update();

    expect(meta.data.length).toBe(6);
    expect(meta._parsed.map(p => p.y)).toEqual(data0);

    chart.data.datasets[0].data = data2;
    chart.update();

    expect(meta.data.length).toBe(8);
    expect(meta._parsed.map(p => p.y)).toEqual(data2);
  });

  it('should re-synchronize metadata when the data object reference changes, with animation', function() {
    var data0 = [0, 1, 2, 3, 4, 5];
    var data1 = [6, 7, 8];
    var data2 = [1, 2, 3, 4, 5, 6, 7, 8];

    var chart = acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: data0
        }]
      },
      options: {
        animation: true
      }
    });

    var meta = chart.getDatasetMeta(0);

    expect(meta.data.length).toBe(6);
    expect(meta._parsed.map(p => p.y)).toEqual(data0);
    const point0 = meta.data[0];

    chart.data.datasets[0].data = data1;
    chart.update();

    expect(meta.data.length).toBe(3);
    expect(meta._parsed.map(p => p.y)).toEqual(data1);
    expect(meta.data[0]).toEqual(point0);

    data1.push(9);
    chart.update();
    expect(meta.data.length).toBe(4);

    chart.data.datasets[0].data = data0;
    chart.update();

    expect(meta.data.length).toBe(6);
    expect(meta._parsed.map(p => p.y)).toEqual(data0);

    chart.data.datasets[0].data = data2;
    chart.update();

    expect(meta.data.length).toBe(8);
    expect(meta._parsed.map(p => p.y)).toEqual(data2);
  });

  it('should re-synchronize metadata when data are unusually altered', function() {
    var data = [0, 1, 2, 3, 4, 5];
    var chart = acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: data
        }]
      }
    });

    var meta = chart.getDatasetMeta(0);

    expect(meta.data.length).toBe(6);

    data.length = 2;
    chart.update();

    expect(meta.data.length).toBe(2);

    data.length = 42;
    chart.update();

    expect(meta.data.length).toBe(42);
  });

  // https://github.com/chartjs/Chart.js/issues/7243
  it('should re-synchronize metadata when data is moved and values are equal', function() {
    var data = [10, 10, 10, 10, 10, 10];
    var chart = acquireChart({
      type: 'line',
      data: {
        labels: ['a', 'b', 'c', 'd', 'e', 'f'],
        datasets: [{
          data,
          fill: true
        }]
      }
    });

    var meta = chart.getDatasetMeta(0);

    expect(meta.data.length).toBe(6);
    const firstX = meta.data[0].x;

    data.push(data.shift());
    chart.update();

    expect(meta.data.length).toBe(6);
    expect(meta.data[0].x).toEqual(firstX);
  });

  // https://github.com/chartjs/Chart.js/issues/7445
  it('should re-synchronize metadata when data is objects and directly altered', function() {
    var data = [{x: 'a', y: 1}, {x: 'b', y: 2}, {x: 'c', y: 3}];
    var chart = acquireChart({
      type: 'line',
      data: {
        labels: ['a', 'b', 'c'],
        datasets: [{
          data,
          fill: true
        }]
      }
    });

    var meta = chart.getDatasetMeta(0);

    expect(meta.data.length).toBe(3);
    const y3 = meta.data[2].y;

    data[0].y = 3;
    chart.update();
    expect(meta.data[0].y).toEqual(y3);
  });

  it('should re-synchronize metadata when scaleID changes', function() {
    var chart = acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: [],
          xAxisID: 'firstXScaleID',
          yAxisID: 'firstYScaleID',
        }]
      },
      options: {
        scales: {
          firstXScaleID: {
            type: 'category',
            position: 'bottom'
          },
          secondXScaleID: {
            type: 'category',
            position: 'bottom'
          },
          firstYScaleID: {
            type: 'linear',
            position: 'left'
          },
          secondYScaleID: {
            type: 'linear',
            position: 'left'
          },
        }
      }
    });

    var meta = chart.getDatasetMeta(0);

    expect(meta.xAxisID).toBe('firstXScaleID');
    expect(meta.yAxisID).toBe('firstYScaleID');

    chart.data.datasets[0].xAxisID = 'secondXScaleID';
    chart.data.datasets[0].yAxisID = 'secondYScaleID';
    chart.update();

    expect(meta.xAxisID).toBe('secondXScaleID');
    expect(meta.yAxisID).toBe('secondYScaleID');
  });

  it('should re-synchronize stacks when stack is changed', function() {
    var chart = acquireChart({
      type: 'bar',
      data: {
        labels: ['a', 'b'],
        datasets: [{
          data: [1, 10],
          stack: '1'
        }, {
          data: [2, 20],
          stack: '2'
        }, {
          data: [3, 30],
          stack: '1'
        }]
      }
    });

    expect(chart._stacks).toEqual({
      'x.y.1': {
        0: {0: 1, 2: 3, _top: 2, _bottom: null, _visualValues: {0: 1, 2: 3}},
        1: {0: 10, 2: 30, _top: 2, _bottom: null, _visualValues: {0: 10, 2: 30}}
      },
      'x.y.2': {
        0: {1: 2, _top: 1, _bottom: null, _visualValues: {1: 2}},
        1: {1: 20, _top: 1, _bottom: null, _visualValues: {1: 20}}
      }
    });

    chart.data.datasets[2].stack = '2';
    chart.update();

    expect(chart._stacks).toEqual({
      'x.y.1': {
        0: {0: 1, _top: 2, _bottom: null, _visualValues: {0: 1}},
        1: {0: 10, _top: 2, _bottom: null, _visualValues: {0: 10}}
      },
      'x.y.2': {
        0: {1: 2, 2: 3, _top: 2, _bottom: null, _visualValues: {1: 2, 2: 3}},
        1: {1: 20, 2: 30, _top: 2, _bottom: null, _visualValues: {1: 20, 2: 30}}
      }
    });
  });

  it('should re-synchronize stacks when data is removed', function() {
    var chart = acquireChart({
      type: 'bar',
      data: {
        labels: ['a', 'b'],
        datasets: [{
          data: [1, 10],
          stack: '1'
        }, {
          data: [2, 20],
          stack: '2'
        }, {
          data: [3, 30],
          stack: '1'
        }]
      }
    });

    expect(chart._stacks).toEqual({
      'x.y.1': {
        0: {0: 1, 2: 3, _top: 2, _bottom: null, _visualValues: {0: 1, 2: 3}},
        1: {0: 10, 2: 30, _top: 2, _bottom: null, _visualValues: {0: 10, 2: 30}}
      },
      'x.y.2': {
        0: {1: 2, _top: 1, _bottom: null, _visualValues: {1: 2}},
        1: {1: 20, _top: 1, _bottom: null, _visualValues: {1: 20}}
      }
    });

    chart.data.datasets[2].data = [4];
    chart.update();

    expect(chart._stacks).toEqual({
      'x.y.1': {
        0: {0: 1, 2: 4, _top: 2, _bottom: null, _visualValues: {0: 1, 2: 4}},
        1: {0: 10, _top: 2, _bottom: null, _visualValues: {0: 10}}
      },
      'x.y.2': {
        0: {1: 2, _top: 1, _bottom: null, _visualValues: {1: 2}},
        1: {1: 20, _top: 1, _bottom: null, _visualValues: {1: 20}}
      }
    });
  });

  it('should cleanup attached properties when the reference changes or when the chart is destroyed', function() {
    var data0 = [0, 1, 2, 3, 4, 5];
    var data1 = [6, 7, 8];
    var chart = acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: data0
        }]
      }
    });

    var hooks = ['push', 'pop', 'shift', 'splice', 'unshift'];

    expect(data0._chartjs).toBeDefined();
    hooks.forEach(function(hook) {
      expect(data0[hook]).not.toBe(Array.prototype[hook]);
    });

    expect(data1._chartjs).not.toBeDefined();
    hooks.forEach(function(hook) {
      expect(data1[hook]).toBe(Array.prototype[hook]);
    });

    chart.data.datasets[0].data = data1;
    chart.update();

    expect(data0._chartjs).not.toBeDefined();
    hooks.forEach(function(hook) {
      expect(data0[hook]).toBe(Array.prototype[hook]);
    });

    expect(data1._chartjs).toBeDefined();
    hooks.forEach(function(hook) {
      expect(data1[hook]).not.toBe(Array.prototype[hook]);
    });

    chart.destroy();

    expect(data1._chartjs).not.toBeDefined();
    hooks.forEach(function(hook) {
      expect(data1[hook]).toBe(Array.prototype[hook]);
    });
  });

  it('should resolve data element options to the default color', function() {
    var data0 = [0, 1, 2, 3, 4, 5];
    var oldColor = Chart.defaults.borderColor;
    Chart.defaults.borderColor = 'red';
    var chart = acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: data0
        }]
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta.dataset.options.borderColor).toBe('red');
    expect(meta.data[0].options.borderColor).toBe('red');

    // Reset old shared state
    Chart.defaults.borderColor = oldColor;
  });

  it('should read parsing from options when default is false', function() {
    const originalDefault = Chart.defaults.parsing;
    Chart.defaults.parsing = false;

    var chart = acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: [{t: 1, y: 0}]
        }]
      },
      options: {
        parsing: {
          xAxisKey: 't'
        }
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta.data[0].x).not.toBeNaN();

    // Reset old shared state
    Chart.defaults.parsing = originalDefault;
  });

  it('should not fail to produce stacks when parsing is off', function() {
    var chart = acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: [{x: 1, y: 10}]
        }, {
          data: [{x: 1, y: 20}]
        }]
      },
      options: {
        parsing: false,
        scales: {
          x: {stacked: true},
          y: {stacked: true}
        }
      }
    });

    var meta = chart.getDatasetMeta(0);
    expect(meta._parsed[0]._stacks).toEqual(expect.objectContaining({y: {0: 10, 1: 20, _top: 1, _bottom: null, _visualValues: {0: 10, 1: 20}}}));
  });

  it('should not draw a point hidden by hide(datasetIndex, dataIndex)', function() {
    const chart = window.acquireChart({
      type: 'line',
      data: {
        labels: ['a', 'b', 'c'],
        datasets: [{data: [1, 2, 3]}]
      }
    });
    const draw = vi.spyOn(chart.getDatasetMeta(0).data[1], 'draw');

    chart.hide(0, 1);
    draw.mockClear();
    chart.draw();

    expect(draw).not.toHaveBeenCalled();
  });

  describe('resolveDataElementOptions', function() {
    it('should cache options when possible', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [1, 2, 3],
          }]
        },
      });

      const controller = chart.getDatasetMeta(0).controller;

      expect(controller.enableOptionSharing).toBe(true);

      const opts0 = controller.resolveDataElementOptions(0);
      const opts1 = controller.resolveDataElementOptions(1);

      expect(opts0 === opts1).toBe(true);
      expect(opts0.$shared).toBe(true);
      expect(Object.isFrozen(opts0)).toBe(true);
    });

    it('should not cache options when option sharing is disabled', function() {
      const chart = acquireChart({
        type: 'radar',
        data: {
          datasets: [{
            data: [1, 2, 3],
          }]
        },
      });

      const controller = chart.getDatasetMeta(0).controller;

      expect(controller.enableOptionSharing).toBe(false);

      const opts0 = controller.resolveDataElementOptions(0);
      const opts1 = controller.resolveDataElementOptions(1);

      expect(opts0 === opts1).toBe(false);
      expect(opts0.$shared).not.toBe(true);
      expect(Object.isFrozen(opts0)).toBe(false);
    });

    it('should not cache options when functions are used', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [1, 2, 3],
            backgroundColor: () => 'red'
          }]
        },
      });

      const controller = chart.getDatasetMeta(0).controller;

      const opts0 = controller.resolveDataElementOptions(0);
      const opts1 = controller.resolveDataElementOptions(1);

      expect(opts0 === opts1).toBe(false);
      expect(opts0.$shared).not.toBe(true);
      expect(Object.isFrozen(opts0)).toBe(false);
    });

    it('should support nested scriptable options', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [100, 120, 130],
            fill: {
              value: (ctx) => ctx.type === 'dataset' ? 75 : 0
            }
          }]
        },
      });

      const controller = chart.getDatasetMeta(0).controller;
      const opts = controller.resolveDatasetElementOptions();
      expect(opts).toEqualOptions({
        fill: {
          value: 75
        }
      });
    });

    it('should support nested scriptable defaults', function() {
      Chart.defaults.datasets.line.fill = {
        value: (ctx) => ctx.type === 'dataset' ? 75 : 0
      };
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [100, 120, 130],
          }]
        },
      });

      const controller = chart.getDatasetMeta(0).controller;
      const opts = controller.resolveDatasetElementOptions();
      expect(opts).toEqualOptions({
        fill: {
          value: 75
        }
      });
      delete Chart.defaults.datasets.line.fill;
    });

  });

  describe('_resolveAnimations', function() {
    function animationsExpectations(anims, props) {
      for (const [prop, opts] of Object.entries(props)) {
        const anim = anims._properties.get(prop);
        expect(anim, prop).toBeInstanceOf(Object);
        if (anim) {
          for (const [name, value] of Object.entries(opts)) {
            expect(anim[name], '"' + name + '" of ' + JSON.stringify(anim)).toEqual(value);
          }
        }
      }
    }

    it('should resolve to empty Animations when globally disabled', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [1],
            animation: {
              test: {duration: 10}
            }
          }]
        },
        options: {
          animation: false
        }
      });

      const controller = chart.getDatasetMeta(0).controller;

      expect(controller._resolveAnimations(0)._properties.size).toEqual(0);
    });

    it('should resolve to empty Animations when disabled at dataset level', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [1],
            animation: false
          }]
        }
      });

      const controller = chart.getDatasetMeta(0).controller;

      expect(controller._resolveAnimations(0)._properties.size).toEqual(0);
    });

    it('should fallback properly', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [1],
            animation: {
              duration: 200
            }
          }, {
            type: 'bar',
            data: [2]
          }]
        },
        options: {
          animation: {
            delay: 100
          },
          animations: {
            x: {
              delay: 200
            }
          },
          transitions: {
            show: {
              x: {
                delay: 300
              }
            }
          },
          datasets: {
            bar: {
              animation: {
                duration: 500
              }
            }
          }
        }
      });
      const controller = chart.getDatasetMeta(0).controller;

      expect(Chart.defaults.animation.duration).toEqual(1000);

      const def0 = controller._resolveAnimations(0, 'default', false);
      animationsExpectations(def0, {
        x: {
          delay: 200,
          duration: 200
        },
        y: {
          delay: 100,
          duration: 200
        }
      });

      const controller2 = chart.getDatasetMeta(1).controller;
      const def1 = controller2._resolveAnimations(0, 'default', false);
      animationsExpectations(def1, {
        x: {
          delay: 200,
          duration: 500
        }
      });
    });

    it('should share the animations between elements when no option reads the context', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [1, 2, 3]
          }]
        },
        options: {
          animation: {
            duration: 300,
            onProgress() {},
            onComplete() {}
          },
          animations: {
            x: {
              easing: 'linear',
              fn: (from, to, factor) => from + (to - from) * factor
            }
          }
        }
      });
      const controller = chart.getDatasetMeta(0).controller;

      const anims0 = controller._resolveAnimations(0, 'default', false);
      expect(controller._resolveAnimations(2, 'default', false)).toBe(anims0);
      animationsExpectations(anims0, {
        x: {duration: 300, easing: 'linear'},
        y: {duration: 300}
      });
    });

    it('should share the animations between elements when the animations are disabled', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [1, 2, 3]
          }]
        },
        options: {
          animation: {duration: 300},
          animations: false
        }
      });
      const controller = chart.getDatasetMeta(0).controller;

      const anims0 = controller._resolveAnimations(0, 'default', false);
      expect(controller._resolveAnimations(2, 'default', false)).toBe(anims0);
      expect(anims0._properties.size).toEqual(0);
    });

    it('should share the animations between elements when an animation is disabled', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [1, 2, 3]
          }]
        },
        options: {
          animation: {duration: 300},
          animations: {
            numbers: false
          }
        }
      });
      const controller = chart.getDatasetMeta(0).controller;

      const anims0 = controller._resolveAnimations(0, 'default', false);
      expect(controller._resolveAnimations(2, 'default', false)).toBe(anims0);
      expect(anims0._properties.has('y')).toBe(false);
      expect(anims0._properties.has('borderColor')).toBe(true);
    });

    it('should resolve the animations of each element when an option is scriptable', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [1, 2, 3]
          }]
        },
        options: {
          animation: {
            duration: 300
          },
          animations: {
            numbers: {
              delay: (ctx) => ctx.dataIndex * 10
            }
          }
        }
      });
      const controller = chart.getDatasetMeta(0).controller;

      const anims0 = controller._resolveAnimations(0, 'default', false);
      const anims2 = controller._resolveAnimations(2, 'default', false);
      expect(anims2).not.toBe(anims0);
      animationsExpectations(anims0, {y: {delay: 0}});
      animationsExpectations(anims2, {y: {delay: 20}});
    });

    it('should resolve the animations of each element when an animation is scriptable', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [1, 2, 3]
          }]
        },
        options: {
          animation: {
            duration: 300
          },
          animations: {
            y: (ctx) => ({duration: 100 + ctx.dataIndex})
          }
        }
      });
      const controller = chart.getDatasetMeta(0).controller;

      animationsExpectations(controller._resolveAnimations(0, 'default', false), {y: {duration: 100}});
      animationsExpectations(controller._resolveAnimations(2, 'default', false), {y: {duration: 102}});
    });

    it('should resolve the animations of each element when the animations are scriptable', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [1, 2, 3]
          }]
        },
        options: {
          animation: {
            duration: 300
          },
          animations: (ctx) => ({y: {duration: 100 + ctx.dataIndex}})
        }
      });
      const controller = chart.getDatasetMeta(0).controller;

      animationsExpectations(controller._resolveAnimations(0, 'default', false), {y: {duration: 100}});
      animationsExpectations(controller._resolveAnimations(2, 'default', false), {y: {duration: 102}});
    });

    it('should resolve the animations of each element when the properties are scriptable', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [1, 2, 3]
          }]
        },
        options: {
          animation: {
            duration: 300
          },
          animations: {
            numbers: {
              properties: (ctx) => (ctx.dataIndex ? ['y'] : ['x'])
            }
          }
        }
      });
      const controller = chart.getDatasetMeta(0).controller;

      const anims0 = controller._resolveAnimations(0, 'default', false);
      const anims2 = controller._resolveAnimations(2, 'default', false);
      expect(anims0._properties.has('x')).toBe(true);
      expect(anims0._properties.has('y')).toBe(false);
      expect(anims2._properties.has('x')).toBe(false);
      expect(anims2._properties.has('y')).toBe(true);
    });

    it('should resolve the animations of each element when an option is an indexable array', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [1, 2, 3]
          }]
        },
        options: {
          animation: {
            duration: 300
          },
          animations: {
            y: {
              _indexable: true,
              duration: [100, 200, 300]
            }
          }
        }
      });
      const controller = chart.getDatasetMeta(0).controller;

      animationsExpectations(controller._resolveAnimations(0, 'default', false), {y: {duration: 100}});
      animationsExpectations(controller._resolveAnimations(2, 'default', false), {y: {duration: 300}});
    });
  });

  describe('parse', function() {
    it('should not treat data with a null index value as sorted', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [{x: -5, y: 1}, {x: null, y: 2}, {x: 3, y: 3}]
          }]
        },
        options: {
          scales: {
            x: {type: 'linear'}
          }
        }
      });

      expect(chart.getDatasetMeta(0)._sorted).toBe(false);
    });

    it('should treat data in order as sorted', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [{x: -5, y: 1}, {x: 0, y: 2}, {x: 3, y: 3}]
          }]
        },
        options: {
          scales: {
            x: {type: 'linear'}
          }
        }
      });

      expect(chart.getDatasetMeta(0)._sorted).toBe(true);
    });

    it('should treat data with equal index values as sorted', function() {
      const chart = acquireChart({
        type: 'line',
        data: {
          datasets: [{
            data: [{x: -5, y: 1}, {x: 0, y: 2}, {x: 0, y: 3}, {x: 3, y: 4}]
          }]
        },
        options: {
          scales: {
            x: {type: 'linear'}
          }
        }
      });

      expect(chart.getDatasetMeta(0)._sorted).toBe(true);
    });

    it('should clear the stacks of data removed by setting the length', function() {
      const chart = acquireChart({
        type: 'bar',
        data: {
          labels: ['a', 'b', 'c'],
          datasets: [{
            data: [1, 2, 3]
          }, {
            data: [1, 1, 1]
          }]
        },
        options: {
          scales: {
            x: {stacked: true},
            y: {stacked: true}
          }
        }
      });

      chart.data.datasets[0].data.length = 2;
      chart.update();

      const bar = chart.getDatasetMeta(1).data[2];
      expect(chart.scales.y.getValueForPixel(bar.base)).toBeCloseTo(0, 1);
      expect(chart.scales.y.getValueForPixel(bar.y)).toBeCloseTo(1, 1);
    });
  });

  /** Segment callbacks receive the point elements, not their data contexts. */
  it.each(['line', 'scatter'])('should expose raw object values on %s segment endpoints', function(type) {
    // 1. Use numeric keys that overlap the element indices.
    const borderColor = vi.fn(() => 'red');
    acquireChart({
      type,
      data: {datasets: [{data: {1: '5', 2: '7'}, showLine: true, segment: {borderColor}}]},
      options: {animation: false}
    });

    // 2. The original strings must survive numeric parsing.
    const {p0, p1} = borderColor.mock.calls[0][0];
    expect([p0.raw, p1.raw]).toEqual(['5', '7']);
  });

  describe('getContext', function() {
    /** String values distinguish the raw input from the parsed coordinates. */
    it.each([
      [{a: '1', b: '2'}, ['1', '2'], 'x'],
      [{1: 5, 2: 7}, [5, 7], 'y']
    ])('should expose raw values in data contexts and tooltips for %j', function(data, expected, indexAxis) {
      // 1. Activate both items to check the order used by the tooltip.
      const chart = acquireChart({
        type: 'bar',
        data: {datasets: [{data}]},
        options: {animation: false, indexAxis}
      });
      const {controller} = chart.getDatasetMeta(0);
      chart.tooltip.setActiveElements([{datasetIndex: 0, index: 0}, {datasetIndex: 0, index: 1}], {x: 0, y: 0});

      expect([controller.getContext(0).raw, controller.getContext(1).raw]).toEqual(expected);
      expect(chart.tooltip.dataPoints.map(item => item.raw)).toEqual(expected);

      // 2. Switching to an array must restore positional lookup.
      chart.data.datasets[0].data = [3, 4];
      chart.update();
      expect(controller.getContext(1).raw).toBe(4);
    });

    it('should reflect updated data', function() {
      var chart = acquireChart({
        type: 'scatter',
        data: {
          datasets: [{
            data: [{x: 1, y: 0}, {x: 2, y: '1'}]
          }]
        },
      });
      let meta = chart.getDatasetMeta(0);

      expect(meta.controller.getContext(undefined, true, 'test')).toEqual(expect.objectContaining({
        active: true,
        datasetIndex: 0,
        dataset: chart.data.datasets[0],
        index: 0,
        mode: 'test'
      }));
      expect(meta.controller.getContext(1, false, 'datatest')).toEqual(expect.objectContaining({
        active: false,
        datasetIndex: 0,
        dataset: chart.data.datasets[0],
        dataIndex: 1,
        element: meta.data[1],
        index: 1,
        parsed: {x: 2, y: 1},
        raw: {x: 2, y: '1'},
        mode: 'datatest'
      }));

      chart.data.datasets[0].data[1].y = 5;
      chart.update();

      expect(meta.controller.getContext(1, false, 'datatest')).toEqual(expect.objectContaining({
        active: false,
        datasetIndex: 0,
        dataset: chart.data.datasets[0],
        dataIndex: 1,
        element: meta.data[1],
        index: 1,
        parsed: {x: 2, y: 5},
        raw: {x: 2, y: 5},
        mode: 'datatest'
      }));

      chart.data.datasets = [{
        data: [{x: 0, y: 0}, {x: 1, y: 1}]
      }];
      chart.update();
      // meta is re-created when dataset is replaced
      meta = chart.getDatasetMeta(0);

      expect(meta.controller.getContext(undefined, false, 'test2')).toEqual(expect.objectContaining({
        active: false,
        datasetIndex: 0,
        dataset: chart.data.datasets[0],
        index: 0,
        mode: 'test2'
      }));
      expect(meta.controller.getContext(1, true, 'datatest2')).toEqual(expect.objectContaining({
        active: true,
        datasetIndex: 0,
        dataset: chart.data.datasets[0],
        dataIndex: 1,
        element: meta.data[1],
        index: 1,
        parsed: {x: 1, y: 1},
        raw: {x: 1, y: 1},
        mode: 'datatest2'
      }));

      chart.data.datasets[0].data.unshift({x: -1, y: -1});
      chart.update();
      expect(meta.controller.getContext(0, true, 'unshift')).toEqual(expect.objectContaining({
        active: true,
        datasetIndex: 0,
        dataset: chart.data.datasets[0],
        dataIndex: 0,
        element: meta.data[0],
        index: 0,
        parsed: {x: -1, y: -1},
        raw: {x: -1, y: -1},
        mode: 'unshift'
      }));
      expect(meta.controller.getContext(2, true, 'unshift2')).toEqual(expect.objectContaining({
        active: true,
        datasetIndex: 0,
        dataset: chart.data.datasets[0],
        dataIndex: 2,
        element: meta.data[2],
        index: 2,
        parsed: {x: 1, y: 1},
        raw: {x: 1, y: 1},
        mode: 'unshift2'
      }));

      chart.data.datasets.unshift({data: [{x: 10, y: 20}]});
      chart.update();
      meta = chart.getDatasetMeta(0);
      expect(meta.controller.getContext(0, true, 'unshift3')).toEqual(expect.objectContaining({
        active: true,
        datasetIndex: 0,
        dataset: chart.data.datasets[0],
        dataIndex: 0,
        element: meta.data[0],
        index: 0,
        parsed: {x: 10, y: 20},
        raw: {x: 10, y: 20},
        mode: 'unshift3'
      }));

      meta = chart.getDatasetMeta(1);
      expect(meta.controller.getContext(2, true, 'unshift4')).toEqual(expect.objectContaining({
        active: true,
        datasetIndex: 1,
        dataset: chart.data.datasets[1],
        dataIndex: 2,
        element: meta.data[2],
        index: 2,
        parsed: {x: 1, y: 1},
        raw: {x: 1, y: 1},
        mode: 'unshift4'
      }));
    });
  });
});

describe('Chart.DatasetController update("none") during an animation', function() {
  const later = (ms) => Chart.animator._update(Date.now() + ms);
  const snapshot = (elements) => elements.map(({x, y, base, startAngle, endAngle}) => ({x, y, base, startAngle, endAngle}));
  const create = (type, datasets, options) => acquireChart({
    type,
    data: {labels: ['a', 'b', 'c'], datasets},
    options: Object.assign({responsive: false, animation: {duration: 800}}, options),
  });

  it.each(['line', 'bar', 'scatter', 'doughnut'])('keeps the new element values in a %s chart', function(type) {
    const data = (values) => type === 'scatter' ? values.map((y, x) => ({x, y})) : values;
    const chart = create(type, [{data: data([10, 20, 30])}]);
    const meta = chart.getDatasetMeta(0);
    later(2000);
    chart.data.datasets[0].data = data([30, 10, 20]);
    chart.update();
    later(200);

    chart.data.labels = ['x', 'y', 'z'];
    chart.data.datasets[0].data = data([5, 5, 25]);
    chart.update('none');
    if (type !== 'doughnut') {
      expect(meta.data[0].y).toBeCloseTo(chart.scales.y.getPixelForValue(5), 6);
    }
    const expected = snapshot(meta.data);
    later(100);
    expect(snapshot(meta.data)).toEqual(expected);
    later(2000);
    expect(snapshot(meta.data)).toEqual(expected);
  });

  it('cancels only the animations of the datasets updated with "none"', function() {
    const chart = create('bar', [{data: [10, 20, 30]}, {data: [10, 20, 30]}]);
    later(2000);
    chart.data.datasets.forEach((dataset) => (dataset.data = [30, 10, 20]));
    chart.update();
    later(200);
    const animation = chart.getDatasetMeta(0).data[0].$animations.y;
    const cancelled = chart.getDatasetMeta(1).data[0].$animations.y;

    chart.update((context) => context.datasetIndex === 1 ? 'none' : 'default');
    expect(chart.getDatasetMeta(0).data[0].$animations.y).toBe(animation);
    expect(animation.active()).toBe(true);
    expect(cancelled.active()).toBe(false);
  });

  it('keeps looping element animations running', function() {
    const chart = create('line', [{data: [10, 20, 30]}], {
      animations: {y: {type: 'number', duration: 800, loop: true, from: 0}},
    });
    const animation = chart.getDatasetMeta(0).data[0].$animations.y;
    expect(animation.active()).toBe(true);

    chart.update('none');
    expect(animation.active()).toBe(true);
  });

  it('draws the new values', function() {
    const chart = create('bar', [{data: [10, 20, 30]}]);
    later(2000);
    chart.data.datasets[0].data = [30, 10, 20];
    chart.update();
    later(200);
    const draw = vi.spyOn(chart, 'draw');

    chart.update('none');
    later(100);
    expect(draw).toHaveBeenCalled();
  });
});
