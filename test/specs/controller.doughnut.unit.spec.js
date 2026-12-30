describe('Chart.controllers.doughnut', function() {
  function getArc(options, datasets = [{data: [1, 3]}]) {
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
    const chart = new Chart(canvas, {
      type: 'doughnut',
      data: {labels: ['a', 'b'], datasets},
      options: {
        responsive: false,
        animation: false,
        plugins: {legend: false, title: false},
        ...options,
      },
      platform: Chart.platforms.BasicPlatform,
    });
    const {x, y, innerRadius, outerRadius} = chart.getDatasetMeta(0).data[0];
    chart.destroy();
    return {x, y, innerRadius, outerRadius};
  }

  function expectSameLayout(actual, expected) {
    for (const key of Object.keys(expected)) {
      expect(actual[key], key).toBeCloseTo(expected[key], 6);
    }
  }

  it('should lay out a partial circle the same after whole turns', function() {
    for (const circumference of [90, 180, 270]) {
      for (const rotation of [0, 90, 180, 270]) {
        const expected = getArc({rotation, circumference});

        for (const turns of [-3, -2, -1, 1, 2, 3]) {
          expectSameLayout(getArc({rotation: rotation + turns * 360, circumference}), expected);
        }
      }
    }
  });

  it('should lay out datasets with their own rotation the same after whole turns', function() {
    const getDatasets = (turns) => [
      {data: [1, 3], rotation: 270 + turns * 360, circumference: 90},
      {data: [1, 3], rotation: 315 + turns * 360, circumference: 90},
    ];
    const expected = getArc({}, getDatasets(0));

    for (const turns of [-2, -1, 1, 2]) {
      expectSameLayout(getArc({}, getDatasets(turns)), expected);
    }
  });

  it('should keep a full circle in the center at any rotation', function() {
    const expected = getArc({rotation: 0});

    for (let rotation = -1080; rotation <= 1080; rotation++) {
      expectSameLayout(getArc({rotation}), expected);
    }
  });

  it('should lay out a hidden dataset as a full circle when no dataset is visible', function() {
    const datasets = [{data: [1, 3], hidden: true}];

    expect(getArc({rotation: 270, circumference: 180}, datasets)).toEqual({x: 200, y: 100, innerRadius: 50, outerRadius: 100});
  });
});
