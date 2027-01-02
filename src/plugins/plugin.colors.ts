import {DoughnutController, PolarAreaController, defaults} from '../index.js';
import type Config from '../core/core.config.js';
import {getRoutes, overrides} from '../core/core.defaults.js';
import registry from '../core/core.registry.js';
import {isArray, isObject, resolveObjectKey} from '../helpers/helpers.core.js';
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
function getArcColors({data}: ChartDataset, getColor: () => string) {
  return Array.prototype.map.call(isObject(data) ? Object.values(data) : data, getColor);
}

function colorizeDoughnutDataset(dataset: ChartDataset, i: number) {
  dataset.backgroundColor = getArcColors(dataset, () => getBorderColor(i++));

  return i;
}

function colorizePolarAreaDataset(dataset: ChartDataset, i: number) {
  dataset.backgroundColor = getArcColors(dataset, () => getBackgroundColor(i++));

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
    if (containsColorsDefinition(descriptors[k])) {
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

// The value of the class, or of the closest parent that has one: the static
// `defaults` and `overrides` of a class do not repeat what it inherits.
function getBuiltIn(component: unknown, key: string) {
  for (let item = component; item; item = Object.getPrototypeOf(item)) {
    const value = resolveObjectKey(item, key);

    if (value !== undefined) {
      return value;
    }
  }
}

// Registering a component clones its arrays
function isSameColor(a: unknown, b: unknown) {
  return a === b || (isArray(a) && isArray(b) && a.join() === b.join());
}

// A routed color that is not set reads as its target's color, so take the value
// that was set in this scope of `defaults`
function getSetColors(path: string, values: ColorsDescriptor = {}) {
  const colors = {backgroundColor: values.backgroundColor, borderColor: values.borderColor};

  for (const route of getRoutes(path)) {
    colors[route.name] = route.local();
  }

  return colors;
}

function containsUserColors(
  scope: object,
  component: unknown,
  statics: 'defaults' | 'overrides',
  path: string,
  names: string[]
) {
  return names.some(name => {
    const key = path ? `${path}.${name}` : name;
    const color = resolveObjectKey(scope, key);

    return color && !isSameColor(color, getBuiltIn(component, `${statics}.${key}`));
  });
}

// Colors that the user set in `options.datasets`, the defaults or the overrides
// that the datasets of this chart resolve from, see `Config.datasetElementScopeKeys`
function containsUserDefaultsColors(chart: Chart) {
  // A chart whose datasets all name a type needs none itself
  const {type: chartType} = chart.config as {type?: string};
  const chartController = registry.controllers.get(chartType);

  // The answer depends only on the dataset's type and the element
  const checked = new Set<string>();

  return chart.data.datasets.some((_, i) => {
    const {type, controller} = chart.getDatasetMeta(i);
    const {datasetElementType, dataElementType} = (controller || {}) as ElementTypes;
    const controllerClass = controller && controller.constructor;
    // The palette of an arc chart writes only the background color
    const isArcChart = controller instanceof DoughnutController || controller instanceof PolarAreaController;
    const names = isArcChart ? ['backgroundColor'] : ['backgroundColor', 'borderColor'];

    return [datasetElementType, dataElementType].some(element => {
      if (!element || checked.has(`${type}-${element.id}`)) {
        return false;
      }
      checked.add(`${type}-${element.id}`);

      const elementKey = `elements.${element.id}`;
      const optionPaths = [`datasets.${type}`, `datasets.${type}.${elementKey}`];
      const [keys] = (chart.config as unknown as Config).datasetElementScopeKeys(type, element.id);
      const datasetColors = getSetColors(`datasets.${type}`, defaults.datasets[type]);
      const elementColors = getSetColors(elementKey, defaults.elements[element.id]);

      // An element color that is not set falls back to the one in `defaults`
      const elementNames = names.filter(name => elementColors[name] !== defaults[name]);

      return optionPaths.some(path => names.some(name => resolveObjectKey(chart.config.options, `${path}.${name}`))) ||
        containsUserColors(datasetColors, controllerClass, 'defaults', '', names) ||
        containsUserColors(defaults.datasets[type], controllerClass, 'defaults', elementKey, names) ||
        keys.some(path => containsUserColors(overrides[chartType], chartController, 'overrides', path, names)) ||
        containsUserColors(elementColors, element, 'defaults', '', elementNames);
    });
  });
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
      containsDefaultColorsDefenitions());

    if (!options.forceOverride && (containsColorDefenition || containsUserDefaultsColors(chart))) {
      return;
    }

    const colorizer = getColorizer(chart);

    datasets.forEach(colorizer);
  }
};
