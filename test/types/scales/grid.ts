import { Chart, GridLineOptions, ScriptableScaleContext } from '../../../src/types.js';

const grid: Partial<GridLineOptions> = {
  tickWidth: (context: ScriptableScaleContext) => context.tick.value === 0 ? 2 : 1
};

const chart = new Chart('test', {
  type: 'line',
  data: { datasets: [] },
  options: {
    scales: {
      x: { grid },
      y: {
        grid: {
          tickWidth: (context) => {
            const scaleContext: ScriptableScaleContext = context;
            return scaleContext.tick.value === 0 ? 2 : 1;
          }
        }
      },
      y1: { grid: { tickWidth: [1, 2] } },
      y2: { grid: { tickWidth: 2 } }
    }
  }
});

const dashedChart = new Chart('test', {
  type: 'line',
  data: { datasets: [] },
  options: {
    scales: {
      x: {
        grid: {
          dash: (context) => context.index % 2 === 0 ? [6, 3] : [],
          dashOffset: (context) => context.index
        }
      },
      y: { grid: { dash: [4, 2], dashOffset: 2 } },
      y2: { grid: { dash: [4, 2], dashOffset: [5, 6, 7, 8] } },
      // @ts-expect-error grid.dash is not indexable: one dash pattern, not one per line
      y1: { grid: { dash: [[4, 2], [2, 2]] } },
      y3: { border: { dash: (context) => context.scale.options.reverse ? [2, 2] : [4, 4] } },
      // @ts-expect-error border.dash gets the scale's context, which has no tick
      y4: { border: { dash: (context) => context.tick.major ? [2, 2] : [4, 4] } },
      // @ts-expect-error border.dashOffset gets the scale's context, which has no index
      y5: { border: { dashOffset: (context) => context.index } },
      // @ts-expect-error border.dash gets no index either
      y6: { border: { dash: (context) => [context.index, 1] } },
      // @ts-expect-error border.dashOffset gets no tick either
      y7: { border: { dashOffset: (context) => context.tick.value } }
    }
  }
});
