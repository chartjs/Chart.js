import {isArray} from '../helpers/helpers.core.js';
import {formatNumber} from '../helpers/helpers.intl.js';
import {_decimalPlaces, almostEquals, log10} from '../helpers/helpers.math.js';

/**
 * Merges the user's number format over the defaults. When the format sets only one of
 * the fraction digit bounds, the other one follows it instead of contradicting it.
 * @param {Intl.NumberFormatOptions} options - the defaults, modified in place
 * @param {Intl.NumberFormatOptions} [format] - the `ticks.format` option
 * @return {Intl.NumberFormatOptions}
 */
function applyNumberFormat(options, format) {
  Object.assign(options, format);

  if (options.minimumFractionDigits > options.maximumFractionDigits) {
    if (format.minimumFractionDigits === undefined) {
      options.minimumFractionDigits = options.maximumFractionDigits;
    } else if (format.maximumFractionDigits === undefined) {
      options.maximumFractionDigits = options.minimumFractionDigits;
    }
  }

  return options;
}

/**
 * Namespace to hold formatters for different types of ticks
 * @namespace Chart.Ticks.formatters
 */
const formatters = {
  /**
   * Formatter for value labels
   * @method Chart.Ticks.formatters.values
   * @param value the value to display
   * @return {string|string[]} the label to display
   */
  values(value) {
    return isArray(value) ? /** @type {string[]} */ (value) : '' + value;
  },

  /**
   * Formatter for numeric ticks
   * @method Chart.Ticks.formatters.numeric
   * @param tickValue {number} the value to be formatted
   * @param index {number} the position of the tickValue parameter in the ticks array
   * @param ticks {object[]} the list of ticks being converted
   * @return {string} string representation of the tickValue parameter
   */
  numeric(tickValue, index, ticks) {
    const locale = this.chart.options.locale;
    if (tickValue === 0) {
      return formatNumber(0, locale, applyNumberFormat({
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }, this.options.ticks.format));
    }

    let notation;
    let delta = tickValue; // This is used when there are less than 2 ticks as the tick interval.

    if (ticks.length > 1) {
      // all ticks are small or there huge numbers; use scientific notation
      const maxTick = Math.max(Math.abs(ticks[0].value), Math.abs(ticks[ticks.length - 1].value));
      if (maxTick < 1e-4 || maxTick > 1e+15) {
        notation = 'scientific';
      }

      delta = calculateDelta(tickValue, ticks);
    }

    const options = numericFormatOptions(locale, tickValue, delta, notation, this.options.ticks.format);

    return formatNumber(tickValue, locale, applyNumberFormat(options, this.options.ticks.format));
  },


  /**
   * Formatter for logarithmic ticks
   * @method Chart.Ticks.formatters.logarithmic
   * @param tickValue {number} the value to be formatted
   * @param index {number} the position of the tickValue parameter in the ticks array
   * @param ticks {object[]} the list of ticks being converted
   * @return {string} string representation of the tickValue parameter
   */
  logarithmic(tickValue, index, ticks) {
    if (tickValue === 0) {
      return '0';
    }
    const remain = ticks[index].significand || (tickValue / (Math.pow(10, Math.floor(log10(tickValue)))));
    // The division is not exact for every value: 0.3 / 0.1 is 2.9999999999999996
    if ([1, 2, 3, 5, 10, 15].some(significand => almostEquals(remain, significand, 1e-9)) || index > 0.8 * ticks.length) {
      // The numeric formatter takes the number of decimals from the spacing of the first ticks. On
      // this axis they are the closest ones, unless it is reversed and starts with its largest ticks
      const reversed = ticks[0].value > ticks[ticks.length - 1].value;
      return reversed
        ? formatters.numeric.call(this, tickValue, ticks.length - 1 - index, ticks.slice().reverse())
        : formatters.numeric.call(this, tickValue, index, ticks);
    }
    return '';
  }

};

function numericFormatOptions(locale, tickValue, delta, notation, format) {
  if (format && format.notation === 'compact') {
    const styleScale = format.style === 'percent' ? 100 : 1;
    const unit = getCompactUnit(locale, tickValue * styleScale);
    const logDelta = log10(Math.abs(delta) * styleScale / unit);
    return {
      notation,
      minimumFractionDigits: 0,
      maximumFractionDigits: getDecimalPlaces(logDelta)
    };
  }

  const numDecimal = getDecimalPlaces(log10(Math.abs(delta)));
  return {
    notation,
    minimumFractionDigits: numDecimal,
    maximumFractionDigits: numDecimal
  };
}

function getDecimalPlaces(logDelta) {
  // When datasets have values approaching Number.MAX_VALUE, the tick calculations might result in
  // infinity and eventually NaN. Passing NaN for minimumFractionDigits or maximumFractionDigits
  // will make the number formatter throw. So instead we check for isNaN and use a fallback value.
  //
  // toFixed has a max of 20 decimal places
  return isNaN(logDelta) ? 1 : Math.max(Math.min(-1 * Math.floor(logDelta), 20), 0);
}

const compactUnits = new Map();

function getCompactUnit(locale, value) {
  const exponent = Math.floor(log10(Math.abs(value)));
  const key = locale + ':' + exponent;
  let unit = compactUnits.get(key);
  if (unit === undefined) {
    const formatter = new Intl.NumberFormat(locale, {
      notation: 'compact',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
    const parts = formatter.formatToParts(Math.pow(10, exponent));
    const integerDigits = parts.filter(part => part.type === 'integer').map(part => part.value).join('');
    unit = parts.some(part => part.type === 'compact') ?
      Math.pow(10, exponent - Array.from(integerDigits).length + 1) :
      1;
    compactUnits.set(key, unit);
  }
  return unit;
}


function calculateDelta(tickValue, ticks) {
  // Figure out how many digits to show
  // The space between the first two ticks might be smaller than normal spacing
  const [low, high] = ticks.length > 3 ? [ticks[1], ticks[2]] : [ticks[0], ticks[1]];
  const delta = difference(high.value, low.value);

  // If we have a number like 2.5 as the delta, figure out how many decimal places we need
  if (Math.abs(delta) >= 1 && tickValue !== Math.floor(tickValue)) {
    // not an integer
    return difference(tickValue, Math.floor(tickValue));
  }

  // Only a tick on the grid gets the shorter label. With a step below 1, any other tick, like an
  // explicit min or max, is labelled from the plain subtraction, as before. With a step of 1 or
  // more, a non-integer tick took the branch above and follows its own decimals
  return isOnGrid(tickValue, Math.abs(delta)) ? delta : high.value - low.value;
}

/**
 * Whether a value is a multiple of the power of ten the step is in: 0.1 for a step of 0.1 or 0.5
 * @param {number} value
 * @param {number} step
 * @return {boolean}
 */
function isOnGrid(value, step) {
  const factor = Math.pow(10, -Math.floor(log10(step)));
  const tolerance = Math.max(step * 1e-6, Math.abs(value) * Number.EPSILON);
  // NaN, from a step of zero, counts as on the grid
  return !(Math.abs(value - Math.round(value * factor) / factor) > tolerance);
}

/**
 * Returns a - b without the floating point error of the subtraction. The difference of two numbers
 * with at most n decimal places has at most n decimal places, so 1.4 - 1.3 is 0.1 here, not
 * 0.09999999999999987, which would ask for one more decimal than the ticks have.
 * @param {number} a
 * @param {number} b
 * @return {number}
 */
function difference(a, b) {
  // 20 is the most decimals the numeric formatter shows. An undefined count makes this NaN,
  // which falls back to the plain subtraction
  const places = Math.max(_decimalPlaces(a), _decimalPlaces(b));
  return places <= 20 ? Math.round((a - b) * 10 ** places) / 10 ** places : a - b;
}

/**
 * Namespace to hold static tick generation functions
 * @namespace Chart.Ticks
 */
export default {formatters};
