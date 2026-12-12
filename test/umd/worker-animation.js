// Classic web worker of the smoke suite: animates a chart on the
// OffscreenCanvas it is sent, with the worker's own requestAnimationFrame.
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
      onComplete: () => postMessage({type: 'success', frames})
    };
    chart.data.datasets[0].data = [2, 1];
    chart.update();
  } catch (error) {
    postMessage({type: 'error', errorMessage: error.stack});
  }
};
