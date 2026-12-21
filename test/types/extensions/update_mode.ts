import { Chart, UpdateMode } from 'chart.js';

declare const symbolMode: unique symbol;

declare module 'chart.js' {
  interface UpdateModeRegistry {
    myMode: unknown;
    [symbolMode]: unknown;
    42: unknown;
  }

  enum UpdateModeEnum {
    legacyMode = 'legacyMode'
  }
}

const chart = new Chart('id', {
  type: 'line',
  data: {
    datasets: []
  }
});

const customMode: UpdateMode = 'myMode';
const legacyMode: UpdateMode = 'legacyMode';
chart.update(customMode);
chart.update('myMode');
chart.update(legacyMode);
chart.update(() => 'myMode');
chart.update('active');
// @ts-expect-error update modes must be strings
chart.update(symbolMode);
// @ts-expect-error update modes must be strings
chart.update(42);
// @ts-expect-error invalid update mode
chart.update('notAMode');
