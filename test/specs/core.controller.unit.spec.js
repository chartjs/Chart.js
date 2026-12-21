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
});
