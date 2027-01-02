/**
 * @typedef { import('../../core/core.controller.js').default } Chart
 * @typedef { import('../../core/core.scale.js').default } Scale
 * @typedef { import('../../elements/element.point.js').default } PointElement
 */

import {LineElement} from '../../elements/index.js';
import {_isBetween, isArray} from '../../helpers/index.js';
import {_createBoundaryLine} from './filler.helper.js';

/**
 * @param {{ chart: Chart; axis: string; scale: Scale; index: number; line: LineElement; }} source
 * @return {LineElement}
 */
export function _buildStackLine(source) {
  const {scale, index, line} = source;
  const axis = source.axis === 'y' ? 'y' : 'x';
  const points = [];
  const segments = line.segments;
  const sourcePoints = line.points;
  const linesBelow = getLinesBelow(scale, index);
  const isAligned = (below) => below.points.length === sourcePoints.length &&
    below.points.every((point, i) => point[axis] === sourcePoints[i][axis] &&
      !(below.options.spanGaps && point.skip));
  const steppedLines = linesBelow.filter((below) => below.options.stepped);
  const curvedLines = linesBelow.filter((below) => isCurved(below) && isAligned(below));
  const hasSteps = steppedLines.length && steppedLines.every(isAligned);
  const owners = hasSteps || curvedLines.length ? new Map() : null;
  const boundary = axis === 'y' ? {x: scale.getPixelForDecimal(0), y: null} : {x: null, y: scale.bottom};
  linesBelow.push(_createBoundaryLine(boundary, line));

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    for (let j = segment.start; j <= segment.end; j++) {
      addPointsBelow(points, sourcePoints[j], linesBelow, owners, axis, j);
    }
  }
  const joined = hasSteps ? addSteps(points, owners) : points;
  if (!curvedLines.length) {
    return new LineElement({points: joined, options: {}});
  }
  // With `drawTime: 'beforeDraw'`, the lines below do not have their control points yet.
  curvedLines.forEach((below) => below.updateControlPoints(source.chart.chartArea, axis));
  // `tension` only selects curves for the path. The control points are already set.
  return new LineElement({points: addCurves(joined, owners, curvedLines), options: {tension: 1}});
}

function isCurved({options}) {
  return !options.stepped && (options.tension || options.cubicInterpolationMode === 'monotone');
}

/**
 * Copies the points with control points. Two neighboring points of a curved line get the control
 * points of that line. Everything else gets its own position, which draws a straight line.
 */
function addCurves(points, owners, curvedLines) {
  const result = points.map(({x, y}) => ({x, y, cp1x: x, cp1y: y, cp2x: x, cp2y: y}));
  for (let i = 1; i < points.length; i++) {
    const from = owners.get(points[i - 1]);
    const to = owners.get(points[i]);
    if (from && to && from.line === to.line && to.index === from.index + 1 && curvedLines.includes(to.line)) {
      const start = to.line.points[from.index];
      const end = to.line.points[to.index];
      result[i - 1].cp2x = start.cp2x;
      result[i - 1].cp2y = start.cp2y;
      result[i].cp1x = end.cp1x;
      result[i].cp1y = end.cp1y;
    }
  }
  return result;
}

function addSteps(points, owners) {
  const result = [];
  let previous;
  for (const point of points) {
    const from = owners.get(previous);
    const to = owners.get(point);
    const stepped = from && to && from.line === to.line && to.line.options.stepped;
    if (stepped === 'middle') {
      const x = (previous.x + point.x) / 2;
      result.push({x, y: previous.y}, {x, y: point.y});
    } else if (stepped === 'after') {
      result.push({x: previous.x, y: point.y});
    } else if (stepped) {
      result.push({x: point.x, y: previous.y});
    }
    result.push(point);
    previous = point;
  }
  return result;
}

/**
 * @param {Scale} scale
 * @param {number} index
 * @return {LineElement[]}
 */
function getLinesBelow(scale, index) {
  const below = [];
  const metas = scale.getMatchingVisibleMetas('line');

  for (let i = 0; i < metas.length; i++) {
    const meta = metas[i];
    if (meta.index === index) {
      break;
    }
    if (!meta.hidden) {
      below.unshift(meta.dataset);
    }
  }
  return below;
}

/**
 * @param {PointElement[]} points
 * @param {PointElement} sourcePoint
 * @param {LineElement[]} linesBelow
 */
function addPointsBelow(points, sourcePoint, linesBelow, owners, axis, index) {
  const postponed = [];
  for (let j = 0; j < linesBelow.length; j++) {
    const line = linesBelow[j];
    const {first, last, point} = findPoint(line, sourcePoint, axis);

    if (!point || (first && last)) {
      continue;
    }
    if (owners) {
      owners.set(point, {line, index});
    }
    if (first) {
      // First point of a segment -> need to add another point before this,
      postponed.unshift(point);
    } else {
      points.push(point);
      if (!last) {
        // In the middle of a segment, no need to add more points.
        break;
      }
    }
  }
  points.push(...postponed);
}

/**
 * @param {LineElement} line
 * @param {PointElement} sourcePoint
 * @param {string} property
 * @returns {{point?: PointElement, first?: boolean, last?: boolean}}
 */
function findPoint(line, sourcePoint, property) {
  const interpolated = line.interpolate(sourcePoint, property);
  if (!interpolated) {
    return {};
  }
  // Use the first matching segment. At a shared vertex of a linear line,
  // the matching points agree within rounding error.
  const point = isArray(interpolated) ? interpolated[0] : interpolated;
  const pointValue = point[property];
  const segments = line.segments;
  const linePoints = line.points;
  let first = false;
  let last = false;
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    const firstValue = linePoints[segment.start][property];
    const lastValue = linePoints[segment.end][property];
    if (_isBetween(pointValue, firstValue, lastValue)) {
      first = pointValue === firstValue;
      last = pointValue === lastValue;
      break;
    }
  }
  return {first, last, point};
}
