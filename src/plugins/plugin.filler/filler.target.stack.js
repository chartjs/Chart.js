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
  const steppedLines = linesBelow.filter((below) => below.options.stepped);
  const aligned = steppedLines.length && steppedLines.every((below) =>
    below.points.length === sourcePoints.length &&
    below.points.every((point, i) => point[axis] === sourcePoints[i][axis] &&
      !(below.options.spanGaps && point.skip))
  );
  const owners = aligned ? new Map() : null;
  const boundary = axis === 'y' ? {x: scale.getPixelForDecimal(0), y: null} : {x: null, y: scale.bottom};
  linesBelow.push(_createBoundaryLine(boundary, line));

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    for (let j = segment.start; j <= segment.end; j++) {
      addPointsBelow(points, sourcePoints[j], linesBelow, owners, axis);
    }
  }
  return new LineElement({points: owners ? addSteps(points, owners, axis) : points, options: {}});
}

function addSteps(points, owners, axis) {
  const result = [];
  let previous;
  for (const point of points) {
    const line = previous && owners.get(point);
    const stepped = line && line === owners.get(previous) && line.options.stepped;
    if (stepped === 'middle' && axis === 'y') {
      const y = (previous.y + point.y) / 2;
      result.push({x: previous.x, y}, {x: point.x, y});
    } else if (stepped === 'middle') {
      const x = (previous.x + point.x) / 2;
      result.push({x, y: previous.y}, {x, y: point.y});
    } else if (stepped && (stepped === 'after') === (axis === 'x')) {
      // 'after' moves along the value axis first, 'before' along the index axis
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
function addPointsBelow(points, sourcePoint, linesBelow, owners, axis) {
  const postponed = [];
  for (let j = 0; j < linesBelow.length; j++) {
    const line = linesBelow[j];
    const {first, last, point} = findPoint(line, sourcePoint, axis);

    if (!point || (first && last)) {
      continue;
    }
    if (owners) {
      owners.set(point, line);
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
