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

  it('should keep the grid line limit when offset ticks are filtered', function() {
    const scale = categoryScale({autoSkip: false, callback: skipOddLabels, maxTicksLimit: 3});
    expectGridLines(scale, [-0.5, 5.5, 11.5]);
  });
});
