const categories = Array.from({length: 12}, (_, index) => index);
const everyOther = [0, 2, 4, 6, 8, 10];
const skipOddLabels = (value, index) => index % 2 ? null : value;

function categoryScale(ticks, {gridOffset = true, reverse = false, afterBuildTicks} = {}) {
  const chart = window.acquireChart({
    type: 'bar',
    data: {
      labels: categories.map(String),
      datasets: [{data: categories.map(() => 1)}]
    },
    options: {
      scales: {
        x: {
          offset: true,
          grid: {offset: gridOffset},
          ticks,
          reverse,
          afterBuildTicks
        },
        y: {display: false}
      },
      plugins: {legend: false}
    }
  }, {
    canvas: {width: 300, height: 150}
  });
  return chart.scales.x;
}

function expectGridLines(scale, values) {
  const pixels = scale._gridLineItems.map(item => item.x1);
  expect(pixels).toHaveLength(values.length);
  values.forEach((value, index) => {
    expect(Math.abs(pixels[index] - scale.getPixelForValue(value))).toBeLessThanOrEqual(0.51);
  });
}

describe('Core.scale grid lines', function() {
  it('should keep offset grid cells even when every other tick is auto-skipped', function() {
    const scale = categoryScale({autoSkip: true, maxTicksLimit: 7});
    expect(scale.ticks.map(tick => tick.value)).toEqual(everyOther);
    expectGridLines(scale, [-0.5, 1.5, 3.5, 5.5, 7.5, 9.5, 11.5]);
  });

  it('should keep offset grid lines off bars when odd ticks have null labels', function() {
    const scale = categoryScale({autoSkip: false, callback: skipOddLabels});
    expect(scale.ticks.map(tick => tick.value)).toEqual(everyOther);
    expectGridLines(scale, [-0.5, 1.5, 3.5, 5.5, 7.5, 9.5, 11.5]);
  });

  it('should use the ticks produced by afterBuildTicks on a reversed scale', function() {
    const scale = categoryScale({autoSkip: false, callback: skipOddLabels}, {
      reverse: true,
      afterBuildTicks(axis) {
        axis.ticks = axis.ticks.filter(tick => ![2, 5, 7, 9].includes(tick.value));
      }
    });
    expect(scale.ticks.map(tick => tick.value)).toEqual([0, 3, 6, 10]);
    expectGridLines(scale, [-0.5, 2, 5, 9, 11.5]);
  });

  it('should use generated neighbors when only one tick is drawn', function() {
    const scale = categoryScale({autoSkip: false, callback: value => value === 6 ? value : null});
    expect(scale.ticks.map(tick => tick.value)).toEqual([6]);
    expectGridLines(scale, [5.5, 11.5]);
  });

  it('should keep the same offset grid lines when every tick is drawn', function() {
    const scale = categoryScale({autoSkip: false});
    expectGridLines(scale, [...categories.map(value => value - 0.5), 11.5]);
  });

  it('should keep grid lines on the drawn ticks without grid offset', function() {
    const scale = categoryScale({autoSkip: false, callback: skipOddLabels}, {gridOffset: false});
    expectGridLines(scale, everyOther);
  });

  it('should keep every offset grid line when maxTicksLimit equals the tick count', function() {
    const scale = categoryScale({autoSkip: false, maxTicksLimit: categories.length});
    expect(scale.ticks).toHaveLength(categories.length);
    expectGridLines(scale, [...categories.map(value => value - 0.5), 11.5]);
  });

  it('should keep the grid line limit when offset ticks are filtered', function() {
    const scale = categoryScale({autoSkip: false, callback: skipOddLabels, maxTicksLimit: 3});
    expectGridLines(scale, [-0.5, 5.5, 11.5]);
  });

  it('should keep offset grid lines off bars on a time axis with skipped ticks', function() {
    const chart = window.acquireChart({
      type: 'bar',
      data: {
        datasets: [{
          data: ['01', '03', '05', '07', '09', '11', '13', '15', '17', '19'].map(day => ({x: `2026-01-${day}`, y: 1}))
        }]
      },
      options: {
        scales: {
          x: {
            type: 'time',
            time: {unit: 'day'},
            ticks: {maxTicksLimit: 11}
          },
          y: {display: false}
        }
      }
    }, {
      canvas: {width: 450, height: 150}
    });
    const lines = chart.scales.x._gridLineItems.map(item => item.x1);
    const bars = chart.getDatasetMeta(0).data;

    expect(chart.scales.x.ticks).toHaveLength(10);
    expect(lines).toHaveLength(9);
    expect(lines.filter(line => bars.some(bar => Math.abs(line - bar.x) < bar.width / 2))).toEqual([]);
  });

  it('should find the generated ticks when a callback copies the drawn ones', function() {
    const {chart} = categoryScale({maxTicksLimit: 7});
    chart.options.scales.x.afterFit = axis => {
      axis.ticks = axis.ticks.map(tick => ({...tick}));
    };
    chart.update();
    expectGridLines(chart.scales.x, [-0.5, 1.5, 3.5, 5.5, 7.5, 9.5, 11.5]);

    chart.data.labels.push('12', '13');
    chart.update();
    expectGridLines(chart.scales.x, [-0.5, 3.5, 7.5, 11.5]);
  });

  it('should use the drawn ticks when a callback adds one that was not generated', function() {
    const {chart} = categoryScale({autoSkip: false, callback: skipOddLabels});
    chart.options.scales.x.afterFit = axis => {
      axis.ticks.push({value: 11.4, label: ''});
    };
    chart.update();
    expectGridLines(chart.scales.x, [1, 3, 5, 7, 9, 10.7]);
  });
});
