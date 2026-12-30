// Classic web worker of the smoke suite: animates a chart on the
// OffscreenCanvas it is sent, with the worker's own requestAnimationFrame.

// Count the native calls. The bundle reads requestAnimationFrame when it loads,
// so this comes before importScripts.
const raf = self.requestAnimationFrame.bind(self);
let rafCalls = 0;
self.requestAnimationFrame = (callback) => {
  rafCalls++;
  return raf(callback);
};

importScripts('/dist/chart.umd.min.js');

onmessage = function(event) {
  try {
    const {canvas} = event.data;
    const chart = new Chart(canvas, {type: 'bar', data: {labels: ['a', 'b'], datasets: [{data: [1, 2]}]}});
    let frames = 0;
    // BasicPlatform turns animations off when the chart is created; turn them on again.
    chart.options.animation = {
      duration: 100,
      onProgress: () => frames++,
      onComplete: () => postMessage({type: 'success', frames, rafCalls})
    };
    chart.data.datasets[0].data = [2, 1];
    chart.update();
  } catch (error) {
    postMessage({type: 'error', errorMessage: error.stack});
  }
};
