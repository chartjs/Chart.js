describe('DOM helpers tests', function() {
  let helpers;

  beforeAll(function() {
    helpers = window.Chart.helpers;
  });

  it ('should get the maximum size for a node', function() {
    // Create div with fixed size as a test bed
    var div = document.createElement('div');
    div.style.width = '200px';
    div.style.height = '300px';

    document.body.appendChild(div);

    // Create the div we want to get the max size for
    var innerDiv = document.createElement('div');
    div.appendChild(innerDiv);

    expect(helpers.getMaximumSize(innerDiv)).toEqual(expect.objectContaining({width: 200, height: 300}));

    document.body.removeChild(div);
  });

  it ('should get the maximum width and height for a node in a ShadowRoot', function() {
    // Create div with fixed size as a test bed
    var div = document.createElement('div');
    div.style.width = '200px';
    div.style.height = '300px';

    document.body.appendChild(div);

    if (!div.attachShadow) {
      // Shadow DOM is not natively supported
      return;
    }

    var shadow = div.attachShadow({mode: 'closed'});

    // Create the div we want to get the max size for
    var innerDiv = document.createElement('div');
    shadow.appendChild(innerDiv);

    expect(helpers.getMaximumSize(innerDiv)).toEqual(expect.objectContaining({width: 200, height: 300}));

    document.body.removeChild(div);
  });

  it ('should get the maximum width of a node that has a max-width style', function() {
    // Create div with fixed size as a test bed
    var div = document.createElement('div');
    div.style.width = '200px';
    div.style.height = '300px';

    document.body.appendChild(div);

    // Create the div we want to get the max size for and set a max-width style
    var innerDiv = document.createElement('div');
    innerDiv.style.maxWidth = '150px';
    div.appendChild(innerDiv);

    expect(helpers.getMaximumSize(innerDiv)).toEqual(expect.objectContaining({width: 150}));

    document.body.removeChild(div);
  });

  it ('should get the maximum height of a node that has a max-height style', function() {
    // Create div with fixed size as a test bed
    var div = document.createElement('div');
    div.style.width = '200px';
    div.style.height = '300px';

    document.body.appendChild(div);

    // Create the div we want to get the max size for and set a max-height style
    var innerDiv = document.createElement('div');
    innerDiv.style.maxHeight = '150px';
    div.appendChild(innerDiv);

    expect(helpers.getMaximumSize(innerDiv)).toEqual(expect.objectContaining({height: 150}));

    document.body.removeChild(div);
  });

  it ('should get the maximum width of a node when the parent has a max-width style', function() {
    // Create div with fixed size as a test bed
    var div = document.createElement('div');
    div.style.width = '200px';
    div.style.height = '300px';

    document.body.appendChild(div);

    // Create an inner wrapper around our div we want to size and give that a max-width style
    var parentDiv = document.createElement('div');
    parentDiv.style.maxWidth = '150px';
    div.appendChild(parentDiv);

    // Create the div we want to get the max size for
    var innerDiv = document.createElement('div');
    parentDiv.appendChild(innerDiv);

    expect(helpers.getMaximumSize(innerDiv)).toEqual(expect.objectContaining({width: 150}));

    document.body.removeChild(div);
  });

  it ('should get the maximum height of a node when the parent has a max-height style', function() {
    // Create div with fixed size as a test bed
    var div = document.createElement('div');
    div.style.width = '200px';
    div.style.height = '300px';

    document.body.appendChild(div);

    // Create an inner wrapper around our div we want to size and give that a max-height style
    var parentDiv = document.createElement('div');
    parentDiv.style.maxHeight = '150px';
    div.appendChild(parentDiv);

    // Create the div we want to get the max size for
    var innerDiv = document.createElement('div');
    innerDiv.style.height = '300px'; // make it large
    parentDiv.appendChild(innerDiv);

    expect(helpers.getMaximumSize(innerDiv)).toEqual(expect.objectContaining({height: 150}));

    document.body.removeChild(div);
  });

  it('should preserve fractional percentages and pixels in canvas size limits', function() {
    const div = document.createElement('div');
    div.style.width = '800px';
    div.style.height = '400px';
    const canvas = document.createElement('canvas');
    div.appendChild(canvas);
    document.body.appendChild(div);

    try {
      canvas.style.maxWidth = '0.5%';
      canvas.style.maxHeight = '50.5%';
      expect(helpers.getMaximumSize(canvas)).toEqual({width: 4, height: 202});

      canvas.style.maxWidth = '250.5px';
      canvas.style.maxHeight = '150.5px';
      expect(helpers.getMaximumSize(canvas)).toEqual({width: 250.5, height: 150.5});
    } finally {
      div.remove();
    }
  });

  it ('should get the maximum width of a node that has a percentage max-width style', function() {
    // Create div with fixed size as a test bed
    var div = document.createElement('div');
    div.style.width = '200px';
    div.style.height = '300px';

    document.body.appendChild(div);

    // Create the div we want to get the max size for and set a max-width style
    var innerDiv = document.createElement('div');
    innerDiv.style.maxWidth = '50%';
    div.appendChild(innerDiv);

    expect(helpers.getMaximumSize(innerDiv)).toEqual(expect.objectContaining({width: 100}));

    document.body.removeChild(div);
  });

  it('should get the maximum height of a node that has a percentage max-height style', function() {
    // Create div with fixed size as a test bed
    var div = document.createElement('div');
    div.style.width = '200px';
    div.style.height = '300px';

    document.body.appendChild(div);

    // Create the div we want to get the max size for and set a max-height style
    var innerDiv = document.createElement('div');
    innerDiv.style.maxHeight = '50%';
    div.appendChild(innerDiv);

    expect(helpers.getMaximumSize(innerDiv)).toEqual(expect.objectContaining({height: 150}));

    document.body.removeChild(div);
  });

  it ('should get the maximum width of a node when the parent has a percentage max-width style', function() {
    // Create div with fixed size as a test bed
    var div = document.createElement('div');
    div.style.width = '200px';
    div.style.height = '300px';

    document.body.appendChild(div);

    // Create an inner wrapper around our div we want to size and give that a max-width style
    var parentDiv = document.createElement('div');
    parentDiv.style.maxWidth = '50%';
    div.appendChild(parentDiv);

    // Create the div we want to get the max size for
    var innerDiv = document.createElement('div');
    parentDiv.appendChild(innerDiv);

    expect(helpers.getMaximumSize(innerDiv)).toEqual(expect.objectContaining({width: 100}));

    document.body.removeChild(div);
  });

  it ('should get the maximum height of a node when the parent has a percentage max-height style', function() {
    // Create div with fixed size as a test bed
    var div = document.createElement('div');
    div.style.width = '200px';
    div.style.height = '300px';

    document.body.appendChild(div);

    // Create an inner wrapper around our div we want to size and give that a max-height style
    var parentDiv = document.createElement('div');
    parentDiv.style.maxHeight = '50%';
    div.appendChild(parentDiv);

    var innerDiv = document.createElement('div');
    innerDiv.style.height = '300px'; // make it large
    parentDiv.appendChild(innerDiv);

    expect(helpers.getMaximumSize(innerDiv)).toEqual(expect.objectContaining({height: 150}));

    document.body.removeChild(div);
  });

  it ('Should get padding of parent as number (pixels) when defined as percent (returns incorrectly in IE11)', function() {

    // Create div with fixed size as a test bed
    var div = document.createElement('div');
    div.style.width = '300px';
    div.style.height = '300px';
    document.body.appendChild(div);

    // Inner DIV to have 5% padding of parent
    var innerDiv = document.createElement('div');

    div.appendChild(innerDiv);

    var canvas = document.createElement('canvas');
    innerDiv.appendChild(canvas);

    // No padding
    expect(helpers.getMaximumSize(canvas)).toEqual(expect.objectContaining({width: 300}));

    // test with percentage
    innerDiv.style.padding = '5%';
    expect(helpers.getMaximumSize(canvas)).toEqual(expect.objectContaining({width: 270}));

    // test with pixels
    innerDiv.style.padding = '10px';
    expect(helpers.getMaximumSize(canvas)).toEqual(expect.objectContaining({width: 280}));

    document.body.removeChild(div);
  });

  it ('should leave styled height and width on canvas if explicitly set', function() {
    var chart = window.acquireChart({}, {
      canvas: {
        height: 200,
        width: 200,
        style: 'height: 400px; width: 400px;'
      }
    });

    helpers.retinaScale(chart, true);

    var canvas = chart.canvas;

    expect(canvas.style.height).toBe('400px');
    expect(canvas.style.width).toBe('400px');
  });

  it ('should handle devicePixelRatio correctly', function() {
    const chartWidth = 800;
    const chartHeight = 400;
    let devicePixelRatio = 0.8999999761581421; // 1.7999999523162842;
    var chart = window.acquireChart({}, {
      canvas: {
        width: chartWidth,
        height: chartHeight,
      }
    });

    helpers.retinaScale(chart, devicePixelRatio, true);

    var canvas = chart.canvas;
    expect(canvas.width).toBe(Math.round(chartWidth * devicePixelRatio));
    expect(canvas.height).toBe(Math.round(chartHeight * devicePixelRatio));

    expect(chart.width).toBe(chartWidth);
    expect(chart.height).toBe(chartHeight);

    expect(canvas.style.width).toBe(`${chartWidth}px`);
    expect(canvas.style.height).toBe(`${chartHeight}px`);
  });

  it ('should stop reporting a change once a fractional size is applied', function() {
    var chart = window.acquireChart({}, {
      canvas: {
        width: 300,
        height: 150,
      }
    });

    chart.width = 300.4;
    chart.height = 150.2;

    // the canvas keeps whole pixels only so a fractional size still has to settle
    expect(helpers.retinaScale(chart, 2, true)).toBe(true);
    expect(helpers.retinaScale(chart, 2, true)).toBe(false);

    expect(chart.canvas.width).toBe(600);
    expect(chart.canvas.height).toBe(300);
  });

  describe('getRelativePosition', function() {
    it('should use offsetX/Y when available', function() {
      const event = {offsetX: 50, offsetY: 100};
      const chart = window.acquireChart({}, {
        canvas: {
          height: 200,
          width: 200,
        }
      });
      expect(helpers.getRelativePosition(event, chart)).toEqual({x: 50, y: 100});

      const chart2 = window.acquireChart({}, {
        canvas: {
          height: 200,
          width: 200,
          style: 'padding: 10px'
        }
      });
      expect(helpers.getRelativePosition(event, chart2)).toEqual({
        x: Math.round((event.offsetX - 10) / 180 * 200),
        y: Math.round((event.offsetY - 10) / 180 * 200)
      });

      const chart3 = window.acquireChart({}, {
        canvas: {
          height: 200,
          width: 200,
          style: 'width: 400px, height: 400px; padding: 10px'
        }
      });
      expect(helpers.getRelativePosition(event, chart3)).toEqual({
        x: Math.round((event.offsetX - 10) / 360 * 400),
        y: Math.round((event.offsetY - 10) / 360 * 400)
      });

      const chart4 = window.acquireChart({}, {
        canvas: {
          height: 200,
          width: 200,
          style: 'width: 400px, height: 400px; padding: 10px; position: absolute; left: 20, top: 20'
        }
      });
      expect(helpers.getRelativePosition(event, chart4)).toEqual({
        x: Math.round((event.offsetX - 10) / 360 * 400),
        y: Math.round((event.offsetY - 10) / 360 * 400)
      });

    });

    it('should calculate from clientX/Y as fallback', function() {
      const chart = window.acquireChart({}, {
        canvas: {
          height: 200,
          width: 200,
        }
      });

      const event = {
        clientX: 50,
        clientY: 100
      };

      const rect = chart.canvas.getBoundingClientRect();
      const pos = helpers.getRelativePosition(event, chart);
      expect(Math.abs(pos.x - Math.round(event.clientX - rect.x))).toBeLessThanOrEqual(1);
      expect(Math.abs(pos.y - Math.round(event.clientY - rect.y))).toBeLessThanOrEqual(1);

      const chart2 = window.acquireChart({}, {
        canvas: {
          height: 200,
          width: 200,
          style: 'padding: 10px'
        }
      });
      const rect2 = chart2.canvas.getBoundingClientRect();
      const pos2 = helpers.getRelativePosition(event, chart2);
      expect(Math.abs(pos2.x - Math.round((event.clientX - rect2.x - 10) / 180 * 200))).toBeLessThanOrEqual(1);
      expect(Math.abs(pos2.y - Math.round((event.clientY - rect2.y - 10) / 180 * 200))).toBeLessThanOrEqual(1);

      const chart3 = window.acquireChart({}, {
        canvas: {
          height: 200,
          width: 200,
          style: 'width: 400px, height: 400px; padding: 10px'
        }
      });
      const rect3 = chart3.canvas.getBoundingClientRect();
      const pos3 = helpers.getRelativePosition(event, chart3);
      expect(Math.abs(pos3.x - Math.round((event.clientX - rect3.x - 10) / 360 * 400))).toBeLessThanOrEqual(1);
      expect(Math.abs(pos3.y - Math.round((event.clientY - rect3.y - 10) / 360 * 400))).toBeLessThanOrEqual(1);
    });

    it.each([
      {style: '', scaleX: 0.5, scaleY: 0.5, expected: {x: 50, y: 100}},
      {style: '', scaleX: 2, scaleY: 0.5, expected: {x: 50, y: 100}},
      {style: 'padding: 10px; border: 5px solid black', scaleX: 1, scaleY: 1, expected: {x: 41, y: 100}},
      {style: 'padding: 10px; border: 5px solid black', scaleX: 1.5, scaleY: 1.5, expected: {x: 41, y: 100}}
    ])('should account for scale($scaleX, $scaleY) in the clientX/Y fallback with style "$style"', function({style, scaleX, scaleY, expected}) {
      const chart = window.acquireChart({options: {devicePixelRatio: 2}}, {canvas: {height: 200, width: 200, style}});
      const {canvas} = chart;
      canvas.parentNode.style.transform = `scale(${scaleX}, ${scaleY})`;
      const rect = canvas.getBoundingClientRect();
      const touch = {
        clientX: rect.left + 50 * scaleX,
        clientY: rect.top + 100 * scaleY
      };

      expect(helpers.getRelativePosition({touches: [touch]}, chart)).toEqual(expected);
      // offsetX/Y of a mouse event are right without the scale.
      let mouse;
      canvas.addEventListener('mousemove', (event) => {
        mouse = helpers.getRelativePosition(event, chart);
      });
      canvas.dispatchEvent(new MouseEvent('mousemove', touch));
      expect(mouse).toEqual(expected);
    });

    it('should return a position for a touch on a hidden canvas', function() {
      const chart = window.acquireChart({}, {canvas: {height: 200, width: 200}});
      chart.canvas.style.display = 'none';

      expect(helpers.getRelativePosition({touches: [{clientX: 50, clientY: 100}]}, chart)).toEqual({x: 50, y: 100});
    });

    it ('should get the correct relative position for a node in a ShadowRoot', function() {
      const event = {
        offsetX: 50,
        offsetY: 100,
        clientX: 50,
        clientY: 100
      };

      const chart = window.acquireChart({}, {
        canvas: {
          height: 200,
          width: 200,
        },
        useShadowDOM: true
      });

      event.target = chart.canvas.parentNode.host;
      expect(event.target.shadowRoot).not.toEqual(null);
      const rect = chart.canvas.getBoundingClientRect();
      const pos = helpers.getRelativePosition(event, chart);
      expect(Math.abs(pos.x - Math.round(event.clientX - rect.x))).toBeLessThanOrEqual(1);
      expect(Math.abs(pos.y - Math.round(event.clientY - rect.y))).toBeLessThanOrEqual(1);

      const chart2 = window.acquireChart({}, {
        canvas: {
          height: 200,
          width: 200,
          style: 'padding: 10px'
        },
        useShadowDOM: true
      });

      event.target = chart2.canvas.parentNode.host;
      const rect2 = chart2.canvas.getBoundingClientRect();
      const pos2 = helpers.getRelativePosition(event, chart2);
      expect(Math.abs(pos2.x - Math.round((event.clientX - rect2.x - 10) / 180 * 200))).toBeLessThanOrEqual(1);
      expect(Math.abs(pos2.y - Math.round((event.clientY - rect2.y - 10) / 180 * 200))).toBeLessThanOrEqual(1);

      const chart3 = window.acquireChart({}, {
        canvas: {
          height: 200,
          width: 200,
          style: 'width: 400px, height: 400px; padding: 10px'
        },
        useShadowDOM: true
      });

      event.target = chart3.canvas.parentNode.host;
      const rect3 = chart3.canvas.getBoundingClientRect();
      const pos3 = helpers.getRelativePosition(event, chart3);
      expect(Math.abs(pos3.x - Math.round((event.clientX - rect3.x - 10) / 360 * 400))).toBeLessThanOrEqual(1);
      expect(Math.abs(pos3.y - Math.round((event.clientY - rect3.y - 10) / 360 * 400))).toBeLessThanOrEqual(1);
    });

    it('Should not return NaN with a custom event', async function() {
      let dataX = null;
      let dataY = null;
      const chart = window.acquireChart(
        {
          type: 'bar',
          data: {
            datasets: [{
              data: [{x: 'first', y: 10}, {x: 'second', y: 5}, {x: 'third', y: 15}]
            }]
          },
          options: {
            onHover: (e) => {
              const canvasPosition = Chart.helpers.getRelativePosition(e, chart);

              dataX = canvasPosition.x;
              dataY = canvasPosition.y;
            }
          }
        });

      const point = chart.getDatasetMeta(0).data[1];
      await triggerMouseEvent(chart, 'mousemove', point);

      expect(dataX).not.toEqual(NaN);
      expect(dataY).not.toEqual(NaN);
    });

    it('Should give consistent results for native and chart events', async function() {
      let chartPosition = null;
      const chart = window.acquireChart(
        {
          type: 'bar',
          data: {
            datasets: [{
              data: [{x: 'first', y: 10}, {x: 'second', y: 5}, {x: 'third', y: 15}]
            }]
          },
          options: {
            onHover: (chartEvent) => {
              chartPosition = Chart.helpers.getRelativePosition(chartEvent, chart);
            }
          }
        });

      const point = chart.getDatasetMeta(0).data[1];
      const nativeEvent = await triggerMouseEvent(chart, 'mousemove', point);
      const nativePosition = Chart.helpers.getRelativePosition(nativeEvent, chart);

      expect(chartPosition).not.toBeNull();
      expect(nativePosition).toEqual({x: chartPosition.x, y: chartPosition.y});
    });

    const acquireBarChart = (wrapperStyle = '', canvasStyle = '') => window.acquireChart({
      type: 'bar',
      data: {labels: ['a', 'b', 'c'], datasets: [{data: [10, 20, 30]}]},
      options: {responsive: false, animation: false}
    }, {
      canvas: {height: 200, width: 300, style: canvasStyle},
      wrapper: {style: 'position: absolute; left: 100px; top: 100px; width: 300px; height: 200px; ' + wrapperStyle}
    });

    it.each([
      {on: 'the container', style: 'zoom: 2', zoom: 2},
      {on: 'the container', style: 'zoom: 0.5', zoom: 0.5},
      {on: 'the canvas', style: 'zoom: 2', zoom: 2},
      {on: 'the container', style: 'transform: rotate(90deg)', zoom: 1, rotated: true},
      {on: 'the container', style: 'zoom: 1.5; transform: rotate(90deg)', zoom: 1.5, rotated: true}
    ])('should activate the hovered element with $style on $on', async function({on, style, zoom, rotated}) {
      const chart = on === 'the canvas' ? acquireBarChart('', style) : acquireBarChart(style);
      const {x, y} = chart.getDatasetMeta(0).data[1].getCenterPoint();
      const {width} = chart.canvas.getBoundingClientRect();

      // Relative to the top left corner of the canvas on the screen, in zoomed pixels.
      const point = rotated ? {x: width - y * zoom, y: x * zoom} : {x: x * zoom, y: y * zoom};
      await triggerMouseEvent(chart, 'mousemove', point);

      expect(chart.getActiveElements().map(({index}) => index)).toEqual([1]);
    });

    it('should activate the hovered element in a browser without currentCSSZoom', async function() {
      const chart = acquireBarChart();
      Object.defineProperty(chart.canvas, 'currentCSSZoom', {value: undefined});

      await triggerMouseEvent(chart, 'mousemove', chart.getDatasetMeta(0).data[1].getCenterPoint());

      expect(chart.getActiveElements().map(({index}) => index)).toEqual([1]);
    });

    // Firefox on a desktop has no Touch.
    it.skipIf(typeof Touch === 'undefined')('should activate the touched element with zoom: 2 on the container', async function() {
      const chart = acquireBarChart('zoom: 2');
      const {x, y} = chart.getDatasetMeta(0).data[1].getCenterPoint();
      const {left, top} = chart.canvas.getBoundingClientRect();
      const touch = new Touch({identifier: 1, target: chart.canvas, clientX: left + x * 2, clientY: top + y * 2});

      const touched = new Promise((resolve) => window.afterEvent(chart, 'touchmove', resolve));
      chart.canvas.dispatchEvent(new TouchEvent('touchmove', {touches: [touch]}));
      await touched;

      expect(chart.getActiveElements().map(({index}) => index)).toEqual([1]);
    });
  });

  it('should respect aspect ratio and container width', () => {
    const container = document.createElement('div');
    container.style.width = '200px';
    container.style.height = '500px';

    document.body.appendChild(container);

    const target = document.createElement('div');
    target.style.width = '500px';
    target.style.height = '500px';
    container.appendChild(target);

    expect(helpers.getMaximumSize(target, 200, 500, 1)).toEqual(expect.objectContaining({width: 200, height: 200}));

    document.body.removeChild(container);
  });

  it('should respect aspect ratio and container height', () => {
    const container = document.createElement('div');
    container.style.width = '500px';
    container.style.height = '200px';

    document.body.appendChild(container);

    const target = document.createElement('div');
    target.style.width = '500px';
    target.style.height = '500px';
    container.appendChild(target);

    expect(helpers.getMaximumSize(target, 500, 200, 1)).toEqual(expect.objectContaining({width: 200, height: 200}));

    document.body.removeChild(container);
  });

  it('should not limit the height to a container that grows with its content', () => {
    // https://github.com/chartjs/Chart.js/issues/11005
    const container = document.createElement('div');
    container.style.width = '900px';

    document.body.appendChild(container);

    const target = document.createElement('div');
    target.style.width = '600px';
    target.style.height = '300px';
    container.appendChild(target);

    expect(container.clientHeight).toBe(300);
    expect(helpers.getMaximumSize(target, 900, 300, 2)).toEqual(expect.objectContaining({width: 900, height: 450}));
    expect(target.style.height).toBe('300px');

    document.body.removeChild(container);
  });

  it('should not limit the height to a grid row that is as high as its neighbour', () => {
    const grid = document.createElement('div');
    grid.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; width: 900px';

    document.body.appendChild(grid);

    const targets = [0, 1].map(() => {
      const container = document.createElement('div');
      grid.appendChild(container);
      const target = document.createElement('div');
      target.style.width = '300px';
      target.style.height = '150px';
      container.appendChild(target);
      return target;
    });

    // The neighbour alone keeps the row, and so the container, 150px high.
    expect(helpers.getMaximumSize(targets[0], 450, 150, 2)).toEqual(expect.objectContaining({width: 450, height: 225}));
    expect(helpers.getMaximumSize(targets[1], 450, 150, 2)).toEqual(expect.objectContaining({width: 450, height: 225}));

    document.body.removeChild(grid);
  });

  it('should limit the height to the max-height of a container that grows with its content', () => {
    const container = document.createElement('div');
    container.style.width = '600px';
    container.style.maxHeight = '200px';

    document.body.appendChild(container);

    const target = document.createElement('div');
    target.style.width = '300px';
    target.style.height = '150px';
    container.appendChild(target);

    expect(helpers.getMaximumSize(target, 600, 150, 2)).toEqual(expect.objectContaining({width: 400, height: 200}));

    document.body.removeChild(container);
  });

  it('should limit the height to a container sized by a border-box height', () => {
    const container = document.createElement('div');
    container.style.cssText = 'box-sizing: border-box; width: 520px; height: 220px; padding: 10px';

    document.body.appendChild(container);

    const target = document.createElement('div');
    target.style.width = '300px';
    target.style.height = '150px';
    container.appendChild(target);

    expect(helpers.getMaximumSize(target, 500, 200, 2)).toEqual(expect.objectContaining({width: 400, height: 200}));

    document.body.removeChild(container);
  });

  it('should respect aspect ratio and container height when dimensions are omitted', () => {
    const container = document.createElement('div');
    container.style.width = '500px';
    container.style.height = '200px';

    document.body.appendChild(container);

    const target = document.createElement('div');
    target.style.width = '500px';
    target.style.height = '500px';
    container.appendChild(target);

    expect(helpers.getMaximumSize(target, undefined, undefined, 1)).toEqual(expect.objectContaining({width: 200, height: 200}));

    document.body.removeChild(container);
  });

  it('should round non-integer container dimensions', () => {
    const container = document.createElement('div');
    container.style.width = '799.999px';
    container.style.height = '399.999px';

    document.body.appendChild(container);

    const target = document.createElement('div');
    target.style.width = '200px';
    target.style.height = '100px';
    container.appendChild(target);

    expect(helpers.getMaximumSize(target, undefined, undefined, 2)).toEqual(expect.objectContaining({width: 800, height: 400}));

    document.body.removeChild(container);
  });

  it('should not throw when element.ownerDocument.defaultView is null', () => {
    const detachedDoc = document.implementation.createHTMLDocument('');
    const container = detachedDoc.createElement('div');
    const canvas = detachedDoc.createElement('canvas');
    container.appendChild(canvas);
    detachedDoc.body.appendChild(container);

    expect(canvas.ownerDocument.defaultView).toBeNull();
    expect(() => helpers.getStyle(canvas, 'padding-top')).not.toThrow();
    expect(helpers.getStyle(canvas, 'padding-top')).toBe('');
    expect(() => helpers.getMaximumSize(canvas, 200, 100)).not.toThrow();
    expect(helpers.getMaximumSize(canvas, 200, 100)).toEqual({width: 200, height: 100});
  });
});
