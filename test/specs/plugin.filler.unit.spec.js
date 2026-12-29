describe('Plugin.filler', function() {
  it.each([
    {target: 'origin', circular: false, reverse: false},
    {target: {value: 3}, circular: true, reverse: false},
    {target: {value: 3}, circular: false, reverse: true},
  ])('fills both sides of a radar target (circular=$circular, reverse=$reverse)', function({target, circular, reverse}) {
    const ctx = createMockContext();
    ctx.canvas = {width: 200, height: 200, getContext: () => ctx};
    ctx.resetTransform = () => {};
    const chart = new Chart(ctx.canvas, {
      type: 'radar',
      data: {
        labels: ['A', 'B', 'C', 'D', 'E'],
        datasets: [{
          data: [2, 5, 3, 6, 4],
          fill: {target, above: 'blue', below: 'red'},
          pointRadius: 0,
        }],
      },
      options: {
        responsive: false,
        plugins: {legend: false},
        scales: {r: {display: false, min: 0, max: 8, reverse, grid: {circular}}},
      },
    });
    const calls = ctx.getCalls();
    chart.destroy();

    const fills = {};
    let pathStart;
    let side;
    for (const [i, {name, args}] of calls.entries()) {
      if (name === 'beginPath') {
        pathStart = i;
      } else if (name === 'clip' && args[0] === 'evenodd') {
        const path = calls.slice(pathStart, i);
        side = path.some(call => call.name === 'rect') ? 'outside' : 'inside';
      } else if (side && name === 'setFillStyle') {
        fills[side] = args[0];
        side = undefined;
      }
    }
    expect(fills).toEqual(reverse
      ? {outside: 'red', inside: 'blue'}
      : {outside: 'blue', inside: 'red'});
  });
});
