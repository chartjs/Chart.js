import {requestAnimFrame} from '../../src/helpers/helpers.extras.js';

describe('Chart.helpers.extras', function() {
  it('should pass the calling context and all arguments to a debounced function', async function() {
    var context = {};
    var debounced = Chart.helpers.debounce(function(first, second) {
      this.received = [first, second];
    }, 10);

    debounced.call(context, 'a', 'b');
    await new Promise(function(resolve) {
      setTimeout(resolve, 50);
    });

    expect(context.received).toEqual(['a', 'b']);
  });
});

describe('requestAnimFrame without animation frames', () => {
  it('calls back later, with a timestamp', async() => {
    let time;
    const done = new Promise((resolve) => requestAnimFrame((t) => resolve(time = t)));
    expect(time).toBeUndefined();
    expect(typeof await done).toBe('number');
  });
});

describe('requestAnimFrame with a window shim', () => {
  afterEach(() => vi.unstubAllGlobals());

  async function load() {
    vi.resetModules();
    return (await import('../../src/helpers/helpers.extras.js')).requestAnimFrame;
  }

  it('uses the frames of the shim, with the shim as this', async() => {
    const shim = {requestAnimationFrame: vi.fn(function() {
      return this === shim ? 7 : -1;
    })};
    vi.stubGlobal('window', shim);
    const frame = await load();
    const callback = () => {};
    expect(frame(callback)).toBe(7);
    expect(shim.requestAnimationFrame).toHaveBeenCalledWith(callback);
  });

  it('falls back to the global frames when the shim has none', async() => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('requestAnimationFrame', () => 3);
    expect((await load())(() => {})).toBe(3);
  });
});
