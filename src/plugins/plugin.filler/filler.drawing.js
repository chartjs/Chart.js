import {clipArea, unclipArea, getDatasetClipArea, _isRadialScale, TAU} from '../../helpers/index.js';
import {drawPath, firstPoint, indexFillRuns, lastPoint, pathRuns, reversedRuns, runsOnSide, slicePath, visitSegmentRuns} from './filler.path.js';
import {radialGeometry} from './filler.radial.js';
import {stackTargets} from './filler.stack.js';
import {_getTargetPixel, _getTargetValue} from './filler.options.js';

export function _drawfill(ctx, source, area) {
  const {chart, fill, index, line} = source;
  const meta = chart.getDatasetMeta(index);
  const {iScale, vScale} = meta;
  if (fill === false || !line.points.length || !iScale || !vScale) {
    return;
  }
  const {backgroundColor, fill: fillOption} = line.options;
  const {above = backgroundColor, below = backgroundColor} = fillOption || {};
  clipArea(ctx, clipToIndexBounds(area, iScale));
  if (fill === 'shape') {
    drawShapes(ctx, line, below);
  } else {
    drawFills(ctx, source, area, meta, above, below);
  }
  unclipArea(ctx);
}

function drawShapes(ctx, line, color) {
  for (const segment of line.segments) {
    const {style: {backgroundColor = color} = {}} = segment;
    ctx.fillStyle = backgroundColor;
    ctx.beginPath();
    line.pathSegment(ctx, segment);
    ctx.closePath();
    ctx.fill();
  }
}

function fillGeometry(source, {iScale, vScale, _stacked}, area, radial) {
  const {fill} = source;
  if (radial) {
    const start = vScale.options.reverse ? vScale.max : vScale.min;
    const value = fill === 'stack' ? (_stacked ? vScale.getBaseValue() : vScale.min)
      : _getTargetValue(fill, vScale, start);
    return radialGeometry(vScale, area, value);
  }
  const pixel = fill === 'stack' ? vScale.getPixelForValue(_stacked ? vScale.getBaseValue() : vScale.min)
    : _getTargetPixel(fill, vScale);
  if (typeof fill === 'number' || Number.isFinite(pixel)) {
    return cartesianGeometry(vScale, iScale.axis, area, pixel);
  }
}

function closedLoop(line) {
  const [segment] = line.segments;
  return line.segments.length === 1 && segment.loop && {line, segment};
}

function targetPaths(line, geometry) {
  const paths = [];
  visitSegmentRuns(line, geometry.runs, (runs) => {
    for (const path of runs) {
      paths.push(path);
    }
  });
  return paths;
}

function fillTargets({chart, fill}, meta, geometry, area) {
  if (fill === 'stack') {
    return stackTargets(chart, meta, geometry, area);
  }
  const {runs} = geometry;
  const radial = geometry.axis === 'angle';
  if (typeof fill === 'number') {
    const {dataset, $filler} = chart.getDatasetMeta(fill);
    if (!$filler || !chart.isDatasetVisible(fill)) {
      return [];
    }
    dataset.updateControlPoints(area, $filler.axis);
    return [{
      runs,
      boundaries: () => targetPaths(dataset, geometry),
      loop: radial && (() => closedLoop(dataset)),
    }];
  }
  return [{
    runs,
    boundaries: (start, end) => [geometry.baseline(start, end)],
    loop: radial && (() => geometry.baseline(0, TAU)),
  }];
}

function drawClosedTarget(ctx, line, loop, color) {
  const upper = loop && closedLoop(line);
  const lower = upper && loop();
  if (!lower) {
    return false;
  }
  const {style: {backgroundColor = color} = {}} = upper.segment;
  ctx.fillStyle = backgroundColor;
  ctx.beginPath();
  drawBand(ctx, upper, lower);
  ctx.fill('evenodd');
  return true;
}

function renderTargets(ctx, line, geometry, targets, above, below, styledArea) {
  for (const {runs, boundaries, loop} of targets) {
    if (drawClosedTarget(ctx, line, loop, below)) {
      continue;
    }

    const {groups, start, end} = sourceRuns(line, geometry.axis, runs);
    if (!groups.length) {
      continue;
    }
    const paths = boundaries(start, end);
    if (!paths.length) {
      continue;
    }
    const [first] = paths;
    const axis = geometry.axis;
    const coversSource = paths.length === 1 && firstPoint(first)[axis] <= start && lastPoint(first)[axis] >= end;
    if (coversSource) {
      for (const {color, runs: groupRuns} of groups) {
        drawColor(ctx, groupRuns, first, geometry, color, above, below, styledArea);
      }
    } else {
      const overlaps = indexFillRuns(groups, axis);
      const pairs = new Map();
      for (const boundary of paths) {
        for (const {group, runs: groupRuns} of overlaps(boundary)) {
          const pair = {runs: groupRuns, boundary};
          if (pairs.has(group)) {
            pairs.get(group).push(pair);
          } else {
            pairs.set(group, [pair]);
          }
        }
      }
      // Paint in source stroke order across targets that cover the same span.
      for (const group of groups) {
        for (const {runs: groupRuns, boundary} of pairs.get(group) || []) {
          drawColor(ctx, groupRuns, boundary, geometry, group.color, above, below, styledArea);
        }
      }
    }
  }
}

function drawFills(ctx, source, area, meta, above, below) {
  const radial = _isRadialScale(meta.iScale);
  const stack = source.fill === 'stack';
  const geometry = fillGeometry(source, meta, area, radial);
  if (!geometry) {
    return;
  }
  const clip = (!radial || stack) && getDatasetClipArea(source.chart, meta);
  if (clip) {
    clipArea(ctx, clip);
  }

  const styledArea = !radial && !stack && source.line.options.segment && area;
  const targets = fillTargets(source, meta, geometry, area);
  renderTargets(ctx, source.line, geometry, targets, radial && !stack ? below : above, below, styledArea);
  if (clip) {
    unclipArea(ctx);
  }
}

// The line's stroke is limited to the index scale's min/max pixel bounds
// (see LineController#update -> _getStartAndCountOfVisiblePoints). Clip the
// fill to the same bounds so it doesn't extend past the stroke when
// `offset: true` insets tick pixels from the chart area edges.
function clipToIndexBounds(area, iScale) {
  // Radial scales (e.g. radar charts) aren't cartesian: min/max pixels
  // don't correspond to a left/right or top/bottom bound.
  if (!iScale || _isRadialScale(iScale)) {
    return area;
  }
  const p1 = iScale.getPixelForValue(iScale.min);
  const p2 = iScale.getPixelForValue(iScale.max);
  const lo = Math.min(p1, p2);
  const hi = Math.max(p1, p2);
  return iScale.isHorizontal()
    ? {...area, left: Math.max(area.left, lo), right: Math.min(area.right, hi)}
    : {...area, top: Math.max(area.top, lo), bottom: Math.min(area.bottom, hi)};
}

function flatEdge(axis, start, end, value) {
  return axis === 'x'
    ? [{x: start, y: value}, {x: end, y: value}]
    : [{x: value, y: start}, {x: value, y: end}];
}

function sourceRuns(line, axis, selectRuns) {
  const groups = [];
  let start = Infinity;
  let end = -Infinity;
  visitSegmentRuns(line, selectRuns, (runs, segment) => {
    const {style: {backgroundColor = undefined} = {}} = segment;
    // Each stroke segment contributes its own winding and opacity.
    groups.push({color: backgroundColor, runs});
    for (const run of runs) {
      start = Math.min(start, firstPoint(run)[axis]);
      end = Math.max(end, lastPoint(run)[axis]);
    }
  });
  return {groups, start, end};
}

function tracePath(ctx, path, reverse, move) {
  if (path.line) {
    path.line.pathSegment(ctx, path.segment, {reverse, move});
    return;
  }
  const point = reverse ? lastPoint(path) : firstPoint(path);
  if (move) {
    ctx.moveTo(point.x, point.y);
  } else {
    ctx.lineTo(point.x, point.y);
  }
  drawPath(ctx, path, reverse);
}

function drawBand(ctx, upper, lower) {
  tracePath(ctx, upper, false, true);
  const closed = !!upper.line;
  if (closed) {
    ctx.closePath();
  }
  tracePath(ctx, lower, true, closed);
  ctx.closePath();
}

function drawBands(ctx, runs, boundary, {axis, slice}, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const targetStart = firstPoint(boundary)[axis];
  const targetEnd = lastPoint(boundary)[axis];
  for (const run of runs) {
    const sourceStart = firstPoint(run)[axis];
    const sourceEnd = lastPoint(run)[axis];
    const start = Math.max(sourceStart, targetStart);
    const end = Math.min(sourceEnd, targetEnd);
    if (start < end) {
      const upper = start === sourceStart && end === sourceEnd ? run : slice(run, start, end);
      const lower = slice(boundary, start, end);
      if (reversedRuns.has(run)) {
        drawBand(ctx, lower, upper);
      } else {
        drawBand(ctx, upper, lower);
      }
    }
  }
  ctx.fill();
}

function clipStyledBands(ctx, runs, axis, area) {
  ctx.beginPath();
  for (const run of runs) {
    const start = firstPoint(run)[axis];
    const end = lastPoint(run)[axis];
    if (axis === 'x') {
      ctx.rect(start, area.top, end - start, area.bottom - area.top);
    } else {
      ctx.rect(area.left, start, area.right - area.left, end - start);
    }
  }
  ctx.clip();
}

function drawColor(ctx, runs, boundary, geometry, color, above, below, styledArea) {
  ctx.save();
  if (styledArea) {
    clipStyledBands(ctx, runs, geometry.axis, styledArea);
  }
  if (color !== undefined || above === below) {
    drawBands(ctx, runs, boundary, geometry, color === undefined ? above : color);
  } else {
    const start = firstPoint(boundary)[geometry.axis];
    const end = lastPoint(boundary)[geometry.axis];
    for (const side of [true, false]) {
      ctx.save();
      ctx.beginPath();
      drawBand(ctx, boundary, geometry.side(start, end, side));
      ctx.clip();
      drawBands(ctx, runs, boundary, geometry, side ? above : below);
      ctx.restore();
    }
  }
  ctx.restore();
}

function cartesianGeometry(scale, axis, area, base) {
  const clipEdges = axis === 'x' ? [area.top, area.bottom] : [area.right, area.left];
  return {
    axis,
    runs: (line, segment) => pathRuns(line, segment, axis),
    slice: (path, start, end) => slicePath(path, axis, start, end),
    baseline: (start, end) => [flatEdge(axis, start, end, base)],
    side: (start, end, above) => [flatEdge(axis, start, end, clipEdges[above ? 0 : 1])],
    coordinate: (value) => scale.getPixelForValue(value),
    onSide: (run, zero, sign) => runsOnSide(run, axis, scale.axis, zero, sign),
  };
}

