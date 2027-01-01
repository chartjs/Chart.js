import { Chart } from '../../../src/types.js';
import type { ChartConfiguration, ChartConfigurationCustomTypesPerDataset, Plugin } from '../../../src/types.js';

type Reading = {day: string, amount: number};
type Day = {name: string};

// Inline plugin hooks should receive the same data and labels as the chart.
const config: ChartConfiguration<'line', Reading[], Day> = {
  type: 'line',
  data: {labels: [{name: 'Monday'}], datasets: [{data: [{day: 'Mon', amount: 3}]}]},
  plugins: [{
    id: 'inspect',
    afterDatasetsDraw(chart) {
      const reading: Reading = chart.data.datasets[0].data[0];
      const day: Day = chart.data.labels![0];
      // @ts-expect-error custom points do not have the built-in Point's x property
      chart.data.datasets[0].data[0].x;
      void [reading, day];
    }
  }]
};

// Existing options stay in the second type argument for standalone plugins.
const plugin: Plugin<'line', {unit: string}, Reading[], Day> = {
  id: 'units',
  beforeTooltipDraw(chart, _args, options) {
    const reading: Reading = chart.data.datasets[0].data[0];
    const unit: string = options.unit;
    void [reading, unit];
  }
};

const mixed: ChartConfigurationCustomTypesPerDataset<'line' | 'bar', Reading[], Day> = {
  data: {datasets: [{type: 'line', data: [{day: 'Tue', amount: 4}]}]},
  plugins: [{
    id: 'mixed',
    beforeDraw(chart) {
      const day: Day = chart.data.labels![0];
      void day;
    }
  }]
};

new Chart('canvas', {...config, plugins: [plugin]});
new Chart('canvas', mixed);

// A reusable plugin which only restricts the chart type remains assignable.
declare const generic: Plugin<'line'>;
new Chart<'line', Reading[], Day>('canvas', {...config, plugins: [generic]});
