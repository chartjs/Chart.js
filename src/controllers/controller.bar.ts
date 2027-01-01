import DatasetController from '../core/core.datasetController.js';
import {getPixelLimit} from '../core/core.scale.js';
import {
  _arrayUnique, _lookupByKey, isArray, isNullOrUndef,
  valueOrDefault, resolveObjectKey, sign, defined
} from '../helpers/index.js';
import type {BarOptions, BarParsedData, CartesianScaleOptions, ChartMeta, Scale, UpdateMode} from '../types/index.js';
import type BarElement from '../elements/element.bar.js';
import type Chart from '../core/core.controller.js';

export type BarAxis = 'x' | 'y';

/**
 * A scale as the bar controller reads it, private fields included.
 */
export type BarScale = Scale<CartesianScaleOptions> & {
  axis: BarAxis;
  _cache: {$bar?: number[]};
  _startPixel: number;
  _endPixel: number;
  _length: number;
};

/**
 * The parsed ends of a floating bar.
 */
export type BarCustom = NonNullable<BarParsedData['_custom']>;

/**
 * One stack of `updateStacks`: the value of each dataset by its index, the last visible
 * dataset with a positive (`_top`) and a negative (`_bottom`) value, and the lengths that
 * `minBarLength` gave the bars.
 */
export interface BarStack {
  [datasetIndex: number]: number;
  _top: number | null;
  _bottom: number | null;
  _visualValues: {[datasetIndex: number]: number};
}

export type BarParsed = {[axis in BarAxis]?: number} & {
  _custom?: BarCustom;
  _stacks?: {[axis: string]: BarStack};
};

export type BarMeta = Omit<ChartMeta<'bar', BarElement>, 'stack' | 'iScale' | 'vScale' | '_parsed'> & {
  stack?: string;
  iScale: BarScale;
  vScale: BarScale;
  _parsed: BarParsed[];
};

export interface BarRuler {
  min: number;
  pixels: number[];
  start: number;
  end: number;
  stackCount: number;
  stackIndex: number;
  axisCount: number;
  axisIndex: number;
  scale: BarScale;
  grouped: boolean;
  ratio: number;
}

interface BarTraitOptions {
  barThickness?: number | 'flex';
  categoryPercentage: number;
  barPercentage: number;
}

interface BarProperties {
  horizontal: boolean;
  base: number;
  enableBorderRadius: boolean;
  x: number;
  y: number;
  height: number;
  width: number;
  options?: BarEdgeOptions;
  borderSkipped?: {[edge: string]: boolean};
  inflateAmount?: number;
}

type BarEdgeOptions = Pick<BarOptions, 'borderSkipped' | 'inflateAmount'>;

function getAllScaleValues(scale: BarScale, type: string): number[] {
  if (!scale._cache.$bar) {
    const visibleMetas = scale.getMatchingVisibleMetas(type);
    let values: number[] = [];

    for (let i = 0, ilen = visibleMetas.length; i < ilen; i++) {
      values = values.concat(visibleMetas[i].controller.getAllParsedValues(scale));
    }
    scale._cache.$bar = _arrayUnique(values.sort((a, b) => a - b));
  }
  return scale._cache.$bar;
}

/**
 * Returns the grouped metasets of the given type on the index scale, in sorted order.
 * A hidden metaset is kept when its stack still has visible bars, so that it holds the
 * position of that stack: hiding a dataset must not reorder the stacks.
 * @private
 */
function getGroupedMetas(chart: Chart, iScale: BarScale, type: string, hasBar: (meta: BarMeta) => boolean): BarMeta[] {
  const axisID = iScale.axis + 'AxisID';
  // @ts-expect-error `_getSortedDatasetMetas` is `@private` in core.controller.js, which tsc reads as `private`
  const metasets: BarMeta[] = chart._getSortedDatasetMetas()
    .filter(meta => meta[axisID] === iScale.id && meta.type === type && meta.controller.options.grouped);

  if (iScale.options.stacked === false) {
    return metasets.filter(meta => meta.visible);
  }
  if (metasets.every(meta => meta.visible)) {
    return metasets;
  }

  const visibleStacks = new Set(metasets.filter(meta => meta.visible && hasBar(meta)).map(meta => meta.stack));
  return metasets.filter(meta => meta.visible || (meta.stack !== undefined && visibleStacks.has(meta.stack)));
}

/**
 * Returns the first parsed item of the meta whose index-axis value is `value`.
 * Sorted data (category labels, time series) is looked up by position or binary search.
 * @private
 */
function findParsed(meta: BarMeta, axis: BarAxis, value: number, dataIndex: number): BarParsed | undefined {
  const parsed = meta._parsed;
  if (!meta._sorted) {
    return parsed.find(item => item[axis] === value);
  }
  const guess = parsed[dataIndex];
  const isFirst = dataIndex === 0 || (parsed[dataIndex - 1] && parsed[dataIndex - 1][axis] !== value);
  if (guess && guess[axis] === value && isFirst) {
    return guess;
  }
  // _lookupByKey reads only `item[axis]`, which is a number.
  const {lo, hi} = _lookupByKey(parsed as Record<BarAxis, number>[], axis, value);
  for (const item of [parsed[lo], parsed[hi]]) {
    if (item && item[axis] === value) {
      return item;
    }
  }
  return undefined;
}

/**
 * Computes the "optimal" sample size to maintain bars equally sized while preventing overlap.
 * @private
 */
function computeMinSampleSize(meta: BarMeta): number {
  const scale = meta.iScale;
  const values = getAllScaleValues(scale, meta.type);
  const limit = getPixelLimit(scale._endPixel);
  let min = scale._length;

  // Skipping tick labels doesn't change the space available to each category.
  if (scale.type === 'category' && scale.max > scale.min) {
    min = Math.abs(scale.getPixelForValue(scale.min + 1) - scale.getPixelForValue(scale.min)) || min;
  }

  let i: number, ilen: number, curr: number, prev: number | undefined;
  const updateMinAndPrev = () => {
    if (curr === limit || curr === -32768) {
      // Ignore truncated pixels
      return;
    }
    if (defined(prev)) {
      // curr - prev === 0 is ignored
      min = Math.min(min, Math.abs(curr - prev) || min);
    }
    prev = curr;
  };

  for (i = 0, ilen = values.length; i < ilen; ++i) {
    curr = scale.getPixelForValue(values[i]);
    updateMinAndPrev();
  }

  prev = undefined;
  for (i = 0, ilen = scale.ticks.length; i < ilen; ++i) {
    curr = scale.getPixelForTick(i);
    updateMinAndPrev();
  }

  return min;
}

/**
 * Computes an "ideal" category based on the absolute bar thickness or, if undefined or null,
 * uses the smallest interval (see computeMinSampleSize) that prevents bar overlapping. This
 * mode currently always generates bars equally sized (until we introduce scriptable options?).
 * @private
 */
function computeFitCategoryTraits(index: number, ruler: BarRuler, options: BarTraitOptions & {barThickness?: number}, stackCount: number) {
  const thickness = options.barThickness;
  let size: number, ratio: number;

  if (isNullOrUndef(thickness)) {
    size = ruler.min * options.categoryPercentage;
    ratio = options.barPercentage;
  } else {
    // When bar thickness is enforced, category and bar percentages are ignored.
    // Note(SB): we could add support for relative bar thickness (e.g. barThickness: '50%')
    // and deprecate barPercentage since this value is ignored when thickness is absolute.
    size = thickness * stackCount;
    ratio = 1;
  }

  return {
    chunk: size / stackCount,
    ratio,
    start: ruler.pixels[index] - (size / 2)
  };
}

/**
 * Computes an "optimal" category that globally arranges bars side by side (no gap when
 * percentage options are 1), based on the previous and following categories. This mode
 * generates bars with different widths when data are not evenly spaced.
 * @private
 */
function computeFlexCategoryTraits(index: number, ruler: BarRuler, options: BarTraitOptions, stackCount: number) {
  const pixels = ruler.pixels;
  const curr = pixels[index];
  let prev = index > 0 ? pixels[index - 1] : null;
  let next = index < pixels.length - 1 ? pixels[index + 1] : null;
  const percent = options.categoryPercentage;

  if (prev === null) {
    // first data: its size is double based on the next point or,
    // if it's also the last data, we use the scale size.
    prev = curr - (next === null ? ruler.end - ruler.start : next - curr);
  }

  if (next === null) {
    // last data: its size is also double based on the previous point.
    next = curr + curr - prev;
  }

  const start = curr - (curr - Math.min(prev, next)) / 2 * percent;
  const size = Math.abs(next - prev) / 2 * percent;

  return {
    chunk: size / stackCount,
    ratio: options.barPercentage,
    start
  };
}

function parseFloatBar(entry: unknown[], item: BarParsed, vScale: BarScale, i: number) {
  const startValue = vScale.parse(entry[0], i) as number;
  const endValue = vScale.parse(entry[1], i) as number;
  const min = Math.min(startValue, endValue);
  const max = Math.max(startValue, endValue);
  let barStart = min;
  let barEnd = max;

  if (Math.abs(min) > Math.abs(max)) {
    barStart = max;
    barEnd = min;
  }

  // Store `barEnd` (furthest away from origin) as parsed value,
  // to make stacking straight forward
  item[vScale.axis] = barEnd;

  item._custom = {
    barStart,
    barEnd,
    start: startValue,
    end: endValue,
    min,
    max
  };
}

function parseValue(entry: unknown, item: BarParsed, vScale: BarScale, i: number): BarParsed {
  if (isArray(entry)) {
    parseFloatBar(entry, item, vScale, i);
  } else {
    item[vScale.axis] = vScale.parse(entry, i) as number;
  }
  return item;
}

function parseArrayOrPrimitive(meta: BarMeta, data: unknown[], start: number, count: number): BarParsed[] {
  const iScale = meta.iScale;
  const vScale = meta.vScale;
  const labels = iScale.getLabels();
  const singleScale = iScale === vScale;
  const parsed: BarParsed[] = [];
  let i: number, ilen: number, item: BarParsed, entry: unknown;

  for (i = start, ilen = start + count; i < ilen; ++i) {
    entry = data[i];
    item = {};
    // With a single scale, `parseValue` overwrites this `true` with the parsed value.
    item[iScale.axis] = (singleScale || iScale.parse(labels[i], i)) as number;
    parsed.push(parseValue(entry, item, vScale, i));
  }
  return parsed;
}

function isFloatBar(custom: BarCustom | undefined) {
  return custom && custom.barStart !== undefined && custom.barEnd !== undefined;
}

function barSign(size: number, vScale: BarScale, actualBase: number) {
  if (size !== 0) {
    return sign(size);
  }
  // The direction in which values increase, in pixels: it depends on `reverse`
  const direction = sign(vScale.getPixelForDecimal(1) - vScale.getPixelForDecimal(0));
  return direction * (vScale.min >= actualBase ? 1 : -1);
}

function borderProps(properties: BarProperties) {
  let reverse: boolean, start: string, end: string, top: string, bottom: string;
  if (properties.horizontal) {
    reverse = properties.base > properties.x;
    start = 'left';
    end = 'right';
  } else {
    reverse = properties.base < properties.y;
    start = 'bottom';
    end = 'top';
  }
  if (reverse) {
    top = 'end';
    bottom = 'start';
  } else {
    top = 'start';
    bottom = 'end';
  }
  return {start, end, reverse, top, bottom};
}

/**
 * Returns the index of the dataset whose bar starts at the base of the stack. When all the
 * values of a stack have the same sign, that bar is its other end.
 */
function getFirstIndexInStack(stack: BarStack, metas: {index: number}[]): number | undefined {
  const first = metas.find(({index}) => stack._visualValues[index]);
  return first && first.index;
}

function setBorderSkipped(properties: BarProperties, options: BarEdgeOptions, stack: BarStack | undefined, index: number, metas: {index: number}[]) {
  let edge: string | boolean = options.borderSkipped;
  const res: {[edge: string]: boolean} = {};

  if (!edge) {
    properties.borderSkipped = res;
    return;
  }

  if (edge === true) {
    properties.borderSkipped = {top: true, right: true, bottom: true, left: true};
    return;
  }

  const {start, end, reverse, top, bottom} = borderProps(properties);

  if (edge === 'middle' && stack) {
    properties.enableBorderRadius = true;
    const {_top, _bottom} = stack;
    if (_top === index || _bottom === index) {
      edge = 'start';
    } else if ((_top === null || _bottom === null) && getFirstIndexInStack(stack, metas) === index) {
      edge = _top === null ? top : bottom;
    } else {
      res[parseEdge(bottom, start, end, reverse)] = true;
      edge = top;
    }
  }

  res[parseEdge(edge, start, end, reverse)] = true;
  properties.borderSkipped = res;
}

function parseEdge(edge: string, a: string, b: string, reverse: boolean) {
  if (reverse) {
    edge = swap(edge, a, b);
    edge = startEnd(edge, b, a);
  } else {
    edge = startEnd(edge, a, b);
  }
  return edge;
}

function swap(orig: string, v1: string, v2: string) {
  return orig === v1 ? v2 : orig === v2 ? v1 : orig;
}

function startEnd(v: string, start: string, end: string) {
  return v === 'start' ? start : v === 'end' ? end : v;
}

function setInflateAmount(properties: BarProperties, {inflateAmount}: BarEdgeOptions, ratio: number) {
  properties.inflateAmount = inflateAmount === 'auto'
    ? ratio === 1 ? 0.33 : 0
    : inflateAmount;
}

export default class BarController extends DatasetController {

  static id = 'bar';

  static override defaults: any = {
    datasetElementType: false,
    dataElementType: 'bar',

    categoryPercentage: 0.8,
    barPercentage: 0.9,
    grouped: true,

    animations: {
      numbers: {
        type: 'number',
        properties: ['x', 'y', 'base', 'width', 'height']
      }
    }
  };

  static overrides: any = {
    scales: {
      _index_: {
        type: 'category',
        offset: true,
        grid: {
          offset: true
        }
      },
      _value_: {
        type: 'linear',
        beginAtZero: true,
      }
    }
  };


  /**
	 * Overriding primitive data parsing since we support mixed primitive/array
	 * data for float bars
	 */
  protected override parsePrimitiveData(meta: BarMeta, data: unknown[], start: number, count: number): BarParsed[] {
    return parseArrayOrPrimitive(meta, data, start, count);
  }

  /**
	 * Overriding array data parsing since we support mixed primitive/array
	 * data for float bars
	 */
  protected override parseArrayData(meta: BarMeta, data: unknown[], start: number, count: number): BarParsed[] {
    return parseArrayOrPrimitive(meta, data, start, count);
  }

  /**
	 * Overriding object data parsing since we support mixed primitive/array
	 * value-scale data for float bars
	 */
  protected override parseObjectData(meta: BarMeta, data: unknown[], start: number, count: number): BarParsed[] {
    const {iScale, vScale} = meta;
    // `parsing` is `true` or an object here; destructuring `true` gives the defaults.
    const {xAxisKey = 'x', yAxisKey = 'y'} = this._parsing as {xAxisKey?: string; yAxisKey?: string};
    const iAxisKey = iScale.axis === 'x' ? xAxisKey : yAxisKey;
    const vAxisKey = vScale.axis === 'x' ? xAxisKey : yAxisKey;
    const parsed: BarParsed[] = [];
    let i: number, ilen: number, item: BarParsed, obj: unknown;
    for (i = start, ilen = start + count; i < ilen; ++i) {
      obj = data[i];
      item = {};
      item[iScale.axis] = iScale.parse(resolveObjectKey(obj, iAxisKey), i) as number;
      parsed.push(parseValue(resolveObjectKey(obj, vAxisKey), item, vScale, i));
    }
    return parsed;
  }

  protected override updateRangeFromParsed(range: {min: number; max: number}, scale: BarScale, parsed: BarParsed, stack: unknown): void {
    super.updateRangeFromParsed(range, scale, parsed, stack);
    const custom = parsed._custom;
    if (custom && scale === this._cachedMeta.vScale) {
      // float bar: only one end of the bar is considered by `super`
      range.min = Math.min(range.min, custom.min);
      range.max = Math.max(range.max, custom.max);
    }
  }

  protected override getMaxOverflow(): number | boolean {
    return 0;
  }

  protected override getLabelAndValue(index: number): {label: string; value: string} {
    const meta: BarMeta = this._cachedMeta;
    const {iScale, vScale} = meta;
    const parsed: BarParsed = this.getParsed(index);
    const custom = parsed._custom;
    const value = isFloatBar(custom)
      ? '[' + custom.start + ', ' + custom.end + ']'
      : '' + vScale.getLabelForValue(parsed[vScale.axis]);

    return {
      label: '' + iScale.getLabelForValue(parsed[iScale.axis]),
      value
    };
  }

  /**
   * A bar hidden by `chart.toggleDataVisibility` collapses to its base.
   */
  protected override _isDataVisible(index: number): boolean {
    return this.chart.getDataVisibility(index) && super._isDataVisible(index);
  }

  override initialize(): void {
    this.enableOptionSharing = true;

    super.initialize();

    const meta: BarMeta = this._cachedMeta;
    meta.stack = this.getDataset().stack;
  }

  override update(mode: UpdateMode): void {
    const meta: BarMeta = this._cachedMeta;
    this.updateElements(meta.data, 0, meta.data.length, mode);
  }

  override updateElements(bars: BarElement[], start: number, count: number, mode: UpdateMode): void {
    const reset = mode === 'reset';
    const {index, _cachedMeta: {vScale, _stacked}} = this;
    const base = vScale.getBasePixel();
    const horizontal = vScale.isHorizontal();
    const ruler = this._getRuler();
    const {sharedOptions, includeOptions} = this._getSharedOptions(start, mode);
    const metas = _stacked ? vScale.getMatchingVisibleMetas(this._type) : [];

    for (let i = start; i < start + count; i++) {
      const parsed: BarParsed = this.getParsed(i);
      const vpixels: {base: number; head: number; size?: number} = reset || isNullOrUndef(parsed[vScale.axis]) ? {base, head: base} : this._calculateBarValuePixels(i);
      const ipixels = this._calculateBarIndexPixels(i, ruler);
      // The parsed items can keep their stacks after the dataset is no longer stacked
      const stack = _stacked && parsed._stacks ? parsed._stacks[vScale.axis] : undefined;

      const properties: BarProperties = {
        horizontal,
        base: vpixels.base,
        enableBorderRadius: !stack || isFloatBar(parsed._custom) || (index === stack._top || index === stack._bottom),
        x: horizontal ? vpixels.head : ipixels.center,
        y: horizontal ? ipixels.center : vpixels.head,
        height: horizontal ? ipixels.size : Math.abs(vpixels.size),
        width: horizontal ? Math.abs(vpixels.size) : ipixels.size
      };

      if (includeOptions) {
        properties.options = sharedOptions || this.resolveDataElementOptions(i, bars[i].active ? 'active' : mode);
      }
      const options = properties.options || bars[i].options;
      setBorderSkipped(properties, options, stack, index, metas);
      setInflateAmount(properties, options, ruler.ratio);
      this.updateElement(bars[i], i, properties, mode);
    }
  }

  /**
	 * Returns the stacks based on groups and bar visibility.
	 * @param [last] - The dataset index
	 * @param [dataIndex] - The data index of the ruler
	 * @returns The list of stack IDs
	 * @internal
	 */
  _getStacks(last?: number, dataIndex?: number): (string | undefined)[] {
    const {iScale}: BarMeta = this._cachedMeta;
    const stacked = iScale.options.stacked;
    const stacks: (string | undefined)[] = [];
    const currentParsed: BarParsed = this._cachedMeta.controller.getParsed(dataIndex);
    const iScaleValue = currentParsed && currentParsed[iScale.axis];

    const skipNull = (meta: BarMeta): true | void => {
      const parsed = findParsed(meta, iScale.axis, iScaleValue, dataIndex);
      const val = parsed && parsed[meta.vScale.axis];

      if (isNullOrUndef(val) || isNaN(val)) {
        return true;
      }
    };
    const metasets = getGroupedMetas(this.chart, iScale, this._type, meta => dataIndex === undefined || !skipNull(meta));

    for (const meta of metasets) {
      if (dataIndex !== undefined && skipNull(meta)) {
        continue;
      }

      // stacked   | meta.stack
      //           | found | not found | undefined
      // false     |   x   |     x     |     x
      // true      |       |     x     |
      // undefined |       |     x     |     x
      if (stacked === false || stacks.indexOf(meta.stack) === -1 ||
				(stacked === undefined && meta.stack === undefined)) {
        stacks.push(meta.stack);
      }
      if (meta.index === last) {
        break;
      }
    }

    // No stacks? that means there is no visible data. Let's still initialize an `undefined`
    // stack where possible invisible bars will be located.
    // https://github.com/chartjs/Chart.js/issues/6368
    if (!stacks.length) {
      stacks.push(undefined);
    }

    return stacks;
  }

  /**
	 * Returns the effective number of stacks based on groups and bar visibility.
	 * @internal
	 */
  _getStackCount(index?: number): number {
    return this._getStacks(undefined, index).length;
  }

  /**
   * @internal
   */
  _getAxisCount(): number {
    return this._getAxis().length;
  }

  getFirstScaleIdForIndexAxis(): string {
    const scales = this.chart.scales;
    const indexAxis = this._cachedMeta.indexAxis;
    return Object.keys(scales).filter(key => scales[key].axis === indexAxis).shift();
  }

  /**
   * @internal
   */
  _getAxis(): string[] {
    const axis = {};
    const firstScaleAxisId = this.getFirstScaleIdForIndexAxis();
    const chartType = this.chart.config.type;
    for (const dataset of this.chart.data.datasets) {
      // Only datasets of this controller's type share the index slots. The type
      // is resolved as the chart resolves it for the dataset's meta.
      if ((dataset.type || chartType) !== this._type) {
        continue;
      }
      axis[valueOrDefault(
        this._cachedMeta.indexAxis === 'x' ? dataset.xAxisID : dataset.yAxisID, firstScaleAxisId
      )] = true;
    }
    return Object.keys(axis);
  }

  /**
	 * Returns the stack index for the given dataset based on groups and bar visibility.
	 * @param [datasetIndex] - The dataset index
	 * @param [name] - The stack name to find
   * @param [dataIndex]
	 * @returns The stack index
	 * @internal
	 */
  _getStackIndex(datasetIndex?: number, name?: string, dataIndex?: number): number {
    const stacks = this._getStacks(datasetIndex, dataIndex);
    const index = (name !== undefined)
      ? stacks.indexOf(name)
      : -1; // indexOf returns -1 if element is not present

    return (index === -1)
      ? stacks.length - 1
      : index;
  }

  /**
	 * @internal
	 */
  _getRuler(): BarRuler {
    const opts = this.options;
    const meta: BarMeta = this._cachedMeta;
    const iScale = meta.iScale;
    const pixels: number[] = [];
    let i: number, ilen: number;

    for (i = 0, ilen = meta.data.length; i < ilen; ++i) {
      pixels.push(iScale.getPixelForValue(this.getParsed(i)[iScale.axis], i));
    }

    const barThickness = opts.barThickness;
    const min = barThickness || computeMinSampleSize(meta);
    const {xAxisID, yAxisID} = this.getDataset();
    const axisID = meta.indexAxis === 'x' ? xAxisID : yAxisID;

    return {
      min,
      pixels,
      start: iScale._startPixel,
      end: iScale._endPixel,
      // Looked up here and not for each bar: every lookup goes through all the datasets
      stackCount: this._getStackCount(),
      stackIndex: this._getStackIndex(this.index, meta.stack),
      axisCount: this._getAxisCount(),
      axisIndex: this._getAxis().indexOf(valueOrDefault(axisID, this.getFirstScaleIdForIndexAxis())),
      scale: iScale,
      grouped: opts.grouped,
      // bar thickness ratio used for non-grouped bars
      ratio: barThickness ? 1 : opts.categoryPercentage * opts.barPercentage
    };
  }

  /**
	 * Resolves `base` for one bar. An array or a function gives each bar its own base,
	 * resolved with the bar's context. Any other value is shared by all bars and kept
	 * until the next `configure()`.
	 * @internal
	 */
  _resolveBase(index: number): number | undefined {
    const cache = this._cachedDataOpts as {$base?: {base: number | undefined}};
    if (cache.$base) {
      return cache.$base.base;
    }
    const config = this.chart.config;
    const scopes = config.getOptionScopes(this.getDataset(), config.datasetScopeKeys(this._type));
    const values = config.resolveNamedOptions(scopes, ['base'], () => this.getContext(index));
    if (values.$shared) {
      cache.$base = values;
    }
    return values.base;
  }

  /**
	 * Note: pixel values are not clamped to the scale area.
	 * @internal
	 */
  _calculateBarValuePixels(index: number): {size: number; base: number; head: number} {
    const {_cachedMeta: {vScale, _stacked, index: datasetIndex}, options: {minBarLength}} = this;
    const baseValue = this._resolveBase(index);
    const actualBase = baseValue || 0;
    const parsed: BarParsed = this.getParsed(index);
    const custom = parsed._custom;
    const floating = isFloatBar(custom);
    let value = parsed[vScale.axis];
    let start = 0;
    let length = _stacked ? this.applyStack(vScale, parsed, _stacked) : value;
    let head: number, size: number;

    if (length !== value) {
      start = length - value;
      length = value;
    }

    if (floating) {
      value = custom.barStart;
      length = custom.barEnd - custom.barStart;
      // bars crossing origin are not stacked
      if (value !== 0 && sign(value) !== sign(custom.barEnd)) {
        start = 0;
      }
      start += value;
    }

    const startValue = !isNullOrUndef(baseValue) && !floating ? baseValue : start;
    let base = vScale.getPixelForValue(startValue);

    if (this.chart.getDataVisibility(index)) {
      head = vScale.getPixelForValue(start + length);
    } else {
      // When not visible, no height
      head = base;
    }

    size = head - base;

    if (Math.abs(size) < minBarLength) {
      size = barSign(size, vScale, actualBase) * minBarLength;
      if (value === actualBase) {
        base -= size / 2;
      }
      const startPixel = vScale.getPixelForDecimal(0);
      const endPixel = vScale.getPixelForDecimal(1);
      const min = Math.min(startPixel, endPixel);
      const max = Math.max(startPixel, endPixel);
      base = Math.max(Math.min(base, max), min);
      head = base + size;

      if (_stacked && !floating) {
        // visual data coordinates after applying minBarLength
        parsed._stacks[vScale.axis]._visualValues[datasetIndex] = vScale.getValueForPixel(head) - vScale.getValueForPixel(base);
      }
    }

    if (base === vScale.getPixelForValue(actualBase)) {
      const halfGrid = sign(size) * vScale.getLineWidthForValue(actualBase) / 2;
      base += halfGrid;
      size -= halfGrid;
    }

    return {
      size,
      base,
      head
    };
  }

  /**
	 * @internal
	 */
  _calculateBarIndexPixels(index: number, ruler: BarRuler): {base: number; head: number; center: number; size: number} {
    const scale = ruler.scale;
    const options = this.options;
    const skipNull = options.skipNull;
    const maxBarThickness = valueOrDefault(options.maxBarThickness, Infinity);
    let center: number, size: number;
    if (ruler.grouped) {
      const {axisCount, axisIndex} = ruler;
      const stackCount = skipNull ? this._getStackCount(index) : ruler.stackCount;
      const range = options.barThickness === 'flex'
        ? computeFlexCategoryTraits(index, ruler, options, stackCount * axisCount)
        : computeFitCategoryTraits(index, ruler, options, stackCount * axisCount);
      const stackIndex = axisIndex + (skipNull
        ? this._getStackIndex(this.index, this._cachedMeta.stack, index)
        : ruler.stackIndex);
      center = range.start + (range.chunk * stackIndex) + (range.chunk / 2);
      size = Math.min(maxBarThickness, range.chunk * range.ratio);
    } else if (options.barThickness === 'flex') {
      // A non-grouped flex bar takes the whole range up to halfway to its neighbors
      const range = computeFlexCategoryTraits(index, ruler, options, 1);
      center = range.start + (range.chunk / 2);
      size = Math.min(maxBarThickness, range.chunk * range.ratio);
    } else {
      // For other non-grouped bar charts, exact pixel values are used
      center = scale.getPixelForValue(this.getParsed(index)[scale.axis], index);
      size = Math.min(maxBarThickness, ruler.min * ruler.ratio);
    }


    return {
      base: center - size / 2,
      head: center + size / 2,
      center,
      size
    };
  }

  override draw(): void {
    const meta: BarMeta = this._cachedMeta;
    const vScale = meta.vScale;
    // `hidden` is set on a data element by `chart.toggleDataVisibility` (core.controller.js).
    const rects: (BarElement & {hidden?: boolean})[] = meta.data;
    const ilen = rects.length;
    let i = 0;

    for (; i < ilen; ++i) {
      if (this.getParsed(i)[vScale.axis] !== null && !rects[i].hidden) {
        rects[i].draw(this._ctx);
      }
    }
  }

}
