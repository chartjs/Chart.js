module.exports = {
  config: {
    type: 'radar',
    data: {
      labels: Array(8).fill(''),
      datasets: [
        {
          data: [4, 3, -3, -5, -2, 3, 4, 2],
          tension: 0.4,
          borderColor: '#364152',
          fill: false
        },
        {
          data: [8, 6, -6, -8, -5, 7, 9, 5],
          tension: 0.3,
          borderColor: '#1244a6',
          fill: {target: 'stack', above: '#83b9ee', below: '#edb76e'}
        }
      ]
    },
    options: {
      layout: {padding: 10},
      plugins: {legend: false, tooltip: false},
      elements: {line: {borderWidth: 2}, point: {radius: 0}},
      scales: {r: {display: false, min: -10, max: 10, startAngle: 19}}
    }
  },
  options: {canvas: {width: 300, height: 300}}
};
