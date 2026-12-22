function getLabels(scale) {
  return scale.ticks.map(t => t.label);
}

describe('Test tick generators', function() {
  // formatters are used as default config values so users want to be able to reference them
  it('Should expose formatters api', function() {
    expect(typeof Chart.Ticks).toBeDefined();
    expect(typeof Chart.Ticks.formatters).toBeDefined();
    expect(typeof Chart.Ticks.formatters.values).toBe('function');
    expect(typeof Chart.Ticks.formatters.numeric).toBe('function');
  });

  it('Should generate linear spaced ticks with correct precision', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: []
        }],
      },
      options: {
        plugins: {
          legend: false
        },
        scales: {
          x: {
            type: 'linear',
            position: 'bottom',
            ticks: {
              callback: function(value) {
                return value.toString();
              }
            }
          },
          y: {
            type: 'linear',
            ticks: {
              callback: function(value) {
                return value.toString();
              }
            }
          }
        }
      }
    });

    var xLabels = getLabels(chart.scales.x);
    var yLabels = getLabels(chart.scales.y);

    expect(xLabels).toEqual(['0', '0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1']);
    expect(yLabels).toEqual(['0', '0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1']);
  });

  it('Should generate logarithmic spaced ticks with correct precision', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        datasets: [{
          data: []
        }],
      },
      options: {
        plugins: {
          legend: false
        },
        scales: {
          x: {
            type: 'logarithmic',
            position: 'bottom',
            min: 0.1,
            max: 1,
            ticks: {
              autoSkip: false,
              callback: function(value) {
                return value.toString();
              }
            }
          },
          y: {
            type: 'logarithmic',
            min: 0.1,
            max: 1,
            ticks: {
              autoSkip: false,
              callback: function(value) {
                return value.toString();
              }
            }
          }
        }
      }
    });

    var xLabels = getLabels(chart.scales.x);
    var yLabels = getLabels(chart.scales.y);

    expect(xLabels).toEqual(['0.1', '0.11', '0.12', '0.13', '0.14', '0.15', '0.16', '0.17', '0.18', '0.19', '0.2', '0.25', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1']);
    expect(yLabels).toEqual(['0.1', '0.11', '0.12', '0.13', '0.14', '0.15', '0.16', '0.17', '0.18', '0.19', '0.2', '0.25', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1']);
  });

  describe('formatters.numeric', function() {
    it('should apply number format options to zero ticks', function() {
      for (const test of [
        {format: {style: 'percent'}, expected: '0%'},
        {format: {style: 'currency', currency: 'USD'}, expected: '$0'},
        {format: {style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2}, expected: '$0.00'}
      ]) {
        const chart = window.acquireChart({
          type: 'line',
          data: {datasets: [{data: [0, 1]}]},
          options: {
            locale: 'en-US',
            scales: {
              y: {min: 0, max: 1, ticks: {format: test.format}}
            }
          }
        });
        expect(chart.scales.y.ticks[0].label).toBe(test.expected);
      }
    });

    it('should not fail on zero ticks when the format sets only one fraction digits bound', function() {
      const scale = {chart: {options: {locale: 'en-US'}}, options: {ticks: {format: {minimumFractionDigits: 2}}}};
      const ticks = [{value: 0}, {value: 0.25}, {value: 0.5}];
      expect(Chart.Ticks.formatters.numeric.call(scale, 0, 0, ticks)).toBe('0.00');

      scale.options.ticks.format = {maximumFractionDigits: 3};
      expect(Chart.Ticks.formatters.numeric.call(scale, 0, 0, ticks)).toBe('0');

      scale.options.ticks.format = {style: 'currency', currency: 'USD', minimumFractionDigits: 1};
      expect(Chart.Ticks.formatters.numeric.call(scale, 0, 0, ticks)).toBe('$0.0');
    });

    it('should keep zero ticks free of automatic precision and notation', function() {
      const scale = {chart: {options: {locale: 'en-US'}}, options: {ticks: {}}};
      for (const ticks of [[], [{value: 0}], [{value: 0}, {value: 0.01}], [{value: 0}, {value: 1e16}]]) {
        expect(Chart.Ticks.formatters.numeric.call(scale, 0, 0, ticks)).toBe('0');
      }
    });

    it('should not fail on empty or 1 item array', function() {
      const scale = {chart: {options: {locale: 'en'}}, options: {ticks: {format: {}}}};
      expect(Chart.Ticks.formatters.numeric.apply(scale, [1, 0, []])).toEqual('1');
      expect(Chart.Ticks.formatters.numeric.apply(scale, [1, 0, [{value: 1}]])).toEqual('1');
      expect(Chart.Ticks.formatters.numeric.apply(scale, [1, 0, [{value: 1}, {value: 1.01}]])).toEqual('1.00');
    });

    function formatTicks(values, locale, format) {
      const scale = {type: 'linear', chart: {options: {locale: locale || 'en-US'}}, options: {ticks: {format: format || {}}}};
      const ticks = values.map(value => ({value}));
      return values.map((value, index) => Chart.Ticks.formatters.numeric.call(scale, value, index, ticks));
    }

    it('should show the significand digits needed by the tick spacing in scientific notation', function() {
      expect(formatTicks([1e15, 1.5e15, 2e15, 2.5e15, 3e15, 3.5e15, 4e15, 4.5e15, 5e15])).toEqual(
        ['1.0E15', '1.5E15', '2.0E15', '2.5E15', '3.0E15', '3.5E15', '4.0E15', '4.5E15', '5.0E15']);
      expect(formatTicks([0, 2e15, 4e15, 6e15, 8e15, 1e16, 1.2e16, 1.4e16, 1.6e16, 1.8e16, 2e16])).toEqual(
        ['0', '2E15', '4E15', '6E15', '8E15', '1.0E16', '1.2E16', '1.4E16', '1.6E16', '1.8E16', '2.0E16']);
      expect(formatTicks([0, 1e-5, 2e-5, 3e-5, 4e-5, 5e-5, 6e-5])).toEqual(
        ['0', '1E-5', '2E-5', '3E-5', '4E-5', '5E-5', '6E-5']);
      expect(formatTicks([-1e-8, 0, 1e-8, 2e-8, 3e-8])).toEqual(['-1E-8', '0', '1E-8', '2E-8', '3E-8']);
    });

    it('should give distinct labels to ticks that are not multiples of the tick spacing', function() {
      // bounds: 'data' generates the ticks as min + k * spacing, then adds max
      expect(formatTicks([-0.0936, -0.0736, -0.0536, -0.0336, -0.0136, 0.0064, 0.0264, 0.0464, 0.0664, 0.0864, 0.0917])).toEqual(
        ['-0.094', '-0.074', '-0.054', '-0.034', '-0.014', '0.006', '0.026', '0.046', '0.066', '0.086', '0.092']);
    });

    it('should keep the digits of a symmetric fractional grid whose spacing is not a power of ten', function() {
      const values = [-0.075, -0.05, -0.025, 0, 0.025, 0.05, 0.075];
      expect(formatTicks(values)).toEqual(['-0.075', '-0.050', '-0.025', '0', '0.025', '0.050', '0.075']);
      expect(formatTicks(values, 'de-DE')).toEqual(['-0,075', '-0,050', '-0,025', '0', '0,025', '0,050', '0,075']);
    });

    it('should show the last significant digit of the step on every tick of a fractional grid', function() {
      expect(formatTicks([0, 0.25, 0.5, 0.75, 1])).toEqual(['0', '0.25', '0.50', '0.75', '1.00']);
    });

    it('should give data bounds off a fractional grid one more digit than the grid', function() {
      // bounds: 'data' with data [0.31, 0.97] and a 0.1 step
      expect(formatTicks([0.31, 0.41, 0.51, 0.61, 0.71, 0.81, 0.91, 0.97]))
        .toEqual(['0.31', '0.41', '0.51', '0.61', '0.71', '0.81', '0.91', '0.97']);
      // A bound with one digit more than a quarter grid, and one that needs fewer
      expect(formatTicks([0.125, 0.25, 0.5, 0.75, 1])).toEqual(['0.125', '0.25', '0.50', '0.75', '1.00']);
      expect(formatTicks([0.1, 0.25, 0.5, 0.75, 1])).toEqual(['0.1', '0.25', '0.50', '0.75', '1.00']);
    });

    it('should keep the last two scientific labels distinct when the bound is close to a grid tick', function() {
      // A 400 x 300 linear chart with data [1.6e-6, 5.23e-5] and bounds: 'data'
      const values = [1.6e-6, 1.16e-5, 2.16e-5, 3.16e-5, 4.16e-5, 5.16e-5, 5.23e-5];
      const labels = formatTicks(values);
      expect(labels.slice(-2)).toEqual(['5.16E-5', '5.23E-5']);
      expect(new Set(labels).size).toBe(values.length);
    });

    it('should count the significand digits with an explicit scientific notation', function() {
      const values = [1e5, 1.5e5, 2e5, 2.5e5, 3e5];
      expect(formatTicks(values, 'en-US', {notation: 'scientific'}))
        .toEqual(['1.0E5', '1.5E5', '2.0E5', '2.5E5', '3.0E5']);
      expect(formatTicks(values, 'en-US', {notation: 'scientific', maximumFractionDigits: 0})[1]).toBe('2E5');
    });

    it('should give distinct labels to ticks that differ only in a far decimal place', function() {
      const labels = formatTicks([9.8e-9, 9.9e-9, 1e-8, 1.01e-8, 1.02e-8]);
      expect(new Set(labels).size).toEqual(labels.length);
      expect(labels).toEqual(['9.8E-9', '9.9E-9', '1.00E-8', '1.01E-8', '1.02E-8']);
    });

    it('should let explicit fraction digit options override the computed precision', function() {
      const values = [-0.075, -0.05, -0.025, 0, 0.025, 0.05, 0.075];
      expect(formatTicks(values, 'en-US', {minimumFractionDigits: 1, maximumFractionDigits: 1})).toEqual(
        ['-0.1', '-0.1', '-0.0', '0.0', '0.0', '0.1', '0.1']);
      expect(formatTicks([1, 2, 3], 'en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})).toEqual(['1.00', '2.00', '3.00']);
    });

    it('should not add a decimal for floating point error in the tick spacing', function() {
      const scale = {chart: {options: {locale: 'en-US'}}, options: {ticks: {}}};
      // 1.4 - 1.3 and 0.0024 - 0.0023 are a little less than the 0.1 and 0.0001 steps
      const ticks = [1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8].map(value => ({value}));
      expect(ticks.map((t, i) => Chart.Ticks.formatters.numeric.call(scale, t.value, i, ticks)))
        .toEqual(['1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8']);

      const small = [0.0022, 0.0023, 0.0024, 0.0025].map(value => ({value}));
      expect(small.map((t, i) => Chart.Ticks.formatters.numeric.call(scale, t.value, i, small)))
        .toEqual(['0.0022', '0.0023', '0.0024', '0.0025']);
    });

    it('should not add a decimal for floating point error in a five-decimal spacing', function() {
      const scale = {chart: {options: {locale: 'en-US'}}, options: {ticks: {}}};
      const ticks = [0.00102, 0.00103, 0.00104, 0.00105].map(value => ({value}));
      expect(ticks.map((t, i) => Chart.Ticks.formatters.numeric.call(scale, t.value, i, ticks)))
        .toEqual(['0.00102', '0.00103', '0.00104', '0.00105']);
    });

    it('should keep explicit bounds distinguishable from the nearby grid ticks', function() {
      const chart = window.acquireChart({
        type: 'line',
        data: {labels: ['a', 'b'], datasets: [{data: [1.3, 1.7]}]},
        options: {locale: 'en-US', scales: {y: {min: 1.28, max: 1.72, ticks: {autoSkip: false, maxTicksLimit: 8}}}}
      });
      const labels = getLabels(chart.scales.y);
      expect(labels).toEqual(['1.28', '1.3', '1.4', '1.5', '1.6', '1.7', '1.72']);
      expect(new Set(labels).size).toBe(labels.length);
    });

    it('should label linear ticks with the decimals of their step', function() {
      const chart = window.acquireChart({
        type: 'line',
        data: {labels: ['a', 'b'], datasets: [{data: [1.27, 1.78]}]},
        options: {locale: 'en-US', scales: {y: {ticks: {maxTicksLimit: 8}}}}
      });
      expect(getLabels(chart.scales.y)).toEqual(['1.2', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8']);
    });

    it('should not add a decimal for floating point error in an off-step bound', function() {
      // 4.1 - 4 is 0.09999999999999964
      const chart = window.acquireChart({
        type: 'line',
        data: {labels: ['a', 'b'], datasets: [{data: [5, 9]}]},
        options: {locale: 'en-US', scales: {y: {min: 4.1, max: 9, ticks: {stepSize: 1}}}}
      });
      expect(getLabels(chart.scales.y)).toEqual(['4.1', '5', '6', '7', '8', '9']);
    });

    it('should not fail when the format sets only one fraction digits bound', function() {
      const scale = {chart: {options: {locale: 'en-US'}}, options: {ticks: {format: {style: 'percent', maximumFractionDigits: 0}}}};
      expect(Chart.Ticks.formatters.numeric.apply(scale, [0.15, 1, [{value: 0.1}, {value: 0.15}, {value: 0.2}]])).toEqual('15%');

      scale.options.ticks.format = {style: 'currency', currency: 'EUR', minimumFractionDigits: 2};
      expect(Chart.Ticks.formatters.numeric.apply(scale, [1500, 1, [{value: 1000}, {value: 1500}, {value: 2000}]])).toEqual('€1,500.00');
    });
  });

  it('Should generate distinct labels for linear ticks with bounds: data', function() {
    var chart = window.acquireChart({
      type: 'line',
      data: {
        labels: ['a', 'b'],
        datasets: [{
          data: [-0.0936, 0.0917]
        }],
      },
      options: {
        scales: {
          y: {
            bounds: 'data',
            ticks: {
              autoSkip: false
            }
          }
        }
      }
    });

    var labels = getLabels(chart.scales.y);
    expect(labels[0]).toEqual('-0.094');
    expect(labels[labels.length - 1]).toEqual('0.092');
    expect(new Set(labels).size).toEqual(labels.length);
  });
});
