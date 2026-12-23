import { Chart } from '../../../../src/types.js';

export const chart = new Chart('id', {
  type: 'doughnut',
  data: {datasets: [{data: [1]}]},
  options: {
    plugins: {
      legend: {
        title: {
          display: true,
          text: ['First line', 'Second line']
        }
      }
    }
  }
});
