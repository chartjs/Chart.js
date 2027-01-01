const DomPlatform = Chart.platforms.DomPlatform;

describe('Platform.dom', function() {

  describe('context acquisition', function() {
    var canvasId = 'chartjs-canvas';

    beforeEach(function() {
      var canvas = document.createElement('canvas');
      canvas.setAttribute('id', canvasId);
      window.document.body.appendChild(canvas);
    });

    afterEach(function() {
      document.getElementById(canvasId).remove();
    });

    it('should not write dimensions when the intrinsic size already fits', function() {
      const canvas = document.getElementById(canvasId);
      const platform = new DomPlatform();
      const context = platform.acquireContext(canvas);

      expect(canvas.hasAttribute('width')).toBe(false);
      expect(canvas.hasAttribute('height')).toBe(false);
      platform.releaseContext(context);
    });

    it('should use the DomPlatform by default', function() {
      var chart = acquireChart({type: 'line'});

      expect(chart.platform).toBeInstanceOf(Chart.platforms.DomPlatform);

      chart.destroy();
    });

    // see https://github.com/chartjs/Chart.js/issues/2807
    it('should gracefully handle invalid item', function() {
      var chart = new Chart('foobar');

      expect(chart).not.toBeValidChart();

      chart.destroy();
    });

    it('should accept a DOM element id', function() {
      var canvas = document.getElementById(canvasId);
      var chart = new Chart(canvasId);

      expect(chart).toBeValidChart();
      expect(chart.canvas).toBe(canvas);
      expect(chart.ctx).toBe(canvas.getContext('2d'));

      chart.destroy();
    });

    it('should accept a canvas element', function() {
      var canvas = document.getElementById(canvasId);
      var chart = new Chart(canvas);

      expect(chart).toBeValidChart();
      expect(chart.canvas).toBe(canvas);
      expect(chart.ctx).toBe(canvas.getContext('2d'));

      chart.destroy();
    });

    it('should accept a canvas context2D', function() {
      var canvas = document.getElementById(canvasId);
      var context = canvas.getContext('2d');
      var chart = new Chart(context);

      expect(chart).toBeValidChart();
      expect(chart.canvas).toBe(canvas);
      expect(chart.ctx).toBe(context);

      chart.destroy();
    });

    it('should accept an array containing canvas', function() {
      var canvas = document.getElementById(canvasId);
      var chart = new Chart([canvas]);

      expect(chart).toBeValidChart();
      expect(chart.canvas).toBe(canvas);
      expect(chart.ctx).toBe(canvas.getContext('2d'));

      chart.destroy();
    });

    it('should accept a canvas from an iframe', async function() {
      var iframe = document.createElement('iframe');
      var loaded = new Promise((resolve) => {
        iframe.onload = resolve;
      });

      document.body.appendChild(iframe);
      await loaded;

      var doc = iframe.contentDocument;
      doc.body.innerHTML += '<canvas id="chart"></canvas>';
      var canvas = doc.getElementById('chart');
      var chart = new Chart(canvas);

      expect(chart).toBeValidChart();
      expect(chart.canvas).toBe(canvas);
      expect(chart.ctx).toBe(canvas.getContext('2d'));

      chart.destroy();
      canvas.remove();
      iframe.remove();
    });
  });

  describe('config.options.aspectRatio', function() {
    it('should use default "global" aspect ratio for render and display sizes', function() {
      var chart = acquireChart({
        options: {
          responsive: false
        }
      }, {
        canvas: {
          style: 'width: 620px'
        }
      });

      expect(chart).toBeChartOfSize({
        dw: 620, dh: 310,
        rw: 620, rh: 310,
      });
    });

    it('should use default "chart" aspect ratio for render and display sizes', function() {
      var ratio = Chart.overrides.doughnut.aspectRatio;
      Chart.overrides.doughnut.aspectRatio = 1;

      var chart = acquireChart({
        type: 'doughnut',
        options: {
          responsive: false
        }
      }, {
        canvas: {
          style: 'width: 425px'
        }
      });

      Chart.overrides.doughnut.aspectRatio = ratio;

      expect(chart).toBeChartOfSize({
        dw: 425, dh: 425,
        rw: 425, rh: 425,
      });
    });

    it('should use "user" aspect ratio for render and display sizes', function() {
      var chart = acquireChart({
        options: {
          responsive: false,
          aspectRatio: 3
        }
      }, {
        canvas: {
          style: 'width: 405px'
        }
      });

      expect(chart).toBeChartOfSize({
        dw: 405, dh: 135,
        rw: 405, rh: 135,
      });
    });

    it('should not apply aspect ratio when height specified', function() {
      var chart = acquireChart({
        options: {
          responsive: false,
          aspectRatio: 3
        }
      }, {
        canvas: {
          style: 'width: 400px; height: 410px'
        }
      });

      expect(chart).toBeChartOfSize({
        dw: 400, dh: 410,
        rw: 400, rh: 410,
      });
    });
  });

  describe('config.options.responsive: false', function() {
    it('should use default canvas size for render and display sizes', function() {
      var chart = acquireChart({
        options: {
          responsive: false
        }
      }, {
        canvas: {
          style: ''
        }
      });

      expect(chart).toBeChartOfSize({
        dw: 300, dh: 150,
        rw: 300, rh: 150,
      });
    });

    it('should use canvas attributes for render and display sizes', function() {
      var chart = acquireChart({
        options: {
          responsive: false
        }
      }, {
        canvas: {
          style: '',
          width: 305,
          height: 245,
        }
      });

      expect(chart).toBeChartOfSize({
        dw: 305, dh: 245,
        rw: 305, rh: 245,
      });
    });

    it('should use canvas style for render and display sizes (if no attributes)', function() {
      var chart = acquireChart({
        options: {
          responsive: false
        }
      }, {
        canvas: {
          style: 'width: 345px; height: 125px'
        }
      });

      expect(chart).toBeChartOfSize({
        dw: 345, dh: 125,
        rw: 345, rh: 125,
      });
    });

    it('should use attributes for the render size and style for the display size', function() {
      var chart = acquireChart({
        options: {
          responsive: false
        }
      }, {
        canvas: {
          style: 'width: 345px; height: 125px;',
          width: 165,
          height: 85,
        }
      });

      expect(chart).toBeChartOfSize({
        dw: 345, dh: 125,
        rw: 165, rh: 85,
      });
    });

    // https://github.com/chartjs/Chart.js/issues/3860
    it('should support decimal display width and/or height', function() {
      var chart = acquireChart({
        options: {
          responsive: false
        }
      }, {
        canvas: {
          style: 'width: 345.42px; height: 125.42px;'
        }
      });

      expect(chart).toBeChartOfSize({
        dw: 345, dh: 125,
        rw: 345, rh: 125,
      });
    });
  });

  describe('config.options.responsive: true (maintainAspectRatio: true)', function() {
    it('should fit parent using aspect ratio to calculate size', async function() {
      var chart = acquireChart({
        options: {
          responsive: true,
          maintainAspectRatio: true
        }
      }, {
        canvas: {
          style: 'width: 150px; height: 245px'
        },
        wrapper: {
          style: 'width: 300px; height: 350px'
        }
      });

      await new Promise((resolve) => waitForResize(chart, resolve));
      expect(chart).toBeChartOfSize({
        dw: 214, dh: 350,
        rw: 214, rh: 350,
      });
    });
  });

  describe('controller.destroy', function() {
    it('should reset context to default values', function() {
      var wrapper = document.createElement('div');
      var canvas = document.createElement('canvas');
      wrapper.appendChild(canvas);
      window.document.body.appendChild(wrapper);
      var chart = new Chart(canvas, {});
      var context = chart.ctx;

      chart.destroy();

      // https://www.w3.org/TR/2dcontext/#conformance-requirements
      Chart.helpers.each({
        fillStyle: '#000000',
        font: '10px sans-serif',
        lineJoin: 'miter',
        lineCap: 'butt',
        lineWidth: 1,
        miterLimit: 10,
        shadowBlur: 0,
        shadowColor: 'rgba(0, 0, 0, 0)',
        shadowOffsetX: 0,
        shadowOffsetY: 0,
        strokeStyle: '#000000',
        textAlign: 'start',
        textBaseline: 'alphabetic'
      }, function(value, key) {
        expect(context[key]).toBe(value);
      });

      wrapper.parentNode.removeChild(wrapper);
    });

    it('should leave an initially absent width attribute unset', function() {
      const canvas = document.createElement('canvas');
      const chart = new Chart(canvas, {options: {responsive: false}});

      chart.destroy();

      expect(canvas.getAttribute('width')).toBeNull();
    });

    it('should give a new chart on the same canvas the same size', function() {
      const canvas = document.createElement('canvas');
      canvas.style.width = '500px';
      document.body.appendChild(canvas);

      new Chart(canvas, {options: {responsive: false}}).destroy();
      const chart = new Chart(canvas, {options: {responsive: false}});

      try {
        expect(chart).toBeChartOfSize({
          dw: 500, dh: 250,
          rw: 500, rh: 250,
        });
      } finally {
        chart.destroy();
        canvas.remove();
      }
    });

    it.each(['', 'content-box', 'border-box'])('should restore the initial box-sizing "%s" and the size of the canvas', function(boxSizing) {
      const canvas = document.createElement('canvas');
      canvas.style.cssText = 'width: 300px; height: 150px; padding: 20px';
      canvas.style.boxSizing = boxSizing;
      document.body.appendChild(canvas);
      const {width, height} = canvas.getBoundingClientRect();

      const chart = new Chart(canvas, {type: 'line', options: {responsive: false}});
      chart.destroy();

      const rect = canvas.getBoundingClientRect();
      expect(canvas.style.boxSizing).toBe(boxSizing);
      expect([rect.width, rect.height]).toEqual([width, height]);

      canvas.remove();
    });

    it('should restore canvas initial values', async function() {
      var wrapper = document.createElement('div');
      var canvas = document.createElement('canvas');

      canvas.setAttribute('width', 180);
      canvas.setAttribute('style', 'width: 512px; height: 480px');
      wrapper.setAttribute('style', 'width: 450px; height: 450px; position: relative');

      wrapper.appendChild(canvas);
      window.document.body.appendChild(wrapper);

      var chart = new Chart(canvas.getContext('2d'), {
        options: {
          responsive: true,
          maintainAspectRatio: false
        }
      });

      var resized = new Promise((resolve) => waitForResize(chart, resolve));
      wrapper.style.width = '475px';
      await resized;

      expect(chart).toBeChartOfSize({
        dw: 475, dh: 450,
        rw: 475, rh: 450,
      });

      chart.destroy();

      expect(canvas.getAttribute('width')).toBe('180');
      expect(canvas.getAttribute('height')).toBe(null);
      expect(canvas.style.width).toBe('512px');
      expect(canvas.style.height).toBe('480px');
      expect(canvas.style.display).toBe('');

      wrapper.parentNode.removeChild(wrapper);
    });
  });

  describe('event handling', function() {
    it.each([
      {types: ['mouseout', 'mousemove', 'mouseout'], active: 0},
      {types: ['mousemove', 'mouseout', 'mousemove'], active: 1}
    ])('should keep the last event of each type in order for $types within one frame', async function({types, active}) {
      const seen = [];
      const chart = acquireChart({
        type: 'doughnut',
        data: {datasets: [{data: [1, 1]}]},
        plugins: [{
          id: 'events',
          afterEvent(_chart, {event}) {
            seen.push(event.native);
          }
        }]
      });
      const {left, top} = chart.canvas.getBoundingClientRect();
      const {x, y} = chart.getDatasetMeta(0).data[0].getCenterPoint();

      const events = types.map((type) => {
        const clientX = type === 'mousemove' ? left + x : left - 1;
        return new MouseEvent(type, {clientX, clientY: top + y});
      });

      events.forEach(event => chart.canvas.dispatchEvent(event));
      await new Promise(requestAnimationFrame);

      expect(seen).toHaveLength(2);
      expect(seen[0]).toBe(events[1]);
      expect(seen[1]).toBe(events[2]);
      expect(chart.getActiveElements()).toHaveLength(active);
      expect(chart.tooltip.getActiveElements()).toHaveLength(active);
    });

    it('should keep the event order of each canvas apart', async function() {
      const seen = [];
      const [first, second] = ['first', 'second'].map((name) => acquireChart({
        type: 'doughnut',
        data: {datasets: [{data: [1, 1]}]},
        plugins: [{
          id: 'events',
          afterEvent(_chart, {event}) {
            seen.push(name + ' ' + event.native.type);
          }
        }]
      }));
      const send = (chart, type) => chart.canvas.dispatchEvent(new MouseEvent(type));

      send(first, 'mouseout');
      send(first, 'mousemove');
      send(second, 'mouseout');
      send(first, 'mouseout');
      await new Promise(requestAnimationFrame);

      expect(seen.filter(s => s.startsWith('first'))).toEqual(['first mousemove', 'first mouseout']);
    });

    // https://github.com/chartjs/Chart.js/issues/12126
    describe('after a touch drag', function() {
      function bars(options, plugins) {
        return acquireChart({
          type: 'bar',
          data: {
            labels: ['A', 'B'],
            datasets: [{data: [8, 12]}]
          },
          options,
          plugins
        });
      }

      async function drag(options, plugins) {
        const chart = bars(options, plugins);
        const points = chart.getDatasetMeta(0).data;
        await triggerMouseEvent(chart, 'touchstart', points[0]);
        await triggerMouseEvent(chart, 'touchmove', points[1]);
        expect(chart.tooltip.getActiveElements().map(item => item.index)).toEqual([1]);
        return chart;
      }

      async function pressOutside(type = 'touchstart') {
        document.body.dispatchEvent(new MouseEvent(type, {bubbles: true, clientX: 150, clientY: 250}));
        await new Promise(requestAnimationFrame);
      }

      it.each(['touchstart', 'click'])('ends hover and tooltip on a %s outside the canvas without a mouseout', async function(type) {
        const chart = await drag();
        await pressOutside(type);
        expect(chart.tooltip.getActiveElements()).toEqual([]);
        expect(chart.tooltip.opacity).toBe(0);
        expect(chart.getActiveElements()).toEqual([]);

        chart.update();
        expect(chart.tooltip.getActiveElements()).toEqual([]);
        expect(chart.getActiveElements()).toEqual([]);
      });

      it('keeps a tooltip set by code while ending the hover from the drag', async function() {
        const chart = await drag({plugins: {tooltip: {position: 'nearest'}}});
        const point = chart.getDatasetMeta(0).data[1];
        const active = [0, 1].map(index => ({datasetIndex: 0, index}));
        chart.tooltip.setActiveElements(active, point.getCenterPoint());
        const {caretX} = chart.tooltip;

        await pressOutside();
        expect(chart.getActiveElements()).toEqual([]);
        expect(chart.tooltip.getActiveElements().map(item => item.index)).toEqual([0, 1]);
        expect(chart.tooltip.caretX).toBe(caretX);
      });

      it('keeps hover set by code while closing the tooltip from the drag', async function() {
        const chart = await drag();
        chart.setActiveElements([{datasetIndex: 0, index: 1}]);

        await pressOutside();
        expect(chart.tooltip.getActiveElements()).toEqual([]);
        expect(chart.getActiveElements().map(item => item.index)).toEqual([1]);
      });

      it('keeps only the visible elements set by code, also without an update', async function() {
        const chart = await drag();
        const items = [0, 1].map(index => ({datasetIndex: 0, index}));
        chart.setActiveElements(items);
        chart.tooltip.setActiveElements(items, chart.getDatasetMeta(0).data[1].getCenterPoint());
        chart.toggleDataVisibility(0);

        await pressOutside();
        expect(chart.getActiveElements().map(item => item.index)).toEqual([1]);
        expect(chart.tooltip.getActiveElements().map(item => item.index)).toEqual([1]);
      });

      it('ends the first drag when a second chart receives a touch', async function() {
        const first = await drag();
        const second = await drag();
        expect(first.getActiveElements()).toEqual([]);
        expect(first.tooltip.getActiveElements()).toEqual([]);
        expect(second.tooltip.getActiveElements().map(item => item.index)).toEqual([1]);
      });

      it.each(['mousemove', 'pointermove'])('keeps a later %s hover when a button is activated with the keyboard', async function(type) {
        const chart = await drag({events: [type, 'mouseout', 'touchstart', 'touchmove', 'click']});
        await triggerMouseEvent(chart, type, chart.getDatasetMeta(0).data[0]);
        await pressOutside('click');
        expect(chart.getActiveElements().map(item => item.index)).toEqual([0]);
        expect(chart.tooltip.getActiveElements().map(item => item.index)).toEqual([0]);
      });

      it('does not end mouse hover when beforeEvent cancelled the drag', async function() {
        const chart = bars({}, [{id: 'reject', beforeEvent(_chart, {event}) {
          return event.native.type !== 'touchmove';
        }}]);
        await triggerMouseEvent(chart, 'mousemove', chart.getDatasetMeta(0).data[0]);
        chart.canvas.dispatchEvent(new MouseEvent('touchmove'));
        await pressOutside();
        expect(chart.getActiveElements().map(item => item.index)).toEqual([0]);
        expect(chart.tooltip.getActiveElements().map(item => item.index)).toEqual([0]);
      });

      it('does not hand hover to a mousemove cancelled by beforeEvent', async function() {
        const chart = await drag({}, [{id: 'reject', beforeEvent(_chart, {event}) {
          return event.native.type !== 'mousemove';
        }}]);
        chart.canvas.dispatchEvent(new MouseEvent('mousemove'));
        await pressOutside();
        expect(chart.getActiveElements()).toEqual([]);
        expect(chart.tooltip.getActiveElements()).toEqual([]);
      });

      it('still clears code-set elements on a platform mouseout without coordinates', async function() {
        const chart = await drag();
        const active = [{datasetIndex: 0, index: 1}];
        chart.setActiveElements(active);
        chart.tooltip.setActiveElements(active, chart.getDatasetMeta(0).data[1].getCenterPoint());
        chart._listeners.mouseout({type: 'mouseout', chart, native: new MouseEvent('mouseout'), x: null, y: null});
        expect(chart.getActiveElements()).toEqual([]);
        expect(chart.tooltip.getActiveElements()).toEqual([]);
      });

      it.each(['mouseout', 'pointerout', 'pointerleave'])('only notifies plugins once if a native %s arrives in the same frame', async function(type) {
        const events = ['touchstart', 'touchmove', 'mouseout'];
        if (type !== 'mouseout') {
          events.push(type);
        }
        const leaves = [];
        const chart = await drag({events}, [{id: 'record', beforeEvent(_chart, {event}) {
          if (event.type === 'mouseout') {
            leaves.push(event.native.type);
          }
        }}]);
        const press = pressOutside();
        chart.canvas.dispatchEvent(new MouseEvent(type));
        await press;
        await new Promise(requestAnimationFrame);
        expect(leaves).toEqual([type]);
      });

      it('routes a leave to the mouseout listener when the platform listeners differ', async function() {
        const chart = await drag();
        const move = vi.fn();
        const leave = vi.fn();
        chart.platform.addEventListener(chart, 'touchmove', move);
        chart.platform.addEventListener(chart, 'mouseout', leave);

        chart.canvas.dispatchEvent(new MouseEvent('touchmove'));
        await pressOutside('click');
        expect(move).toHaveBeenCalledTimes(1);
        expect(leave).toHaveBeenCalledTimes(1);
        expect(leave.mock.calls[0][0].type).toBe('mouseout');
      });

      it.each(['touchmove', 'mouseout'])('cancels a pending leave when the %s listener is removed', async function(type) {
        const chart = await drag();
        const handler = vi.spyOn(chart, '_eventHandler');
        const press = pressOutside();
        chart.platform.removeEventListener(chart, type, chart._listeners[type]);
        await press;
        expect(handler).not.toHaveBeenCalled();
      });

      it('handles a touch on the same canvas just once inside a closed shadow root', async function() {
        const chart = await drag();
        const root = chart.canvas.parentNode.attachShadow({mode: 'closed'});
        root.appendChild(chart.canvas);
        const handler = vi.spyOn(chart, '_eventHandler');

        const {x, y} = chart.getDatasetMeta(0).data[0].getCenterPoint();
        const rect = chart.canvas.getBoundingClientRect();
        chart.canvas.dispatchEvent(new MouseEvent('touchstart', {
          bubbles: true, composed: true, clientX: rect.left + x, clientY: rect.top + y
        }));
        await new Promise(requestAnimationFrame);
        expect(handler).toHaveBeenCalledTimes(1);
        expect(chart.tooltip.getActiveElements().map(item => item.index)).toEqual([0]);
      });

      it('keeps the new hover when the next touch returns before the frame', async function() {
        const chart = await drag();
        const {x, y} = chart.getDatasetMeta(0).data[0].getCenterPoint();
        const rect = chart.canvas.getBoundingClientRect();

        document.body.dispatchEvent(new MouseEvent('click', {bubbles: true}));
        chart.canvas.dispatchEvent(new MouseEvent('touchstart', {
          bubbles: true, clientX: rect.left + x, clientY: rect.top + y
        }));
        await new Promise(requestAnimationFrame);
        expect(chart.getActiveElements().map(item => item.index)).toEqual([0]);
        expect(chart.tooltip.getActiveElements().map(item => item.index)).toEqual([0]);
      });

      it('only handles a configured event and then stops listening', async function() {
        const chart = await drag({events: ['touchstart', 'touchmove', 'mouseout']});
        const handler = vi.spyOn(chart, '_eventHandler');

        await pressOutside('click');
        expect(handler).not.toHaveBeenCalled();
        await pressOutside();
        expect(chart.tooltip.getActiveElements()).toEqual([]);
        await pressOutside();
        expect(handler).toHaveBeenCalledTimes(1);
      });

      it('only sends a leave to plugins, without clicking the legend at (0, 0)', async function() {
        const events = [];
        const chart = await drag({
          plugins: {legend: {align: 'start', labels: {padding: 0}}}
        }, [{id: 'record', beforeEvent(_chart, {event}) {
          events.push([event.type, event.native.type, event.native.target]);
        }}]);

        events.length = 0;
        await pressOutside('click');
        expect(events).toEqual([['mouseout', 'mouseout', null]]);
        expect(chart.isDatasetVisible(0)).toBe(true);
        expect(chart.tooltip.getActiveElements()).toEqual([]);
      });

      it('ignores a second finger both on and off the canvas', async function() {
        const chart = await drag();
        const {x, y} = chart.getDatasetMeta(0).data[1].getCenterPoint();
        const rect = chart.canvas.getBoundingClientRect();
        for (const target of [document.body, chart.canvas]) {
          const touch = new Event('touchstart', {bubbles: true});
          touch.touches = [{clientX: rect.left + x, clientY: rect.top + y}, {}];
          target.dispatchEvent(touch);
          await new Promise(requestAnimationFrame);
          expect(chart.tooltip.getActiveElements()).toHaveLength(1);
        }

        await pressOutside();
        expect(chart.tooltip.getActiveElements()).toEqual([]);
      });

      it('respects a disabled mouseout', async function() {
        const chart = await drag({events: ['touchstart', 'touchmove', 'click']});
        await pressOutside();
        expect(chart.tooltip.getActiveElements()).toHaveLength(1);
      });

      it('stops listening after a native mouseout', async function() {
        const chart = await drag();
        await triggerMouseEvent(chart, 'mouseout', {x: -1, y: -1});
        const handler = vi.spyOn(chart, '_eventHandler');
        await pressOutside();
        expect(handler).not.toHaveBeenCalled();
      });

      it('stops listening for the next press when events are rebound', async function() {
        const chart = await drag();
        chart.options.events = ['click'];
        chart.update();
        const handler = vi.spyOn(chart, '_eventHandler');

        await pressOutside('click');
        expect(handler).not.toHaveBeenCalled();
      });
    });

    it('should notify plugins about events', async function() {
      var notifiedEvent;
      var plugin = {
        afterEvent: function(chart, args) {
          notifiedEvent = args.event;
        }
      };
      var chart = acquireChart({
        type: 'line',
        data: {
          labels: ['A', 'B', 'C', 'D'],
          datasets: [{
            data: [10, 20, 30, 100]
          }]
        },
        options: {
          responsive: true
        },
        plugins: [plugin]
      });

      await triggerMouseEvent(chart, 'click', {
        x: chart.width / 2,
        y: chart.height / 2
      });
      // Check that notifiedEvent is correct
      expect(notifiedEvent).not.toBe(undefined);

      // Is type correctly translated
      expect(notifiedEvent.type).toBe('click');

      // Relative Position
      expect(notifiedEvent.x).toBeCloseToPixel(chart.width / 2);
      expect(notifiedEvent.y).toBeCloseToPixel(chart.height / 2);
    });
  });

  describe('isAttached', function() {
    it('should detect detached when canvas is attached to DOM', function() {
      var platform = new DomPlatform();
      var canvas = document.createElement('canvas');
      var div = document.createElement('div');
      var anotherDiv = document.createElement('div');

      expect(platform.isAttached(canvas)).toEqual(false);
      div.appendChild(canvas);
      expect(platform.isAttached(canvas)).toEqual(false);
      anotherDiv.appendChild(div);
      expect(platform.isAttached(canvas)).toEqual(false);
      document.body.appendChild(anotherDiv);

      expect(platform.isAttached(canvas)).toEqual(true);

      anotherDiv.removeChild(div);
      expect(platform.isAttached(canvas)).toEqual(false);
      div.removeChild(canvas);
      expect(platform.isAttached(canvas)).toEqual(false);
      document.body.removeChild(anotherDiv);
      expect(platform.isAttached(canvas)).toEqual(false);
    });
  });
});
