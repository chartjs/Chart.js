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
    })).toEqual([timestamp + 1001]);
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
    })).toEqual([timestamp - 1001]);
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
});
