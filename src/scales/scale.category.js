import Scale from '../core/core.scale.js';
import {isArray, isNullOrUndef, valueOrDefault, _limitValue} from '../helpers/index.js';

// A multi-line label is an array of lines; equal lines make the same label.
const sameLabel = (a, b) => a === b ||
  (isArray(a) && isArray(b) && a.length === b.length && a.every((line, i) => line === b[i]));

function findLabel(labels, raw, fromEnd) {
  if (!isArray(raw)) {
    return fromEnd ? labels.lastIndexOf(raw) : labels.indexOf(raw);
  }
  if (!fromEnd) {
    return labels.findIndex((label) => sameLabel(label, raw));
  }
  let i = labels.length - 1;
  while (i >= 0 && !sameLabel(labels[i], raw)) {
    i--;
  }
  return i;
}

// Building an index costs about as much as this many scans, so the first lookups scan.
const SCANS_BEFORE_INDEX = 16;

/**
 * Finds labels like `indexOf` and `lastIndexOf` do, without scanning all labels every time.
 */
class LabelIndex {
  constructor() {
    this._scans = 0;
    this._labels = undefined;
  }

  _reset(labels) {
    this._labels = labels;
    this._size = 0;
    this._first = new Map();
    // Only the labels that are there more than once.
    this._last = new Map();
  }

  /**
   * Whether `first` and `last` can be used for `raw`. If so, brings the index up to date.
   */
  prepare(labels, raw) {
    // A Map finds NaN, `indexOf` does not. Multi-line labels are compared by their lines.
    if (Number.isNaN(raw) || isArray(raw) || this._scans++ < SCANS_BEFORE_INDEX) {
      return false;
    }
    if (labels !== this._labels || labels.length < this._size || this._isStale(raw)) {
      this._reset(labels);
    }
    for (let i = this._size; i < labels.length; i++) {
      (this._first.has(labels[i]) ? this._last : this._first).set(labels[i], i);
    }
    this._size = labels.length;
    return true;
  }

  // The labels are not private: user code can change them through getLabels().
  _isStale(raw) {
    const first = this.first(raw);
    return first !== -1 && (this._labels[first] !== raw || this._labels[this.last(raw)] !== raw);
  }

  first(raw) {
    return valueOrDefault(this._first.get(raw), -1);
  }

  last(raw) {
    return valueOrDefault(this._last.get(raw), this.first(raw));
  }
}

// The index of each scale whose datasets are being parsed.
const labelIndexes = new WeakMap();

const addIfLabel = (labels, raw, index) => {
  if (typeof raw === 'string' || isArray(raw)) {
    index = labels.push(raw) - 1;
  } else if (isNaN(raw)) {
    index = null;
  }
  return index;
};

function findOrAddLabel(labels, raw, index, labelIndex) {
  const indexed = labelIndex && labelIndex.prepare(labels, raw);
  const first = indexed ? labelIndex.first(raw) : findLabel(labels, raw);
  if (first === -1) {
    return addIfLabel(labels, raw, index);
  }
  const last = indexed ? labelIndex.last(raw) : findLabel(labels, raw, true);
  return first !== last ? index : first;
}

const validIndex = (index, max) => index === null ? null : _limitValue(Math.round(index), 0, max);

function _getLabelForValue(value) {
  const labels = this.getLabels();

  if (value >= 0 && value < labels.length) {
    return labels[value];
  }
  return value;
}

export default class CategoryScale extends Scale {

  static id = 'category';

  /**
   * @type {any}
   */
  static defaults = {
    ticks: {
      callback: _getLabelForValue
    }
  };

  constructor(cfg) {
    super(cfg);

    /** @type {number} */
    this._startValue = undefined;
    this._valueRange = 0;
    /** @type {any[]} */
    this._labels = undefined;
    /** @type {boolean} @protected */
    this._ticksAreSlots = true;
  }

  init(scaleOptions) {
    // The labels found in the data go into this axis' own copy of the label source, so the
    // user's arrays and the other axes never see them. The copy is rebuilt on every update.
    this._labels = undefined;
    super.init(scaleOptions);
    // Parsing the bounds in init() may have taken a copy before the data labels are known and
    // before the beforeUpdate hook. Drop it; beforeLayout() parses the bounds again.
    this._labels = undefined;
    labelIndexes.set(this, new LabelIndex());
  }

  getLabels() {
    return this._labels || (this._labels = super.getLabels().slice());
  }

  beforeLayout() {
    super.beforeLayout();
    // Dataset parsing has now finished adding the inferred labels.
    labelIndexes.delete(this);
    const options = this.options;
    this._userMin = this.parse(options.min);
    this._userMax = this.parse(options.max);
    this._suggestedMin = this.parse(options.suggestedMin);
    this._suggestedMax = this.parse(options.suggestedMax);
  }

  parse(raw, index) {
    if (isNullOrUndef(raw)) {
      return null;
    }
    const labels = this.getLabels();
    // An overridden getLabels() can return a new array every time: do not index that.
    index = isFinite(index) && sameLabel(labels[index], raw) ? index
      : findOrAddLabel(labels, raw, valueOrDefault(index, raw), labels === this._labels && labelIndexes.get(this));
    return validIndex(index, labels.length - 1);
  }

  determineDataLimits() {
    const {minDefined, maxDefined} = this.getUserBounds();
    let {min, max} = this.getMinMax(true);

    if (this.options.bounds === 'ticks') {
      if (!minDefined) {
        min = 0;
      }
      if (!maxDefined) {
        max = this.getLabels().length - 1;
      }
    }

    this.min = min;
    this.max = max;
  }

  buildTicks() {
    const min = this.min;
    const max = this.max;
    const offset = this.options.offset;
    const ticks = [];
    let labels = this.getLabels();

    // If we are viewing some subset of labels, slice the original array
    labels = (min === 0 && max === labels.length - 1) ? labels : labels.slice(min, max + 1);

    this._valueRange = Math.max(labels.length - (offset ? 0 : 1), 1);
    this._startValue = this.min - (offset ? 0.5 : 0);

    for (let value = min; value <= max; value++) {
      ticks.push({value});
    }
    return ticks;
  }

  getLabelForValue(value) {
    return _getLabelForValue.call(this, value);
  }

  /**
	 * @protected
	 */
  configure() {
    super.configure();

    if (!this.isHorizontal()) {
      // For backward compatibility, vertical category scale reverse is inverted.
      this._reversePixels = !this._reversePixels;
    }
  }

  // Used to get data value locations. Value can either be an index or a numerical value
  getPixelForValue(value) {
    if (typeof value !== 'number') {
      value = this.parse(value);
    }

    return value === null ? NaN : this.getPixelForDecimal((value - this._startValue) / this._valueRange);
  }

  // Must override base implementation because it calls getPixelForValue
  // and category scale can have duplicate values
  getPixelForTick(index) {
    const ticks = this.ticks;
    if (index < 0 || index > ticks.length - 1) {
      return null;
    }
    return this.getPixelForValue(ticks[index].value);
  }

  getValueForPixel(pixel) {
    return Math.round(this._startValue + this.getDecimalForPixel(pixel) * this._valueRange);
  }

  getBasePixel() {
    return this.bottom;
  }
}
