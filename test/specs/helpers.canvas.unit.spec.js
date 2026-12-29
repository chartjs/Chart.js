describe('Chart.helpers.canvas', function() {
  it.each(['__proto__', 'constructor', 'toString', 'hasOwnProperty'])(
    'should measure a label named %s like any other label',
    function(label) {
      var context = createMockContext();
      var font = "normal 12px 'Helvetica Neue', 'Helvetica', 'Arial', sans-serif";
      var cache = {};

      // The mock context measures text at 10px per character.
      expect(Chart.helpers._longestText(context, font, [label], cache))
        .toEqual(label.length * 10);
      // A second call reads the cached width and measures nothing again.
      expect(Chart.helpers._longestText(context, font, [label], cache))
        .toEqual(label.length * 10);
      expect(context.getCalls().filter(call => call.name === 'measureText').length)
        .toEqual(1);
    });
});
