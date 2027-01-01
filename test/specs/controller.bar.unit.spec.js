describe('Chart.controllers.bar', function() {
  // The skipped edges of three stacked bars, from the one at the base to the one at the end of the stack
  function getSkippedEdges(indexAxis, reverse, value, type = 'linear') {
    const ctx = createMockContext();
    const canvas = {
      width: 400,
      height: 200,
      style: {},
      getContext() {
        return ctx;
      },
    };
    ctx.canvas = canvas;
    ctx.setTransform = () => {};
    ctx.resetTransform = () => {};
    const valueAxis = indexAxis === 'x' ? 'y' : 'x';
    const chart = new Chart(canvas, {
      type: 'bar',
      data: {labels: ['a'], datasets: [{data: [value]}, {data: [value]}, {data: [value]}]},
      options: {
        responsive: false,
        animation: false,
        indexAxis,
        borderSkipped: 'middle',
        scales: {[indexAxis]: {stacked: true}, [valueAxis]: {type, labels: ['a', 'b', 'c', 'd'], stacked: true, reverse}},
        plugins: {legend: false, title: false},
      },
      platform: Chart.platforms.BasicPlatform,
    });
    const edges = [0, 1, 2].map((i) => Object.keys(chart.getDatasetMeta(i).data[0].borderSkipped).sort());
    chart.destroy();
    return edges;
  }

  it.each([
    ['up', 'x', false, 5, [['top'], ['bottom', 'top'], ['bottom']]],
    ['down', 'x', false, -5, [['bottom'], ['bottom', 'top'], ['top']]],
    ['down on a reversed scale', 'x', true, 5, [['bottom'], ['bottom', 'top'], ['top']]],
    ['up on a reversed scale', 'x', true, -5, [['top'], ['bottom', 'top'], ['bottom']]],
    ['right', 'y', false, 5, [['right'], ['left', 'right'], ['left']]],
    ['left', 'y', false, -5, [['left'], ['left', 'right'], ['right']]],
    ['left on a reversed scale', 'y', true, 5, [['left'], ['left', 'right'], ['right']]],
    ['right on a reversed scale', 'y', true, -5, [['right'], ['left', 'right'], ['left']]],
  ])('should skip the borders between bars stacked %s with borderSkipped middle', function(_, indexAxis, reverse, value, expected) {
    expect(getSkippedEdges(indexAxis, reverse, value)).toEqual(expected);
  });

  // Without `reverse`, the first label of a vertical category scale is at the top
  it.each([
    ['down', 'x', false, [['bottom'], ['bottom', 'top'], ['top']]],
    ['up', 'x', true, [['top'], ['bottom', 'top'], ['bottom']]],
    ['right', 'y', false, [['right'], ['left', 'right'], ['left']]],
    ['left', 'y', true, [['left'], ['left', 'right'], ['right']]],
  ])('should skip the borders between bars stacked %s on a category scale with borderSkipped middle', function(_, indexAxis, reverse, expected) {
    expect(getSkippedEdges(indexAxis, reverse, 'b', 'category')).toEqual(expected);
  });
});
