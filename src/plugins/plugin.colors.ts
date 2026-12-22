import {DoughnutController, PolarAreaController, defaults} from '../index.js';
import {overrides} from '../core/core.defaults.js';
import type {Chart, ChartComponent, ChartDataset} from '../types.js';

export interface ColorsPluginOptions {
  enabled?: boolean;
  forceOverride?: boolean;
}

interface ColorsDescriptor {
  backgroundColor?: unknown;
  borderColor?: unknown;
}

interface ElementTypes {
  datasetElementType?: ChartComponent | null;
  dataElementType?: ChartComponent | null;
}

const BORDER_COLORS = [
  'rgb(54, 162, 235)', // blue
  'rgb(255, 99, 132)', // red
  'rgb(255, 159, 64)', // orange
  'rgb(255, 205, 86)', // yellow
  'rgb(75, 192, 192)', // green
  'rgb(153, 102, 255)', // purple
  'rgb(201, 203, 207)' // grey
];

// Border colors with 50% transparency
const BACKGROUND_COLORS = /* #__PURE__ */ BORDER_COLORS.map(color => color.replace('rgb(', 'rgba(').replace(')', ', 0.5)'));

function getBorderColor(i: number) {
  return BORDER_COLORS[i % BORDER_COLORS.length];
}

function getBackgroundColor(i: number) {
  return BACKGROUND_COLORS[i % BACKGROUND_COLORS.length];
}

function colorizeDefaultDataset(dataset: ChartDataset, i: number) {
  dataset.borderColor = getBorderColor(i);
  dataset.backgroundColor = getBackgroundColor(i);

  return ++i;
}

// Use the array map for arc colors. A typed array's own map coerces color strings to numbers.
function colorizeDoughnutDataset(dataset: ChartDataset, i: number) {
  dataset.backgroundColor = Array.prototype.map.call(dataset.data, () => getBorderColor(i++));

  return i;
}

function colorizePolarAreaDataset(dataset: ChartDataset, i: number) {
  dataset.backgroundColor = Array.prototype.map.call(dataset.data, () => getBackgroundColor(i++));

  return i;
}

function getColorizer(chart: Chart) {
  let i = 0;

  return (dataset: ChartDataset, datasetIndex: number) => {
    const controller = chart.getDatasetMeta(datasetIndex).controller;

    if (controller instanceof DoughnutController) {
      i = colorizeDoughnutDataset(dataset, i);
    } else if (controller instanceof PolarAreaController) {
      i = colorizePolarAreaDataset(dataset, i);
    } else if (controller) {
      i = colorizeDefaultDataset(dataset, i);
    }
  };
}

function containsColorsDefinitions(
  descriptors: ColorsDescriptor[] | Record<string, ColorsDescriptor>
) {
  let k: number | string;

  for (k in descriptors) {
    if (descriptors[k].borderColor || descriptors[k].backgroundColor) {
      return true;
    }
  }

  return false;
}

function containsColorsDefinition(
  descriptor: ColorsDescriptor
) {
  return descriptor && (descriptor.borderColor || descriptor.backgroundColor);
}

function containsDefaultColorsDefenitions() {
  return defaults.borderColor !== 'rgba(0,0,0,0.1)' || defaults.backgroundColor !== 'rgba(0,0,0,0.1)';
}

// Built-in element colors and routed fallbacks do not count as set by the user
function containsElementDefaultsColors(chart: Chart, datasetIndex: number) {
  const controller = chart.getDatasetMeta(datasetIndex).controller as ElementTypes;
  const {datasetElementType, dataElementType} = controller || {};

  return [datasetElementType, dataElementType].some(element =>
    element && ['backgroundColor', 'borderColor'].some(key => {
      const color = defaults.elements[element.id][key];
      const builtIn = element.defaults && element.defaults[key];

      return color && color !== (builtIn || defaults[key]);
    }));
}

function containsTypeColorsDefinitions(type: string) {
  const elements = overrides[type] && overrides[type].elements;

  return containsColorsDefinition(defaults.datasets[type]) ||
    containsColorsDefinition(overrides[type]) ||
    (elements && containsColorsDefinitions(elements));
}

export default {
  id: 'colors',

  defaults: {
    enabled: true,
    forceOverride: false
  } as ColorsPluginOptions,

  beforeLayout(chart: Chart, _args, options: ColorsPluginOptions) {
    if (!options.enabled) {
      return;
    }

    const {
      data: {datasets},
      options: chartOptions
    } = chart.config;
    const {elements} = chartOptions;

    const containsColorDefenition = (
      containsColorsDefinitions(datasets) ||
      containsColorsDefinition(chartOptions) ||
      (elements && containsColorsDefinitions(elements)) ||
      containsDefaultColorsDefenitions() ||
      datasets.some((_, i) => containsElementDefaultsColors(chart, i) ||
        containsTypeColorsDefinitions(chart.getDatasetMeta(i).type)));

    if (!options.forceOverride && containsColorDefenition) {
      return;
    }

    const colorizer = getColorizer(chart);

    datasets.forEach(colorizer);
  }
};
