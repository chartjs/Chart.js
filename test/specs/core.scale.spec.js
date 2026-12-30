function getLabels(scale) {
  return scale.ticks.map(t => t.label);
}

describe('Core.scale', function() {
  it('should provide default scale label options', function() {
    expect(Chart.defaults.scale.title).toEqual({
      color: Chart.defaults.color,
      display: false,
      text: '',
      padding: {
        top: 4,
        bottom: 4
      }
    });
  });

  describe('displaying xAxis ticks with autoSkip=true', function() {
    function getChart(data) {
      return window.acquireChart({
        type: 'line',
        data: data,
        options: {
          scales: {
            x: {
              ticks: {
                autoSkip: true
              }
            }
          }
        }
      });
    }

    function getChartBigData(maxTicksLimit) {
      return window.acquireChart({
        type: 'line',
        data: {
          labels: new Array(300).fill('red'),
          datasets: [{
            data: new Array(300).fill(5),
          }]
        },
        options: {
          scales: {
            x: {
              ticks: {
                autoSkip: true,
                maxTicksLimit
              }
            }
          }
        }
      });
    }

    function lastTick(chart) {
      var xAxis = chart.scales.x;
      var ticks = xAxis.getTicks();
      return ticks[ticks.length - 1];
    }

    it('should use autoSkip amount of ticks when maxTicksLimit is set to a larger number as autoSkip calculation', function() {
      var chart = getChartBigData(300);
      expect(chart.scales.x.ticks.length).toEqual(20);
    });

    it('should use maxTicksLimit amount of ticks when maxTicksLimit is set to a smaller number as autoSkip calculation', function() {
      var chart = getChartBigData(3);
      expect(chart.scales.x.ticks.length).toEqual(3);
    });

    it('should display the last tick if it fits evenly with other ticks', function() {
      var chart = getChart({
        labels: [
          'January 2018', 'February 2018', 'March 2018', 'April 2018',
          'May 2018', 'June 2018', 'July 2018', 'August 2018',
          'September 2018'
        ],
        datasets: [{
          data: [12, 19, 3, 5, 2, 3, 7, 8, 9]
        }]
      });

      expect(lastTick(chart).label).toEqual('September 2018');
    });

    it('should not display the last tick if it does not fit evenly', function() {
      var chart = getChart({
        labels: [
          'January 2018', 'February 2018', 'March 2018', 'April 2018',
          'May 2018', 'June 2018', 'July 2018', 'August 2018',
          'September 2018', 'October 2018', 'November 2018', 'December 2018',
          'January 2019', 'February 2019', 'March 2019', 'April 2019',
          'May 2019', 'June 2019', 'July 2019', 'August 2019',
          'September 2019', 'October 2019', 'November 2019', 'December 2019',
          'January 2020', 'February 2020', 'March 2020', 'April 2020'
        ],
        datasets: [{
          data: [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7]
        }]
      });

      expect(lastTick(chart).label).toEqual('March 2020');
    });
  });

  var gridLineTests = [{
    labels: ['tick1', 'tick2', 'tick3', 'tick4', 'tick5'],
    offsetGridLines: false,
    offset: false,
    expected: [0.5, 128.5, 256.5, 384.5, 512.5]
  }, {
    labels: ['tick1', 'tick2', 'tick3', 'tick4', 'tick5'],
    offsetGridLines: false,
    offset: true,
    expected: [51.5, 153.5, 256.5, 358.5, 460.5]
  }, {
    labels: ['tick1', 'tick2', 'tick3', 'tick4', 'tick5'],
    offsetGridLines: true,
    offset: false,
    expected: [64.5, 192.5, 320.5, 448.5]
  }, {
    labels: ['tick1', 'tick2', 'tick3', 'tick4', 'tick5'],
    offsetGridLines: true,
    offset: true,
    expected: [0.5, 102.5, 204.5, 307.5, 409.5, 512.5]
  }, {
    labels: ['tick1'],
    offsetGridLines: false,
    offset: false,
    expected: [0.5]
  }, {
    labels: ['tick1'],
    offsetGridLines: false,
    offset: true,
    expected: [256.5]
  }, {
    labels: ['tick1'],
    offsetGridLines: true,
    offset: false,
    expected: [512.5]
  }, {
    labels: ['tick1'],
    offsetGridLines: true,
    offset: true,
    expected: [0.5, 512.5]
  }];

  it.each(gridLineTests)('should get the correct pixels for gridLine(s) for the horizontal scale when offsetGridLines is $offsetGridLines and offset is $offset', function(test) {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: []
        }],
        labels: test.labels
      },
      options: {
        scales: {
          x: {
            grid: {
              offset: test.offsetGridLines,
              drawTicks: false
            },
            ticks: {
              display: false
            },
            offset: test.offset
          },
          y: {
            display: false
          }
        },
        plugins: {
          legend: false
        }
      }
    });

    var xScale = chart.scales.x;
    xScale.ctx = window.createMockContext();
    chart.draw();

    expect(xScale.ctx.getCalls().filter(function(x) {
      return x.name === 'moveTo' && x.args[1] === 0;
    }).map(function(x) {
      return x.args[0];
    })).toEqual(test.expected);
  });

  it.each(gridLineTests)('should get the correct pixels for gridLine(s) for the vertical scale when offsetGridLines is $offsetGridLines and offset is $offset', function(test) {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: []
        }],
        labels: test.labels
      },
      options: {
        scales: {
          x: {
            display: false
          },
          y: {
            type: 'category',
            grid: {
              offset: test.offsetGridLines,
              drawTicks: false
            },
            ticks: {
              display: false
            },
            offset: test.offset
          }
        },
        plugins: {
          legend: false
        }
      }
    });

    var yScale = chart.scales.y;
    yScale.ctx = window.createMockContext();
    chart.draw();

    expect(yScale.ctx.getCalls().filter(function(x) {
      return x.name === 'moveTo' && x.args[0] === 1;
    }).map(function(x) {
      return x.args[1];
    })).toEqual(test.expected);
  });

  it('should add the correct padding for long tick labels', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        labels: [
          'This is a very long label',
          'This is a very long label'
        ],
        datasets: [{
          data: [0, 1]
        }]
      },
      options: {
        scales: {
          y: {
            display: false
          }
        },
        plugins: {
          legend: false
        }
      }
    }, {
      canvas: {
        height: 100,
        width: 200
      }
    });

    var scale = chart.scales.x;
    expect(scale.left).toBeGreaterThan(100);
    expect(scale.right).toBeGreaterThan(190);
  });

  describe('given the axes display option is set to auto', function() {
    describe('for the x axes', function() {
      it('should draw the axes if at least one associated dataset is visible', function() {
        var chart = window.acquireChart({
          type: 'line',
          data: {
            datasets: [{
              data: [100, 200, 100, 50],
              xAxisId: 'foo',
              hidden: true,
              labels: ['Q1', 'Q2', 'Q3', 'Q4']
            }, {
              data: [100, 200, 100, 50],
              xAxisId: 'foo',
              labels: ['Q1', 'Q2', 'Q3', 'Q4']
            }]
          },
          options: {
            scales: {
              x: {
                display: 'auto'
              },
              y: {
                type: 'category',
              }
            }
          }
        });

        var scale = chart.scales.x;
        scale.ctx = window.createMockContext();
        chart.draw();

        expect(scale.ctx.getCalls().length).toBeGreaterThan(0);
        expect(scale.height).toBeGreaterThan(0);
      });

      it('should not draw the axes if no associated datasets are visible', function() {
        var chart = window.acquireChart({
          type: 'line',
          data: {
            datasets: [{
              data: [100, 200, 100, 50],
              xAxisId: 'foo',
              hidden: true,
              labels: ['Q1', 'Q2', 'Q3', 'Q4']
            }]
          },
          options: {
            scales: {
              x: {
                display: 'auto'
              }
            }
          }
        });

        var scale = chart.scales.x;
        scale.ctx = window.createMockContext();
        chart.draw();

        expect(scale.ctx.getCalls().length).toBe(0);
        expect(scale.height).toBe(0);
      });
    });

    describe('for the y axes', function() {
      it('should draw the axes if at least one associated dataset is visible', function() {
        var chart = window.acquireChart({
          type: 'line',
          data: {
            datasets: [{
              data: [100, 200, 100, 50],
              yAxisId: 'foo',
              hidden: true,
              labels: ['Q1', 'Q2', 'Q3', 'Q4']
            }, {
              data: [100, 200, 100, 50],
              yAxisId: 'foo',
              labels: ['Q1', 'Q2', 'Q3', 'Q4']
            }]
          },
          options: {
            scales: {
              y: {
                display: 'auto'
              }
            }
          }
        });

        var scale = chart.scales.y;
        scale.ctx = window.createMockContext();
        chart.draw();

        expect(scale.ctx.getCalls().length).toBeGreaterThan(0);
        expect(scale.width).toBeGreaterThan(0);
      });

      it('should not draw the axes if no associated datasets are visible', function() {
        var chart = window.acquireChart({
          type: 'line',
          data: {
            datasets: [{
              data: [100, 200, 100, 50],
              yAxisId: 'foo',
              hidden: true,
              labels: ['Q1', 'Q2', 'Q3', 'Q4']
            }]
          },
          options: {
            scales: {
              y: {
                display: 'auto'
              }
            }
          }
        });

        var scale = chart.scales.y;
        scale.ctx = window.createMockContext();
        chart.draw();

        expect(scale.ctx.getCalls().length).toBe(0);
        expect(scale.width).toBe(0);
      });
    });
  });

  describe('afterBuildTicks', function() {
    it('should allow filtering of ticks', function() {
      var labels = ['tick1', 'tick2', 'tick3', 'tick4', 'tick5'];
      var chart = window.acquireChart({
        type: 'line',
        options: {
          scales: {
            x: {
              type: 'category',
              labels: labels,
              afterBuildTicks: function(scale) {
                scale.ticks = scale.ticks.slice(1);
              }
            }
          }
        }
      });

      var scale = chart.scales.x;
      expect(getLabels(scale)).toEqual(labels.slice(1));
    });

    it('should allow no return value from callback', function() {
      var labels = ['tick1', 'tick2', 'tick3', 'tick4', 'tick5'];
      var chart = window.acquireChart({
        type: 'line',
        options: {
          scales: {
            x: {
              type: 'category',
              labels: labels,
              afterBuildTicks: function() { }
            }
          }
        }
      });

      var scale = chart.scales.x;
      expect(getLabels(scale)).toEqual(labels);
    });

    it('should allow empty ticks', function() {
      var labels = ['tick1', 'tick2', 'tick3', 'tick4', 'tick5'];
      var chart = window.acquireChart({
        type: 'line',
        options: {
          scales: {
            x: {
              type: 'category',
              labels: labels,
              afterBuildTicks: function(scale) {
                scale.ticks = [];
              }
            }
          }
        }
      });

      var scale = chart.scales.x;
      expect(scale.ticks.length).toBe(0);
    });
  });

  describe('ticks.callback', function() {
    function acquireChartWithCallback(labels, callback, state) {
      return window.acquireChart({
        type: 'line',
        options: {
          scales: {
            x: {
              type: 'category',
              labels: labels,
              afterBuildTicks: function(scale) {
                state.built = scale.ticks;
              },
              afterTickToLabelConversion: function(scale) {
                state.sameArray = scale.ticks === state.built;
                state.values = scale.ticks.map(function(tick) {
                  return tick.value;
                });
              },
              ticks: {
                callback: callback
              }
            }
          }
        }
      });
    }

    it('should remove the ticks with a null or undefined label and keep the order of the others', function() {
      var labels = ['tick1', 'tick2', 'tick3', 'tick4', 'tick5', 'tick6', 'tick7'];
      var state = {};
      var chart = acquireChartWithCallback(labels, function(value, index) {
        if (index === 0 || index === 2) {
          return null;
        }
        if (index === 3 || index === 6) {
          return undefined;
        }
        return labels[index];
      }, state);

      expect(state.sameArray).toBe(true);
      expect(state.values).toEqual([1, 4, 5]);
      expect(getLabels(chart.scales.x)).toEqual(['tick2', 'tick5', 'tick6']);
    });

    it('should keep all ticks when each one has a label', function() {
      var labels = ['tick1', 'tick2', 'tick3', 'tick4', 'tick5'];
      var state = {};
      var chart = acquireChartWithCallback(labels, function(value, index) {
        return labels[index];
      }, state);

      expect(state.sameArray).toBe(true);
      expect(state.values).toEqual([0, 1, 2, 3, 4]);
      expect(getLabels(chart.scales.x)).toEqual(labels);
    });

    it('should remove all ticks when no tick has a label', function() {
      var labels = ['tick1', 'tick2', 'tick3', 'tick4', 'tick5'];
      var state = {};
      var chart = acquireChartWithCallback(labels, function() {
        return null;
      }, state);

      expect(state.sameArray).toBe(true);
      expect(state.values).toEqual([]);
      expect(chart.scales.x.ticks.length).toBe(0);
    });

    it('should keep the ticks with an empty or falsy label', function() {
      var labels = ['tick1', 'tick2', 'tick3', 'tick4', 'tick5', 'tick6'];
      var returned = [0, '', [], ['line1', 'line2'], null, 'tick6'];
      var state = {};
      var chart = acquireChartWithCallback(labels, function(value, index) {
        return returned[index];
      }, state);

      expect(state.sameArray).toBe(true);
      expect(state.values).toEqual([0, 1, 2, 3, 5]);
      expect(getLabels(chart.scales.x)).toEqual([0, '', [], ['line1', 'line2'], 'tick6']);
    });
  });

  describe('_layers', function() {
    it('should default to three layers', function() {
      var chart = window.acquireChart({
        type: 'line',
        options: {
          scales: {
            x: {
              type: 'linear',
            }
          }
        }
      });

      var scale = chart.scales.x;
      expect(scale._layers().length).toEqual(3);
    });

    it('should create the chart with custom scale ids without axis or position options', function() {
      function createChart() {
        return window.acquireChart({
          type: 'scatter',
          data: {
            datasets: [{
              data: [{x: 0, y: 0}, {x: 1, y: 1}, {x: 2, y: 2}],
              xAxisID: 'customIDx',
              yAxisID: 'customIDy'
            }]
          },
          options: {
            scales: {
              customIDx: {
                type: 'linear',
                display: false
              },
              customIDy: {
                type: 'linear',
                display: false
              }
            }
          }
        });
      }

      expect(createChart).not.toThrow();
    });

    it('should default to one layer for custom scales', function() {
      class CustomScale extends Chart.Scale {
        draw() {}
        convertTicksToLabels() {
          return ['tick'];
        }
      }
      CustomScale.id = 'customScale';
      CustomScale.defaults = {};
      Chart.register(CustomScale);

      var chart = window.acquireChart({
        type: 'line',
        options: {
          scales: {
            x: {
              type: 'customScale',
              grid: {
                z: 10
              },
              ticks: {
                z: 20
              }
            }
          }
        }
      });

      var scale = chart.scales.x;
      expect(scale._layers().length).toEqual(1);
      expect(scale._layers()[0].z).toEqual(20);
    });

    it('should default to one layer for custom scales for axis', function() {
      class CustomScale1 extends Chart.Scale {
        draw() {}
        convertTicksToLabels() {
          return ['tick'];
        }
      }
      CustomScale1.id = 'customScale1';
      CustomScale1.defaults = {axis: 'x'};
      Chart.register(CustomScale1);

      var chart = window.acquireChart({
        type: 'line',
        options: {
          scales: {
            my: {
              type: 'customScale1',
              grid: {
                z: 10
              },
              ticks: {
                z: 20
              }
            }
          }
        }
      });

      var scale = chart.scales.my;
      expect(scale._layers().length).toEqual(1);
      expect(scale._layers()[0].z).toEqual(20);
    });

    it('should fail for custom scales without any axis or position', function() {
      class CustomScale2 extends Chart.Scale {
        draw() {}
      }
      CustomScale2.id = 'customScale2';
      CustomScale2.defaults = {};
      Chart.register(CustomScale2);

      function createChart() {
        return window.acquireChart({
          type: 'line',
          options: {
            scales: {
              my: {
                type: 'customScale2'
              }
            }
          }
        });
      }

      expect(createChart).toThrow(new Error('Cannot determine type of \'my\' axis. Please provide \'axis\' or \'position\' option.'));
    });

    it('should return 3 layers when z is not equal between ticks and grid', function() {
      var chart = window.acquireChart({
        type: 'line',
        options: {
          scales: {
            x: {
              type: 'linear',
              ticks: {
                z: 10
              }
            }
          }
        }
      });

      expect(chart.scales.x._layers().length).toEqual(3);

      chart = window.acquireChart({
        type: 'line',
        options: {
          scales: {
            x: {
              type: 'linear',
              grid: {
                z: 11
              }
            }
          }
        }
      });

      expect(chart.scales.x._layers().length).toEqual(3);

      chart = window.acquireChart({
        type: 'line',
        options: {
          scales: {
            x: {
              type: 'linear',
              ticks: {
                z: 10
              },
              grid: {
                z: 11
              }
            }
          }
        }
      });

      expect(chart.scales.x._layers().length).toEqual(3);

    });

  });

  describe('min and max', function() {
    it('should be limited to visible data', function() {
      var chart = window.acquireChart({
        type: 'scatter',
        data: {
          datasets: [{
            data: [{x: 100, y: 100}, {x: -100, y: -100}]
          }, {
            data: [{x: 10, y: 10}, {x: -10, y: -10}]
          }]
        },
        options: {
          scales: {
            x: {
              id: 'x',
              type: 'linear',
              min: -20,
              max: 20
            },
            y: {
              id: 'y',
              type: 'linear'
            }
          }
        }
      });

      expect(chart.scales.x.min).toEqual(-20);
      expect(chart.scales.x.max).toEqual(20);
      expect(chart.scales.y.min).toEqual(-10);
      expect(chart.scales.y.max).toEqual(10);
    });
  });

  describe('overrides', () => {
    it('should create new scale', () => {
      const chart = window.acquireChart({
        type: 'scatter',
        data: {
          datasets: [{
            data: [{x: 100, y: 100}, {x: -100, y: -100}]
          }, {
            data: [{x: 10, y: 10}, {x: -10, y: -10}]
          }]
        },
        options: {
          scales: {
            x2: {
              type: 'linear',
              min: -20,
              max: 20
            }
          }
        }
      });

      expect(Object.keys(chart.scales).sort()).toEqual(['x', 'x2', 'y']);
    });

    it('should create new scale with custom name', () => {
      const chart = window.acquireChart({
        type: 'scatter',
        data: {
          datasets: [{
            data: [{x: 100, y: 100}, {x: -100, y: -100}]
          }, {
            data: [{x: 10, y: 10}, {x: -10, y: -10}]
          }]
        },
        options: {
          scales: {
            scaleX: {
              axis: 'x',
              type: 'linear',
              min: -20,
              max: 20
            }
          }
        }
      });

      expect(Object.keys(chart.scales).sort()).toEqual(['scaleX', 'x', 'y']);
    });

    it('should throw error on scale with custom name without axis type', () => {
      expect(() => window.acquireChart({
        type: 'scatter',
        data: {
          datasets: [{
            data: [{x: 100, y: 100}, {x: -100, y: -100}]
          }, {
            data: [{x: 10, y: 10}, {x: -10, y: -10}]
          }]
        },
        options: {
          scales: {
            scaleX: {
              type: 'linear',
              min: -20,
              max: 20
            }
          }
        }
      })).toThrow();
    });

    it('should read options first to determine axis', () => {
      const chart = window.acquireChart({
        type: 'scatter',
        data: {
          datasets: [{
            data: [{x: 100, y: 100}, {x: -100, y: -100}]
          }, {
            data: [{x: 10, y: 10}, {x: -10, y: -10}]
          }]
        },
        options: {
          scales: {
            xavier: {
              axis: 'y',
              type: 'linear',
              min: -20,
              max: 20
            }
          }
        }
      });

      expect(chart.scales.xavier.axis).toBe('y');
    });
    it('should center labels when rotated in x axis', () => {
      const chart = window.acquireChart({
        type: 'line',
        data: {
          labels: ['Red', 'Blue', 'Yellow', 'Green', 'Purple', 'Orange'],
          datasets: [{
            label: '# of Votes',
            data: [12, 19, 3, 5, 2, 3]
          }]
        },
        options: {
          scales: {
            x: {
              ticks: {
                minRotation: 90,
              }
            }
          }
        }
      });
      const mapper = item => parseFloat(item.options.translation[0].toFixed(2));
      const expected = [20.15, 113.6, 207.05, 300.5, 393.95, 487.4];
      const actual = chart.scales.x.getLabelItems().map(mapper);
      const len = expected.length;
      for (let i = 0; i < len; ++i) {
        const actualValue = actual[i];
        const expectedValue = expected[i];
        expect(actualValue).toBeCloseTo(expectedValue, 1);
      }
    });
  });
  describe('ticks.align inner', () => {
    const linearData = [{x: 200, y: 12}, {x: 451, y: 14}, {x: 999, y: 14}];

    function getInnerLabels(scaleOptions, data, labels) {
      const chart = window.acquireChart({
        type: 'line',
        data: {
          labels,
          datasets: [{data}]
        },
        options: {
          scales: {
            x: Object.assign({
              ticks: {
                align: 'inner',
                showLabelBackdrop: true,
                backdropPadding: 0
              }
            }, scaleOptions)
          }
        }
      });
      return chart.scales.x.getLabelItems()
        .slice()
        .sort((a, b) => a.options.translation[0] - b.options.translation[0]);
    }

    function expectInnerAlignment(items) {
      const first = items[0];
      const last = items[items.length - 1];
      expect(first.options.textAlign).toBe('left');
      expect(first.options.backdrop.left).toBe(0);
      expect(last.options.textAlign).toBe('right');
      expect(last.options.backdrop.left).toBe(-last.options.backdrop.width);
      items.slice(1, -1).forEach(item => expect(item.options.textAlign).toBe('center'));
    }

    it('should align the outermost labels inwards on a linear axis', () => {
      expectInnerAlignment(getInnerLabels({type: 'linear', min: 200, max: 1000}, linearData));
    });

    it('should align the outermost labels inwards on a reversed linear axis', () => {
      expectInnerAlignment(getInnerLabels({type: 'linear', min: 200, max: 1000, reverse: true}, linearData));
    });

    it('should align the outermost labels inwards on a reversed category axis', () => {
      expectInnerAlignment(getInnerLabels({reverse: true}, [1, 2, 3], ['Label1', 'Label2', 'Label3']));
    });
  });

  describe('Tick label backdrop', () => {
    // Distance from the text baseline of a line to the top of that line, in line heights
    const baselineOffset = {top: 0, middle: 0.5, bottom: 1};

    it.each([
      {axis: 'x', position: 'bottom', ticks: {}},
      {axis: 'x', position: 'bottom', ticks: {crossAlign: 'center'}},
      {axis: 'x', position: 'bottom', ticks: {minRotation: 45}},
      {axis: 'x', position: 'top', ticks: {}},
      {axis: 'x', position: 'top', ticks: {crossAlign: 'far'}},
      {axis: 'y', position: 'left', ticks: {}},
      {axis: 'y', position: 'left', ticks: {align: 'start'}},
      {axis: 'y', position: 'right', ticks: {align: 'end'}}
    ])('should cover all lines of the label on a $position axis with $ticks', ({axis, position, ticks}) => {
      const chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{data: []}]
        },
        options: {
          scales: {
            [axis]: {
              type: 'category',
              labels: ['one', ['one', 'two'], ['one', 'two', 'three']],
              position,
              ticks: {
                showLabelBackdrop: true,
                backdropPadding: 3,
                ...ticks
              }
            }
          }
        }
      });
      const items = chart.scales[axis].getLabelItems();

      expect(items.length).toBe(3);
      items.forEach(({label, font, textOffset, options: {backdrop, textBaseline}}) => {
        const lineCount = Array.isArray(label) ? label.length : 1;
        const top = textOffset - baselineOffset[textBaseline] * font.lineHeight;

        expect(backdrop.top).toBeCloseTo(top - 3);
        expect(backdrop.top + backdrop.height).toBeCloseTo(top + lineCount * font.lineHeight + 3);
      });
    });
  });

  describe('grid and border dash', () => {
    const GRID = 'rgb(0, 0, 255)';
    const BORDER = 'rgb(255, 0, 0)';

    // The lines the x scale strokes, each with the dash it was stroked with.
    // The mock context only records calls, so save/restore is followed here.
    function strokesOf(xOptions) {
      const chart = window.acquireChart({
        type: 'scatter',
        data: {datasets: [{data: []}]},
        options: {
          scales: {
            x: {
              min: 0,
              max: 10,
              ticks: {display: false},
              ...xOptions,
              grid: {color: GRID, drawTicks: false, ...xOptions.grid},
              border: {color: BORDER, ...xOptions.border}
            },
            y: {display: false}
          },
          plugins: {legend: false}
        }
      });
      const scale = chart.scales.x;
      scale.ctx = window.createMockContext();
      chart.draw();

      const stack = [];
      let state = {color: null, dash: [], dashOffset: 0};
      const strokes = [];
      for (const {name, args} of scale.ctx.getCalls()) {
        if (name === 'save') {
          stack.push({...state});
        } else if (name === 'restore') {
          state = stack.pop();
        } else if (name === 'setStrokeStyle') {
          state.color = args[0];
        } else if (name === 'setLineDash') {
          state.dash = args[0];
        } else if (name === 'setLineDashOffset') {
          state.dashOffset = args[0];
        } else if (name === 'stroke') {
          strokes.push({...state});
        }
      }
      return {
        grid: strokes.filter(s => s.color === GRID),
        border: strokes.filter(s => s.color === BORDER)
      };
    }

    it('should dash the grid lines with grid.dash and grid.dashOffset, and not the border', () => {
      const {grid, border} = strokesOf({grid: {dash: [4, 2], dashOffset: 3}});

      expect(grid.length).toBe(11);
      grid.forEach(s => expect(s).toEqual({color: GRID, dash: [4, 2], dashOffset: 3}));
      expect(border).toEqual([{color: BORDER, dash: [], dashOffset: 0}]);
    });

    it('should resolve a scriptable grid.dashOffset for each grid line', () => {
      const {grid} = strokesOf({grid: {dash: [4, 2], dashOffset: (ctx) => ctx.index}});

      expect(grid.map(s => s.dashOffset)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    });

    it('should take one grid.dashOffset per grid line from an array', () => {
      const {grid} = strokesOf({grid: {dash: [4, 2], dashOffset: [5, 6, 7, 8]}});

      expect(grid.map(s => s.dashOffset)).toEqual([5, 6, 7, 8, 5, 6, 7, 8, 5, 6, 7]);
    });

    it('should draw solid grid lines when a scriptable grid.dash returns undefined', () => {
      const {grid} = strokesOf({grid: {dash: () => undefined}});

      expect(grid.length).toBe(11);
      grid.forEach(s => expect(s.dash).toEqual([]));
    });

    it('should draw a solid border when border.dash is null', () => {
      const {border} = strokesOf({border: {dash: null}});

      expect(border).toEqual([{color: BORDER, dash: [], dashOffset: 0}]);
    });

    it('should dash the border with border.dash and border.dashOffset, and not the grid lines', () => {
      const {grid, border} = strokesOf({border: {dash: [6, 3], dashOffset: 2}});

      expect(grid.length).toBe(11);
      grid.forEach(s => expect(s).toEqual({color: GRID, dash: [], dashOffset: 0}));
      expect(border).toEqual([{color: BORDER, dash: [6, 3], dashOffset: 2}]);
    });

    it('should not dash the grid lines with the dash of a hidden border', () => {
      const {grid, border} = strokesOf({border: {display: false, dash: [4, 4]}});

      expect(grid.length).toBe(11);
      grid.forEach(s => expect(s.dash).toEqual([]));
      expect(border).toEqual([]);
    });

    it.each([
      ['unset', {}, {dash: []}],
      ['set', {tickBorderDash: [1, 5], tickBorderDashOffset: 7}, {dash: [1, 5], dashOffset: 7}]
    ])('should not dash the tick marks with grid.dash or border.dash when tickBorderDash is %s', (_, tickOptions, expected) => {
      const {grid} = strokesOf({
        grid: {dash: [4, 2], dashOffset: 3, drawOnChartArea: false, drawTicks: true, ...tickOptions},
        border: {dash: [6, 3], dashOffset: 2}
      });

      expect(grid.length).toBe(11);
      grid.forEach(s => expect(s).toMatchObject(expected));
    });

    it('should call a scriptable border.dash and border.dashOffset with the context of the scale', () => {
      const {border} = strokesOf({
        border: {
          dash: ({type}) => type === 'scale' ? [6, 3] : [1, 1],
          dashOffset: ({type}) => type === 'scale' ? 2 : 1
        }
      });

      expect(border).toEqual([{color: BORDER, dash: [6, 3], dashOffset: 2}]);
    });
  });

  describe('Scale Title stroke', ()=>{
    function getChartWithScaleTitleStroke() {
      return window.acquireChart({
        type: 'line',
        options: {
          scales: {
            x: {
              type: 'linear',
              title: {
                display: true,
                text: 'title-x',
                color: '#ddd',
                strokeWidth: 1,
                strokeColor: '#333'
              }
            },
            y: {
              type: 'linear',
              title: {
                display: true,
                text: 'title-y',
                color: '#ddd',
                strokeWidth: 2,
                strokeColor: '#222'
              }
            }
          }
        }
      });
    }

    function getChartWithoutScaleTitleStroke() {
      return window.acquireChart({
        type: 'line',
        options: {
          scales: {
            x: {
              type: 'linear',
              title: {
                display: true,
                text: 'title-x',
                color: '#ddd'
              }
            },
            y: {
              type: 'linear',
              title: {
                display: true,
                text: 'title-y',
                color: '#ddd'
              }
            }
          }
        }
      });
    }

    it('should draw a scale title stroke when provided x-axis', function() {
      var chart = getChartWithScaleTitleStroke();
      var scale = chart.scales.x;
      expect(scale.options.title.strokeColor).toEqual('#333');
      expect(scale.options.title.strokeWidth).toEqual(1);
    });

    it('should draw a scale title stroke when provided y-axis', function() {
      var chart = getChartWithScaleTitleStroke();
      var scale = chart.scales.y;
      expect(scale.options.title.strokeColor).toEqual('#222');
      expect(scale.options.title.strokeWidth).toEqual(2);
    });

    it('should not draw a scale title stroke when not provided', function() {
      var chart = getChartWithoutScaleTitleStroke();
      var scales = chart.scales;
      expect(scales.y.options.title.strokeColor).toBeUndefined();
      expect(scales.y.options.title.strokeWidth).toBeUndefined();
      expect(scales.x.options.title.strokeColor).toBeUndefined();
      expect(scales.x.options.title.strokeWidth).toBeUndefined();
    });
  });
});
