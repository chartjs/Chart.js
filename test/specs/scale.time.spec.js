// Time scale tests
describe('Time scale tests', function() {
  function createScale(data, options, dimensions) {
    var width = (dimensions && dimensions.width) || 400;
    var height = (dimensions && dimensions.height) || 50;

    options = options || {};
    options.type = options.type || 'time';
    options.id = 'xScale0';

    var chart = window.acquireChart({
      type: 'line',
      data: data,
      options: {
        scales: {
          x: options
        }
      }
    }, {canvas: {width: width, height: height}});


    return chart.scales.x;
  }

  function getLabels(scale) {
    return scale.ticks.map(t => t.label);
  }

  // Need a time matcher for getValueForPixel
  expect.extend({
    toBeCloseToTime(time, expected) {
      var actual = moment(time);
      var diff = actual.diff(expected.value, expected.unit, true);
      var threshold = expected.threshold !== undefined ? expected.threshold : 0.01;

      return {
        pass: Math.abs(diff) < threshold,
        message: () => `Expected ${actual.toISOString()}${this.isNot ? ' not' : ''} to be within ${threshold} ${expected.unit} of ${moment(expected.value).toISOString()}, but it differs by ${diff} ${expected.unit}`
      };
    }
  });

  it('should load moment.js as a dependency', function() {
    expect(window.moment).not.toBe(undefined);
  });

  it('should register the constructor with the registry', function() {
    var Constructor = Chart.registry.getScale('time');
    expect(Constructor).not.toBe(undefined);
    expect(typeof Constructor).toBe('function');
  });

  it('should have the correct default config', function() {
    var defaultConfig = Chart.defaults.scales.time;
    expect(defaultConfig).toEqual({
      bounds: 'data',
      adapters: {},
      time: {
        parser: false, // false == a pattern string from or a custom callback that converts its argument to a timestamp
        unit: false, // false == automatic or override with week, month, year, etc.
        round: false, // none, or override with week, month, year, etc.
        isoWeekday: false, // override week start day
        minUnit: 'millisecond',
        displayFormats: {}
      },
      ticks: {
        source: 'auto',
        callback: false,
        major: {
          enabled: false
        }
      }
    });
  });

  it('should correctly determine the unit', function() {
    var date = moment('Jan 01 1990', 'MMM DD YYYY');
    var data = [];
    for (var i = 0; i < 60; i++) {
      data.push({x: date.valueOf(), y: Math.random()});
      date = date.clone().add(1, 'month');
    }

    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          xAxisID: 'x',
          data: data
        }],
      },
      options: {
        scales: {
          x: {
            type: 'time',
            ticks: {
              source: 'data',
              autoSkip: true
            }
          },
        }
      }
    });

    var scale = chart.scales.x;

    expect(scale._unit).toEqual('month');
  });

  it('collects sorted unique timestamps across visible datasets on each layout', function() {
    const scale = createScale({
      datasets: [
        {data: [{x: 30, y: 1}, {x: 10, y: 2}]},
        {data: []},
        {data: [{x: 20, y: 3}, {x: 30, y: 4}]},
        {hidden: true, data: [{x: 40, y: 5}]}
      ]
    });
    const timestamps = scale.getDataTimestamps();
    expect(timestamps).toEqual([10, 20, 30]);
    expect(scale.getDataTimestamps()).toBe(timestamps);

    scale.chart.setDatasetVisibility(0, false);
    scale.chart.update();
    expect(scale.getDataTimestamps()).toEqual([20, 30]);
    expect(timestamps).toEqual([10, 20, 30]);
  });

  describe('when specifying limits', function() {
    var mockData = {
      labels: ['2015-01-01T20:00:00', '2015-01-02T20:00:00', '2015-01-03T20:00:00'],
    };

    var config;
    beforeEach(function() {
      config = Chart.helpers.clone(Chart.defaults.scales.time);
      config.ticks.source = 'labels';
      config.time.unit = 'day';
    });

    it('should use the min option when less than first label for building ticks', function() {
      config.min = '2014-12-29T04:00:00';

      var labels = getLabels(createScale(mockData, config));
      expect(labels[0]).toEqual('Jan 1');
    });

    it('should use the min option when greater than first label for building ticks', function() {
      config.min = '2015-01-02T04:00:00';

      var labels = getLabels(createScale(mockData, config));
      expect(labels[0]).toEqual('Jan 2');
    });

    it('should use the max option when greater than last label for building ticks', function() {
      config.max = '2015-01-05T06:00:00';

      var labels = getLabels(createScale(mockData, config));
      expect(labels[labels.length - 1]).toEqual('Jan 3');
    });

    it('should use the max option when less than last label for building ticks', function() {
      config.max = '2015-01-02T23:00:00';

      var labels = getLabels(createScale(mockData, config));
      expect(labels[labels.length - 1]).toEqual('Jan 2');
    });
  });

  it('should use the isoWeekday option', function() {
    var mockData = {
      labels: [
        '2015-01-01T20:00:00', // Thursday
        '2015-01-02T20:00:00', // Friday
        '2015-01-03T20:00:00' // Saturday
      ]
    };

    var config = Chart.helpers.mergeIf({
      bounds: 'ticks',
      time: {
        unit: 'week',
        isoWeekday: 3 // Wednesday
      }
    }, Chart.defaults.scales.time);

    var scale = createScale(mockData, config);
    var ticks = getLabels(scale);

    expect(ticks).toEqual(['Dec 31, 2014', 'Jan 7, 2015']);
  });

  describe('when rendering several days', function() {
    let chart, scale;

    beforeEach(function() {
      chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            xAxisID: 'x',
            data: []
          }],
          labels: [
            '2015-01-01T20:00:00',
            '2015-01-02T21:00:00',
            '2015-01-03T22:00:00',
            '2015-01-05T23:00:00',
            '2015-01-07T03:00',
            '2015-01-08T10:00',
            '2015-01-10T12:00'
          ]
        },
        options: {
          scales: {
            x: {
              type: 'time',
              position: 'bottom'
            },
          }
        }
      });

      scale = chart.scales.x;
    });

    it('should be bounded by the nearest week beginnings', function() {
      expect(scale.getValueForPixel(scale.left)).toBeGreaterThan(moment(chart.data.labels[0]).startOf('week').valueOf());
      expect(scale.getValueForPixel(scale.right)).toBeLessThan(moment(chart.data.labels[chart.data.labels.length - 1]).add(1, 'week').endOf('week').valueOf());
    });

    it('should convert between screen coordinates and times', function() {
      var timeRange = moment(scale.max).valueOf() - moment(scale.min).valueOf();
      var msPerPix = timeRange / scale.width;
      var firstPointOffsetMs = moment(chart.config.data.labels[0]).valueOf() - scale.min;
      var firstPointPixel = scale.left + firstPointOffsetMs / msPerPix;
      var lastPointOffsetMs = moment(chart.config.data.labels[chart.config.data.labels.length - 1]).valueOf() - scale.min;
      var lastPointPixel = scale.left + lastPointOffsetMs / msPerPix;

      expect(scale.getPixelForValue(moment('2015-01-01T20:00:00').valueOf())).toBeCloseToPixel(firstPointPixel);
      expect(scale.getPixelForValue(moment(chart.data.labels[0]).valueOf())).toBeCloseToPixel(firstPointPixel);
      expect(scale.getValueForPixel(firstPointPixel)).toBeCloseToTime({
        value: moment(chart.data.labels[0]),
        unit: 'hour',
      });

      expect(scale.getPixelForValue(moment('2015-01-10T12:00').valueOf())).toBeCloseToPixel(lastPointPixel);
      expect(scale.getValueForPixel(lastPointPixel)).toBeCloseToTime({
        value: moment(chart.data.labels[6]),
        unit: 'hour'
      });
    });
  });

  describe('when rendering several years', function() {
    let chart, scale;

    beforeEach(function() {
      chart = window.acquireChart({
        type: 'line',
        data: {
          labels: ['2005-07-04', '2017-01-20'],
        },
        options: {
          scales: {
            x: {
              type: 'time',
              bounds: 'ticks',
              position: 'bottom'
            },
          }
        }
      }, {canvas: {width: 800, height: 200}});

      scale = chart.scales.x;
    });

    it('should be bounded by nearest step\'s year start and end', function() {
      var ticks = scale.getTicks();
      var step = ticks[1].value - ticks[0].value;
      var stepsAmount = Math.floor((scale.max - scale.min) / step);

      expect(scale.getValueForPixel(scale.left)).toBeCloseToTime({
        value: moment(scale.min).startOf('year'),
        unit: 'hour',
      });
      expect(scale.getValueForPixel(scale.right)).toBeCloseToTime({
        value: moment(scale.min + step * stepsAmount).endOf('year'),
        unit: 'hour',
      });
    });

    it('should build the correct ticks', function() {
      expect(getLabels(scale)).toEqual(['2005', '2006', '2007', '2008', '2009', '2010', '2011', '2012', '2013', '2014', '2015', '2016', '2017', '2018']);
    });

    it('should have ticks with accurate labels', function() {
      var ticks = scale.getTicks();
      // pixelsPerTick is an approximation which assumes same number of milliseconds per year (not true)
      // we use a threshold of 1 day so that we still match these values
      var pixelsPerTick = scale.width / (ticks.length - 1);

      for (var i = 0; i < ticks.length - 1; i++) {
        var offset = pixelsPerTick * i;
        expect(scale.getValueForPixel(scale.left + offset)).toBeCloseToTime({
          value: moment(ticks[i].label + '-01-01'),
          unit: 'day',
          threshold: 1,
        });
      }
    });
  });

  it('should get the correct label for a data value', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          xAxisID: 'x',
          data: [null, 10, 3]
        }],
        labels: ['2015-01-01T20:00:00', '2015-01-02T21:00:00', '2015-01-03T22:00:00', '2015-01-05T23:00:00', '2015-01-07T03:00', '2015-01-08T10:00', '2015-01-10T12:00'], // days
      },
      options: {
        scales: {
          x: {
            type: 'time',
            position: 'bottom',
            ticks: {
              source: 'labels',
              autoSkip: false
            }
          }
        }
      }
    });

    var xScale = chart.scales.x;
    var controller = chart.getDatasetMeta(0).controller;
    expect(xScale.getLabelForValue(controller.getParsed(0)[xScale.id])).toBeTruthy();
    expect(xScale.getLabelForValue(controller.getParsed(0)[xScale.id])).toBe('Jan 1, 2015, 8:00:00 pm');
    expect(xScale.getLabelForValue(xScale.getValueForPixel(xScale.getPixelForTick(6)))).toBe('Jan 10, 2015, 12:00:00 pm');
  });

  describe('when ticks.callback is specified', function() {
    let chart, scale;

    beforeEach(function() {
      chart = window.acquireChart({
        type: 'line',
        data: {
          datasets: [{
            xAxisID: 'x',
            data: [0, 0]
          }],
          labels: ['2015-01-01T20:00:00', '2015-01-01T20:01:00']
        },
        options: {
          scales: {
            x: {
              type: 'time',
              time: {
                displayFormats: {
                  second: 'h:mm:ss'
                }
              },
              ticks: {
                callback: function(_, i) {
                  return '<' + i + '>';
                }
              }
            }
          }
        }
      });
      scale = chart.scales.x;
    });

    it('should get the correct labels for ticks', function() {
      var labels = getLabels(scale);

      expect(labels.length).toEqual(21);
      expect(labels[0]).toEqual('<0>');
      expect(labels[labels.length - 1]).toEqual('<60>');
    });

    it('should update ticks.callback correctly', function() {
      chart.options.scales.x.ticks.callback = function(_, i) {
        return '{' + i + '}';
      };
      chart.update();

      var labels = getLabels(scale);
      expect(labels.length).toEqual(21);
      expect(labels[0]).toEqual('{0}');
      expect(labels[labels.length - 1]).toEqual('{60}');
    });
  });

  it('should mark the ticks at the start of the major unit when ticks.major is enabled', function() {
    var scale = createScale({datasets: [{data: []}]}, {
      min: '2015-01-01T22:00:00',
      max: '2015-01-02T02:00:00',
      time: {
        unit: 'hour'
      },
      ticks: {
        major: {
          enabled: true
        }
      }
    });

    expect(scale.ticks.map(t => t.value)).toEqual([22, 23, 24, 25, 26].map(h => moment('2015-01-01T00:00:00').add(h, 'hour').valueOf()));
    expect(scale.ticks.map(t => t.major)).toEqual([false, false, true, false, false]);
  });

  it('should skip empty major intervals between sparse time labels', function() {
    const labels = [250, 1000, 60500, 61000, 120000];
    const scale = createScale({labels, datasets: []}, {
      time: {unit: 'millisecond'},
      ticks: {source: 'labels', autoSkip: false, major: {enabled: true}}
    });
    const add = vi.spyOn(scale._adapter, 'add');
    const ticks = scale.buildTicks();

    expect(ticks.map(t => t.value)).toEqual(labels);
    expect(ticks.map(t => t.major)).toEqual([false, true, false, true, true]);
    expect(add.mock.calls.length).toBeLessThanOrEqual(labels.length);
  });

  it('should get the correct label when time is specified as a string', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          xAxisID: 'x',
          data: [{x: '2015-01-01T20:00:00', y: 10}, {x: '2015-01-02T21:00:00', y: 3}]
        }],
      },
      options: {
        scales: {
          x: {
            type: 'time',
            position: 'bottom'
          },
        }
      }
    });

    var xScale = chart.scales.x;
    var controller = chart.getDatasetMeta(0).controller;
    var value = controller.getParsed(0)[xScale.id];
    expect(xScale.getLabelForValue(value)).toBeTruthy();
    expect(xScale.getLabelForValue(value)).toBe('Jan 1, 2015, 8:00:00 pm');
  });

  it('should get the correct label for a data value by format', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          xAxisID: 'x',
          data: [null, 10, 3]
        }],
        labels: ['2015-01-01T20:00:00', '2015-01-02T21:00:00', '2015-01-03T22:00:00', '2015-01-05T23:00:00', '2015-01-07T03:00', '2015-01-08T10:00', '2015-01-10T12:00'], // days
      },
      options: {
        scales: {
          x: {
            type: 'time',
            time: {
              unit: 'day',
              displayFormats: {
                day: 'YYYY-MM-DD'
              }
            },
            position: 'bottom',
            ticks: {
              source: 'labels',
              autoSkip: false
            }
          }
        }
      }
    });

    var xScale = chart.scales.x;
    for (const lbl of chart.data.labels) {
      var dd = xScale._adapter.parse(lbl);
      var parsed = lbl.split('T');
      expect(xScale.format(dd)).toBe(parsed[0]);
    }
    for (const lbl of chart.data.labels) {
      var mm = xScale._adapter.parse(lbl);
      var yearMonth = lbl.substring(0, 7);
      expect(xScale.format(mm, 'YYYY-MM')).toBe(yearMonth);
    }
  });

  it('should round to isoWeekday', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: [{x: '2020-04-12T20:00:00', y: 1}, {x: '2020-04-13T20:00:00', y: 2}]
        }]
      },
      options: {
        scales: {
          x: {
            type: 'time',
            ticks: {
              source: 'data'
            },
            time: {
              unit: 'week',
              round: 'week',
              isoWeekday: 1,
              displayFormats: {
                week: 'WW'
              }
            }
          },
        }
      }
    });

    expect(getLabels(chart.scales.x)).toEqual(['15', '16']);
  });

  it('should get the correct label for a timestamp', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          xAxisID: 'x',
          data: [
            // Normally (at least with the moment.js adapter), times would be in
            // the user's local time zone.  To allow for more stable tests, our
            // tests/index.js sets moment.js to use UTC; use `Z` here to match.
            {t: +new Date('2018-01-08 05:14:23.234Z'), y: 10},
            {t: +new Date('2018-01-09 06:17:43.426Z'), y: 3}
          ]
        }],
      },
      options: {
        parsing: {xAxisKey: 't'},
        scales: {
          x: {
            type: 'time',
            position: 'bottom'
          },
        }
      }
    });

    var xScale = chart.scales.x;
    var controller = chart.getDatasetMeta(0).controller;
    var label = xScale.getLabelForValue(controller.getParsed(0)[xScale.id]);
    expect(label).toEqual('Jan 8, 2018, 5:14:23 am');
  });

  it('should get the correct pixel for only one data in the dataset', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        labels: ['2016-05-27'],
        datasets: [{
          xAxisID: 'x',
          data: [5]
        }]
      },
      options: {
        scales: {
          x: {
            display: true,
            type: 'time'
          }
        }
      }
    });

    var xScale = chart.scales.x;
    var pixel = xScale.getPixelForValue(moment('2016-05-27').valueOf());

    expect(xScale.getValueForPixel(pixel)).toEqual(moment(chart.data.labels[0]).valueOf());
  });

  it('does not create a negative width chart when hidden', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: []
        }]
      },
      options: {
        scales: {
          x: {
            type: 'time',
            ticks: {
              min: moment().subtract(1, 'months'),
              max: moment(),
            }
          },
        },
        responsive: true,
      },
    }, {
      wrapper: {
        style: 'display: none',
      },
    });
    expect(chart.scales.y.width).toEqual(0);
    expect(chart.scales.y.maxWidth).toEqual(0);
    expect(chart.width).toEqual(0);
  });

  describe('when ticks.source', function() {
    // Test which timestamps are generated, including dates too close to display together.
    describe('is "labels"', function() {
      let chart;

      beforeEach(function() {
        chart = window.acquireChart({
          type: 'line',
          data: {
            labels: ['2017', '2019', '2020', '2025', '2042'],
            datasets: [{data: [0, 1, 2, 3, 4, 5]}]
          },
          options: {
            scales: {
              x: {
                type: 'time',
                time: {
                  parser: 'YYYY'
                },
                ticks: {
                  source: 'labels',
                  autoSkip: false
                }
              }
            }
          }
        });
      });

      it ('should generate ticks from "data.labels"', function() {
        var scale = chart.scales.x;

        expect(scale.min).toEqual(+moment('2017', 'YYYY'));
        expect(scale.max).toEqual(+moment('2042', 'YYYY'));
        expect(getLabels(scale)).toEqual([
          '2017', '2019', '2020', '2025', '2042']);
      });
      it ('should not add ticks for min and max if they extend the labels range', function() {
        var scale = chart.scales.x;
        var options = chart.options.scales.x;

        options.min = '2012';
        options.max = '2051';
        chart.update();

        expect(scale.min).toEqual(+moment('2012', 'YYYY'));
        expect(scale.max).toEqual(+moment('2051', 'YYYY'));
        expect(getLabels(scale)).toEqual([
          '2017', '2019', '2020', '2025', '2042']);
      });
      it ('should not duplicate ticks if min and max are the labels limits', function() {
        var scale = chart.scales.x;
        var options = chart.options.scales.x;

        options.min = '2017';
        options.max = '2042';
        chart.update();

        expect(scale.min).toEqual(+moment('2017', 'YYYY'));
        expect(scale.max).toEqual(+moment('2042', 'YYYY'));
        expect(getLabels(scale)).toEqual([
          '2017', '2019', '2020', '2025', '2042']);
      });
      it ('should correctly handle empty `data.labels` using "day" if `time.unit` is undefined`', function() {
        var scale = chart.scales.x;

        chart.data.labels = [];
        chart.update();

        expect(scale.min).toEqual(+moment().startOf('day'));
        expect(scale.max).toEqual(+moment().endOf('day') + 1);
        expect(getLabels(scale)).toEqual([]);
      });
      it ('should correctly handle empty `data.labels` using `time.unit`', function() {
        var scale = chart.scales.x;
        var options = chart.options.scales.x;

        options.time.unit = 'year';
        chart.data.labels = [];
        chart.update();

        expect(scale.min).toEqual(+moment().startOf('year'));
        expect(scale.max).toEqual(+moment().endOf('year') + 1);
        expect(getLabels(scale)).toEqual([]);
      });
    });

    describe('is "data"', function() {
      let chart;

      beforeEach(function() {
        chart = window.acquireChart({
          type: 'line',
          data: {
            labels: ['2017', '2019', '2020', '2025', '2042'],
            datasets: [
              {data: [0, 1, 2, 3, 4, 5]},
              {data: [
                {x: '2018', y: 6},
                {x: '2020', y: 7},
                {x: '2043', y: 8}
              ]}
            ]
          },
          options: {
            scales: {
              x: {
                type: 'time',
                time: {
                  parser: 'YYYY'
                },
                ticks: {
                  source: 'data',
                  autoSkip: false
                }
              }
            }
          }
        });
      });

      it ('should generate ticks from "datasets.data"', function() {
        var scale = chart.scales.x;

        expect(scale.min).toEqual(+moment('2017', 'YYYY'));
        expect(scale.max).toEqual(+moment('2043', 'YYYY'));
        expect(getLabels(scale)).toEqual([
          '2017', '2018', '2019', '2020', '2025', '2042', '2043']);
      });
      it ('should not add ticks for min and max if they extend the labels range', function() {
        var scale = chart.scales.x;
        var options = chart.options.scales.x;

        options.min = '2012';
        options.max = '2051';
        chart.update();

        expect(scale.min).toEqual(+moment('2012', 'YYYY'));
        expect(scale.max).toEqual(+moment('2051', 'YYYY'));
        expect(getLabels(scale)).toEqual([
          '2017', '2018', '2019', '2020', '2025', '2042', '2043']);
      });
      it ('should not duplicate ticks if min and max are the labels limits', function() {
        var scale = chart.scales.x;
        var options = chart.options.scales.x;

        options.min = '2017';
        options.max = '2043';
        chart.update();

        expect(scale.min).toEqual(+moment('2017', 'YYYY'));
        expect(scale.max).toEqual(+moment('2043', 'YYYY'));
        expect(getLabels(scale)).toEqual([
          '2017', '2018', '2019', '2020', '2025', '2042', '2043']);
      });
      it ('should correctly handle empty `data.labels` using "day" if `time.unit` is undefined`', function() {
        var scale = chart.scales.x;

        chart.data.labels = [];
        chart.update();

        expect(scale.min).toEqual(+moment('2018', 'YYYY'));
        expect(scale.max).toEqual(+moment('2043', 'YYYY'));
        expect(getLabels(scale)).toEqual([
          '2018', '2020', '2043']);
      });
      it ('should correctly handle empty `data.labels` and hidden datasets using `time.unit`', function() {
        var scale = chart.scales.x;
        var options = chart.options.scales.x;

        options.time.unit = 'year';
        chart.data.labels = [];
        var meta = chart.getDatasetMeta(1);
        meta.hidden = true;
        chart.update();

        expect(scale.min).toEqual(+moment().startOf('year'));
        expect(scale.max).toEqual(+moment().endOf('year') + 1);
        expect(getLabels(scale)).toEqual([]);
      });
    });
  });

  it.each([true, false])('should space shrinking millisecond gaps evenly (normalized=%s)', function(normalized) {
    const times = [0, 4, 7, 9, 10];
    const chart = window.acquireChart({
      type: 'line',
      data: {datasets: [{data: times.map((x, y) => ({x, y}))}]},
      options: {normalized, scales: {x: {type: 'timeseries'}}}
    });
    const scale = chart.scales.x;
    const points = chart.getDatasetMeta(0).data;

    times.forEach((time, index) => {
      const pixel = scale.left + scale.width * index / (times.length - 1);
      expect(points[index].x).toBeCloseToPixel(pixel);
      expect(scale.getValueForPixel(pixel)).toBeCloseTo(time);
    });
  });

  describe.each([true, false])('when normalized is %s and scale type', function(normalized) {
    describe('is "timeseries"', function() {
      let chart;

      beforeEach(function() {
        chart = window.acquireChart({
          type: 'line',
          data: {
            labels: ['2017', '2019', '2020', '2025', '2042'],
            datasets: [{data: [0, 1, 2, 3, 4]}]
          },
          options: {
            normalized,
            scales: {
              x: {
                type: 'timeseries',
                time: {
                  parser: 'YYYY'
                },
                ticks: {
                  source: 'labels'
                }
              },
              y: {
                display: false
              }
            }
          }
        });
      });

      it ('should space data out with the same gap, whatever their time values', function() {
        var scale = chart.scales.x;
        var start = scale.left;
        var slice = scale.width / 4;

        expect(scale.getPixelForValue(moment('2017').valueOf(), 0)).toBeCloseToPixel(start);
        expect(scale.getPixelForValue(moment('2019').valueOf(), 1)).toBeCloseToPixel(start + slice);
        expect(scale.getPixelForValue(moment('2020').valueOf(), 2)).toBeCloseToPixel(start + slice * 2);
        expect(scale.getPixelForValue(moment('2025').valueOf(), 3)).toBeCloseToPixel(start + slice * 3);
        expect(scale.getPixelForValue(moment('2042').valueOf(), 4)).toBeCloseToPixel(start + slice * 4);
      });
      it ('should add a step before if scale.min is before the first data', function() {
        var scale = chart.scales.x;
        var options = chart.options.scales.x;

        options.min = '2012';
        chart.update();

        var start = scale.left;
        var slice = scale.width / 5;

        expect(scale.getPixelForValue(moment('2017').valueOf(), 1)).toBeCloseToPixel(86);
        expect(scale.getPixelForValue(moment('2042').valueOf(), 5)).toBeCloseToPixel(start + slice * 5);
      });
      it ('should add a step after if scale.max is after the last data', function() {
        var scale = chart.scales.x;
        var options = chart.options.scales.x;

        options.max = '2050';
        chart.update();

        var start = scale.left;

        expect(scale.getPixelForValue(moment('2017').valueOf(), 0)).toBeCloseToPixel(start);
        expect(scale.getPixelForValue(moment('2042').valueOf(), 4)).toBeCloseToPixel(388);
      });
      it ('should add steps before and after if scale.min/max are outside the data range', function() {
        var scale = chart.scales.x;
        var options = chart.options.scales.x;

        options.min = '2012';
        options.max = '2050';
        chart.update();

        expect(scale.getPixelForValue(moment('2017').valueOf(), 1)).toBeCloseToPixel(71);
        expect(scale.getPixelForValue(moment('2042').valueOf(), 5)).toBeCloseToPixel(401);
      });
    });
    describe('is "time"', function() {
      let chart;

      beforeEach(function() {
        chart = window.acquireChart({
          type: 'line',
          data: {
            labels: ['2017', '2019', '2020', '2025', '2042'],
            datasets: [{data: [0, 1, 2, 3, 4, 5]}]
          },
          options: {
            scales: {
              x: {
                type: 'time',
                time: {
                  parser: 'YYYY'
                },
                ticks: {
                  source: 'labels'
                }
              },
              y: {
                display: false
              }
            }
          }
        });
      });

      it ('should space data out with a gap relative to their time values', function() {
        var scale = chart.scales.x;
        var start = scale.left;
        var slice = scale.width / (2042 - 2017);

        expect(scale.getPixelForValue(moment('2017').valueOf(), 0)).toBeCloseToPixel(start);
        expect(scale.getPixelForValue(moment('2019').valueOf(), 1)).toBeCloseToPixel(start + slice * (2019 - 2017));
        expect(scale.getPixelForValue(moment('2020').valueOf(), 2)).toBeCloseToPixel(start + slice * (2020 - 2017));
        expect(scale.getPixelForValue(moment('2025').valueOf(), 3)).toBeCloseToPixel(start + slice * (2025 - 2017));
        expect(scale.getPixelForValue(moment('2042').valueOf(), 4)).toBeCloseToPixel(start + slice * (2042 - 2017));
      });
      it ('should take in account scale min and max if outside the ticks range', function() {
        var scale = chart.scales.x;
        var options = chart.options.scales.x;

        options.min = '2012';
        options.max = '2050';
        chart.update();

        var start = scale.left;
        var slice = scale.width / (2050 - 2012);

        expect(scale.getPixelForValue(moment('2017').valueOf(), 0)).toBeCloseToPixel(start + slice * (2017 - 2012));
        expect(scale.getPixelForValue(moment('2019').valueOf(), 1)).toBeCloseToPixel(start + slice * (2019 - 2012));
        expect(scale.getPixelForValue(moment('2020').valueOf(), 2)).toBeCloseToPixel(start + slice * (2020 - 2012));
        expect(scale.getPixelForValue(moment('2025').valueOf(), 3)).toBeCloseToPixel(start + slice * (2025 - 2012));
        expect(scale.getPixelForValue(moment('2042').valueOf(), 4)).toBeCloseToPixel(start + slice * (2042 - 2012));
      });
    });
  });

  describe('when bounds', function() {
    describe('is "data"', function() {
      it ('should preserve the data range', function() {
        var chart = window.acquireChart({
          type: 'line',
          data: {
            labels: ['02/20 08:00', '02/21 09:00', '02/22 10:00', '02/23 11:00'],
            datasets: [{data: [0, 1, 2, 3, 4, 5]}]
          },
          options: {
            scales: {
              x: {
                type: 'time',
                bounds: 'data',
                time: {
                  parser: 'MM/DD HH:mm',
                  unit: 'day'
                }
              },
              y: {
                display: false
              }
            }
          }
        });

        var scale = chart.scales.x;

        expect(scale.min).toEqual(+moment('02/20 08:00', 'MM/DD HH:mm'));
        expect(scale.max).toEqual(+moment('02/23 11:00', 'MM/DD HH:mm'));
        expect(scale.getPixelForValue(moment('02/20 08:00', 'MM/DD HH:mm').valueOf())).toBeCloseToPixel(scale.left);
        expect(scale.getPixelForValue(moment('02/23 11:00', 'MM/DD HH:mm').valueOf())).toBeCloseToPixel(scale.left + scale.width);
        expect(getLabels(scale)).toEqual([
          'Feb 21', 'Feb 22', 'Feb 23']);
      });
    });

    describe('is "labels"', function() {
      it('should preserve the label range', function() {
        var chart = window.acquireChart({
          type: 'line',
          data: {
            labels: ['02/20 08:00', '02/21 09:00', '02/22 10:00', '02/23 11:00'],
            datasets: [{data: [0, 1, 2, 3, 4, 5]}]
          },
          options: {
            scales: {
              x: {
                type: 'time',
                bounds: 'ticks',
                time: {
                  parser: 'MM/DD HH:mm',
                  unit: 'day'
                }
              },
              y: {
                display: false
              }
            }
          }
        });

        var scale = chart.scales.x;
        var ticks = scale.getTicks();

        expect(scale.min).toEqual(ticks[0].value);
        expect(scale.max).toEqual(ticks[ticks.length - 1].value);
        expect(scale.getPixelForValue(moment('02/20 08:00', 'MM/DD HH:mm').valueOf())).toBeCloseToPixel(60);
        expect(scale.getPixelForValue(moment('02/23 11:00', 'MM/DD HH:mm').valueOf())).toBeCloseToPixel(426);
        expect(getLabels(scale)).toEqual([
          'Feb 20', 'Feb 21', 'Feb 22', 'Feb 23', 'Feb 24']);
      });
    });
  });

  describe('when min or max is the epoch', function() {
    ['time', 'timeseries'].forEach(function(type) {
      ['auto', 'data', 'labels'].forEach(function(source) {
        ['data', 'ticks'].forEach(function(bounds) {
          function createTimeScale(labels, options) {
            return window.acquireChart({
              type: 'line',
              data: {
                labels: labels,
                datasets: [{data: [1, 2]}]
              },
              options: {
                scales: {
                  x: {type: type, bounds: bounds, ticks: {source: source}, ...options}
                }
              }
            }).scales.x;
          }

          it('should use it for type "' + type + '", ticks.source "' + source + '" and bounds "' + bounds + '"', function() {
            const start = createTimeScale([1000, 2000], {min: 0});
            expect(start.min).toBe(0);
            expect(start.max).toBe(2000);

            const end = createTimeScale([-2000, -1000], {max: 0});
            expect(end.min).toBe(-2000);
            expect(end.max).toBe(0);
          });
        });
      });
    });
  });

  describe('when min and/or max are defined', function() {
    describe.each(['auto', 'data', 'labels'])('and ticks.source is "%s"', function(source) {
      describe.each(['data', 'ticks'])('and bounds "%s"', function(bounds) {
        let chart;

        beforeEach(function() {
          chart = window.acquireChart({
            type: 'line',
            data: {
              labels: ['02/20 08:00', '02/21 09:00', '02/22 10:00', '02/23 11:00'],
              datasets: [{data: [0, 1, 2, 3, 4, 5]}]
            },
            options: {
              scales: {
                x: {
                  type: 'time',
                  bounds: bounds,
                  time: {
                    parser: 'MM/DD HH:mm',
                    unit: 'day'
                  },
                  ticks: {
                    source: source
                  }
                },
                y: {
                  display: false
                }
              }
            }
          });
        });

        it ('should expand scale to the min/max range', function() {
          var scale = chart.scales.x;
          var options = chart.options.scales.x;
          var min = '02/19 07:00';
          var max = '02/24 08:00';
          var minMillis = +moment(min, 'MM/DD HH:mm');
          var maxMillis = +moment(max, 'MM/DD HH:mm');

          options.min = min;
          options.max = max;
          chart.update();

          expect(scale.min).toEqual(minMillis);
          expect(scale.max).toEqual(maxMillis);
          expect(scale.getPixelForValue(minMillis)).toBeCloseToPixel(scale.left);
          expect(scale.getPixelForValue(maxMillis)).toBeCloseToPixel(scale.left + scale.width);
          scale.getTicks().forEach(function(tick) {
            expect(tick.value >= minMillis).toBeTruthy();
            expect(tick.value <= maxMillis).toBeTruthy();
          });
        });
        it ('should shrink scale to the min/max range', function() {
          var scale = chart.scales.x;
          var options = chart.options.scales.x;
          var min = '02/21 07:00';
          var max = '02/22 20:00';
          var minMillis = +moment(min, 'MM/DD HH:mm');
          var maxMillis = +moment(max, 'MM/DD HH:mm');

          options.min = min;
          options.max = max;
          chart.update();

          expect(scale.min).toEqual(minMillis);
          expect(scale.max).toEqual(maxMillis);
          expect(scale.getPixelForValue(minMillis)).toBeCloseToPixel(scale.left);
          expect(scale.getPixelForValue(maxMillis)).toBeCloseToPixel(scale.left + scale.width);
          scale.getTicks().forEach(function(tick) {
            expect(tick.value >= minMillis).toBeTruthy();
            expect(tick.value <= maxMillis).toBeTruthy();
          });
        });
      });
    });
  });

  it.each([
    [false, undefined, [1, 3, 5, 9]],
    [true, undefined, [9, 5, 3, 1]],
    [true, [1, 2, 3, 4, 5, 7, 9], [1, 3, 5, 9]],
    [false, [1, 2, 5, 4, 3, 7, 9], [1, 5, 3, 9]]
  ])('should offset the ends after auto-skip (reverse: %s, custom ticks: %s)', function(reverse, days, expected) {
    const toTime = day => Date.UTC(2025, 0, day);
    const labels = [1, 2, 3, 4, 5, 7, 9].map(toTime);
    const chart = window.acquireChart({
      type: 'bar',
      data: {labels, datasets: [{data: [1, 2, 3, 4, 5, 6, 7]}]},
      options: {
        scales: {
          x: {
            type: 'time',
            reverse,
            offset: true,
            offsetAfterAutoskip: true,
            time: {unit: 'day'},
            ticks: {source: 'labels', maxTicksLimit: 4},
            afterBuildTicks(scale) {
              if (days) {
                scale.ticks = days.map(day => ({value: toTime(day)}));
              }
            }
          }
        }
      }
    });
    const scale = chart.scales.x;
    const [first, second, previous, last] = [1, 3, 5, 9].map(day => scale.getPixelForValue(toTime(day)));
    const [start, end] = reverse ? [scale.right, scale.left] : [scale.left, scale.right];

    expect(scale.ticks.map(tick => tick.value)).toEqual(expected.map(toTime));
    expect(Math.abs(first - start)).toBeCloseToPixel(Math.abs(second - first) / 2);
    expect(Math.abs(end - last)).toBeCloseToPixel(Math.abs(last - previous) / 2);
  });

  describe.each(['auto', 'data', 'labels'])('when ticks.source is "%s"', function(source) {
    describe.each(['timeseries', 'time'])('and scale type is "%s"', function(type) {
      let chart;

      beforeEach(function() {
        chart = window.acquireChart({
          type: 'line',
          data: {
            labels: ['2017', '2018', '2019', '2020', '2021'],
            datasets: [{data: [0, 1, 2, 3, 4]}]
          },
          options: {
            scales: {
              x: {
                type: type,
                time: {
                  parser: 'YYYY',
                  unit: 'year'
                },
                ticks: {
                  source: source
                }
              }
            }
          }
        });
      });

      it ('should not add offset from the edges', function() {
        var scale = chart.scales.x;

        expect(scale.getPixelForValue(moment('2017').valueOf())).toBeCloseToPixel(scale.left);
        expect(scale.getPixelForValue(moment('2021').valueOf())).toBeCloseToPixel(scale.left + scale.width);
      });

      it ('should add offset from the edges if offset is true', function() {
        var scale = chart.scales.x;
        var options = chart.options.scales.x;

        options.offset = true;
        chart.update();

        var numTicks = scale.ticks.length;
        var firstTickInterval = scale.getPixelForTick(1) - scale.getPixelForTick(0);
        var lastTickInterval = scale.getPixelForTick(numTicks - 1) - scale.getPixelForTick(numTicks - 2);

        expect(scale.getPixelForValue(moment('2017').valueOf())).toBeCloseToPixel(scale.left + firstTickInterval / 2);
        expect(scale.getPixelForValue(moment('2021').valueOf())).toBeCloseToPixel(scale.left + scale.width - lastTickInterval / 2);
      });

      it ('should not add offset if min and max extend the labels range', function() {
        var scale = chart.scales.x;
        var options = chart.options.scales.x;

        options.min = '2012';
        options.max = '2051';
        chart.update();

        expect(scale.getPixelForValue(moment('2012').valueOf())).toBeCloseToPixel(scale.left);
        expect(scale.getPixelForValue(moment('2051').valueOf())).toBeCloseToPixel(scale.left + scale.width);
      });
    });
  });

  it ('should handle offset when there are more data points than ticks', function() {
    const chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [{x: 631180800000, y: '31.84'}, {x: 631267200000, y: '30.89'}, {x: 631353600000, y: '33.00'}, {x: 631440000000, y: '33.52'}, {x: 631526400000, y: '32.24'}, {x: 631785600000, y: '32.74'}, {x: 631872000000, y: '31.45'}, {x: 631958400000, y: '32.60'}, {x: 632044800000, y: '31.77'}, {x: 632131200000, y: '32.45'}, {x: 632390400000, y: '31.13'}, {x: 632476800000, y: '31.82'}, {x: 632563200000, y: '30.81'}, {x: 632649600000, y: '30.07'}, {x: 632736000000, y: '29.31'}, {x: 632995200000, y: '29.82'}, {x: 633081600000, y: '30.20'}, {x: 633168000000, y: '30.78'}, {x: 633254400000, y: '30.72'}, {x: 633340800000, y: '31.62'}, {x: 633600000000, y: '30.64'}, {x: 633686400000, y: '32.36'}, {x: 633772800000, y: '34.66'}, {x: 633859200000, y: '33.96'}, {x: 633945600000, y: '34.20'}, {x: 634204800000, y: '32.20'}, {x: 634291200000, y: '32.44'}, {x: 634377600000, y: '32.72'}, {x: 634464000000, y: '32.95'}, {x: 634550400000, y: '32.95'}, {x: 634809600000, y: '30.88'}, {x: 634896000000, y: '29.44'}, {x: 634982400000, y: '29.36'}, {x: 635068800000, y: '28.84'}, {x: 635155200000, y: '30.85'}, {x: 635414400000, y: '32.00'}, {x: 635500800000, y: '32.74'}, {x: 635587200000, y: '33.16'}, {x: 635673600000, y: '34.73'}, {x: 635760000000, y: '32.89'}, {x: 636019200000, y: '32.41'}, {x: 636105600000, y: '31.15'}, {x: 636192000000, y: '30.63'}, {x: 636278400000, y: '29.60'}, {x: 636364800000, y: '29.31'}, {x: 636624000000, y: '29.83'}, {x: 636710400000, y: '27.97'}, {x: 636796800000, y: '26.18'}, {x: 636883200000, y: '26.06'}, {x: 636969600000, y: '26.34'}, {x: 637228800000, y: '27.75'}, {x: 637315200000, y: '29.05'}, {x: 637401600000, y: '28.82'}, {x: 637488000000, y: '29.43'}, {x: 637574400000, y: '29.53'}, {x: 637833600000, y: '28.50'}, {x: 637920000000, y: '28.87'}, {x: 638006400000, y: '28.11'}, {x: 638092800000, y: '27.79'}, {x: 638179200000, y: '28.18'}, {x: 638438400000, y: '28.27'}, {x: 638524800000, y: '28.29'}, {x: 638611200000, y: '29.63'}, {x: 638697600000, y: '29.13'}, {x: 638784000000, y: '26.57'}, {x: 639039600000, y: '27.19'}, {x: 639126000000, y: '27.48'}, {x: 639212400000, y: '27.79'}, {x: 639298800000, y: '28.48'}, {x: 639385200000, y: '27.88'}, {x: 639644400000, y: '25.63'}, {x: 639730800000, y: '25.02'}, {x: 639817200000, y: '25.26'}, {x: 639903600000, y: '25.00'}, {x: 639990000000, y: '26.23'}, {x: 640249200000, y: '26.22'}, {x: 640335600000, y: '26.36'}, {x: 640422000000, y: '25.45'}, {x: 640508400000, y: '24.62'}, {x: 640594800000, y: '26.65'}, {x: 640854000000, y: '26.28'}, {x: 640940400000, y: '27.25'}, {x: 641026800000, y: '25.93'}],
          backgroundColor: '#ff6666'
        }]
      },
      options: {
        scales: {
          x: {
            type: 'timeseries',
            offset: true,
            ticks: {
              source: 'data',
              autoSkip: true,
              autoSkipPadding: 0,
              maxRotation: 0
            }
          },
          y: {
            type: 'linear',
            border: {
              display: false
            }
          }
        }
      },
      plugins: {
        legend: false
      }
    });
    const scale = chart.scales.x;
    expect(scale.getPixelForDecimal(0)).toBeCloseToPixel(29);
    expect(scale.getPixelForDecimal(1.0)).toBeCloseToPixel(512);
  });

  describe.each(['timeseries', 'time'])('with a "%s" scale', function(type) {
    it.each([[null], [''], ['n/a']])('should leave the label %j out of the range', function(label) {
      const chart = window.acquireChart({
        type: 'line',
        data: {
          labels: ['2015-01-01', label, '2015-01-02'],
          datasets: [{data: [1, 2, 3]}]
        },
        options: {
          scales: {
            x: {type}
          }
        }
      });
      const scale = chart.scales.x;

      expect(scale.min).toEqual(+moment('2015-01-01'));
      expect(scale.max).toEqual(+moment('2015-01-02'));
      expect(scale.getLabelTimestamps()).toEqual([scale.min, scale.max]);
    });
  });

  it.each(['timeseries', 'time'])('should skip points without a time on a "%s" scale', function(type) {
    const chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: [{x: '2015-01-01', y: 1}, {x: null, y: 2}, {x: '2015-01-02', y: 3}]
        }]
      },
      options: {
        scales: {
          x: {type}
        }
      }
    });

    expect(chart.scales.x.getPixelForValue(null)).toBeNaN();
    expect(chart.getDatasetMeta(0).data.map(point => point.skip)).toEqual([false, true, false]);
  });

  it.each(['timeseries', 'time'])('should draw the dated bars with a null label on a "%s" scale', function(type) {
    const chart = window.acquireChart({
      type: 'bar',
      data: {labels: ['2015-01-01', null, '2015-01-02'], datasets: [{data: [1, 2, 3]}]},
      options: {scales: {x: {type}}}
    });
    const points = chart.getDatasetMeta(0).data;

    expect(Number.isFinite(points[0].x)).toBe(true);
    expect(Number.isFinite(points[2].x)).toBe(true);
  });

  it('should invert getPixelForValue when the axis has asymmetric offsets', function() {
    // Irregularly spaced labels so the first and last gaps differ, giving
    // offsets.start !== offsets.end once offset is enabled.
    var chart = window.acquireChart({
      type: 'line',
      data: {
        labels: [
          '2015-01-01T00:00:00',
          '2015-01-01T06:00:00',
          '2015-01-02T00:00:00',
          '2015-01-05T00:00:00'
        ],
        datasets: [{data: [1, 2, 3, 4]}]
      },
      options: {
        scales: {
          x: {
            type: 'time',
            offset: true,
            time: {unit: 'hour'},
            ticks: {source: 'labels'}
          }
        }
      }
    }, {canvas: {width: 600, height: 200}});

    var scale = chart.scales.x;
    // Guard the premise of the test: the offsets really are asymmetric here.
    expect(scale._offsets.start).not.toEqual(scale._offsets.end);

    // getValueForPixel is the inverse of getPixelForValue, so a round trip
    // through an interior value should return that value.
    var value = moment('2015-01-02T00:00:00').valueOf();
    expect(scale.getValueForPixel(scale.getPixelForValue(value))).toBeCloseToTime({
      value: moment(value),
      unit: 'hour'
    });
  });

  describe.each(['data', 'labels'])('when ticks.source is "%s"', function(source) {
    describe.each(['timeseries', 'time'])('and scale type is "%s"', function(type) {
      let chart;

      beforeEach(function() {
        chart = window.acquireChart({
          type: 'line',
          data: {
            labels: ['2017', '2019', '2020', '2025', '2042'],
            datasets: [{data: [0, 1, 2, 3, 4, 5]}]
          },
          options: {
            scales: {
              x: {
                id: 'x',
                type: type,
                time: {
                  parser: 'YYYY'
                },
                ticks: {
                  source: source
                }
              }
            }
          }
        });
      });

      it ('should add offset if min and max extend the labels range and offset is true', function() {
        var scale = chart.scales.x;
        var options = chart.options.scales.x;

        options.min = '2012';
        options.max = '2051';
        options.offset = true;
        chart.update();

        // Offsets use the original timestamps even when a label was skipped.
        var firstTickInterval = scale.getPixelForValue(+moment('2019')) - scale.getPixelForValue(+moment('2017'));
        var lastTickInterval = scale.getPixelForValue(+moment('2042')) - scale.getPixelForValue(+moment('2025'));
        expect(scale.getPixelForValue(moment('2012').valueOf())).toBeCloseToPixel(scale.left + firstTickInterval / 2);
        expect(scale.getPixelForValue(moment('2051').valueOf())).toBeCloseToPixel(scale.left + scale.width - lastTickInterval / 2);
      });
    });
  });

  describe('Deprecations', function() {
    describe('options.time.displayFormats', function() {
      it('should generate defaults from adapter presets', function() {
        var chart = window.acquireChart({
          type: 'line',
          data: {},
          options: {
            scales: {
              x: {
                type: 'time'
              }
            }
          }
        });

        // NOTE: the test suite is configured to use moment
        var expected = {
          datetime: 'MMM D, YYYY, h:mm:ss a',
          millisecond: 'h:mm:ss.SSS a',
          second: 'h:mm:ss a',
          minute: 'h:mm a',
          hour: 'hA',
          day: 'MMM D',
          week: 'll',
          month: 'MMM YYYY',
          quarter: '[Q]Q - YYYY',
          year: 'YYYY'
        };

        expect(chart.scales.x.options.time.displayFormats).toEqual(expected);
        expect(chart.options.scales.x.time.displayFormats).toEqual(expected);
      });

      it('should merge user formats with adapter presets', function() {
        var chart = window.acquireChart({
          type: 'line',
          data: {},
          options: {
            scales: {
              x: {
                type: 'time',
                time: {
                  displayFormats: {
                    millisecond: 'foo',
                    hour: 'bar',
                    month: 'bla'
                  }
                }
              }
            }
          }
        });

        // NOTE: the test suite is configured to use moment
        var expected = {
          datetime: 'MMM D, YYYY, h:mm:ss a',
          millisecond: 'foo',
          second: 'h:mm:ss a',
          minute: 'h:mm a',
          hour: 'bar',
          day: 'MMM D',
          week: 'll',
          month: 'bla',
          quarter: '[Q]Q - YYYY',
          year: 'YYYY'
        };

        expect(chart.scales.x.options.time.displayFormats).toEqual(expected);
        expect(chart.options.scales.x.time.displayFormats).toEqual(expected);
      });
    });
  });

  it('should pass chart options to date adapter', function() {
    let chartOptions;

    Chart._adapters._date.override({
      init(options) {
        chartOptions = options;
      }
    });

    var chart = window.acquireChart({
      type: 'line',
      data: {},
      options: {
        locale: 'es',
        scales: {
          x: {
            type: 'time'
          },
        }
      }
    });

    expect(chartOptions).toEqual(chart.options);
  });

  it('should pass timestamp to ticks callback', () => {
    let callbackValue;
    window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          xAxisID: 'x',
          data: [0, 0]
        }],
        labels: ['2015-01-01T20:00:00', '2015-01-01T20:01:00']
      },
      options: {
        scales: {
          x: {
            type: 'time',
            ticks: {
              callback(value) {
                callbackValue = value;
                return value;
              }
            }
          }
        }
      }
    });

    expect(typeof callbackValue).toBe('number');
  });

  it('should mark the major ticks on a reversed scale', function() {
    var scale = createScale({datasets: [{data: []}]}, {
      min: '2015-01-01T22:00:00',
      max: '2015-01-02T02:00:00',
      reverse: true,
      time: {
        unit: 'hour'
      },
      ticks: {
        major: {
          enabled: true
        }
      }
    });

    expect(scale.ticks.map(t => t.value)).toEqual([26, 25, 24, 23, 22].map(h => moment('2015-01-01T00:00:00').add(h, 'hour').valueOf()));
    expect(scale.ticks.map(t => t.major)).toEqual([false, false, true, false, false]);
  });

  describe('auto-skipping clustered dates', function() {
    const dates = ['2021-01-20', '2021-01-21', '2021-01-22', '2021-05-10', '2021-12-10'];

    it('should keep one label per cluster and the distant data ticks', function() {
      const scale = createScale({
        datasets: [{data: dates.map((x, y) => ({x, y}))}]
      }, {
        time: {unit: 'day'},
        ticks: {source: 'data', maxRotation: 0}
      });

      expect(getLabels(scale)).toEqual(['Jan 20', 'May 10', 'Dec 10']);
    });

    it('should keep the same dates in reverse order on a reversed axis', function() {
      const scale = createScale({labels: dates}, {
        reverse: true,
        time: {unit: 'day'},
        ticks: {source: 'labels', maxRotation: 0}
      });

      expect(getLabels(scale)).toEqual(['Dec 10', 'May 10', 'Jan 20']);
    });

    it('should prefer a major tick over a nearby minor tick', function() {
      const scale = createScale({labels: ['2021-01-31', '2021-02-01', '2021-02-02', '2021-12-10']}, {
        time: {unit: 'day'},
        ticks: {source: 'labels', major: {enabled: true}, maxRotation: 0}
      });

      expect(scale.ticks.map(t => t.value)).toEqual([+moment('2021-02-01'), +moment('2021-12-10')]);
    });

    it('should keep short labels that fit even with a wider label elsewhere', function() {
      const scale = createScale({labels: ['2021-01-01', '2021-01-08', '2021-04-10']}, {
        time: {unit: 'day'},
        ticks: {
          source: 'labels',
          maxRotation: 0,
          callback: (value, index) => ['A', 'B', 'A wider label'][index]
        }
      });

      expect(getLabels(scale)).toEqual(['A', 'B', 'A wider label']);
    });

    it.each([0, 5])('should keep labels that are only closer than the padding at %i degrees', function(rotation) {
      const scale = createScale({labels: ['2021-01-01', '2021-01-25', '2021-12-31']}, {
        time: {unit: 'day'},
        ticks: {
          source: 'labels',
          autoSkipPadding: 20,
          minRotation: rotation,
          maxRotation: rotation,
          callback: (value, index) => `000${index}`
        }
      }, {width: 600});

      expect(getLabels(scale)).toEqual(['0000', '0001', '0002']);
    });

    it.each([0, 5])('should not measure against a wide label that was skipped at %i degrees', function(rotation) {
      const labels = ['01-05', '01-09', '01-13', '01-20', '01-25', '02-01', '02-09', '02-20', '03-06'].map(d => `2021-${d}`);
      const scale = createScale({labels}, {
        time: {unit: 'day'},
        ticks: {
          source: 'labels',
          minRotation: rotation,
          maxRotation: rotation,
          callback: (value, index) => index === 5 ? 'February 2021' : moment(labels[index]).format('D')
        }
      }, {width: 600});

      expect(getLabels(scale)).toEqual(['5', '13', '25', '9', '6']);
    });

    it('should skip clustered timeseries labels when there are more timestamps than labels', function() {
      const day = n => +moment('2021-01-01').add(n, 'days');
      const labels = [0, 1, 2, 200].map(day);
      const data = Array.from({length: 60}, (_, y) => ({x: day(y + 3), y}));
      const scale = createScale({labels, datasets: [{data}]}, {
        type: 'timeseries',
        time: {unit: 'day'},
        ticks: {source: 'labels', maxRotation: 0}
      });

      expect(getLabels(scale)).toEqual(['Jan 1', 'Jul 20']);
    });

    it('should measure a wide label outside the initial sample', function() {
      const scale = createScale({labels: ['2021-01-01', '2021-01-20', '2021-07-15', '2021-12-31']}, {
        time: {unit: 'day'},
        ticks: {
          source: 'labels',
          maxRotation: 0,
          sampleSize: 2,
          callback: value => moment(value).date() === 20 ? 'A much wider label' : moment(value).format('D')
        }
      });

      expect(getLabels(scale)).toEqual(['1', '15', '31']);
    });

    it('should skip nearby dates when labels are sampled and limited', function() {
      const scale = createScale({labels: dates.concat('2021-12-11')}, {
        time: {unit: 'day'},
        ticks: {source: 'labels', sampleSize: 5, maxTicksLimit: 3, maxRotation: 0}
      });

      expect(getLabels(scale)).toEqual(['Jan 20', 'Dec 10']);
      expect(scale._getLabelSizes().last.width).toBeGreaterThan(0);
    });

    it('should measure the labels kept after sampling', function() {
      const scale = createScale({labels: ['2021-01-01', '2021-01-02', '2021-05-01', '2021-06-01', '2021-10-01', '2021-12-01']}, {
        time: {unit: 'day'},
        ticks: {source: 'labels', sampleSize: 2, maxTicksLimit: 3, maxRotation: 0}
      });

      expect(getLabels(scale)).toEqual(['Jan 1', 'May 1', 'Oct 1']);
      expect(scale._getLabelSizes().last.width).toBeGreaterThan(0);
    });

    it('should leave room for labels when offsets change after skipping', function() {
      const day = 86400000;
      const scale = createScale({labels: [0, 1, 50, 61, 100, 101].map(d => d * day)}, {
        offset: true,
        offsetAfterAutoskip: true,
        time: {unit: 'day'},
        ticks: {source: 'labels', maxRotation: 0, callback: () => '00000'}
      });

      expect(scale.ticks.length).toBeGreaterThan(2);
      for (let i = 1; i < scale.ticks.length; i++) {
        expect(scale.getPixelForTick(i) - scale.getPixelForTick(i - 1)).toBeGreaterThanOrEqual(scale._tickSize());
      }
    });

    it('should keep all the dates when autoSkip is disabled', function() {
      const scale = createScale({labels: dates}, {
        time: {unit: 'day'},
        ticks: {source: 'labels', autoSkip: false, maxRotation: 0}
      });

      expect(getLabels(scale)).toEqual(['Jan 20', 'Jan 21', 'Jan 22', 'May 10', 'Dec 10']);
    });
  });

  // The time scale has no value range for its ticks to cover: the labels
  // that fit are counted over the whole axis.
  it('should keep the same labels when it skips labels', function() {
    var scale = createScale({
      datasets: [{data: [{x: '2021-08-04', y: 1}, {x: '2021-09-02', y: 2}]}]
    }, {
      min: '2021-08-04',
      max: '2021-09-02',
      time: {unit: 'day'},
      ticks: {source: 'auto', maxRotation: 0}
    }, {width: 200, height: 100});

    expect(getLabels(scale)).toEqual(['Aug 4', 'Aug 12', 'Aug 20', 'Aug 28']);
  });
});
