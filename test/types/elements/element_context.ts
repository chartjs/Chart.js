import { Chart, PointElement } from '../../../src/types.js';

const chart = new Chart('id', {
  type: 'line',
  data: {
    datasets: []
  },
  options: {
    elements: {
      point: {
        radius: (ctx) => {
          const el = ctx.chart.getDatasetMeta(ctx.datasetIndex).data[ctx.dataIndex];
          return el.$context && el.$context.active ? 4 : 2;
        }
      }
    },
    onClick(_event, activeElements) {
      if (activeElements.length > 0) {
        const { element } = activeElements[0];
        const raw = element.$context && element.$context.raw;
      }
    }
  }
});

const point = {} as PointElement;
const pointRaw = point.$context && point.$context.raw;
