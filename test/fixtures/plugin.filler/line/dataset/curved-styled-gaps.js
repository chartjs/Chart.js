module.exports = {
  config: {
    type: 'line',
    data: {
      datasets: [
        {
          data: [5, 9, 6, null, 8, 12, 9].map((y, x) => ({x, y})),
          tension: 0.45,
          borderColor: '#364152',
          segment: {borderColor: ({p0DataIndex}) => p0DataIndex < 3 ? '#364152' : '#79502e'},
          fill: false
        },
        {
          data: [18, 21, 16, 21].map((y, i) => ({x: i * 2, y})),
          tension: 0.3,
          borderColor: '#1244a6',
          segment: {
            backgroundColor: ({p0DataIndex}) => ['#83b9ee', '#edb76e', '#81c5ac'][p0DataIndex]
          },
          fill: 0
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
