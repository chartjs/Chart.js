import type { ChartType, TooltipPositionerFunction } from '../../../../src/types.js';
import { Chart, Tooltip } from '../../../../src/types.js';

declare module '../../../../src/types/index.js' {
  interface TooltipPositionerMap {
    bottom: TooltipPositionerFunction<ChartType>;
  }
}

Tooltip.positioners.bottom = function(items, eventPosition) {
  const pos = Tooltip.positioners.average.call(this, items, eventPosition);

  if (pos === false) {
    return false;
  }

  const chart = this.chart;

  return {
    x: pos.x,
    y: chart.chartArea.bottom,
    xAlign: 'center',
    yAlign: 'bottom',
  };
};

Tooltip.positioners.bottom = function(items) {
  // @ts-expect-error built-in positioner requires eventPosition as the third argument to call()
  return Tooltip.positioners.average.call(this, items);
};

const chart = new Chart('id', {
  type: 'line',
  data: {
    labels: [],
    datasets: [{
      data: []
    }]
  },
  options: {
    plugins: {
      tooltip: {
        position: 'bottom'
      }
    }
  }
});
