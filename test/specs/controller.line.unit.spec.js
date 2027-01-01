// The line and scatter controllers only update the points in the visible range,
// unless the points outside of it have moved too.
describe('Points outside the visible range', function() {
  // BasicPlatform turns the animations off, like `animation: false` does.
  class AnimatedPlatform extends Chart.platforms.BasicPlatform {
    updateConfig() {}
  }

  function createChart(type, animations, indexAxis) {
    const valueAxis = indexAxis === 'x' ? 'y' : 'x';
    const ctx = createMockContext();
    const canvas = {width: 200, height: 200, getContext: () => ctx};
    ctx.canvas = canvas;
    ctx.resetTransform = () => {};
    return new Chart(canvas, {
      type,
      platform: animations ? AnimatedPlatform : Chart.platforms.BasicPlatform,
      data: {datasets: [{data: Array.from({length: 100}, (_, i) => ({[indexAxis]: i, [valueAxis]: i % 10}))}]},
      options: {
        animation: {duration: 0},
        indexAxis,
        maintainAspectRatio: false,
        responsive: false,
        scales: {
          [indexAxis]: {type: 'linear', min: 40, max: 50},
          [valueAxis]: {type: 'linear', min: 0, max: 10}
        }
      }
    });
  }

  describe.each([
    {type: 'line', animations: true},
    {type: 'line', animations: false},
    {type: 'scatter', animations: true},
    {type: 'scatter', animations: false}
  ])('of a $type chart with animations: $animations', function({type, animations}) {
    let chart;

    afterEach(function() {
      chart.destroy();
    });

    it.each([
      ['x', 'the chart gets wider', () => chart.resize(800, 200)],
      ['x', 'the y axis is hidden', ({scales}) => {
        scales.y.display = false;
      }],
      ['x', 'the axis is reversed', ({scales}) => {
        scales.x.reverse = true;
      }],
      ['x', 'the axis gets an offset', ({scales}) => {
        scales.x.offset = true;
      }],
      ['y', 'the chart gets higher', () => chart.resize(200, 800)],
      ['y', 'a title is shown', ({plugins}) => {
        plugins.title = {display: true, text: 'Title'};
      }]
    ])('should move along the %s axis when %s', function(indexAxis, _, change) {
      chart = createChart(type, animations, indexAxis);
      const {data, iScale} = chart.getDatasetMeta(0);

      change(chart.options);
      chart.update();

      expect(data.map((point) => point[indexAxis])).toEqual(data.map((point, i) => iScale.getPixelForValue(i)));
    });

    it('should not be updated when nothing has moved', function() {
      chart = createChart(type, animations, 'x');
      const {controller, data} = chart.getDatasetMeta(0);
      const updateElements = vi.spyOn(controller, 'updateElements');

      chart.update();

      expect(updateElements).toHaveBeenCalledTimes(1);
      const [, start, count] = updateElements.mock.lastCall;
      expect(start).toBeGreaterThan(0);
      expect(start + count).toBeLessThan(data.length);
    });
  });
});
