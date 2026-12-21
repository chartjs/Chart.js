import {LineElement} from '../../elements/index.js';
import {firstPoint, lastPoint, visitSegmentRuns} from './filler.path.js';

function stackName(meta) {
  return meta.stack || meta.type;
}

function lowerLines(chart, source) {
  const below = [];
  const {iScale, vScale, _stacked} = source;
  const stack = stackName(source);
  for (const meta of chart.getSortedVisibleDatasetMetas()) {
    if (meta === source) {
      break;
    }
    const sameStack = meta._stacked && stackName(meta) === stack;
    if (meta.dataset instanceof LineElement && meta.iScale === iScale && meta.vScale === vScale
      && (!_stacked || sameStack)) {
      below.unshift(meta.dataset);
    }
  }
  return below;
}

function claimPath(path, {axis, slice}, uncovered, pieces) {
  const first = firstPoint(path)[axis];
  const last = lastPoint(path)[axis];
  const remaining = [];
  for (const {start, end} of uncovered) {
    const left = Math.max(start, first);
    const right = Math.min(end, last);
    if (left >= right) {
      remaining.push({start, end});
      continue;
    }
    pieces.push({start: left, path: slice(path, left, right)});
    if (left > start) {
      remaining.push({start, end: left});
    }
    if (right < end) {
      remaining.push({start: right, end});
    }
  }
  return remaining;
}

function joinBoundary(pieces) {
  const result = [];
  for (const {path} of pieces.sort((a, b) => a.start - b.start)) {
    if (result.length) {
      result.push([lastPoint(result), firstPoint(path)]);
    }
    for (const edge of path) {
      result.push(edge);
    }
  }
  return result;
}

function stackBoundary(lines, geometry, start, end, area, selectRuns) {
  const pieces = [];
  let uncovered = [{start, end}];
  const claimRuns = (runs) => {
    // A turning line can cover a span twice. The first run in stroke order claims it.
    for (const run of runs) {
      uncovered = claimPath(run, geometry, uncovered, pieces);
      if (!uncovered.length) {
        return false;
      }
    }
  };
  for (const line of lines) {
    // At beforeDraw the lower dataset might not have prepared its control points yet.
    line.updateControlPoints(area, geometry.axis === 'angle' ? 'r' : geometry.axis);
    visitSegmentRuns(line, selectRuns, claimRuns);
    if (!uncovered.length) {
      break;
    }
  }
  for (const range of uncovered) {
    pieces.push({start: range.start, path: geometry.baseline(range.start, range.end)});
  }
  return joinBoundary(pieces);
}

function visibleSides(scale, stacked, zero, coordinate) {
  if (!stacked || scale.options.stacked === 'single' || !Number.isFinite(zero)) {
    return [0];
  }
  return [...new Set([scale.min, scale.max].map((value) => Math.sign(coordinate(value) - zero)))]
    .filter((sign) => sign);
}

function selectSide(geometry, zero, sign) {
  return (line, segment) => {
    const runs = geometry.runs(line, segment);
    if (!sign) {
      return runs;
    }
    const result = [];
    for (const run of runs) {
      for (const part of geometry.onSide(run, zero, sign)) {
        result.push(part);
      }
    }
    return result;
  };
}

export function stackTargets(chart, meta, geometry, area) {
  const lines = lowerLines(chart, meta);
  const zero = geometry.coordinate(0);
  return visibleSides(meta.vScale, meta._stacked, zero, geometry.coordinate).map((sign) => {
    const runs = selectSide(geometry, zero, sign);
    return {
      runs,
      boundaries: (start, end) => [stackBoundary(lines, geometry, start, end, area, runs)],
    };
  });
}
