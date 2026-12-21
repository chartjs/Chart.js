module.exports = {
  config: {
    type: 'line',
    data: {
      datasets: [
        {
          data: [{x: 2, y: 0}, {x: 14, y: 0.6}, {x: 5, y: 1.4}, {x: 11, y: 2}],
          tension: 0.4,
          borderColor: '#364152',
          fill: false
        },
        {
          data: [{x: 21, y: 0.3}, {x: 17, y: 0.9}, {x: 21, y: 1.8}],
          tension: 0.3,
          borderColor: '#1244a6',
          backgroundColor: 'rgba(32, 113, 214, 0.45)',
          fill: 'stack'
        }
      ]
    },
    options: {
      indexAxis: 'y',
      layout: {padding: 10},
      plugins: {legend: false, tooltip: false},
      elements: {line: {borderWidth: 2}, point: {radius: 0}},
      scales: {
        x: {type: 'linear', display: false, min: 0, max: 24},
        y: {type: 'linear', display: false, min: 0, max: 2}
      }
    }
  },
  options: {canvas: {width: 320, height: 240}}
};
