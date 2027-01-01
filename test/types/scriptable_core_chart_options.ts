import type { ChartConfiguration, ChartDataset } from '../../src/types.js';

const getConfig = (): ChartConfiguration<'bar'> => {
  return {
    type: 'bar',
    data: {
      datasets: []
    },
    options: {
      backgroundColor: (context) => context.active ? '#fff' : undefined,
    }
  };
};

const assignCoreBackgroundColorToDataset = (
  dataset: ChartDataset<'doughnut'>,
  options: NonNullable<ChartConfiguration<'doughnut'>['options']>,
) => {
  dataset.backgroundColor = options.backgroundColor;
};

const getDoughnutConfigWithScriptableBackgroundColor = (): ChartConfiguration<'doughnut'> => {
  return {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [],
        backgroundColor: () => ['blue', 'grey']
      }]
    },
    options: {
      backgroundColor: () => ['blue', 'grey']
    }
  };
};

