describe('Chart', function() {
  // A chart is created without a canvas when its item is missing, e.g. a
  // canvas removed before the chart was created, or an unknown element id.
  it('should not register a chart that could not acquire a canvas', function() {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    var first = new Chart(null, {type: 'line'});
    var second;

    expect(first.canvas).toBeNull();
    expect(Chart.getChart(null)).toBeUndefined();
    expect(function() {
      second = new Chart(null, {type: 'line'});
    }).not.toThrow();
    expect(console.error).toHaveBeenCalledTimes(2);
    expect(Chart.instances[first.id]).toBeUndefined();
    expect(Chart.instances[second.id]).toBeUndefined();

    first.destroy();
    second.destroy();
  });

  describe('_updateHoverStyles', function() {
    function getChanges(active, previous, replay) {
      const updateHoverStyle = vi.fn();
      const chart = {options: {hover: {mode: 'index'}}, updateHoverStyle};
      Chart.prototype._updateHoverStyles.call(chart, active, previous, replay);
      return updateHoverStyle.mock.calls;
    }

    it('should only restyle changed dataset and index pairs, in input order', function() {
      const previous = [
        {datasetIndex: 1, index: 2},
        {datasetIndex: 0, index: 1},
        {datasetIndex: 1, index: 1}
      ];
      const active = [
        {datasetIndex: 0, index: 2},
        {datasetIndex: 1, index: 1},
        {datasetIndex: 0, index: 0},
        {datasetIndex: 0, index: 2}
      ];

      expect(getChanges(active, previous, false)).toEqual([
        [[previous[0], previous[1]], 'index', false],
        [[active[0], active[2], active[3]], 'index', true]
      ]);
      expect(getChanges(active, previous, true)).toEqual([
        [[previous[0], previous[1]], 'index', false],
        [active, 'index', true]
      ]);
    });

    it('should not scan the other selection for each active item', function() {
      let reads = 0;
      const size = 100;
      const items = (start) => Array.from({length: size}, (_, i) => ({
        datasetIndex: 0,
        get index() {
          reads++;
          return start + i;
        }
      }));

      getChanges(items(0), items(size), false);
      // Count lookups instead of relying on the speed of the test machine.
      expect(reads).toBeLessThan(size * 10);
    });
  });
});
