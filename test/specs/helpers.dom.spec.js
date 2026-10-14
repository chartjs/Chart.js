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

    // Issue #11900: CSS `zoom` on the canvas or an ancestor renders the chart at
    // a different size than its layout box. Pointer deltas reported by the browser
    // are in rendered pixels, so hit testing must account for the zoom factor.
    describe('CSS zoom', function() {
      function zoomedChartConfig() {
        return {
          type: 'bar',
          data: {
            labels: ['a', 'b', 'c'],
            datasets: [{data: [10, 20, 30]}]
          },
          options: {
            responsive: false,
            animation: false,
            interaction: {mode: 'nearest', intersect: true},
            hover: {mode: 'nearest', intersect: true},
            plugins: {
              legend: {display: false},
              tooltip: {enabled: true}
            }
          }
        };
      }

      // Dispatch an event at a visual (client) coordinate and wait until the
      // chart has processed it. jasmine.triggerMouseEvent is not usable here:
      // it computes clientX from rect.left + layout point, which under CSS zoom
      // is itself wrong (the visible point is rect.left + point * scale).
      function dispatchAt(chart, type, clientX, clientY) {
        return new Promise((resolve) => {
          const canvas = chart.canvas;
          let event;
          if (type === 'touchmove') {
            try {
              const touch = new Touch({
                identifier: 1,
                target: canvas,
                clientX,
                clientY,
                pageX: clientX + window.scrollX,
                pageY: clientY + window.scrollY,
                screenX: clientX,
                screenY: clientY,
                force: 1
              });
              event = new TouchEvent('touchmove', {
                touches: [touch],
                targetTouches: [touch],
                changedTouches: [touch],
                bubbles: true,
                cancelable: true,
                view: window
              });
            } catch (err) {
              // No Touch/TouchEvent constructors in this browser (e.g. Firefox).
              resolve(false);
              return;
            }
          } else {
            event = new MouseEvent(type, {
              clientX,
              clientY,
              bubbles: true,
              cancelable: true,
              view: window
            });
          }
          window.afterEvent(chart, type, () => resolve(true));
          canvas.dispatchEvent(event);
        });
      }

      async function visualCenter(chart, index, context) {
        const rect = chart.canvas.getBoundingClientRect();
        const scale = rect.width / chart.canvas.offsetWidth;
        if (Math.abs(scale - 1) < 0.1) {
          // The browser ignored the zoom property: cannot exercise CSS zoom here.
          context.skip('CSS zoom is not supported in this browser');
        }
        const point = chart.getDatasetMeta(0).data[index].getCenterPoint();
        return {
          x: rect.left + point.x * scale,
          y: rect.top + point.y * scale
        };
      }

      it('should activate the hovered element with zoom: 2 on the container (#11900)', async function(context) {
        const chart = window.acquireChart(zoomedChartConfig(), {
          canvas: {height: 300, width: 300},
          wrapper: {class: 'chartjs-wrapper', style: 'zoom: 2'}
        });

        const pos = await visualCenter(chart, 1, context);
        await dispatchAt(chart, 'mousemove', pos.x, pos.y);

        expect(chart.getActiveElements().map(el => el.index)).toEqual([1]);
        expect(chart.tooltip.title).toEqual(['b']);
      });

      it('should activate the hovered element with fractional zoom: 1.5 (#11900)', async function(context) {
        const chart = window.acquireChart(zoomedChartConfig(), {
          canvas: {height: 300, width: 300},
          wrapper: {class: 'chartjs-wrapper', style: 'zoom: 1.5'}
        });

        const pos = await visualCenter(chart, 2, context);
        await dispatchAt(chart, 'mousemove', pos.x, pos.y);

        expect(chart.getActiveElements().map(el => el.index)).toEqual([2]);
        expect(chart.tooltip.title).toEqual(['c']);
      });

      it('should activate the touched element with zoom: 2 on the container (#11900)', async function(context) {
        if (typeof Touch !== 'function' || typeof TouchEvent !== 'function') {
          context.skip('Touch events are not supported in this browser');
        }
        const chart = window.acquireChart(zoomedChartConfig(), {
          canvas: {height: 300, width: 300},
          wrapper: {class: 'chartjs-wrapper', style: 'zoom: 2'}
        });

        const pos = await visualCenter(chart, 1, context);
        const dispatched = await dispatchAt(chart, 'touchmove', pos.x, pos.y);
        expect(dispatched).toBe(true);

        expect(chart.getActiveElements().map(el => el.index)).toEqual([1]);
        expect(chart.tooltip.title).toEqual(['b']);
      });
    });
  });

  describe('getRelativePosition on a transformed chart', function() {
    [
      ['rotate(90deg)', 'transform: rotate(90deg)', 1],
      ['rotate(90deg) with zoom: 1.5', 'zoom: 1.5; transform: rotate(90deg)', 1.5]
    ].forEach(([name, style, zoom]) => {
      it('should activate the hovered element with ' + name, async function() {
        const chart = window.acquireChart({
          type: 'bar',
          data: {labels: ['a', 'b', 'c'], datasets: [{data: [10, 20, 30]}]},
          options: {responsive: false, animation: false}
        }, {
          canvas: {height: 200, width: 300},
          wrapper: {style: 'position: absolute; left: 100px; top: 100px; width: 300px; height: 200px; ' + style}
        });
        const rect = chart.canvas.getBoundingClientRect();
        const point = chart.getDatasetMeta(0).data[1].getCenterPoint();
        const moved = new Promise((resolve) => window.afterEvent(chart, 'mousemove', resolve));
        chart.canvas.dispatchEvent(new MouseEvent('mousemove', {
          clientX: rect.right - point.y * zoom,
          clientY: rect.top + point.x * zoom,
          bubbles: true,
          view: window
        }));
        await moved;
        expect(chart.getActiveElements().map(el => el.index)).toEqual([1]);
      });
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

  it('should respect aspect ratio and skip container height', () => {
    const container = document.createElement('div');
    container.style.width = '500px';
    container.style.height = '200px';

    document.body.appendChild(container);

    const target = document.createElement('div');
    target.style.width = '500px';
    target.style.height = '500px';
    container.appendChild(target);

    expect(helpers.getMaximumSize(target, undefined, undefined, 1)).toEqual(expect.objectContaining({width: 500, height: 500}));

    document.body.removeChild(container);
  });

  it('should round non-integer container dimensions', () => {
    const container = document.createElement('div');
    container.style.width = '799.999px';
    container.style.height = '299.999px';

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
