module.exports = {
  description: 'https://github.com/chartjs/Chart.js/issues/12094',
  config: {
    type: 'bar',
    data: {
      labels: [0, 1, 2, 3, 4, 5, 6],
      datasets: [
        {
          data: [65, 59, 80, 81, 56, 55, 40],
          backgroundColor: 'black',
          borderColor: 'black',
          borderWidth: 15
        }
      ]
    },
    options: {
      scales: {
        x: {display: false},
        y: {display: false}
      }
    }
  },
  options: {
    canvas: {
      height: 256,
      width: 512
    }
  }
};
