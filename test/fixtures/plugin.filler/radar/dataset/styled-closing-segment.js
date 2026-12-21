module.exports = {
  config: {
    type: 'radar',
    data: {
      labels: Array(8).fill(''),
      datasets: [
        {
          data: [4, 5, 3, 5, 4, 3, 5, 4],
          tension: 0.45,
          borderColor: '#364152',
          fill: false
        },
        {
          data: [6, 7, 8, 9, 8, 7, 6, 8],
          tension: 0.3,
          segment: {
            borderColor: ({p0DataIndex}) => p0DataIndex === 7 ? '#79502e' : '#1244a6',
            backgroundColor: ({p0DataIndex}) => p0DataIndex === 7 ? '#edb76e' : '#83b9ee'
          },
          fill: 0
        }
      ]
    },
    options: {
      layout: {padding: 10},
      plugins: {legend: false, tooltip: false},
      elements: {line: {borderWidth: 2}, point: {radius: 0}},
      scales: {r: {display: false, min: 0, max: 10, startAngle: 19}}
    }
  },
  options: {canvas: {width: 300, height: 300}}
};
