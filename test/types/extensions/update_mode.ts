import { Chart, UpdateMode } from 'chart.js';

declare module 'chart.js' {
  interface UpdateModeRegistry {
    myMode: unknown;
  }
}

const chart = new Chart('id', {
  type: 'line',
  data: {
    datasets: []
  }
});

const customMode: UpdateMode = 'myMode';
chart.update(customMode);
chart.update('myMode');
chart.update(() => 'myMode');
chart.update('active');
// @ts-expect-error invalid update mode
chart.update('notAMode');
