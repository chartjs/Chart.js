import { Chart, ChartOptions } from '../../../src/types.js';

const chart = new Chart('test', {
  type: 'radar',
  data: {
    labels: ['a', 'b', 'c'],
    datasets: [{
      data: [1, 2, 3],
      backgroundColor: ['red', 'green', 'blue'],
      borderColor: ['red', 'green', 'blue'],
      segment: {
        backgroundColor: ({p0, p1}) => (p0.parsed.r ?? 0) > (p1.parsed.r ?? 0) ? 'red' : 'green',
        borderWidth: ({p0}) => typeof p0.raw === 'number' ? 1 : 0,
      },
      hoverRadius: [1, 2, 3],
      pointBackgroundColor: ['red', 'green', 'blue'],
      pointBorderColor: ['red', 'green', 'blue'],
      pointBorderWidth: [1, 2, 3],
      pointHitRadius: [1, 2, 3],
      pointHoverBackgroundColor: ['red', 'green', 'blue'],
      pointHoverBorderColor: ['red', 'green', 'blue'],
      pointHoverBorderWidth: [1, 2, 3],
      pointHoverRadius: [1, 2, 3],
      pointRadius: [1, 2, 3],
      pointRotation: [1, 2, 3],
      pointStyle: ['circle', 'cross', 'crossRot'],
      radius: [1, 2, 3],
    }]
  },
});
