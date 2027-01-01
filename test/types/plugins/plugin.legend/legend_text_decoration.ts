import { Chart } from '../../../../src/types.js';

export const chart = new Chart('id', {
  type: 'bar',
  data: { datasets: [{ data: [1] }] },
  options: {
    plugins: {
      legend: {
        labels: {
          decorationWidth: 1,
          generateLabels: () => [
            { text: 'a', textDecoration: 'underline' },
            // @ts-expect-error 'overline' is not a text decoration of a legend item
            { text: 'b', textDecoration: 'overline' }
          ]
        }
      }
    }
  }
});
