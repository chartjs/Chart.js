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

    describe('on a chart', function() {
      function axisLabels(axis, data, type) {
        const chart = window.acquireChart({
          type: type || 'line',
          data: {labels: ['a', 'b', 'c'], datasets: [{data: data || [0.5, 0.6]}]},
          options: {locale: 'en-US', scales: {[type === 'radar' ? 'r' : 'y']: axis}}
        });
        return getLabels(type === 'radar' ? chart.scales.r : chart.scales.y);
      }

      function fractionDigits(label) {
        const significand = label.split('E')[0];
        return significand.includes('.') ? significand.split('.')[1].length : 0;
      }

      it('should drop trailing zeros on a step of 1 and above', function() {
        expect(axisLabels({min: 0, max: 10, ticks: {stepSize: 2.5}})).toEqual(['0', '2.5', '5', '7.5', '10']);
      });

      it('should give bounds with more digits than the step one digit more than the grid', function() {
        const labels = axisLabels({min: 0.1234567, max: 0.8765432});
        expect(labels[0]).toBe('0.12');
        expect(labels[labels.length - 1]).toBe('0.88');
      });

      it('should label a bound within the on-grid tolerance as on the grid', function() {
        const labels = axisLabels({min: 0, max: 12.000000001});
        expect(labels[labels.length - 1]).toBe('12');
      });

      it('should count the scientific digits of small values from the step', function() {
        const labels = axisLabels({}, [1e-5, 1.3e-5]);
        expect(labels.slice(0, 2)).toEqual(['1.00E-5', '1.05E-5']);
        expect(Math.max(...labels.map(fractionDigits))).toBe(2);
      });

      it('should keep large values with a small step on the grid', function() {
        const labels = axisLabels({min: 1700000000, max: 1700000001});
        expect(labels.length).toBe(11);
        expect(labels.every(label => fractionDigits(label) === 1)).toBe(true);
        // The 1700000000.1 and .3 ticks are further than a millionth of the 0.05 step from the grid,
        // by the float spacing of their values, and still show the step's two digits
        const zoomed = axisLabels({min: 1700000000, max: 1700000000.5});
        expect(zoomed.slice(0, 3)).toEqual(['1,700,000,000.00', '1,700,000,000.05', '1,700,000,000.10']);
        expect(zoomed.every(label => fractionDigits(label) === 2)).toBe(true);
        // Here the spacing between two ticks reads 0.0500001907, from the same float spacing
        expect(axisLabels({min: 1700000000, max: 1700000000.2, ticks: {stepSize: 0.05}})).toEqual(
          ['1,700,000,000.00', '1,700,000,000.05', '1,700,000,000.10', '1,700,000,000.15', '1,700,000,000.20']);
      });

      it('should label a tick within a millionth of the step as on the grid', function() {
        expect(axisLabels({min: 0, max: 1.0000001, ticks: {stepSize: 0.25}}).slice(-1)).toEqual(['1.00']);
      });

      it('should read large off-grid bounds to the places of the grid', function() {
        expect(axisLabels({min: 1700000000, max: 1700000000.81, ticks: {stepSize: 0.2}})).toEqual(
          ['1,700,000,000.0', '1,700,000,000.2', '1,700,000,000.4', '1,700,000,000.6', '1,700,000,000.81']);
        expect(axisLabels({bounds: 'data', ticks: {autoSkip: false}}, [12345.67, 12346])).toEqual(
          ['12,345.67', '12,345.72', '12,345.77', '12,345.82', '12,345.87', '12,345.92', '12,345.97', '12,346.00']);
      });

      it('should give an off-grid bound one fraction digit even on a step above 10', function() {
        expect(axisLabels({min: 0, max: 100.3, ticks: {stepSize: 20}})).toEqual(['0', '20', '40', '60', '80', '100.3']);
      });

      it('should give a bound more than one digit off the grid one digit more than the grid', function() {
        expect(axisLabels({min: 0.2537, max: 1, ticks: {stepSize: 0.25}})).toEqual(['0.254', '0.50', '0.75', '1.00']);
      });

      it('should keep the magnitude digits on steps with more than three significant digits', function() {
        expect(axisLabels({min: 0, max: 1, ticks: {count: 4}})).toEqual(['0', '0.3', '0.7', '1.0']);
        expect(axisLabels({min: 0, max: 1, ticks: {count: 7}})).toEqual(['0', '0.2', '0.3', '0.5', '0.7', '0.8', '1.0']);
        expect(axisLabels({min: 0, max: 1000, ticks: {stepSize: 476.14}})).toEqual(['0', '476.1', '952.3', '1,000']);
      });

      it('should count the scientific digits on steps of 1 and above from the step', function() {
        const labels = axisLabels({min: 3.81e15, max: 5.34e15, ticks: {stepSize: 1.5e14, autoSkip: false}});
        expect(labels.slice(0, 2)).toEqual(['3.81E15', '3.90E15']);
        expect(labels.slice(-2)).toEqual(['5.25E15', '5.34E15']);
        expect(new Set(labels).size).toBe(labels.length);
        expect(axisLabels({min: 0, max: 1e16, ticks: {stepSize: 2.5e15}})).toEqual(['0', '2.5E15', '5.0E15', '7.5E15', '1.00E16']);
      });

      it('should keep the digits of percent labels', function() {
        expect(axisLabels({min: 0, max: 1, ticks: {stepSize: 0.25, format: {style: 'percent'}}}))
          .toEqual(['0%', '25.0%', '50.0%', '75.0%', '100.0%']);
      });

      it('should tell a data bound apart from a tick closer than the grid', function() {
        const labels = axisLabels({bounds: 'data', ticks: {autoSkip: false}}, [5.345, 8.351]);
        expect(labels.slice(-2)).toEqual(['8.345', '8.351']);
        expect(new Set(labels).size).toBe(labels.length);
      });

      it('should apply the same rules to radial axes', function() {
        expect(axisLabels({ticks: {autoSkip: false}}, [1e15, 5e15, 3e15], 'radar')).toEqual(
          ['1.0E15', '1.5E15', '2.0E15', '2.5E15', '3.0E15', '3.5E15', '4.0E15', '4.5E15', '5.0E15']);
        expect(axisLabels({min: 0, max: 1, ticks: {stepSize: 0.25}}, [0.2, 0.9, 0.5], 'radar'))
          .toEqual(['0', '0.25', '0.50', '0.75', '1.00']);
      });

      it('should leave logarithmic bounds to the spacing digits', function() {
        const labels = axisLabels({type: 'logarithmic', min: 0.15, max: 3.3, ticks: {autoSkip: false}});
        expect(labels[0]).toBe('0.2');
      });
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
