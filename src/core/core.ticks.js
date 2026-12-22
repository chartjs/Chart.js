import {isArray} from '../helpers/helpers.core.js';
import {formatNumber} from '../helpers/helpers.intl.js';
import {log10} from '../helpers/helpers.math.js';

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

    if (ticks.length > 1 && this.type !== 'logarithmic') {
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
  const [low, high] = ticks.length > 3 ? [ticks[1], ticks[2]] : [ticks[0], ticks[1]];
  const delta = difference(high.value, low.value);

  // If we have a number like 2.5 as the delta, figure out how many decimal places we need
  if (Math.abs(delta) >= 1 && tickValue !== Math.floor(tickValue)) {
    // not an integer
    return difference(tickValue, Math.floor(tickValue));
  }

  // Only a tick on the grid gets the shorter label. Any other, like an explicit min or max, is
  // labelled from the plain subtraction, as before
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
 * The fraction digits of a label on a linear or radial axis. The digits are counted on the value
 * itself, so a scientific label's significand gets the tick's exponent added.
 *
 * - A tick on the step's grid shows the step's last significant digit when the step has at most
 *   three significant digits: a 0.25 step gives "0.50", a 2.5 step "7.5" and "5". Other steps, like
 *   1/3 from `ticks.count`, keep the digits of the spacing's magnitude.
 * - A tick off the grid, like a bound, gets one digit more than the grid, or fewer if its value
 *   needs fewer, and enough to tell it apart from its nearest neighbor.
 *
 * Percent labels show the value times 100, so they keep the digits the spacing asks for. So do
 * logarithmic axes, which do not call this; for them only the spacing changes, read without
 * subtraction noise.
 * @param {object} scale
 * @param {number} tickValue
 * @param {number} index
 * @param {object[]} ticks
 * @param {number} digits - the digits the spacing between ticks asks for
 * @param {string} [notation] - 'scientific' when the ticks are too small or too large for plain digits
 * @return {number}
 */
function linearFractionDigits(scale, tickValue, index, ticks, digits, notation) {
  const format = scale.options.ticks.format || {};
  const [low, high] = ticks.length > 3 ? [ticks[1].value, ticks[2].value] : [ticks[0].value, ticks[1].value];
  const spacing = Math.abs(difference(high, low));
  if (format.style === 'percent' || !(spacing > 0 && spacing < Infinity)) {
    return digits;
  }
  const scientific = (format.notation || notation) === 'scientific';
  const step = {spacing, simple: simpleStep(spacing, low, high)};
  const places = tickPlaces(tickValue, index, ticks, step, scientific, digits);
  return scientific ? places + Math.floor(log10(Math.abs(tickValue))) : places;
}

/**
 * The fraction digits of a tick, counted on its value.
 * @param {number} tickValue
 * @param {number} index
 * @param {object[]} ticks
 * @param {{spacing: number, simple: number|undefined}} step - the spacing between ticks, and the
 *   same without float noise when it has at most three significant digits
 * @param {boolean} scientific
 * @param {number} digits - the digits the spacing between ticks asks for
 * @return {number}
 */
function tickPlaces(tickValue, index, ticks, step, scientific, digits) {
  const {spacing, simple} = step;
  const gridStep = simple || spacing;
  const tolerance = Math.max(gridStep * 1e-6, Math.abs(tickValue) * 4 * Number.EPSILON);
  if (Math.abs(tickValue - Math.round(tickValue / gridStep) * gridStep) <= tolerance) {
    return simple ? gridTickPlaces(tickValue, simple, scientific) : digits;
  }
  // The digits of the grid's resolution: 2 for 0.25, 1 for 2.5, -14 for 5e14
  const resolution = simple ? lastDigitPlace(simple) : -Math.floor(log10(spacing));
  return offGridPlaces(tickValue, resolution, scientific, nearestGap(tickValue, index, ticks));
}

/**
 * The step without float noise, when it has at most three significant digits. Ticks far from 0 carry
 * the float spacing of their values: 1700000000.1 - 1700000000.05 is 0.0500001907. A step not much
 * larger than that spacing cannot be read to three digits.
 * @param {number} spacing - the spacing between two ticks
 * @param {number} low - the first of the two ticks
 * @param {number} high - the second of the two ticks
 * @return {number|undefined}
 */
function simpleStep(spacing, low, high) {
  const noise = (Math.abs(low) + Math.abs(high)) * 4 * Number.EPSILON;
  const simple = Number(spacing.toPrecision(3));
  return noise < spacing * 1e-3 && Math.abs(simple - spacing) <= Math.max(spacing * 1e-9, noise) ? simple : undefined;
}

/**
 * The fraction digits of a tick on the grid of a simple step: the step's last significant digit.
 * @param {number} tickValue
 * @param {number} step - a step with at most three significant digits
 * @param {boolean} scientific
 * @return {number}
 */
function gridTickPlaces(tickValue, step, scientific) {
  const grid = lastDigitPlace(step);
  // Steps of 1 and above drop trailing zeros: "5" and "7.5" on a 2.5 step
  return step < 1 || scientific ? grid : valuePlaces(tickValue, grid);
}

/**
 * The fraction digits of a tick off the grid: one more than the grid's, "10.3" on a step of 2 or
 * 20, or fewer if the value needs fewer, and enough to tell the tick apart from its nearest neighbor.
 * @param {number} tickValue
 * @param {number} grid - the digits of the grid's resolution
 * @param {boolean} scientific
 * @param {number} gap - the distance to the nearest tick with another value
 * @return {number}
 */
function offGridPlaces(tickValue, grid, scientific, gap) {
  // A scientific label counts its digits on the significand, so there the grid's place can be left
  // of the decimal point
  const more = (scientific ? grid : Math.max(grid, 0)) + 1;
  const apart = gap < Infinity ? -Math.floor(log10(gap)) : -Infinity;
  return valuePlaces(tickValue, Math.max(more, apart));
}

/**
 * The place of a number's last significant digit, as fraction digits: 2 for 0.25, -14 for 5e14.
 * @param {number} value - a number with at most three significant digits
 * @return {number}
 */
function lastDigitPlace(value) {
  const exponent = Math.floor(log10(Math.abs(value)));
  // value / 10^exponent has at most three significant digits, so at most two fraction digits
  const significand = Math.round(Math.abs(value) / Math.pow(10, exponent) * 100);
  return valuePlaces(significand, 0) + 2 - exponent;
}

/**
 * The fraction digits a value needs when read to the given number of places, trailing zeros
 * dropped. The result is negative when the value ends in zeros before the decimal point.
 * @param {number} value
 * @param {number} places
 * @return {number}
 */
function valuePlaces(value, places) {
  let units = places >= 0 ? Math.round(value * Math.pow(10, places)) : Math.round(value / Math.pow(10, -places));
  if (!isFinite(units) || units === 0) {
    return places;
  }
  while (units % 10 === 0) {
    units /= 10;
    places--;
  }
  return places;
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
