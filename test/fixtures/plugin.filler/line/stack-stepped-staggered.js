module.exports = {
  config: {
    type: 'line',
    data: {
      datasets: [
        {
          data: [{x: 0, y: 3}, {x: 1, y: 14}, {x: 2, y: 5}],
          stepped: 'middle',
          borderColor: '#364152',
          fill: false
        },
        {
          data: [{x: 0.2, y: 19}, {x: 0.6, y: 21}, {x: 1.8, y: 18}],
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
        x: {type: 'linear', display: false, min: 0, max: 2},
        y: {type: 'linear', display: false, min: 0, max: 24}
      }
    }
  },
  options: {canvas: {width: 320, height: 240}}
};
