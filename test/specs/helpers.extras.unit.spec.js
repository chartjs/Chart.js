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
