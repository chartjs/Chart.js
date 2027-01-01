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

    it('should keep compact notation labels distinct', function() {
      const chart = window.acquireChart({
        type: 'line',
        data: {
          labels: ['Q1', 'Q2', 'Q3'],
          datasets: [{label: 'Revenue', data: [1000000, 1200000, 1500000]}]
        },
        options: {
          animation: false,
          responsive: false,
          plugins: {legend: {display: false}},
          scales: {
            y: {
              min: 1000000,
              max: 1500000,
              ticks: {
                stepSize: 100000,
                format: {notation: 'compact'}
              }
            }
          }
        }
      });

      expect(chart.scales.y.ticks.map(t => t.value))
        .toEqual([1000000, 1100000, 1200000, 1300000, 1400000, 1500000]);
      expect(getLabels(chart.scales.y))
        .toEqual(['1M', '1.1M', '1.2M', '1.3M', '1.4M', '1.5M']);
    });

    it('should choose compact fraction digits from the compact unit', function() {
      function labels(values, locale, format) {
        const scale = {chart: {options: {locale}}, options: {ticks: {format}}};
        const ticks = values.map(value => ({value}));
        return values.map((value, index) => Chart.Ticks.formatters.numeric.call(scale, value, index, ticks));
      }

      const values = [1000000, 1050000, 1100000, 1150000, 1200000, 1250000, 1300000, 1350000, 1400000, 1450000, 1500000];
      expect(labels(values, 'en-US', {notation: 'compact'})).toEqual([
        '1M', '1.05M', '1.1M', '1.15M', '1.2M', '1.25M',
        '1.3M', '1.35M', '1.4M', '1.45M', '1.5M'
      ]);

      expect(labels([1000000, 1005000, 1010000], 'zh-CN', {notation: 'compact'}))
        .toEqual(['100万', '100.5万', '101万']);

      expect(labels([1000000, 1100000, 1200000], 'en-US', {notation: 'compact', minimumFractionDigits: 2}))
        .toEqual(['1.00M', '1.10M', '1.20M']);
    });

    it('should not fail on empty or 1 item array', function() {
      const scale = {chart: {options: {locale: 'en'}}, options: {ticks: {format: {}}}};
      expect(Chart.Ticks.formatters.numeric.apply(scale, [1, 0, []])).toEqual('1');
      expect(Chart.Ticks.formatters.numeric.apply(scale, [1, 0, [{value: 1}]])).toEqual('1');
      expect(Chart.Ticks.formatters.numeric.apply(scale, [1, 0, [{value: 1}, {value: 1.01}]])).toEqual('1.00');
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

    it('should keep explicit bounds distinguishable on a reversed axis', function() {
      const chart = window.acquireChart({
        type: 'line',
        data: {labels: ['a', 'b'], datasets: [{data: [1.3, 1.7]}]},
        options: {locale: 'en-US', scales: {y: {reverse: true, min: 1.28, max: 1.72, ticks: {autoSkip: false, maxTicksLimit: 8}}}}
      });
      expect(getLabels(chart.scales.y)).toEqual(['1.72', '1.7', '1.6', '1.5', '1.4', '1.3', '1.28']);
    });

    it('should not label a bound close to the grid as a grid tick', function() {
      const chart = window.acquireChart({
        type: 'line',
        data: {labels: ['a', 'b'], datasets: [{data: [1.3, 1.7]}]},
        options: {locale: 'en-US', scales: {y: {min: 1.192, max: 1.71, ticks: {autoSkip: false, maxTicksLimit: 8}}}}
      });
      expect(getLabels(chart.scales.y)).toEqual(['1.19', '1.3', '1.4', '1.5', '1.6', '1.71']);
    });

    it('should take the spacing from the first two ticks when there are three or fewer', function() {
      const scale = {chart: {options: {locale: 'en-US'}}, options: {ticks: {}}};
      const ticks = [1.3, 1.4].map(value => ({value}));
      expect(ticks.map((t, i) => Chart.Ticks.formatters.numeric.call(scale, t.value, i, ticks)))
        .toEqual(['1.3', '1.4']);
    });

    it('should not label two data bounds the same', function() {
      const chart = window.acquireChart({
        type: 'line',
        data: {labels: ['a', 'b'], datasets: [{data: [5.345, 8.351]}]},
        options: {locale: 'en-US', scales: {y: {bounds: 'data'}}}
      });
      const labels = getLabels(chart.scales.y);
      expect(new Set(labels).size).toBe(labels.length);
    });

    it('should label ticks of a step with more digits than its power of ten alike', function() {
      const chart = window.acquireChart({
        type: 'line',
        data: {labels: ['a', 'b'], datasets: [{data: [0, 1]}]},
        options: {locale: 'en-US', scales: {y: {min: 0, max: 1, ticks: {stepSize: 0.25}}}}
      });
      expect(getLabels(chart.scales.y)).toEqual(['0', '0.3', '0.5', '0.8', '1.0']);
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

  describe('formatters.logarithmic', function() {
    it('should label ticks set by the user whose significand has a floating point error', function() {
      // 0.3 / 0.1 and 0.0003 / 0.0001 are 2.9999999999999996
      const values = [0.0001, 0.0003, 0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1, 3, 10];
      const chart = window.acquireChart({
        type: 'line',
        data: {labels: ['a', 'b'], datasets: [{data: [0.0001, 10]}]},
        options: {
          locale: 'en-US',
          scales: {
            y: {
              type: 'logarithmic',
              ticks: {autoSkip: false},
              afterBuildTicks: (scale) => {
                scale.ticks = values.map(value => ({value}));
              }
            }
          }
        }
      });
      expect(getLabels(chart.scales.y).map(Number)).toEqual(values);
    });

    it('should label a generated first tick whose significand has a floating point error', function() {
      const chart = window.acquireChart({
        type: 'line',
        data: {labels: ['a', 'b'], datasets: [{data: [0.0003, 0.00032]}]},
        options: {locale: 'en-US', scales: {y: {type: 'logarithmic', ticks: {autoSkip: false}}}}
      });
      expect(chart.scales.y.ticks[0].value).toBe(0.0003);
      expect(Number(getLabels(chart.scales.y)[0])).toBe(0.0003);
    });

    it('should not label the ticks between the labelled significands', function() {
      const scale = {chart: {options: {locale: 'en-US'}}, options: {ticks: {}}};
      const ticks = [0.1, 0.2, 0.3, 0.4, 0.5, 0.50001, 0.7, 0.8, 0.9, 1].map(value => ({value}));
      const labels = ticks.map(({value}, index) => Chart.Ticks.formatters.logarithmic.apply(scale, [value, index, ticks]));
      expect(labels).toEqual(['0.1', '0.2', '0.3', '', '0.5', '', '', '', '', '1.0']);
    });

    it('should count the decimals from the smallest ticks when the axis is reversed', function() {
      const labels = [false, true].map((reverse) => {
        const chart = window.acquireChart({
          type: 'line',
          data: {labels: ['a', 'b'], datasets: [{data: [0.0001, 1]}]},
          options: {locale: 'en-US', scales: {y: {type: 'logarithmic', reverse, ticks: {autoSkip: false}}}}
        });
        return chart.scales.y.ticks.filter(tick => tick.major).map(tick => tick.label);
      });
      expect(labels[0]).toEqual(['0.0001', '0.0010', '0.0100', '0.1000', '1.0000']);
      expect(labels[1]).toEqual(['1.0000', '0.1000', '0.0100', '0.0010', '0.0001']);
    });
  });
});
