module.exports = {
  config: {
    type: 'line',
    data: {
      datasets: [
        {
          data: [0, 6].map((x) => ({x, y: 4})),
          borderColor: '#364152',
          fill: false
        },
        {
          data: [10, 13, 11, null, 14, 16, 11].map((y, x) => ({x, y})),
          tension: 0.35,
          borderColor: '#79502e',
          fill: false
        },
        {
          data: [{x: 0, y: 19}, {x: 0.7, y: 21}, {x: 5.3, y: 21}, {x: 6, y: 19}],
          tension: 0.25,
          borderColor: '#1244a6',
          backgroundColor: 'rgba(32, 113, 214, 0.45)',
          fill: 'stack'
        }
      ]
    },
    options: {
      layout: {padding: 10},
      plugins: {legend: false, tooltip: false},
      elements: {line: {borderWidth: 2}, point: {radius: 0}},
      scales: {
        x: {type: 'linear', display: false, min: 0, max: 6},
        y: {type: 'linear', display: false, min: 0, max: 24}
      }
    }
  },
  options: {canvas: {width: 320, height: 240}}
};
