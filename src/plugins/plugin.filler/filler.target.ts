import {isFinite, _isRadialScale} from '../../helpers/index.js';
import {_createBoundaryLine} from './filler.helper.js';
import {_getTargetPixel, _getTargetValue} from './filler.options.js';
import {_buildStackLine} from './filler.target.stack.js';
import {simpleArc} from './simpleArc.js';
import type Chart from '../../core/core.controller.js';
import type Scale from '../../core/core.scale.js';
import type LineElement from '../../elements/element.line.js';
import type PointElement from '../../elements/element.point.js';

export type {Chart, Scale, PointElement};

export function _getTarget(source) {
  const {chart, fill, line} = source;

  if (isFinite(fill)) {
    return getLineByIndex(chart, fill);
  }

  if (fill === 'stack') {
    const below = _isRadialScale(source.scale) ? getRadialLineBelow(source) : _buildStackLine(source);
    if (below) {
      return below;
    }
  }

  if (fill === 'shape') {
    return true;
  }

  const boundary = computeBoundary(source);

  if (boundary instanceof simpleArc) {
    return boundary;
  }

  return _createBoundaryLine(boundary, line);
}

function getLineByIndex(chart: Chart, index: number) {
  const meta = chart.getDatasetMeta(index);
  const visible = meta && chart.isDatasetVisible(index);
  return visible ? meta.dataset : null;
}

function getRadialLineBelow({chart, scale, index, line}): LineElement | null {
  const source = chart.getDatasetMeta(index);
  const {type, stack, _stacked} = source;
  const metas = scale.getMatchingVisibleMetas()
    .filter((meta) => meta.dataset && meta._stacked && meta.vScale === scale && (meta.stack || meta.type) === (stack || type));
  const below = _stacked ? metas.slice(0, metas.indexOf(source)).reverse() : [];

  if (!below.length) {
    return null;
  }

  const getEnd = (meta, i: number) => meta._parsed[i] ? meta.controller.applyStack(scale, meta._parsed[i], _stacked) : NaN;
  const ends = scale.getLabels().map((_label, i: number) => getEnd(source, i));
  const count = ends.length;
  const findEnd = (i: number, step: number) => {
    const next = ends.findIndex((_end, n: number) => isFinite(ends[(i + n * step) % count]));
    return ends[(i + next * step) % count];
  };
  const nearest = ends.map((_end, i: number) => {
    // In a gap that the line spans, the values on both sides count, so that the fill does not cross zero
    const sides = [findEnd(i, 1), findEnd(i, count - 1)];
    return below.find((meta) => {
      const start = getEnd(meta, i);
      return isFinite(start) && (_stacked === 'single' || sides.every((end) => start * end >= 0));
    });
  });
  const isDrawn = (i: number) => line.options.spanGaps || isFinite(ends[i]);

  if (!nearest.some((meta, i: number) => meta && isDrawn(i))) {
    return null;
  }

  const points = nearest.map((meta, i: number) => meta ? meta.data[i] : scale.getBasePosition(i));
  // The line itself can have curves
  const lineBelow = below.find(({data}) => points.every((point, i: number) => point === data[i] || !isDrawn(i)));

  return lineBelow ? lineBelow.dataset : _createBoundaryLine(points, line);
}

function computeBoundary(source) {
  const scale = source.scale || {};

  if (_isRadialScale(scale)) {
    return computeCircularBoundary(source);
  }
  return computeLinearBoundary(source);
}


function computeLinearBoundary(source) {
  const {scale = {}, fill} = source;
  const pixel = _getTargetPixel(fill, scale);

  if (isFinite(pixel)) {
    const horizontal = scale.isHorizontal();

    return {
      x: horizontal ? pixel : null,
      y: horizontal ? null : pixel
    };
  }

  return null;
}

function computeCircularBoundary(source) {
  const {scale, fill} = source;
  const options = scale.options;
  const length = scale.getLabels().length;
  const start = options.reverse ? scale.max : scale.min;
  const value = _getTargetValue(fill, scale, start);
  const target = [];

  if (options.grid.circular) {
    const center = scale.getPointPositionForValue(0, start);
    return new simpleArc({
      x: center.x,
      y: center.y,
      radius: scale.getDistanceFromCenterForValue(value)
    });
  }

  for (let i = 0; i < length; ++i) {
    target.push(scale.getPointPositionForValue(i, value));
  }
  return target;
}

