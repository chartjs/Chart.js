import {DoughnutController, PolarAreaController, defaults} from '../index.js';
import {getRoutes, overrides} from '../core/core.defaults.js';
import registry from '../core/core.registry.js';
import type {Chart, ChartDataset} from '../types.js';

export interface ColorsPluginOptions {
  enabled?: boolean;
  forceOverride?: boolean;
}

interface ColorsDescriptor {
  backgroundColor?: unknown;
  borderColor?: unknown;
}

interface ColorsDefaultsDescriptor extends ColorsDescriptor {
  elements?: Record<string, ColorsDescriptor>;
  datasets?: Record<string, ColorsDescriptor>;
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

interface RegisteredDefaultsContainer {
  defaults?: ColorsDefaultsDescriptor;
  overrides?: ColorsDefaultsDescriptor;
}

function getBuiltInDefaults(
  items: {get: (key: string) => object | null},
  key: string,
  section: 'defaults' | 'overrides'
): ColorsDefaultsDescriptor | undefined {
  const item = items && (items.get(key) as RegisteredDefaultsContainer | null);
  return item && item[section];
}

function hasCustomDescriptorColors(
  descriptor: ColorsDefaultsDescriptor,
  scope?: string,
  builtIn?: ColorsDefaultsDescriptor
) {
  if (!descriptor) {
    return false;
  }
  const routes = scope ? getRoutes(scope) : [];
  for (const prop of ['borderColor', 'backgroundColor'] as const) {
    const route = routes.find((r) => r.name === prop);
    if (route) {
      if (route.local()) {
        return true;
      }
      continue;
    }
    const value = descriptor[prop];
    if (value && (!builtIn || value !== builtIn[prop])) {
      return true;
    }
  }
  return false;
}

function containsElementDefaultsColors() {
  const elements = defaults.elements as Record<string, ColorsDescriptor>;
  for (const key of Object.keys(elements)) {
    const builtIn = getBuiltInDefaults(registry.elements, key, 'defaults');
    if (hasCustomDescriptorColors(elements[key], 'elements.' + key, builtIn)) {
      return true;
    }
  }
  return false;
}

function containsScopedDefaultsColors(
  chartType: string | undefined,
  datasets: ChartDataset[]
) {
  const types = new Set<string>();
  if (chartType) {
    types.add(chartType);
  }
  for (const dataset of datasets) {
    if (dataset.type) {
      types.add(dataset.type);
    }
  }
  for (const type of types) {
    const dsDefaults = (defaults.datasets as Record<string, ColorsDefaultsDescriptor>)[type];
    const dsBuiltIn = getBuiltInDefaults(registry.controllers, type, 'defaults');
    if (hasCustomScopeColors(dsDefaults, 'datasets.' + type, dsBuiltIn)) {
      return true;
    }
    const typeOverrides = (overrides as Record<string, ColorsDefaultsDescriptor>)[type];
    const ovBuiltIn = getBuiltInDefaults(registry.controllers, type, 'overrides');
    if (hasCustomScopeColors(typeOverrides, undefined, ovBuiltIn)) {
      return true;
    }
  }
  return false;
}

function hasCustomScopeColors(
  descriptor: ColorsDefaultsDescriptor,
  scope?: string,
  builtIn?: ColorsDefaultsDescriptor
) {
  if (!descriptor) {
    return false;
  }
  if (hasCustomDescriptorColors(descriptor, scope, builtIn)) {
    return true;
  }
  if (descriptor.elements && containsNestedScopeColors(descriptor.elements, builtIn && builtIn.elements)) {
    return true;
  }
  return Boolean(descriptor.datasets && containsNestedScopeColors(descriptor.datasets, builtIn && builtIn.datasets));
}

function containsNestedScopeColors(
  scopes: Record<string, ColorsDescriptor>,
  builtInScopes?: Record<string, ColorsDescriptor>
) {
  for (const key of Object.keys(scopes)) {
    if (hasCustomDescriptorColors(scopes[key], undefined, builtInScopes && builtInScopes[key])) {
      return true;
    }
  }
  return false;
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
    const chartType = (chart.config as {type?: string}).type;
    const {elements} = chartOptions;

    const containsColorDefenition = (
      containsColorsDefinitions(datasets) ||
      containsColorsDefinition(chartOptions) ||
      (elements && containsColorsDefinitions(elements)) ||
      containsDefaultColorsDefenitions() ||
      containsElementDefaultsColors() ||
      containsScopedDefaultsColors(chartType, datasets));

    if (!options.forceOverride && containsColorDefenition) {
      return;
    }

    const colorizer = getColorizer(chart);

    datasets.forEach(colorizer);
  }
};
