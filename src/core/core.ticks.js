import {isArray} from '../helpers/helpers.core.js';
import {formatNumber} from '../helpers/helpers.intl.js';
import {_decimalPlaces, log10} from '../helpers/helpers.math.js';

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

    const logDelta = log10(Math.abs(delta));

    // When datasets have values approaching Number.MAX_VALUE, the tick calculations might result in
    // infinity and eventually NaN. Passing NaN for minimumFractionDigits or maximumFractionDigits
    // will make the number formatter throw. So instead we check for isNaN and use a fallback value.
    //
    // toFixed has a max of 20 decimal places
    let numDecimal = isNaN(logDelta) ? 1 : -1 * Math.floor(logDelta);

    if (this.type === 'linear') {
      numDecimal = linearFractionDigits(this, tickValue, index, ticks, numDecimal, notation);
    }
    numDecimal = isNaN(numDecimal) ? 1 : Math.max(Math.min(numDecimal, 20), 0);

    const options = {notation, minimumFractionDigits: numDecimal, maximumFractionDigits: numDecimal};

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
    if ([1, 2, 3, 5, 10, 15].includes(remain) || index > 0.8 * ticks.length) {
      return formatters.numeric.call(this, tickValue, index, ticks);
    }
    return '';
  }

};


function calculateDelta(tickValue, ticks) {
  // Figure out how many digits to show
  // The space between the first two ticks might be smaller than normal spacing
  let delta = ticks.length > 3 ? difference(ticks[2].value, ticks[1].value) : difference(ticks[1].value, ticks[0].value);

  // If we have a number like 2.5 as the delta, figure out how many decimal places we need
  if (Math.abs(delta) >= 1 && tickValue !== Math.floor(tickValue)) {
    // not an integer
    return difference(tickValue, Math.floor(tickValue));
  }

  // A tick off the grid, like an explicit min or max, gets one more digit than the grid ticks so
  // it stays distinguishable from its neighbor (1.28 next to 1.3, not 1.3 twice)
  const step = Math.abs(delta);
  if (step > 0 && step < 1) {
    const digits = -Math.floor(log10(step));
    const factor = Math.pow(10, digits);
    const nearest = Math.round(tickValue * factor) / factor;
    const tolerance = Math.max(step * 1e-6, Math.abs(tickValue) * Number.EPSILON);
    if (digits < 20 && Math.abs(tickValue - nearest) > tolerance) {
      return step / 10;
    }
  }
  return delta;
}

/**
 * The fraction digits of a label on a linear axis. Logarithmic and radial axes keep the digits
 * the spacing asks for.
 * @param {object} scale
 * @param {number} tickValue
 * @param {number} index
 * @param {object[]} ticks
 * @param {number} digits - the digits the spacing between ticks asks for
 * @param {string} [notation] - 'scientific' when the ticks are too small or too large for plain digits
 * @return {number}
 */
function linearFractionDigits(scale, tickValue, index, ticks, digits, notation) {
  if (ticks.length < 2) {
    return digits;
  }
  const format = scale.options.ticks.format;
  const scientific = (format && format.notation || notation) === 'scientific';
  const step = Math.abs(ticks.length > 3 ? difference(ticks[2].value, ticks[1].value) : difference(ticks[1].value, ticks[0].value));
  const gap = nearestGap(tickValue, index, ticks);

  if (step > 0 && step < 1) {
    digits = fractionalGridDigits(tickValue, step, gap, digits);
  }

  if (scientific) {
    // The fraction digits apply to the significand, so they are counted from the tick's exponent
    const exponent = Math.floor(log10(Math.abs(tickValue)));
    digits += exponent;
    if (gap < step / 2) {
      // A neighbor closer than half a step, like a bound next to a grid tick, needs the digits of that gap
      digits = Math.max(digits, exponent - Math.floor(log10(gap)));
    }
  }
  return digits;
}

/**
 * The fraction digits of a tick on a grid whose step is below 1. Every tick on the grid shows the
 * step's last significant digit, so a 0.25 step gives "0.50". A tick off the grid, like a bound, gets
 * one digit more, or fewer if it needs fewer, when that states it exactly and keeps it apart from
 * its neighbors.
 * @param {number} tickValue
 * @param {number} step - the spacing between ticks, below 1
 * @param {number} gap - the distance to the nearest tick with another value
 * @param {number} digits - the digits the spacing between ticks asks for
 * @return {number}
 */
function fractionalGridDigits(tickValue, step, gap, digits) {
  // Only a simple step, with at most three significant digits, sets the digits
  const simple = Number(step.toPrecision(3));
  if (Math.abs(simple - step) > step * 1e-9) {
    return digits;
  }
  const grid = _decimalPlaces(simple);
  if (grid === undefined || grid > 20) {
    return digits;
  }

  const tolerance = Math.max(step * 1e-6, Math.abs(tickValue) * 4 * Number.EPSILON);
  if (Math.abs(tickValue - Math.round(tickValue / step) * step) <= tolerance) {
    return grid;
  }

  const unit = Math.pow(10, -(grid + 1));
  const exact = Math.abs(tickValue - Math.round(tickValue / unit) * unit) <= tolerance;
  if (!exact || gap < unit * (1 - 1e-9)) {
    return digits;
  }
  // Fewer when the tick itself, read without float noise, needs fewer: 0.3 off a 0.5 grid stays "0.3"
  return Math.min(grid + 1, _decimalPlaces(Number(tickValue.toPrecision(6))));
}

/**
 * The distance from a tick to the nearest tick with another value.
 * @param {number} tickValue
 * @param {number} index
 * @param {object[]} ticks
 * @return {number}
 */
function nearestGap(tickValue, index, ticks) {
  let gap = Infinity;
  for (const neighbor of [ticks[index - 1], ticks[index + 1]]) {
    const distance = neighbor ? Math.abs(difference(tickValue, neighbor.value)) : 0;
    if (distance > 0) {
      gap = Math.min(gap, distance);
    }
  }
  return gap;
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
  // 20 is the most decimals the numeric formatter shows
  for (let places = 0, factor = 1; places <= 20; places++, factor *= 10) {
    if (Math.round(a * factor) / factor === a && Math.round(b * factor) / factor === b) {
      return Math.round((a - b) * factor) / factor;
    }
  }
  return a - b;
}

/**
 * Namespace to hold static tick generation functions
 * @namespace Chart.Ticks
 */
export default {formatters};
