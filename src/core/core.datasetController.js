import animator from './core.animator.js';
import Animations, {_animationsNeedContext} from './core.animations.js';
import defaults from './core.defaults.js';
import {_hasOwn, isArray, isFinite, isNullOrUndef, isObject, valueOrDefault, resolveObjectKey, defined} from '../helpers/helpers.core.js';
import {listenArrayEvents, unlistenArrayEvents} from '../helpers/helpers.collection.js';
import {createContext, sign} from '../helpers/index.js';

/**
 * @typedef { import('./core.controller.js').default } Chart
 * @typedef { import('./core.scale.js').default } Scale
 */

function scaleClip(scale, allowedOverflow) {
  const opts = scale && scale.options || {};
  const reverse = opts.reverse;
  const min = opts.min === undefined ? allowedOverflow : 0;
  const max = opts.max === undefined ? allowedOverflow : 0;
  return {
    start: reverse ? max : min,
    end: reverse ? min : max
  };
}

function defaultClip(xScale, yScale, allowedOverflow) {
  if (allowedOverflow === false) {
    return false;
  }
  const x = scaleClip(xScale, allowedOverflow);
  const y = scaleClip(yScale, allowedOverflow);

  return {
    top: y.end,
    right: x.end,
    bottom: y.start,
    left: x.start
  };
}

function toClip(value) {
  let t, r, b, l;

  if (isObject(value)) {
    t = value.top;
    r = value.right;
    b = value.bottom;
    l = value.left;
  } else {
    t = r = b = l = value;
  }

  return {
    top: t,
    right: r,
    bottom: b,
    left: l,
    disabled: value === false
  };
}

function getSortedDatasetIndices(chart, filterVisible) {
  const keys = [];
  const metasets = chart._getSortedDatasetMetas(filterVisible);
  let i, ilen;

  for (i = 0, ilen = metasets.length; i < ilen; ++i) {
    keys.push(metasets[i].index);
  }
  return keys;
}

const stackItemsMap = new WeakMap();
const multiStackMap = new WeakMap();
const visualItemValues = new WeakMap();

const isSameDatasetStacked = (controller) =>
  controller && controller.constructor.dataElementType && controller.constructor.dataElementType.id === 'bar';

function computeMultiStack(items, axis, stackWithinDataset) {
  let pos = 0;
  let neg = 0;
  let single = 0;
  let visualPos = 0;
  let visualNeg = 0;
  let visualSingle = 0;
  let hasPos = false;
  let hasNeg = false;
  for (let i = 0, ilen = items.length; i < ilen; ++i) {
    const item = items[i];
    const val = item[axis];
    if (!isFinite(val)) {
      continue;
    }
    const vval = visualItemValues.has(item) ? visualItemValues.get(item) : val;
    single = stackWithinDataset ? single + val : val;
    visualSingle = stackWithinDataset ? visualSingle + vval : vval;
    if (val > 0) {
      pos = stackWithinDataset ? pos + val : val;
      visualPos = stackWithinDataset ? visualPos + vval : vval;
      hasPos = true;
    } else if (val < 0) {
      neg = stackWithinDataset ? neg + val : val;
      visualNeg = stackWithinDataset ? visualNeg + vval : vval;
      hasNeg = true;
    }
  }
  return {items, pos, neg, single, visualPos, visualNeg, visualSingle, hasPos, hasNeg};
}

function syncStackDataset(stack, datasetIndex, axis, entry, stackWithinDataset) {
  const visualValues = stack._visualValues || (stack._visualValues = {});
  let multi = multiStackMap.get(stack);
  if (!entry || (isArray(entry) && !entry.length)) {
    delete stack[datasetIndex];
    if (visualValues[datasetIndex] !== undefined) {
      delete visualValues[datasetIndex];
    }
    if (multi) {
      delete multi[datasetIndex];
    }
    return;
  }
  if (isArray(entry)) {
    if (entry.length === 1) {
      const itemsMap = stackItemsMap.get(stack);
      entry = itemsMap[datasetIndex] = entry[0];
    } else {
      if (!multi) {
        multi = {};
        multiStackMap.set(stack, multi);
      }
      const summary = computeMultiStack(entry, axis, stackWithinDataset);
      multi[datasetIndex] = summary;
      stack[datasetIndex] = summary.single;
      visualValues[datasetIndex] = summary.visualSingle;
      return;
    }
  }
  if (multi) {
    delete multi[datasetIndex];
  }
  const value = entry[axis];
  stack[datasetIndex] = value;
  visualValues[datasetIndex] = visualItemValues.has(entry) ? visualItemValues.get(entry) : value;
}

/**
 * @internal
 */
export function updateStackVisualValue(parsed, axis, datasetIndex, visualValue) {
  const stacks = parsed._stacks;
  const stack = stacks && stacks[axis];
  if (!stack) {
    return;
  }
  visualItemValues.set(parsed, visualValue);
  const entries = stackItemsMap.get(stack);
  const entry = entries && entries[datasetIndex];
  if (isArray(entry) && entry.length > 1) {
    syncStackDataset(stack, datasetIndex, axis, entry, true);
  } else {
    stack._visualValues[datasetIndex] = visualValue;
  }
}

function applyStack(stack, value, dsIndex, options = {}) {
  const keys = stack.keys;
  const singleMode = options.mode === 'single';
  const item = options.item;
  const axis = options.axis;
  const useVisual = options.visual;
  const multi = options.multi;
  const stackWithinDataset = options.stackWithinDataset;
  let i, ilen, datasetIndex, otherValue;

  if (value === null) {
    return;
  }

  let found = false;
  for (i = 0, ilen = keys.length; i < ilen; ++i) {
    datasetIndex = +keys[i];
    if (datasetIndex === dsIndex) {
      found = true;
      const dsEntry = stackWithinDataset && multi && multi[dsIndex];
      if (dsEntry && item) {
        const items = dsEntry.items;
        const itemIdx = items.indexOf(item);
        const itemVal = value;
        for (let j = 0; j < itemIdx; ++j) {
          const prev = items[j];
          const prevVal = useVisual && visualItemValues.has(prev) ? visualItemValues.get(prev) : prev[axis];
          if (isFinite(prevVal) && (singleMode || (itemVal === 0 || sign(itemVal) === sign(prevVal)))) {
            value += prevVal;
          }
        }
      }
      if (options.all) {
        continue;
      }
      break;
    }
    const entry = multi && multi[datasetIndex];
    if (entry) {
      if (singleMode) {
        value += useVisual ? entry.visualSingle : entry.single;
      } else if (value === 0) {
        if (entry.hasPos) {
          value += useVisual ? entry.visualPos : entry.pos;
        } else if (entry.hasNeg) {
          value += useVisual ? entry.visualNeg : entry.neg;
        }
      } else if (sign(value) > 0 && entry.hasPos) {
        value += useVisual ? entry.visualPos : entry.pos;
      } else if (sign(value) < 0 && entry.hasNeg) {
        value += useVisual ? entry.visualNeg : entry.neg;
      }
    } else {
      otherValue = stack.values[datasetIndex];
      if (isFinite(otherValue) && (singleMode || (value === 0 || sign(value) === sign(otherValue)))) {
        value += otherValue;
      }
    }
  }

  if (!found && !options.all) {
    return 0;
  }

  return value;
}

function convertObjectDataToArray(data, meta) {
  const {iScale, vScale} = meta;
  const iAxisKey = iScale.axis === 'x' ? 'x' : 'y';
  const vAxisKey = vScale.axis === 'x' ? 'x' : 'y';
  const keys = Object.keys(data);
  const adata = new Array(keys.length);
  let i, ilen, key;
  for (i = 0, ilen = keys.length; i < ilen; ++i) {
    key = keys[i];
    adata[i] = {
      [iAxisKey]: key,
      [vAxisKey]: data[key]
    };
  }
  return adata;
}

function isStacked(scale, meta) {
  const stacked = scale && scale.options.stacked;
  return stacked || (stacked === undefined && meta.stack !== undefined);
}

function getStackKey(indexScale, valueScale, meta) {
  return `${indexScale.id}.${valueScale.id}.${meta.stack || meta.type}`;
}

function getUserBounds(scale) {
  const {min, max, minDefined, maxDefined} = scale.getUserBounds();
  return {
    min: minDefined ? min : Number.NEGATIVE_INFINITY,
    max: maxDefined ? max : Number.POSITIVE_INFINITY
  };
}

function getOrCreateStack(stacks, stackKey, indexValue) {
  const subStack = stacks[stackKey] || (stacks[stackKey] = {});
  return subStack[indexValue] || (subStack[indexValue] = {});
}

function getLastIndexInStack(stack, metas, positive) {
  const multi = multiStackMap.get(stack);
  for (let i = metas.length - 1; i >= 0; --i) {
    const meta = metas[i];
    const entry = multi && multi[meta.index];
    if (entry) {
      if (positive ? entry.hasPos : entry.hasNeg) {
        return meta.index;
      }
    } else {
      const value = stack[meta.index];
      if ((positive && value > 0) || (!positive && value < 0)) {
        return meta.index;
      }
    }
  }

  return null;
}

function addItemToStack(stack, datasetIndex, item, axis, allParsed, sortIfNeeded, stackWithinDataset) {
  let entries = stackItemsMap.get(stack);
  if (!entries) {
    entries = {};
    stackItemsMap.set(stack, entries);
  }
  const existing = entries[datasetIndex];
  if (!existing) {
    entries[datasetIndex] = item;
  } else if (isArray(existing)) {
    if (existing.indexOf(item) === -1) {
      existing.push(item);
      if (sortIfNeeded) {
        existing.sort((a, b) => allParsed.indexOf(a) - allParsed.indexOf(b));
      }
    }
  } else if (existing !== item) {
    const arr = entries[datasetIndex] = [existing, item];
    if (sortIfNeeded) {
      arr.sort((a, b) => allParsed.indexOf(a) - allParsed.indexOf(b));
    }
  }
  syncStackDataset(stack, datasetIndex, axis, entries[datasetIndex], stackWithinDataset);
}

function updateStacks(controller, parsed, start = 0) {
  if (!parsed.length) {
    return;
  }

  const {chart, _cachedMeta: meta} = controller;
  const stacks = chart._stacks || (chart._stacks = {}); // map structure is {stackKey: {datasetIndex: value}}
  const {iScale, vScale, index: datasetIndex} = meta;
  const iAxis = iScale.axis;
  const vAxis = vScale.axis;
  const key = getStackKey(iScale, vScale, meta);
  const visibleMetas = vScale.getMatchingVisibleMetas(meta.type);
  const allParsed = meta._parsed;
  const partialMidInsert = parsed !== allParsed && start + parsed.length < allParsed.length;
  const stackWithinDataset = isSameDatasetStacked(controller);
  const ilen = parsed.length;
  let stack;

  for (let i = 0; i < ilen; ++i) {
    const item = parsed[i];
    const {[iAxis]: index} = item;
    const itemStacks = item._stacks || (item._stacks = {});
    stack = itemStacks[vAxis] = getOrCreateStack(stacks, key, index);
    addItemToStack(stack, datasetIndex, item, vAxis, allParsed, partialMidInsert, stackWithinDataset);

    stack._top = getLastIndexInStack(stack, visibleMetas, true);
    stack._bottom = getLastIndexInStack(stack, visibleMetas, false);
  }
}

function getFirstScaleId(chart, axis) {
  const scales = chart.scales;
  return Object.keys(scales).filter(key => scales[key].axis === axis).shift();
}

function createDatasetContext(parent, index) {
  return createContext(parent,
    {
      active: false,
      dataset: undefined,
      datasetIndex: index,
      index,
      mode: 'default',
      type: 'dataset'
    }
  );
}

function createDataContext(parent, index, element) {
  return createContext(parent, {
    active: false,
    dataIndex: index,
    parsed: undefined,
    raw: undefined,
    element,
    index,
    mode: 'default',
    type: 'data'
  });
}

function clearStacks(meta, items) {
  // Not using meta.index here, because it might be already updated if the dataset changed location
  const datasetIndex = meta.controller.index;
  const axis = meta.vScale && meta.vScale.axis;
  if (!axis) {
    return;
  }

  const stackWithinDataset = isSameDatasetStacked(meta.controller);
  items = items || meta._parsed;
  // Indexed loop: `for...of` allocates an iterator result per item until optimized
  for (let i = 0, ilen = items.length; i < ilen; ++i) {
    const parsed = items[i];
    // An element inserted but not yet parsed has no entry and nothing to clear
    if (parsed) {
      clearItemStack(parsed._stacks, axis, datasetIndex, parsed, stackWithinDataset);
    }
  }
}

function clearItemStack(stacks, axis, datasetIndex, item, stackWithinDataset) {
  if (item) {
    visualItemValues.delete(item);
  }
  if (!stacks || stacks[axis] === undefined || stacks[axis][datasetIndex] === undefined) {
    return;
  }
  const stack = stacks[axis];
  const entries = stackItemsMap.get(stack);
  if (entries && entries[datasetIndex] !== undefined) {
    const entry = entries[datasetIndex];
    if (isArray(entry)) {
      const idx = item ? entry.indexOf(item) : -1;
      if (idx !== -1) {
        entry.splice(idx, 1);
      } else {
        entry.length = 0;
      }
      if (!entry.length) {
        delete entries[datasetIndex];
      }
      syncStackDataset(stack, datasetIndex, axis, entries[datasetIndex], stackWithinDataset);
      return;
    }
    if (!item || entry === item) {
      delete entries[datasetIndex];
      syncStackDataset(stack, datasetIndex, axis, undefined, stackWithinDataset);
      return;
    }
  }
  delete stack[datasetIndex];
  if (stack._visualValues !== undefined && stack._visualValues[datasetIndex] !== undefined) {
    delete stack._visualValues[datasetIndex];
  }
}

function isNotInOrder(cur, prev, iAxis) {
  return cur[iAxis] === null || (prev && cur[iAxis] < prev[iAxis]);
}

const isDirectUpdateMode = (mode) => mode === 'reset' || mode === 'none';
const cloneIfNotShared = (cached, shared) => shared ? cached : Object.assign({}, cached);
const createStack = (canStack, meta, chart) => canStack && !meta.hidden && meta._stacked
  && {keys: getSortedDatasetIndices(chart, true), values: null};

function cancelAnimations(target) {
  const animations = target.$animations;
  if (animations) {
    Object.keys(animations).forEach((key) => {
      if (!animations[key]._loop) {
        animations[key].cancel();
      }
    });
  }
}

export default class DatasetController {

  /**
   * @type {any}
   */
  static defaults = {};

  /**
   * Element type used to generate a meta dataset (e.g. Chart.element.LineElement).
   */
  static datasetElementType = null;

  /**
   * Element type used to generate a meta data (e.g. Chart.element.PointElement).
   */
  static dataElementType = null;

  /**
	 * @param {Chart} chart
	 * @param {number} datasetIndex
	 */
  constructor(chart, datasetIndex) {
    this.chart = chart;
    this._ctx = chart.ctx;
    this.index = datasetIndex;
    this._cachedDataOpts = {};
    this._cachedMeta = this.getMeta();
    this._type = this._cachedMeta.type;
    this.options = undefined;
    /** @type {boolean | object} */
    this._parsing = false;
    this._data = undefined;
    this._objectData = undefined;
    this._sharedOptions = undefined;
    this._drawStart = undefined;
    this._drawCount = undefined;
    this._drawHidden = false;
    this.enableOptionSharing = false;
    this.supportsDecimation = false;
    this.$context = undefined;
    this._syncList = [];
    this.datasetElementType = new.target.datasetElementType;
    this.dataElementType = new.target.dataElementType;

    this.initialize();
  }

  initialize() {
    const meta = this._cachedMeta;
    this.configure();
    this.linkScales();
    meta._stacked = isStacked(meta.vScale, meta);
    this.addElements();

    if (this.options.fill && !this.chart.isPluginEnabled('filler')) {
      console.warn("Tried to use the 'fill' option without the 'Filler' plugin enabled. Please import and register the 'Filler' plugin and make sure it is not disabled in the options");
    }
  }

  updateIndex(datasetIndex) {
    if (this.index !== datasetIndex) {
      clearStacks(this._cachedMeta);
    }
    this.index = datasetIndex;
  }

  linkScales() {
    const chart = this.chart;
    const meta = this._cachedMeta;
    const dataset = this.getDataset();

    const chooseId = (axis, x, y, r) => axis === 'x' ? x : axis === 'r' ? r : y;

    const xid = meta.xAxisID = valueOrDefault(dataset.xAxisID, getFirstScaleId(chart, 'x'));
    const yid = meta.yAxisID = valueOrDefault(dataset.yAxisID, getFirstScaleId(chart, 'y'));
    const rid = meta.rAxisID = valueOrDefault(dataset.rAxisID, getFirstScaleId(chart, 'r'));
    const indexAxis = meta.indexAxis;
    const iid = meta.iAxisID = chooseId(indexAxis, xid, yid, rid);
    const vid = meta.vAxisID = chooseId(indexAxis, yid, xid, rid);
    meta.xScale = this.getScaleForId(xid);
    meta.yScale = this.getScaleForId(yid);
    meta.rScale = this.getScaleForId(rid);
    meta.iScale = this.getScaleForId(iid);
    meta.vScale = this.getScaleForId(vid);
  }

  getDataset() {
    return this.chart.data.datasets[this.index];
  }

  getMeta() {
    return this.chart.getDatasetMeta(this.index);
  }

  /**
	 * @param {string} scaleID
	 * @return {Scale}
	 */
  getScaleForId(scaleID) {
    return this.chart.scales[scaleID];
  }

  /**
	 * @private
	 */
  _getOtherScale(scale) {
    const meta = this._cachedMeta;
    return scale === meta.iScale
      ? meta.vScale
      : meta.iScale;
  }

  reset() {
    this._update('reset');
  }

  /**
	 * @private
	 */
  _destroy() {
    const meta = this._cachedMeta;
    if (this._data) {
      unlistenArrayEvents(this._data, this);
    }
    if (meta._stacked) {
      clearStacks(meta);
    }
  }

  /**
	 * @private
	 */
  _dataCheck() {
    const dataset = this.getDataset();
    const data = dataset.data || (dataset.data = []);
    const _data = this._data;

    // In order to correctly handle data addition/deletion animation (and thus simulate
    // real-time charts), we need to monitor these data modifications and synchronize
    // the internal metadata accordingly.

    if (isObject(data)) {
      const meta = this._cachedMeta;
      this._data = convertObjectDataToArray(data, meta);
    } else if (_data !== data) {
      if (_data) {
        // This case happens when the user replaced the data array instance.
        unlistenArrayEvents(_data, this);
        // Discard old parsed data and stacks
        const meta = this._cachedMeta;
        clearStacks(meta);
        meta._parsed = [];
      }
      if (data && Object.isExtensible(data)) {
        listenArrayEvents(data, this);
      }
      this._syncList = [];
      this._data = data;
    }
  }

  addElements() {
    const meta = this._cachedMeta;

    this._dataCheck();

    if (this.datasetElementType) {
      meta.dataset = new this.datasetElementType();
    }
  }

  buildOrUpdateElements(resetNewElements) {
    const meta = this._cachedMeta;
    const dataset = this.getDataset();
    let stackChanged = false;

    this._dataCheck();

    // make sure cached _stacked status is current
    const oldStacked = meta._stacked;
    meta._stacked = isStacked(meta.vScale, meta);

    // detect change in stack option
    if (meta.stack !== dataset.stack) {
      stackChanged = true;
      // remove values from old stack
      clearStacks(meta);
      meta.stack = dataset.stack;
    }

    // Re-sync meta data in case the user replaced the data array or if we missed
    // any updates and so make sure that we handle number of datapoints changing.
    this._resyncElements(resetNewElements);

    // if stack changed, update stack values for the whole dataset
    if (stackChanged || oldStacked !== meta._stacked) {
      updateStacks(this, meta._parsed);
      meta._stacked = isStacked(meta.vScale, meta);
    }
  }

  /**
	 * Merges user-supplied and default dataset-level options
	 * @private
	 */
  configure() {
    const config = this.chart.config;
    const scopeKeys = config.datasetScopeKeys(this._type);
    const scopes = config.getOptionScopes(this.getDataset(), scopeKeys, true);
    this.options = config.createResolver(scopes, this.getContext());
    this._parsing = this.options.parsing;
    this._cachedDataOpts = {};
  }

  /**
	 * @param {number} start
	 * @param {number} count
	 */
  parse(start, count) {
    const {_cachedMeta: meta, _data: data} = this;
    const {iScale, _stacked} = meta;
    const iAxis = iScale.axis;

    let sorted = start === 0 && count === data.length ? true : meta._sorted;
    let prev = start > 0 && meta._parsed[start - 1];
    let i, cur, parsed;

    if (this._parsing === false) {
      if (_stacked && meta._parsed.length) {
        clearStacks(meta);
      }
      meta._parsed = data;
      meta._sorted = true;
      parsed = data;
    } else {
      const sample = isNullOrUndef(data[start])
        ? data.find(value => !isNullOrUndef(value))
        : data[start];
      if (isArray(sample)) {
        parsed = this.parseArrayData(meta, data, start, count);
      } else if (isObject(sample)) {
        parsed = this.parseObjectData(meta, data, start, count);
      } else {
        parsed = this.parsePrimitiveData(meta, data, start, count);
      }

      const _parsed = meta._parsed;
      const oldLen = _parsed.length;
      if (oldLen < start + count) {
        // Grow once, instead of on every assignment below
        _parsed.length = start + count;
      }
      const replaced = _stacked ? [] : null;
      for (i = 0; i < count; ++i) {
        if (replaced && i + start < oldLen && _parsed[i + start]) {
          replaced.push(_parsed[i + start]);
        }
        _parsed[i + start] = cur = parsed[i];
        if (sorted) {
          if (isNotInOrder(cur, prev, iAxis)) {
            sorted = false;
          }
          prev = cur;
        }
      }
      if (replaced && replaced.length) {
        clearStacks(meta, replaced);
      }
      meta._sorted = sorted;
    }

    if (_stacked) {
      updateStacks(this, parsed, start);
    }
  }

  /**
	 * Parse array of primitive values
	 * @param {object} meta - dataset meta
	 * @param {array} data - data array. Example [1,3,4]
	 * @param {number} start - start index
	 * @param {number} count - number of items to parse
	 * @returns {object} parsed item - item containing index and a parsed value
	 * for each scale id.
	 * Example: {xScale0: 0, yScale0: 1}
	 * @protected
	 */
  parsePrimitiveData(meta, data, start, count) {
    const {iScale, vScale} = meta;
    const iAxis = iScale.axis;
    const vAxis = vScale.axis;
    const labels = iScale.getLabels();
    const singleScale = iScale === vScale;
    const parsed = new Array(count);
    let i, ilen, index;

    for (i = 0, ilen = count; i < ilen; ++i) {
      index = i + start;
      parsed[i] = {
        [iAxis]: singleScale || iScale.parse(labels[index], index),
        [vAxis]: vScale.parse(data[index], index)
      };
    }
    return parsed;
  }

  /**
	 * Parse array of arrays
	 * @param {object} meta - dataset meta
	 * @param {array} data - data array. Example [[1,2],[3,4]]
	 * @param {number} start - start index
	 * @param {number} count - number of items to parse
	 * @returns {object} parsed item - item containing index and a parsed value
	 * for each scale id.
	 * Example: {x: 0, y: 1}
	 * @protected
	 */
  parseArrayData(meta, data, start, count) {
    const {xScale, yScale} = meta;
    const parsed = new Array(count);
    let i, ilen, index, item;

    for (i = 0, ilen = count; i < ilen; ++i) {
      index = i + start;
      item = data[index] || [];
      parsed[i] = {
        x: xScale.parse(item[0], index),
        y: yScale.parse(item[1], index)
      };
    }
    return parsed;
  }

  /**
	 * Parse array of objects
	 * @param {object} meta - dataset meta
	 * @param {array} data - data array. Example [{x:1, y:5}, {x:2, y:10}]
	 * @param {number} start - start index
	 * @param {number} count - number of items to parse
	 * @returns {object} parsed item - item containing index and a parsed value
	 * for each scale id. _custom is optional
	 * Example: {xScale0: 0, yScale0: 1, _custom: {r: 10, foo: 'bar'}}
	 * @protected
	 */
  parseObjectData(meta, data, start, count) {
    const {xScale, yScale} = meta;
    const {xAxisKey = 'x', yAxisKey = 'y'} = this._parsing;
    const parsed = new Array(count);
    let i, ilen, index, item;

    for (i = 0, ilen = count; i < ilen; ++i) {
      index = i + start;
      item = data[index];
      parsed[i] = {
        x: xScale.parse(resolveObjectKey(item, xAxisKey), index),
        y: yScale.parse(resolveObjectKey(item, yAxisKey), index)
      };
    }
    return parsed;
  }

  /**
	 * @protected
	 */
  getParsed(index) {
    return this._cachedMeta._parsed[index];
  }

  /**
	 * @protected
	 */
  getDataElement(index) {
    return this._cachedMeta.data[index];
  }

  /**
	 * @protected
	 */
  applyStack(scale, parsed, mode) {
    const chart = this.chart;
    const meta = this._cachedMeta;
    const value = parsed[scale.axis];
    const bucket = parsed._stacks[scale.axis];
    const stack = {
      keys: getSortedDatasetIndices(chart, true),
      values: bucket._visualValues
    };
    return applyStack(stack, value, meta.index, {
      mode,
      item: parsed,
      axis: scale.axis,
      multi: multiStackMap.get(bucket),
      visual: true,
      stackWithinDataset: isSameDatasetStacked(this)
    });
  }

  /**
	 * @protected
	 */
  updateRangeFromParsed(range, scale, parsed, stack) {
    const parsedValue = parsed[scale.axis];
    let value = parsedValue === null ? NaN : parsedValue;
    const values = stack && parsed._stacks[scale.axis];
    if (stack && values) {
      stack.values = values;
      value = applyStack(stack, parsedValue, this._cachedMeta.index, {
        item: parsed,
        axis: scale.axis,
        multi: multiStackMap.get(values),
        stackWithinDataset: isSameDatasetStacked(this)
      });
    }
    range.min = Math.min(range.min, value);
    range.max = Math.max(range.max, value);
  }

  /**
	 * @protected
	 */
  getMinMax(scale, canStack) {
    const meta = this._cachedMeta;
    const _parsed = meta._parsed;
    const sorted = meta._sorted && scale === meta.iScale;
    const ilen = _parsed.length;
    const otherScale = this._getOtherScale(scale);
    const stack = createStack(canStack, meta, this.chart);
    const range = {min: Number.POSITIVE_INFINITY, max: Number.NEGATIVE_INFINITY};
    const {min: otherMin, max: otherMax} = getUserBounds(otherScale);
    let i, parsed;

    function _skip() {
      parsed = _parsed[i];
      const otherValue = parsed[otherScale.axis];
      return !isFinite(parsed[scale.axis]) || otherMin > otherValue || otherMax < otherValue;
    }

    for (i = 0; i < ilen; ++i) {
      if (_skip()) {
        continue;
      }
      this.updateRangeFromParsed(range, scale, parsed, stack);
      if (sorted) {
        // if the data is sorted, we don't need to check further from this end of array
        break;
      }
    }
    if (sorted) {
      // in the sorted case, find first non-skipped value from other end of array
      for (i = ilen - 1; i >= 0; --i) {
        if (_skip()) {
          continue;
        }
        this.updateRangeFromParsed(range, scale, parsed, stack);
        break;
      }
    }
    return range;
  }

  /**
   * `LogarithmicScale` parses a zero to `undefined`, so `getMinMax` skips it.
   * @private
   */
  _hasParsedZero(scale) {
    if (this._parsing === false) {
      return false;
    }
    const {_parsed} = this._cachedMeta;
    const axis = scale.axis;
    const otherScale = this._getOtherScale(scale);
    const {min: otherMin, max: otherMax} = getUserBounds(otherScale);

    for (let i = 0, ilen = _parsed.length; i < ilen; ++i) {
      const parsed = _parsed[i];
      const otherValue = parsed[otherScale.axis];
      if (parsed[axis] === undefined && _hasOwn(parsed, axis) && !(otherMin > otherValue || otherMax < otherValue)) {
        return true;
      }
    }
    return false;
  }

  getAllParsedValues(scale) {
    const parsed = this._cachedMeta._parsed;
    const values = [];
    let i, ilen, value;

    for (i = 0, ilen = parsed.length; i < ilen; ++i) {
      value = parsed[i][scale.axis];
      if (isFinite(value)) {
        values.push(value);
      }
    }
    return values;
  }

  /**
	 * @return {number|boolean}
	 * @protected
	 */
  getMaxOverflow() {
    return false;
  }

  /**
	 * @protected
	 */
  getLabelAndValue(index) {
    const meta = this._cachedMeta;
    const iScale = meta.iScale;
    const vScale = meta.vScale;
    const parsed = this.getParsed(index);
    return {
      label: iScale ? '' + iScale.getLabelForValue(parsed[iScale.axis]) : '',
      value: vScale ? '' + vScale.getLabelForValue(parsed[vScale.axis]) : ''
    };
  }

  /**
	 * @private
	 */
  _update(mode) {
    const meta = this._cachedMeta;
    if (mode === 'none' && animator.has(this.chart)) {
      meta.data.forEach(cancelAnimations);
    }
    this.update(mode || 'default');
    meta._clip = toClip(valueOrDefault(this.options.clip, defaultClip(meta.xScale, meta.yScale, this.getMaxOverflow())));
  }

  /**
	 * @param {string} mode
	 */
  update(mode) {} // eslint-disable-line no-unused-vars

  draw() {
    const ctx = this._ctx;
    const chart = this.chart;
    const meta = this._cachedMeta;
    const elements = meta.data || [];
    const area = chart.chartArea;
    const active = [];
    const start = this._drawStart || 0;
    const count = this._drawCount || (elements.length - start);
    const drawActiveElementsOnTop = this.options.drawActiveElementsOnTop;
    let i;

    if (meta.dataset) {
      meta.dataset.draw(ctx, area, start, count);
    }

    for (i = start; i < start + count; ++i) {
      const element = elements[i];
      if (element.hidden && !this._drawHidden) {
        continue;
      }
      if (element.active && drawActiveElementsOnTop) {
        active.push(element);
      } else {
        element.draw(ctx, area);
      }
    }

    for (i = 0; i < active.length; ++i) {
      active[i].draw(ctx, area);
    }
  }

  /**
   * Whether the data item at `index` is shown. A hidden data item cannot be active.
   * Controllers that hide data by `chart.toggleDataVisibility` also check that.
   * @param {number} index - data index
   * @returns {boolean}
   * @protected
   */
  _isDataVisible(index) {
    const element = this._cachedMeta.data[index];
    return !(element && element.hidden);
  }

  /**
	 * Returns a set of predefined style properties that should be used to represent the dataset
	 * or the data if the index is specified
	 * @param {number} index - data index
	 * @param {boolean} [active] - true if hover
	 * @return {object} style object
	 */
  getStyle(index, active) {
    const mode = active ? 'active' : 'default';
    return index === undefined && this._cachedMeta.dataset
      ? this.resolveDatasetElementOptions(mode)
      : this.resolveDataElementOptions(index || 0, mode);
  }

  /**
	 * @protected
	 */
  getContext(index, active, mode) {
    const dataset = this.getDataset();
    let context;
    if (index >= 0 && index < this._cachedMeta.data.length) {
      const element = this._cachedMeta.data[index];
      context = element.$context ||
        (element.$context = createDataContext(this.getContext(), index, element));
      context.parsed = this.getParsed(index);
      context.raw = dataset.data[index];
      context.index = context.dataIndex = index;
    } else {
      context = this.$context ||
        (this.$context = createDatasetContext(this.chart.getContext(), this.index));
      context.dataset = dataset;
      context.index = context.datasetIndex = this.index;
    }

    context.active = !!active;
    context.mode = mode;
    return context;
  }

  /**
	 * @param {string} [mode]
	 * @protected
	 */
  resolveDatasetElementOptions(mode) {
    return this._resolveElementOptions(this.datasetElementType.id, mode);
  }

  /**
	 * @param {number} index
	 * @param {string} [mode]
	 * @protected
	 */
  resolveDataElementOptions(index, mode) {
    return this._resolveElementOptions(this.dataElementType.id, mode, index);
  }

  /**
	 * @private
	 */
  _resolveElementOptions(elementType, mode = 'default', index) {
    const active = mode === 'active';
    const cache = this._cachedDataOpts;
    const cacheKey = elementType + '-' + mode;
    const cached = cache[cacheKey];
    const sharing = this.enableOptionSharing && defined(index);
    if (cached) {
      return cloneIfNotShared(cached, sharing);
    }
    const config = this.chart.config;
    const scopeKeys = config.datasetElementScopeKeys(this._type, elementType);
    const prefixes = active ? [`${elementType}Hover`, 'hover', elementType, ''] : [elementType, ''];
    const scopes = config.getOptionScopes(this.getDataset(), scopeKeys);
    const names = Object.keys(defaults.elements[elementType]);
    // context is provided as a function, and is called only if needed,
    // so we don't create a context for each element if not needed.
    const context = () => this.getContext(index, active, mode);
    const values = config.resolveNamedOptions(scopes, names, context, prefixes);

    if (values.$shared) {
      // `$shared` indicates this set of options can be shared between multiple elements.
      // Sharing is used to reduce number of properties to change during animation.
      values.$shared = sharing;

      // We cache options by `mode`, which can be 'active' for example. This enables us
      // to have the 'active' element options and 'default' options to switch between
      // when interacting.
      cache[cacheKey] = Object.freeze(cloneIfNotShared(values, sharing));
    }

    return values;
  }


  /**
	 * @private
	 */
  _resolveAnimations(index, transition, active) {
    const chart = this.chart;
    const cache = this._cachedDataOpts;
    const cacheKey = `animation-${transition}`;
    const cached = cache[cacheKey];
    if (cached) {
      return cached;
    }
    let options;
    let cacheable = true;
    if (chart.options.animation !== false) {
      const config = this.chart.config;
      const scopeKeys = config.datasetAnimationScopeKeys(this._type, transition);
      const scopes = config.getOptionScopes(this.getDataset(), scopeKeys);
      options = config.createResolver(scopes);
      // Only animations that read the context differ from one element to the next.
      // The answer is the same for every element: `false` in the cache saves checking it again.
      if (cached === false || _animationsNeedContext(options)) {
        cacheable = false;
        cache[cacheKey] = false;
        options = config.createResolver(scopes, this.getContext(index, active, transition));
      }
    }
    const animations = new Animations(chart, options && options.animations);
    if (cacheable) {
      cache[cacheKey] = Object.freeze(animations);
    }
    return animations;
  }

  /**
	 * Utility for getting the options object shared between elements
	 * @protected
	 */
  getSharedOptions(options) {
    if (!options.$shared) {
      return;
    }
    return this._sharedOptions || (this._sharedOptions = Object.assign({}, options));
  }

  /**
	 * Utility for determining if `options` should be included in the updated properties
	 * @protected
	 */
  includeOptions(mode, sharedOptions) {
    return !sharedOptions || isDirectUpdateMode(mode) || this.chart._animationsDisabled;
  }

  /**
   * @todo v4, rename to getSharedOptions and remove excess functions
   */
  _getSharedOptions(start, mode) {
    const firstOpts = this.resolveDataElementOptions(start, mode);
    const previouslySharedOptions = this._sharedOptions;
    const sharedOptions = this.getSharedOptions(firstOpts);
    const includeOptions = this.includeOptions(mode, sharedOptions) || (sharedOptions !== previouslySharedOptions);
    this.updateSharedOptions(sharedOptions, mode, firstOpts);
    return {sharedOptions, includeOptions};
  }

  /**
	 * Utility for updating an element with new properties, using animations when appropriate.
	 * @protected
	 */
  updateElement(element, index, properties, mode) {
    if (isDirectUpdateMode(mode)) {
      Object.assign(element, properties);
    } else {
      this._resolveAnimations(index, mode).update(element, properties);
    }
  }

  /**
	 * Utility to animate the shared options, that are potentially affecting multiple elements.
	 * @protected
	 */
  updateSharedOptions(sharedOptions, mode, newOptions) {
    if (!sharedOptions) {
      return;
    }
    if (mode === 'none') {
      cancelAnimations(sharedOptions);
      Object.assign(sharedOptions, newOptions);
    } else if (mode !== 'reset') {
      this._resolveAnimations(undefined, mode).update(sharedOptions, newOptions);
    }
  }

  /**
	 * @private
	 */
  _setStyle(element, index, mode, active) {
    element.active = active;
    const options = this.getStyle(index, active);
    this._resolveAnimations(index, mode, active).update(element, {
      // When going from active to inactive, we need to update to the shared options.
      // This way the once hovered element will end up with the same original shared options instance, after animation.
      options: (!active && this.getSharedOptions(options)) || options
    });
  }

  /**
   * Ends the hover style of a data element without animating it, before an update
   * that animates the element in its own mode (for example 'hide'). An element of a
   * controller that shares its options gets the shared options back, because the
   * update animates those and leaves the element's own options alone.
   * @param {import('./core.element.js').default} element - the data element
   * @param {number} index - data index
   * @private
   */
  _clearHoverStyle(element, index) {
    element.active = false;
    if (index >= this._cachedMeta.data.length) {
      // The data item was removed: its element is gone, and resolving its options
      // would give scriptable options a context without the data item.
      return;
    }
    const sharedOptions = this.getSharedOptions(this.getStyle(index, false));
    if (sharedOptions) {
      element.options = sharedOptions;
    }
  }

  removeHoverStyle(element, datasetIndex, index) {
    this._setStyle(element, index, 'active', false);
  }

  setHoverStyle(element, datasetIndex, index) {
    this._setStyle(element, index, 'active', true);
  }

  /**
	 * @private
	 */
  _removeDatasetHoverStyle() {
    const element = this._cachedMeta.dataset;

    if (element) {
      this._setStyle(element, undefined, 'active', false);
    }
  }

  /**
	 * @private
	 */
  _setDatasetHoverStyle() {
    const element = this._cachedMeta.dataset;

    if (element) {
      this._setStyle(element, undefined, 'active', true);
    }
  }

  /**
	 * @private
	 */
  _resyncElements(resetNewElements) {
    const data = this._data;
    const elements = this._cachedMeta.data;

    // Apply changes detected through array listeners. The inserted elements are
    // parsed and reset only after all the changes, so that the data is parsed in order.
    const newElements = this._newElements = [];
    for (const [method, arg1, arg2] of this._syncList) {
      this[method](arg1, arg2);
    }
    this._syncList = [];
    this._newElements = undefined;

    const numMeta = elements.length;
    const numData = data.length;
    const count = Math.min(numData, numMeta);

    if (count) {
      // TODO: It is not optimal to always parse the old data
      // This is done because we are not detecting direct assignments:
      // chart.data.datasets[0].data[5] = 10;
      // chart.data.datasets[0].data[5].y = 10;
      this.parse(0, count);
    }

    if (numData > numMeta) {
      this._insertElements(numMeta, numData - numMeta, resetNewElements);
    } else if (numData < numMeta) {
      this._removeElements(numData, numMeta - numData);
    }

    this._resetElements(newElements);
  }

  /**
	 * Resets the given elements that are still in the dataset, in contiguous runs.
	 * @private
	 */
  _resetElements(elements) {
    if (!elements.length) {
      return;
    }
    const data = this._cachedMeta.data;
    const items = new Set(elements);
    let start = -1;
    for (let i = 0; i <= data.length; i++) {
      const isNew = i < data.length && items.has(data[i]);
      if (isNew && start < 0) {
        start = i;
      } else if (!isNew && start >= 0) {
        this.updateElements(data, start, i - start, 'reset');
        start = -1;
      }
    }
  }

  /**
	 * @private
	 */
  _insertElements(start, count, resetNewElements = true) {
    const meta = this._cachedMeta;
    const data = meta.data;
    const end = start + count;
    let i;

    const move = (arr) => {
      arr.length += count;
      for (i = arr.length - 1; i >= end; i--) {
        arr[i] = arr[i - count];
      }
    };
    move(data);

    for (i = start; i < end; ++i) {
      data[i] = new this.dataElementType();
    }

    if (this._parsing) {
      move(meta._parsed);
      for (i = start; i < end; ++i) {
        meta._parsed[i] = undefined;
      }
    }

    if (this._newElements) {
      // Inserted from the sync list: _resyncElements parses and resets these later
      this._newElements.push(...data.slice(start, end));
      return;
    }

    this.parse(start, count);

    if (resetNewElements) {
      this.updateElements(data, start, count, 'reset');
    }
  }

  updateElements(element, start, count, mode) {} // eslint-disable-line no-unused-vars

  /**
	 * @private
	 */
  _removeElements(start, count) {
    const meta = this._cachedMeta;
    if (this._parsing) {
      const removed = meta._parsed.splice(start, count);
      if (meta._stacked) {
        clearStacks(meta, removed);
      }
    }
    meta.data.splice(start, count);
  }

  /**
	 * @private
   */
  _sync(args) {
    if (this._parsing) {
      this._syncList.push(args);
    } else {
      const [method, arg1, arg2] = args;
      this[method](arg1, arg2);
    }
    this.chart._dataChanges.push([this.index, ...args]);
  }

  _onDataPush() {
    const count = arguments.length;
    this._sync(['_insertElements', this.getDataset().data.length - count, count]);
  }

  _onDataPop() {
    // The listener runs after the pop, so the length is the index of the removed item.
    // The elements may not be synced yet, when earlier changes are still queued.
    this._sync(['_removeElements', this.getDataset().data.length, 1]);
  }

  _onDataShift() {
    this._sync(['_removeElements', 0, 1]);
  }

  _onDataSplice(start, count) {
    if (count) {
      this._sync(['_removeElements', start, count]);
    }
    const newCount = arguments.length - 2;
    if (newCount > 0) {
      this._sync(['_insertElements', start, newCount]);
    }
  }

  _onDataUnshift() {
    this._sync(['_insertElements', 0, arguments.length]);
  }
}
