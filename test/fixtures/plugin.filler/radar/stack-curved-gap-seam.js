module.exports = {
  config: {
    type: 'radar',
    data: {
      labels: Array(8).fill(''),
      datasets: [
        {
          data: [3, 2, 2, 3, 2, 3, 3, 2],
          tension: 0.2,
          borderColor: '#364152',
          fill: false
        },
        {
          data: [null, 5, 6, 4, 5, 4, 6, 4],
          tension: 0.45,
          borderColor: '#79502e',
          fill: false
        },
        {
          data: [8, 9, 8, 9, 8, 9, 8, 9],
          tension: 0.3,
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
      scales: {r: {display: false, min: 0, max: 10, startAngle: 19}}
    }
  },
  options: {canvas: {width: 300, height: 300}}
};
