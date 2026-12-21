import {_pointInLine} from '../../helpers/helpers.interpolation.js';

/** @typedef {{x: number, y: number, angle?: number}} FillPoint */

export const reversedRuns = new WeakSet();

export function firstPoint(path) {
  return path[0][0];
}

export function lastPoint(path) {
  const edge = path[path.length - 1];
  return edge[edge.length - 1];
}

function splitCurve([p0, p1, p2, p3], t) {
  const a = _pointInLine(p0, p1, t);
  const b = _pointInLine(p1, p2, t);
  const c = _pointInLine(p2, p3, t);
  const d = _pointInLine(a, b, t);
  const e = _pointInLine(b, c, t);
  const point = _pointInLine(d, e, t);
  return [[p0, a, d, point], [point, e, c, p3]];
}

export function coefficients([a, b, c, d]) {
  return c === undefined ? [a, b - a] : [a, 3 * (b - a), 3 * (a - 2 * b + c), d - a + 3 * (b - c)];
}

export function polynomial(t, terms) {
  return terms.reduceRight((value, term) => value * t + term, 0);
}

export function derivative(terms) {
  return terms.slice(1).map((term, i) => term * (i + 1));
}

export function bisect(start, end, before) {
  for (let i = 0; i < 38; i++) {
    const t = (start + end) / 2;
    if (before(t)) {
      start = t;
    } else {
      end = t;
    }
  }
  return (start + end) / 2;
}

function quadraticRoots(c, b, a) {
  const discriminant = b * b - 4 * a * c;
  if (discriminant <= 0) {
    return discriminant === 0 ? [-b / (2 * a)] : [];
  }
  const q = -(b + (b < 0 ? -1 : 1) * Math.sqrt(discriminant)) / 2;
  return [q / a, c / q];
}

function trimPolynomial(terms, tolerance) {
  while (terms.length > 1 && Math.abs(terms[terms.length - 1]) <= tolerance) {
    terms.pop();
  }
}

// Derivative roots divide the polynomial into monotone intervals, including tangencies.
export function roots(terms) {
  const tolerance = 1e-12 * Math.max(...terms.map(Math.abs));
  trimPolynomial(terms, tolerance);
  if (terms.length < 4) {
    const solutions = terms.length === 3 ? quadraticRoots(...terms) : [-terms[0] / terms[1]];
    return solutions.filter((t) => t > 1e-8 && t < 1 - 1e-8).sort((a, b) => a - b);
  }

  const result = [];
  let start = 0;
  let previous = terms[0];
  for (const end of [...roots(derivative(terms)), 1]) {
    const current = polynomial(end, terms);
    if (Math.abs(current) <= tolerance) {
      if (end < 1) {
        result.push(end);
      }
    } else if (previous * current < 0 && Math.abs(previous) > tolerance) {
      const rising = previous < current;
      result.push(bisect(start, end, (t) => (polynomial(t, terms) < 0) === rising));
    }
    start = end;
    previous = current;
  }
  return result;
}

/** @param {(part: FillPoint[], from: number, to: number) => FillPoint[]} [mapPart] */
export function divideEdge(edge, cuts, mapPart = (part) => part) {
  const parts = [];
  let previous = 0;
  for (const t of cuts.sort((a, b) => a - b)) {
    if (t - previous > 1e-8) {
      const [left, right] = splitEdge(edge, (t - previous) / (1 - previous));
      parts.push(mapPart(left, previous, t));
      edge = right;
      previous = t;
    }
  }
  parts.push(mapPart(edge, previous, 1));
  return parts;
}

function splitAtTurns(curve, axis) {
  const a = curve[1][axis] - curve[0][axis];
  const b = curve[2][axis] - curve[1][axis];
  const c = curve[3][axis] - curve[2][axis];
  // The derivatives of a Bézier stay within the bounds of their control values.
  if (Math.min(a, b, c) >= 0 || Math.max(a, b, c) <= 0) {
    return [curve];
  }
  return divideEdge(curve, roots([a, 2 * (b - a), a - 2 * b + c]));
}

// A visitor can stop once it has enough coverage without tracing any remaining segments.
export function visitSegmentRuns(line, selectRuns, visit) {
  for (const segment of line.segments) {
    const runs = selectRuns(line, segment);
    if (runs.length && visit(runs, segment) === false) {
      return;
    }
  }
}

// Use exactly the move, line, and curve commands emitted by the line renderer.
export function readPath(line, segment, move, append) {
  let previous;
  line.pathSegment({
    moveTo(x, y) {
      if (Number.isFinite(x) && Number.isFinite(y)) {
        previous = {x, y};
        move();
      }
    },
    lineTo(x, y) {
      if (Number.isFinite(x) && Number.isFinite(y)) {
        const point = {x, y};
        if (previous) {
          append([previous, point]);
        }
        previous = point;
      }
    },
    bezierCurveTo(x1, y1, x2, y2, x, y) {
      if ([x1, y1, x2, y2, x, y].every(Number.isFinite)) {
        const firstControl = {x: x1, y: y1};
        const point = {x, y};
        append([previous || firstControl, firstControl, {x: x2, y: y2}, point]);
        previous = point;
      }
    },
  }, segment);
}

export function collectRuns(axis, tolerance = 0) {
  const runs = [];
  let path = [];
  let direction = 0;
  const finish = () => {
    if (direction > 0) {
      runs.push(path);
    } else if (direction < 0) {
      const reversed = path.reverse().map((edge) => edge.slice().reverse());
      reversedRuns.add(reversed);
      runs.push(reversed);
    }
    path = [];
    direction = 0;
  };
  const append = (edge) => {
    const start = edge[0][axis];
    const distance = edge[edge.length - 1][axis] - start;
    const next = Math.abs(distance) > tolerance ? Math.sign(distance) : 0;
    const jump = tolerance && path.length && Math.abs(lastPoint(path)[axis] - start) > tolerance;
    if (jump || (next && direction && next !== direction)) {
      finish();
    }
    path.push(edge);
    direction = next || direction;
  };
  return {runs, append, finish};
}

export function pathRuns(line, segment, axis) {
  const {runs, append, finish} = collectRuns(axis);
  readPath(line, segment, finish, (curve) => {
    for (const edge of curve.length === 2 ? [curve] : splitAtTurns(curve, axis)) {
      append(edge);
    }
  });
  finish();
  return runs;
}

export function splitEdge(edge, t) {
  if (edge.length === 2) {
    const point = _pointInLine(edge[0], edge[1], t);
    return [[edge[0], point], [point, edge[1]]];
  }
  return splitCurve(edge, t);
}

function curveParameter(edge, axis, value) {
  const terms = coefficients(edge.map((point) => point[axis]));
  return bisect(0, 1, (t) => polynomial(t, terms) < value);
}

export function tagEdge(edge, axis, start, end) {
  return [
    {...edge[0], [axis]: start},
    ...edge.slice(1, -1),
    {...edge[edge.length - 1], [axis]: end},
  ];
}

export function trimEdge(edge, from, to) {
  const clipped = to === 1 ? edge : splitEdge(edge, to)[0];
  return from === 0 ? clipped : splitEdge(clipped, from / to)[1];
}

function clipEdge(edge, axis, start, end) {
  const a = edge[0][axis];
  const b = edge[edge.length - 1][axis];
  if (start <= a && end >= b) {
    return edge;
  }
  if (edge.length === 2) {
    return [
      start <= a ? edge[0] : {..._pointInLine(edge[0], edge[1], (start - a) / (b - a)), [axis]: start},
      end >= b ? edge[1] : {..._pointInLine(edge[0], edge[1], (end - a) / (b - a)), [axis]: end},
    ];
  }
  const from = start <= a ? 0 : curveParameter(edge, axis, start);
  const to = end >= b ? 1 : curveParameter(edge, axis, end);
  return tagEdge(trimEdge(edge, from, to), axis, Math.max(start, a), Math.min(end, b));
}

function firstEdgeAfter(path, axis, value) {
  let low = 0;
  let high = path.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    const edge = path[middle];
    if (edge[edge.length - 1][axis] <= value) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
}

// At a discontinuity on the clip edge, keep the geometry on the inside of the span.
export function slicePath(path, axis, start, end, clip = clipEdge) {
  const result = [];
  for (let i = firstEdgeAfter(path, axis, start); i < path.length; i++) {
    const edge = path[i];
    if (edge[0][axis] >= end) {
      break;
    }
    result.push(clip(edge, axis, start, end));
  }
  return result;
}

// Store each subtree's farthest end so a query can skip disjoint runs in either direction.
function indexRunEnds(runs, left, right) {
  if (left === right) {
    return -Infinity;
  }
  const middle = (left + right) >>> 1;
  const entry = runs[middle];
  entry.maxEnd = Math.max(entry.end,
    indexRunEnds(runs, left, middle), indexRunEnds(runs, middle + 1, right));
  return entry.maxEnd;
}

function findOverlaps(runs, left, right, start, end, matches) {
  if (left === right || runs[left].start >= end) {
    return;
  }
  const middle = (left + right) >>> 1;
  const entry = runs[middle];
  if (entry.maxEnd <= start) {
    return;
  }
  findOverlaps(runs, left, middle, start, end, matches);
  if (entry.start < end && entry.end > start) {
    matches.push(entry);
  }
  findOverlaps(runs, middle + 1, right, start, end, matches);
}

export function indexFillRuns(groups, axis) {
  const entries = [];
  for (const group of groups) {
    for (const run of group.runs) {
      const start = firstPoint(run)[axis];
      const end = lastPoint(run)[axis];
      if (start < end) {
        entries.push({start, end, order: entries.length, group, run});
      }
    }
  }
  entries.sort((a, b) => a.start - b.start);
  indexRunEnds(entries, 0, entries.length);

  return (boundary) => {
    const start = firstPoint(boundary)[axis];
    const end = lastPoint(boundary)[axis];
    const matches = [];
    if (start < end) {
      findOverlaps(entries, 0, entries.length, start, end, matches);
    }
    // Geometry is indexed by position. Fill colors and overlaps retain their draw order.
    matches.sort((a, b) => a.order - b.order);
    const result = [];
    let previous;
    for (const {group, run} of matches) {
      if (group !== previous) {
        result.push({color: group.color, runs: []});
        previous = group;
      }
      result[result.length - 1].runs.push(run);
    }
    return result;
  };
}

function splitAtValue(edge, axis, value) {
  const first = edge[0][axis];
  const last = edge[edge.length - 1][axis];
  if (value <= Math.min(first, last) || value >= Math.max(first, last)) {
    return [edge];
  }
  if (edge.length === 2) {
    const point = {..._pointInLine(edge[0], edge[1], (value - first) / (last - first)), [axis]: value};
    return [[edge[0], point], [point, edge[1]]];
  }
  const t = first < last
    ? curveParameter(edge, axis, value)
    : 1 - curveParameter(edge.slice().reverse(), axis, value);
  const parts = splitCurve(edge, t);
  parts[1][0][axis] = value;
  return parts;
}

function edgesAtValue(edge, axis, value) {
  const result = [];
  const parts = edge.length === 2 ? [edge] : splitAtTurns(edge, axis);
  for (const part of parts) {
    result.push(...splitAtValue(part, axis, value));
  }
  return result;
}

/**
 * A side of the stack can be interrupted when a path crosses the value origin.
 * @param {(part: FillPoint[]) => boolean} [keep]
 */
export function filterRuns(path, axis, split, keep = Boolean) {
  const result = [];
  let run = [];
  for (const edge of path) {
    for (const part of split(edge)) {
      if (keep(part)) {
        run.push(part);
      } else if (run.length) {
        result.push(run);
        run = [];
      }
    }
  }
  if (run.length) {
    result.push(run);
  }
  if (reversedRuns.has(path)) {
    for (const part of result) {
      reversedRuns.add(part);
    }
  }
  return result.filter((part) => firstPoint(part)[axis] < lastPoint(part)[axis]);
}

export function runsOnSide(path, axis, valueAxis, zero, sign) {
  return filterRuns(path, axis, (edge) => edgesAtValue(edge, valueAxis, zero), (part) => {
    const first = part[0][valueAxis];
    const last = part[part.length - 1][valueAxis];
    return (Math.sign(first - zero) || Math.sign(last - zero)) === sign;
  });
}

export function drawPath(ctx, path, reverse = false) {
  for (let i = 0; i < path.length; i++) {
    const edge = path[reverse ? path.length - 1 - i : i];
    const point = edge[reverse ? 0 : edge.length - 1];
    if (edge.length === 2) {
      ctx.lineTo(point.x, point.y);
    } else if (edge.length === 3) {
      const {x, y, radius, start, end} = edge[1];
      ctx.arc(x, y, radius, reverse ? end : start, reverse ? start : end, reverse);
    } else {
      const a = edge[reverse ? 2 : 1];
      const b = edge[reverse ? 1 : 2];
      ctx.bezierCurveTo(a.x, a.y, b.x, b.y, point.x, point.y);
    }
  }
}
