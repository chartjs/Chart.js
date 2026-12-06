// Hidden datasets must not be updated when animations are disabled:
// their elements are never drawn and nothing animates, so the update is pure
// cost. Many hidden datasets made chart updates slow (chartjs/Chart.js#12179).
import {createMockContext} from 'chartjs-test-utils';

function canvas2d(width = 800, height = 400) {
  const ctx = createMockContext();
  const canvas = {
    width,
    height,
    style: {},
    getContext: () => ctx,
    addEventListener() {},
    removeEventListener() {}
  };
  ctx.canvas = canvas;
  ctx.resetTransform = () => {};
  return canvas;
}

function makeDatasets(count, points, value = (p) => p / 10) {
  const datasets = [];
  for (let d = 0; d < count; d++) {
    datasets.push({
      label: `ds${d}`,
      data: Array.from({length: points}, (_, p) => value(p, d))
    });
  }
  return datasets;
}

function buildChart(config) {
  const {datasets, points} = config;
  return new Chart(canvas2d(), {
    type: config.type || 'line',
    data: {
      labels: Array.from({length: points}, (_, i) => `L${i}`),
      datasets
    },
    options: {responsive: false, animation: false, ...config.options}
  });
}

// Counts the per-dataset update work (element updates are the cost that scales
// with the number of points), split by whether the dataset was visible.
function trackUpdates(chart) {
  const stats = {hidden: {datasets: 0, elements: 0}, visible: {datasets: 0, elements: 0}};
  for (const meta of chart._metasets) {
    const controller = meta.controller;
    const update = vi.spyOn(controller, 'update');
    const updateElements = vi.spyOn(controller, 'updateElements');
    Object.defineProperty(meta, '_stats', {value: {update, updateElements}, configurable: true});
  }
  chart.update();
  for (const meta of chart._metasets) {
    const {update, updateElements} = meta._stats || {};
    if (!update) {
      continue;
    }
    const bucket = meta.visible ? stats.visible : stats.hidden;
    bucket.datasets += update.mock.calls.length;
    for (const call of updateElements.mock.calls) {
      bucket.elements += call[2];
    }
    update.mockRestore();
    updateElements.mockRestore();
    delete meta._stats;
  }
  return stats;
}

describe('hidden datasets', () => {
  it('does not update datasets hidden through setDatasetVisibility when animations are disabled', () => {
    const TOTAL = 60;
    const VISIBLE = 5;
    const POINTS = 30;
    const chart = buildChart({datasets: makeDatasets(TOTAL, POINTS), points: POINTS});

    for (let i = VISIBLE; i < TOTAL; i++) {
      chart.setDatasetVisibility(i, false);
    }

    const stats = trackUpdates(chart);

    expect(stats.hidden.datasets).toBe(0);
    expect(stats.hidden.elements).toBe(0);
    expect(stats.visible.datasets).toBe(VISIBLE);
    expect(stats.visible.elements).toBe(VISIBLE * POINTS);

    chart.destroy();
  });

  it('does not update datasets configured with hidden: true when animations are disabled', () => {
    const TOTAL = 60;
    const VISIBLE = 5;
    const POINTS = 30;
    const datasets = makeDatasets(TOTAL, POINTS).map((d, i) => ({...d, hidden: i >= VISIBLE}));
    const chart = buildChart({datasets, points: POINTS});

    const stats = trackUpdates(chart);

    expect(stats.hidden.datasets).toBe(0);
    expect(stats.hidden.elements).toBe(0);
    expect(stats.visible.datasets).toBe(VISIBLE);
    expect(stats.visible.elements).toBe(VISIBLE * POINTS);

    chart.destroy();
  });

  it('updates a hidden dataset again once it is shown, positioned from its own data', () => {
    const TOTAL = 6;
    const POINTS = 10;
    const HIDDEN = 5;
    // The hidden dataset holds far larger values: the scale must grow once it shows.
    const datasets = makeDatasets(TOTAL, POINTS).map((d, i) => ({
      ...d,
      hidden: i === HIDDEN,
      data: d.data.map((v) => i === HIDDEN ? v + 1000 : v)
    }));
    const chart = buildChart({datasets, points: POINTS});
    const meta = chart.getDatasetMeta(HIDDEN);

    expect(meta.visible).toBe(false);
    expect(chart.scales.y.max).toBeLessThan(100);

    chart.setDatasetVisibility(HIDDEN, true);
    chart.update();

    expect(meta.visible).toBe(true);
    expect(chart.scales.y.max).toBeGreaterThanOrEqual(1000);
    expect(meta.data).toHaveLength(POINTS);
    for (const point of meta.data) {
      expect(Number.isFinite(point.x)).toBe(true);
      expect(Number.isFinite(point.y)).toBe(true);
      expect(point.y).toBeGreaterThanOrEqual(chart.chartArea.top);
      expect(point.y).toBeLessThanOrEqual(chart.chartArea.bottom);
    }

    chart.destroy();
  });

  it('still resolves the fills that pass through, or point at, hidden datasets', () => {
    const POINTS = 5;
    const fill = ['start', '-1', 1, '-2', '+1', '+2', '-1', 'end'];
    const hidden = [true, true, true, true, false, false, false, true];
    const datasets = fill.map((fillOption, i) => ({
      label: `ds${i}`,
      data: Array.from({length: POINTS}, (_, p) => 10 * (i % 4) + p),
      fill: fillOption,
      hidden: hidden[i]
    }));
    const chart = buildChart({datasets, points: POINTS});

    // Same targets as the filler plugin's propagation spec: a hidden dataset
    // in the chain does not stop the fill, it is followed through.
    expect(chart.getDatasetMeta(0).$filler.fill).toBe('start');
    expect(chart.getDatasetMeta(1).$filler.fill).toBe('start');
    expect(chart.getDatasetMeta(2).$filler.fill).toBe('start');
    expect(chart.getDatasetMeta(3).$filler.fill).toBe('start');
    expect(chart.getDatasetMeta(4).$filler.fill).toBe(5);
    expect(chart.getDatasetMeta(5).$filler.fill).toBe('end');
    expect(chart.getDatasetMeta(6).$filler.fill).toBe(5);
    expect(chart.getDatasetMeta(7).$filler.fill).toBe('end');

    chart.destroy();
  });

  it('updates a hidden dataset when it is shown, with animations disabled after hiding it again', () => {
    const TOTAL = 4;
    const POINTS = 8;
    const chart = buildChart({datasets: makeDatasets(TOTAL, POINTS), points: POINTS});

    chart.setDatasetVisibility(1, false);
    const hidden = trackUpdates(chart);
    expect(hidden.hidden.datasets).toBe(0);

    chart.setDatasetVisibility(1, true);
    const shown = trackUpdates(chart);
    expect(shown.visible.datasets).toBe(TOTAL);
    expect(shown.hidden.datasets).toBe(0);

    chart.destroy();
  });
});
