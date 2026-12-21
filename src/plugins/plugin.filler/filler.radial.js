import {HALF_PI, TAU, _normalizeAngle} from '../../helpers/index.js';
import {
  bisect, coefficients, collectRuns, derivative, divideEdge, filterRuns,
  polynomial, readPath, roots, slicePath, tagEdge, trimEdge
} from './filler.path.js';

const EPSILON = 1e-8;

function last(edge) {
  return edge[edge.length - 1];
}

function multiply(a, b) {
  const result = Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      result[i + j] += a[i] * b[j];
    }
  }
  return result;
}

function combine(a, b, sign) {
  return a.map((term, i) => term + sign * b[i]);
}

function inLocalCoordinates(edge, center) {
  return {
    x: coefficients(edge.map((point) => point.x - center.x)),
    y: coefficients(edge.map((point) => point.y - center.y)),
  };
}

function project(x, y, dx, dy) {
  return x.map((term, i) => term * dx + y[i] * dy);
}

function atCenter(point, center) {
  return Math.hypot(point.x - center.x, point.y - center.y) < EPSILON;
}

function relativeAngle(angle, center, seam = 0) {
  angle = _normalizeAngle(angle - center.seam);
  return angle < EPSILON || angle > TAU - EPSILON ? seam : angle;
}

function angleOf(point, center, seam) {
  return relativeAngle(Math.atan2(point.y - center.y, point.x - center.x), center, seam);
}

function endpointAngle(edge, center, end, seam) {
  const points = end ? edge.slice().reverse() : edge;
  const point = points.find((candidate) => !atCenter(candidate, center));
  return point && angleOf(point, center, seam);
}

function angularEdges(edge, center) {
  const {x, y} = inLocalCoordinates(edge, center);
  const {sin, cos} = center;
  const across = project(x, y, -sin, cos);
  // A center crossing lies on the seam line. For a curve on that line,
  // only the along-seam projection can locate the crossing.
  const alongSeam = across.every((term) => Math.abs(term) < EPSILON);
  const seamCuts = roots(alongSeam ? project(x, y, cos, sin) : across);
  const turns = roots(combine(multiply(x, derivative(y)), multiply(y, derivative(x)), -1));
  return divideEdge(edge, turns.concat(seamCuts), (part, from, to) => {
    // Between cuts the curve stays on one side of the seam line.
    const seam = !alongSeam && polynomial((from + to) / 2, across) < 0 ? TAU : 0;
    const start = endpointAngle(part, center, false, seam);
    const end = endpointAngle(part, center, true, seam);
    return start === undefined || end === undefined ? null : tagEdge(part, 'angle', start, end);
  }).filter(Boolean);
}

function radialPoint(center, angle, radius) {
  return {
    x: center.x + Math.cos(angle + center.seam) * radius,
    y: center.y + Math.sin(angle + center.seam) * radius,
    angle,
  };
}

function arcEdge(center, start, end, radius) {
  const first = radialPoint(center, start, radius);
  const lastPointOnArc = radialPoint(center, end, radius);
  return radius ? [first, {x: center.x, y: center.y, radius, start: start + center.seam, end: end + center.seam}, lastPointOnArc]
    : [first, lastPointOnArc];
}

function centerJoin(center, start, end, append) {
  if (start > end + EPSILON) {
    append(arcEdge(center, start, TAU, 0));
    start = 0;
  }
  if (end > start + EPSILON) {
    append(arcEdge(center, start, end, 0));
  }
}

function radialRuns(line, segment, center) {
  const {runs, append: add, finish} = collectRuns('angle', EPSILON);
  const start = line.points[segment.start];
  const end = segment.loop ? start : line.points[segment.end];
  const initial = {...start, angle: relativeAngle(start.angle, center)};
  let previous = initial;
  const append = (edge) => {
    add(edge);
    previous = last(edge);
  };
  readPath(line, segment, finish, (curve) => {
    for (const edge of angularEdges(curve, center)) {
      const first = edge[0];
      if (atCenter(first, center) && atCenter(previous, center)) {
        centerJoin(center, previous.angle, first.angle, append);
      }
      append(edge);
    }
  });
  if (atCenter(end, center)) {
    if (previous === initial && segment.loop) {
      append(arcEdge(center, 0, TAU, 0));
    } else {
      centerJoin(center, previous.angle, relativeAngle(end.angle, center), append);
    }
  }
  finish();
  return runs;
}

function angularParameter(x, y, angle) {
  // A piece spans at most a half turn. The sign of the ray's cross
  // product therefore tells us which side of the requested angle it is on.
  const across = project(x, y, -Math.sin(angle), Math.cos(angle));
  return bisect(0, 1, (t) => polynomial(t, across) < 0);
}

function clipAngles(edge, center, start, end) {
  const first = edge[0].angle;
  const final = last(edge).angle;
  if (start <= first && end >= final) {
    return edge;
  }
  start = Math.max(start, first);
  end = Math.min(end, final);
  if (edge.length === 3) {
    return arcEdge(center, start, end, edge[1].radius);
  }
  if (edge.every((point) => atCenter(point, center))) {
    return arcEdge(center, start, end, 0);
  }
  const {x, y} = inLocalCoordinates(edge, center);
  const from = start === edge[0].angle ? 0 : angularParameter(x, y, start + center.seam);
  const to = end === last(edge).angle ? 1 : angularParameter(x, y, end + center.seam);
  return tagEdge(trimEdge(edge, from, to), 'angle', start, end);
}

function originCrossings(x, y, edge, center, zero, spokes) {
  if (!spokes) {
    const squared = combine(multiply(x, x), multiply(y, y), 1);
    squared[0] -= zero * zero;
    return roots(squared);
  }

  const step = TAU / spokes;
  const offset = zero * Math.cos(step / 2);
  const cuts = [];
  const first = Math.floor(edge[0].angle / step);
  const final = Math.min(Math.floor(last(edge).angle / step), spokes - 1);
  // A regular polygon's side in each angular sector is a straight line.
  for (let side = first; side <= final; side++) {
    const start = side * step;
    const end = start + step;
    const normal = center.seam + start + step / 2;
    const terms = project(x, y, Math.cos(normal), Math.sin(normal));
    terms[0] -= offset;
    for (const t of roots(terms)) {
      const polar = Math.atan2(polynomial(t, y), polynomial(t, x));
      const angle = relativeAngle(polar, center, side === spokes - 1 ? TAU : 0);
      if (angle >= start - EPSILON && angle <= end + EPSILON) {
        cuts.push(t);
      }
    }
  }
  return cuts;
}

function originDistance(x, y, center, zero, spokes) {
  const radius = Math.hypot(x, y);
  if (!spokes) {
    return radius - zero;
  }
  const step = TAU / spokes;
  const angle = relativeAngle(Math.atan2(y, x), center);
  return radius * Math.cos(angle % step - step / 2) - zero * Math.cos(step / 2);
}

function radialSide(path, center, zero, sign, spokes) {
  return filterRuns(path, 'angle', (edge) => {
    const {x, y} = inLocalCoordinates(edge, center);
    const cuts = originCrossings(x, y, edge, center, zero, spokes);
    return divideEdge(edge, cuts, (part, from, to) => {
      const t = (from + to) / 2;
      const distance = originDistance(polynomial(t, x), polynomial(t, y), center, zero, spokes);
      // A path on the zero boundary belongs to neither side.
      if (Math.abs(distance) <= EPSILON || Math.sign(distance) !== sign) {
        return null;
      }
      if (!from && to === 1) {
        return part;
      }
      const start = edge[0].angle;
      const end = last(edge).angle;
      const cutAngle = (point) => Math.max(start, Math.min(end, angleOf(point, center, start > Math.PI ? end : 0)));
      return tagEdge(part, 'angle', from ? cutAngle(part[0]) : start, to === 1 ? end : cutAngle(last(part)));
    });
  });
}

function polygonBaseline(center, count, radius) {
  const points = Array.from({length: count + 1}, (_, i) => radialPoint(center, i * TAU / count, radius));
  return points.slice(0, -1).map((point, i) => [point, points[i + 1]]);
}

export function radialGeometry(scale, area, base) {
  const seam = scale.getIndexAngle(0) - HALF_PI;
  const center = {x: scale.xCenter, y: scale.yCenter, seam, sin: Math.sin(seam), cos: Math.cos(seam)};
  const radius = scale.getDistanceFromCenterForValue(base);
  // The radial scale leaves hidden labels out of the angular spacing.
  const visibleSpokes = scale._pointLabels?.length ?? scale.getLabels().length;
  const spokes = scale.options.grid.circular ? 0 : (visibleSpokes || 1);
  const shape = radius && spokes ? polygonBaseline(center, spokes, radius) : null;
  const outside = Math.hypot(
    Math.max(Math.abs(area.left - center.x), Math.abs(area.right - center.x)),
    Math.max(Math.abs(area.top - center.y), Math.abs(area.bottom - center.y))
  );
  const slice = (path, start, end) => slicePath(path, 'angle', start, end, (edge, axis, a, b) => clipAngles(edge, center, a, b));
  return {
    axis: 'angle',
    runs: (line, segment) => radialRuns(line, segment, center),
    slice,
    baseline: (start, end) => (shape ? slice(shape, start, end) : [arcEdge(center, start, end, radius)]),
    side: (start, end, above) => [arcEdge(center, start, end, above ? outside : 0)],
    coordinate: (value) => scale.getDistanceFromCenterForValue(value),
    onSide: (run, zero, sign) => radialSide(run, center, zero, sign, zero > 0 && spokes > 2 ? spokes : 0),
  };
}
