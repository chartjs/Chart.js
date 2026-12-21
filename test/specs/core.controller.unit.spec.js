describe('Chart', function() {
  // A chart is created without a canvas when its item is missing, e.g. a
  // canvas removed before the chart was created, or an unknown element id.
  it('should not treat a chart that could not acquire a canvas as using one', function() {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    var first = new Chart(null, {type: 'line'});
    var second;

    expect(first.canvas).toBeNull();
    expect(Chart.getChart(null)).toBeUndefined();
    expect(function() {
      second = new Chart(null, {type: 'line'});
    }).not.toThrow();
    expect(console.error).toHaveBeenCalledTimes(2);

    first.destroy();
    second.destroy();
  });
});
