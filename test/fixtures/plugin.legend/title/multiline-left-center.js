module.exports = {
  config: {
    type: 'line',
    data: {
      datasets: [
        {label: 'a', data: []},
        {label: 'b', data: []},
        {label: 'c', data: []}
      ]
    },
    options: {
      plugins: {
        legend: {
          position: 'left',
          align: 'center',
          title: {
            display: true,
            position: 'center',
            text: ['first line', 'second line', 'third line']
          }
        }
      },
      scales: {
        x: {display: false},
        y: {display: false}
      }
    }
  },
  options: {
    spriteText: true,
    canvas: {
      height: 256,
      width: 256
    }
  }
};
