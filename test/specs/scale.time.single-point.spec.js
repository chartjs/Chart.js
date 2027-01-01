describe('Time scale single point tests', function() {
  it('should not create extra ticks for a single timeseries point', function() {
    var timestamp = moment.utc('2023-01-15T00:00:00').valueOf();
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [{x: timestamp, y: 4}]
        }]
      },
      options: {
        scales: {
          x: {
            type: 'timeseries',
            ticks: {
              source: 'data'
            }
          }
        }
      }
    });

    var scale = chart.scales.x;
    expect(scale.ticks.map(function(tick) {
      return tick.value;
    })).toEqual([timestamp]);

    var pixel = scale.getPixelForValue(timestamp);
    expect(isFinite(pixel)).toBe(true);
    expect(pixel).toBeGreaterThan(scale.left);
    expect(pixel).toBeLessThan(scale.right);
  });

  it('should keep timeseries ticks at user bounds outside the data', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        labels: ['2017', '2019'],
        datasets: [{data: [1, 2]}]
      },
      options: {
        scales: {
          x: {
            type: 'timeseries',
            min: '2012',
            max: '2025',
            time: {
              parser: 'YYYY'
            },
            ticks: {
              source: 'data'
            }
          }
        }
      }
    });

    expect(chart.scales.x.ticks.map(function(tick) {
      return +tick.value;
    })).toEqual([
      +moment('2012', 'YYYY'),
      +moment('2017', 'YYYY'),
      +moment('2019', 'YYYY'),
      +moment('2025', 'YYYY')
    ]);
  });

  it('should keep timeseries ticks at user bounds inside the data', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: [
            {x: Date.UTC(2023, 0, 1), y: 1},
            {x: Date.UTC(2023, 0, 10), y: 2}
          ]
        }]
      },
      options: {
        scales: {
          x: {
            type: 'timeseries',
            min: Date.UTC(2023, 0, 4),
            max: Date.UTC(2023, 0, 6),
            ticks: {
              source: 'data',
              autoSkip: false
            }
          }
        }
      }
    });

    expect(chart.scales.x.ticks.map(function(tick) {
      return +tick.value;
    })).toEqual([
      Date.UTC(2023, 0, 4),
      Date.UTC(2023, 0, 6)
    ]);
  });

  it('should keep a finite inside pixel for a single timeseries point with bounds ticks', function() {
    var timestamp = moment.utc('2023-01-15T00:00:00').valueOf();
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [{x: timestamp, y: 4}]
        }]
      },
      options: {
        scales: {
          x: {
            type: 'timeseries',
            bounds: 'ticks',
            ticks: {
              source: 'data'
            }
          }
        }
      }
    });

    var scale = chart.scales.x;
    expect(scale.ticks.map(function(tick) {
      return tick.value;
    })).toEqual([timestamp]);
    expect([scale.min - timestamp, scale.max - timestamp]).toEqual([-1, 1]);

    var pixel = scale.getPixelForValue(timestamp);
    expect(isFinite(pixel)).toBe(true);
    expect(pixel).toBeGreaterThan(scale.left);
    expect(pixel).toBeLessThan(scale.right);
  });

  it('should keep a finite inside pixel for a single timeseries label with ticks source labels', function() {
    var label = +moment('2023', 'YYYY');
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        labels: ['2023'],
        datasets: [{data: [4]}]
      },
      options: {
        scales: {
          x: {
            type: 'timeseries',
            bounds: 'ticks',
            time: {
              parser: 'YYYY'
            },
            ticks: {
              source: 'labels'
            }
          }
        }
      }
    });

    var scale = chart.scales.x;
    expect(scale.ticks.map(function(tick) {
      return +tick.value;
    })).toEqual([label]);

    var pixel = scale.getPixelForValue(label);
    expect(isFinite(pixel)).toBe(true);
    expect(pixel).toBeGreaterThan(scale.left);
    expect(pixel).toBeLessThan(scale.right);
  });

  it('should generate min and max ticks for a timeseries scale with no data', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{data: []}]
      },
      options: {
        scales: {
          x: {
            type: 'timeseries'
          }
        }
      }
    });

    var scale = chart.scales.x;
    expect(scale.ticks.map(function(tick) {
      return +tick.value;
    })).toEqual([scale.min, scale.max]);
  });

  it.each(['time', 'timeseries'])('should keep finite limits for a %s scale with bounds ticks, ticks source labels, and no data', function(type) {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{data: []}]
      },
      options: {
        scales: {
          x: {
            type: type,
            bounds: 'ticks',
            ticks: {
              source: 'labels'
            }
          }
        }
      }
    });

    var scale = chart.scales.x;
    expect(isFinite(scale.min) && isFinite(scale.max)).toBe(true);
  });

  it('should keep one tick when a timeseries min equals its single timestamp', function() {
    var timestamp = moment.utc('2023-01-15T00:00:00').valueOf();
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [{x: timestamp, y: 4}]
        }]
      },
      options: {
        scales: {
          x: {
            type: 'timeseries',
            min: timestamp,
            ticks: {
              source: 'data'
            }
          }
        }
      }
    });

    expect(chart.scales.x.ticks.map(function(tick) {
      return tick.value;
    })).toEqual([timestamp]);
  });

  it('should keep one tick when a timeseries max equals its single timestamp', function() {
    var timestamp = moment.utc('2023-01-15T00:00:00').valueOf();
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [{x: timestamp, y: 4}]
        }]
      },
      options: {
        scales: {
          x: {
            type: 'timeseries',
            max: timestamp,
            ticks: {
              source: 'data'
            }
          }
        }
      }
    });

    expect(chart.scales.x.ticks.map(function(tick) {
      return tick.value;
    })).toEqual([timestamp]);
  });

  it('should keep a finite inside pixel for a single time point with bounds ticks', function() {
    var timestamp = moment.utc('2023-01-15T00:00:00').valueOf();
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [{x: timestamp, y: 4}]
        }]
      },
      options: {
        scales: {
          x: {
            type: 'time',
            bounds: 'ticks',
            ticks: {
              source: 'data'
            }
          }
        }
      }
    });

    var scale = chart.scales.x;
    expect(scale.ticks.map(function(tick) {
      return tick.value;
    })).toEqual([timestamp]);
    expect([scale.min - timestamp, scale.max - timestamp]).toEqual([-1, 1]);

    var pixel = scale.getPixelForValue(timestamp);
    expect(isFinite(pixel)).toBe(true);
    expect(pixel).toBeGreaterThan(scale.left);
    expect(pixel).toBeLessThan(scale.right);
  });

  it('should keep a finite inside pixel for a single time label with ticks source labels', function() {
    var label = +moment('2023', 'YYYY');
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        labels: ['2023'],
        datasets: [{data: [4]}]
      },
      options: {
        scales: {
          x: {
            type: 'time',
            bounds: 'ticks',
            time: {
              parser: 'YYYY'
            },
            ticks: {
              source: 'labels'
            }
          }
        }
      }
    });

    var scale = chart.scales.x;
    expect(scale.ticks.map(function(tick) {
      return +tick.value;
    })).toEqual([label]);

    var pixel = scale.getPixelForValue(label);
    expect(isFinite(pixel)).toBe(true);
    expect(pixel).toBeGreaterThan(scale.left);
    expect(pixel).toBeLessThan(scale.right);
  });

  it('should keep a ticks range when a timeseries min excludes the only point', function() {
    var timestamp = moment.utc('2023-01-15T00:00:00').valueOf();
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [{x: timestamp, y: 4}]
        }]
      },
      options: {
        scales: {
          x: {
            type: 'timeseries',
            bounds: 'ticks',
            min: timestamp + 1000,
            ticks: {
              source: 'data'
            }
          }
        }
      }
    });

    var scale = chart.scales.x;
    expect(scale.min).toBe(timestamp + 1000);
    expect(scale.max).toBe(timestamp + 1001);
    expect(scale.ticks.map(function(tick) {
      return tick.value;
    })).toEqual([timestamp + 1000]);
  });

  it('should keep a ticks range when a timeseries max excludes the only point', function() {
    var timestamp = moment.utc('2023-01-15T00:00:00').valueOf();
    var chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: [{x: timestamp, y: 4}]
        }]
      },
      options: {
        scales: {
          x: {
            type: 'timeseries',
            bounds: 'ticks',
            max: timestamp - 1000,
            ticks: {
              source: 'data'
            }
          }
        }
      }
    });

    var scale = chart.scales.x;
    expect(scale.min).toBe(timestamp - 1001);
    expect(scale.max).toBe(timestamp - 1000);
    expect(scale.ticks.map(function(tick) {
      return tick.value;
    })).toEqual([timestamp - 1000]);
  });

  it('should render a timeseries point at the epoch with explicit zero bounds', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{data: [{x: 0, y: 4}]}]
      },
      options: {
        scales: {
          x: {
            type: 'timeseries',
            bounds: 'ticks',
            min: 0,
            max: 0,
            ticks: {
              source: 'data',
              autoSkip: false
            }
          }
        }
      }
    });

    var scale = chart.scales.x;
    expect(scale.ticks.map(function(tick) {
      return tick.value;
    })).toEqual([0]);

    var pixel = scale.getPixelForValue(0);
    expect(isFinite(pixel)).toBe(true);
    expect(pixel).toBeGreaterThan(scale.left);
    expect(pixel).toBeLessThan(scale.right);
  });

  it('should keep a timeseries range widened by afterDataLimits', function() {
    var timestamp = moment.utc('2023-01-15T00:00:00').valueOf();
    var day = 24 * 60 * 60 * 1000;
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{data: [{x: timestamp, y: 4}]}]
      },
      options: {
        scales: {
          x: {
            type: 'timeseries',
            bounds: 'ticks',
            ticks: {
              source: 'data'
            },
            afterDataLimits: function(scale) {
              scale.min = timestamp - 2 * day;
              scale.max = timestamp + 2 * day;
            }
          }
        }
      }
    });

    expect(chart.scales.x.ticks.map(function(tick) {
      return tick.value;
    })).toEqual([
      timestamp - 2 * day,
      timestamp,
      timestamp + 2 * day
    ]);
  });

  describe('with bounds next to the only timestamp', function() {
    var timestamp = Date.UTC(2023, 0, 15);

    describe.each(['time', 'timeseries'])('with a bar on a %s scale', function(type) {
      describe.each(['min', 'max'])('with a bar at %s', function(bound) {
        it.each(['auto', 'data'])('should fit the only visible bar with %s ticks', function(source) {
          const data = [{x: timestamp, y: 3}];
          if (source === 'data') {
            const step = bound === 'min' ? -1 : 1;
            data.push({x: timestamp + step, y: 3}, {x: timestamp + 2 * step, y: 3});
          }
          const chart = window.acquireChart({
            type: 'bar',
            data: {datasets: [{data}]},
            options: {scales: {x: {type, bounds: 'ticks', [bound]: timestamp, ticks: {source}}}}
          });
          const scale = chart.scales.x;
          const [bar, excluded] = chart.getDatasetMeta(0).data;

          expect(scale[bound]).toBe(timestamp);
          expect(bar.x - bar.width / 2).toBeGreaterThanOrEqual(scale.left);
          expect(bar.x + bar.width / 2).toBeLessThanOrEqual(scale.right);
          expect(scale.getValueForPixel(bar.x)).toBe(timestamp);
          if (excluded) {
            if (bound === 'min') {
              expect(excluded.x + excluded.width / 2).toBeLessThanOrEqual(scale.left);
            } else {
              expect(excluded.x - excluded.width / 2).toBeGreaterThanOrEqual(scale.right);
            }
          }
        });
      });
    });

    function createScale(options) {
      return window.acquireChart({
        type: 'line',
        data: {
          labels: [timestamp],
          datasets: [{data: [4]}]
        },
        options: {
          scales: {
            x: options
          }
        }
      }).scales.x;
    }

    function getOffsets(scale) {
      return scale.ticks.map(function(tick) {
        return tick.value - timestamp;
      });
    }

    it.each([
      {type: 'time', bound: 'min'},
      {type: 'time', bound: 'max'},
      {type: 'timeseries', bound: 'min'},
      {type: 'timeseries', bound: 'max'}
    ])('should not cut off a single bar at $bound on a $type scale', function({type, bound}) {
      var chart = window.acquireChart({
        type: 'bar',
        data: {
          datasets: [{data: [{x: timestamp, y: 4}]}]
        },
        options: {
          scales: {
            x: {type, time: {unit: 'day'}, [bound]: timestamp}
          }
        }
      });
      var scale = chart.scales.x;
      var bar = chart.getDatasetMeta(0).data[0];

      expect(bar.x - bar.width / 2).toBeGreaterThanOrEqual(scale.left);
      expect(bar.x + bar.width / 2).toBeLessThanOrEqual(scale.right);
    });

    it.each(['time', 'timeseries'])('should not move min to a value below it on a %s scale with offset', function(type) {
      var scale = createScale({type, offset: true, min: timestamp + 1});

      expect(scale.min).toBe(timestamp + 1);
      expect(scale.getPixelForValue(timestamp)).toBeLessThan(scale.left);
    });

    it.each(['time', 'timeseries'])('should pad both sides when min and max are equal on a %s scale', function(type) {
      var scale = createScale({type, min: timestamp, max: timestamp});

      expect([scale.min - timestamp, scale.max - timestamp]).toEqual([-1, 1]);
    });

    describe.each([
      {type: 'time', bounds: 'data'},
      {type: 'time', bounds: 'ticks'},
      {type: 'timeseries', bounds: 'data'},
      {type: 'timeseries', bounds: 'ticks'}
    ])('with a $type scale and $bounds bounds', function({type, bounds}) {
      it.each([1, 2])('should not show a label %sms above max', function(distance) {
        var scale = createScale({
          type,
          bounds,
          max: timestamp - distance,
          ticks: {source: 'labels', autoSkip: false}
        });

        expect(getOffsets(scale)).toEqual([]);
        expect(scale.max).toBe(timestamp - distance);
        expect(scale.min).toBeLessThan(scale.max);
        expect(scale.getPixelForValue(scale.max)).toBeCloseToPixel(scale.right);
        expect(scale.getPixelForValue(timestamp)).toBeGreaterThan(scale.right);
      });

      it.each([1, 2])('should not show a label %sms below min', function(distance) {
        var scale = createScale({
          type,
          bounds,
          min: timestamp + distance,
          ticks: {source: 'labels', autoSkip: false}
        });

        expect(getOffsets(scale)).toEqual([]);
        expect(scale.min).toBe(timestamp + distance);
        expect(scale.max).toBeGreaterThan(scale.min);
        expect(scale.getPixelForValue(scale.min)).toBeCloseToPixel(scale.left);
        expect(scale.getPixelForValue(timestamp)).toBeLessThan(scale.left);
      });

      it('should not move a min that equals the only tick', function() {
        var scale = createScale({
          type,
          bounds,
          min: timestamp,
          ticks: {source: 'data', autoSkip: false}
        });

        expect(getOffsets(scale)).toEqual([0]);
        expect(scale.min).toBe(timestamp);
        expect(scale.getPixelForValue(timestamp)).toBeCloseToPixel(scale.left);
      });

      it('should not move a max that equals the only tick', function() {
        var scale = createScale({
          type,
          bounds,
          max: timestamp,
          ticks: {source: 'data', autoSkip: false}
        });

        expect(getOffsets(scale)).toEqual([0]);
        expect(scale.max).toBe(timestamp);
        expect(scale.getPixelForValue(timestamp)).toBeCloseToPixel(scale.right);
      });
    });

    it('should show one auto tick when min and max are equal', function() {
      var scale = createScale({
        type: 'time',
        bounds: 'ticks',
        min: timestamp,
        max: timestamp,
        time: {unit: 'millisecond'},
        ticks: {source: 'auto', autoSkip: false}
      });

      expect(getOffsets(scale)).toEqual([0]);
      expect([scale.min - timestamp, scale.max - timestamp]).toEqual([-1, 1]);
      expect(isFinite(scale.getPixelForValue(timestamp))).toBe(true);
    });

    it('should show ticks at min and max 1ms from the timestamp', function() {
      var scale = createScale({
        type: 'timeseries',
        min: timestamp - 1,
        max: timestamp + 1,
        ticks: {source: 'data', autoSkip: false}
      });

      expect(getOffsets(scale)).toEqual([-1, 0, 1]);
    });

    it('should show ticks at suggestedMin and suggestedMax 1ms from the timestamp', function() {
      var scale = createScale({
        type: 'timeseries',
        suggestedMin: timestamp - 1,
        suggestedMax: timestamp + 1,
        ticks: {source: 'data', autoSkip: false}
      });

      expect(getOffsets(scale)).toEqual([-1, 0, 1]);
    });

    it('should show ticks at limits that afterDataLimits moves 1ms from the timestamp', function() {
      var scale = createScale({
        type: 'timeseries',
        min: timestamp - 2,
        max: timestamp + 2,
        ticks: {source: 'data', autoSkip: false},
        afterDataLimits: function(axis) {
          axis.min = timestamp - 1;
          axis.max = timestamp + 1;
        }
      });

      expect(getOffsets(scale)).toEqual([-1, 0, 1]);
    });

    it('should only show the limit that afterDataLimits changes', function() {
      var scale = createScale({
        type: 'timeseries',
        ticks: {source: 'data', autoSkip: false},
        afterDataLimits: function(axis) {
          axis.max = timestamp + 5;
        }
      });

      expect(getOffsets(scale)).toEqual([0, 5]);
    });

    it('should show one tick at equal bounds that are not a timestamp', function() {
      var scale = createScale({
        type: 'timeseries',
        min: timestamp + 10,
        max: timestamp + 10,
        ticks: {source: 'data', autoSkip: false}
      });

      expect(getOffsets(scale)).toEqual([10]);
    });

    it.each(['time', 'timeseries'])('should keep crossed configured %s bounds with bounds ticks', function(type) {
      var scale = createScale({
        type: type,
        bounds: 'ticks',
        min: timestamp + 10,
        max: timestamp - 10,
        ticks: {source: 'data', autoSkip: false}
      });

      expect(getOffsets(scale)).toEqual([]);
      expect([scale.min - timestamp, scale.max - timestamp]).toEqual([10, -10]);
    });
  });
});
