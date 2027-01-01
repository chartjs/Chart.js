import {_limitValue, _lookupByKey, isFinite, isNullOrUndef} from '../helpers/index.js';

function lttbDecimation(data, start, count, availableWidth, options) {
  /**
   * Implementation of the Largest Triangle Three Buckets algorithm.
   *
   * This implementation is based on the original implementation by Sveinn Steinarsson
   * in https://github.com/sveinn-steinarsson/flot-downsample/blob/master/jquery.flot.downsample.js
   *
   * The original implementation is MIT licensed.
   */
  // A fractional chart width still produces a whole number of samples.
  const samples = Math.ceil(options.samples || availableWidth);
  // There are less points than the threshold, returning the whole array
  if (samples >= count) {
    return data.slice(start, start + count);
  }

  const decimated = [];

  // Divide after multiplying so an integer boundary doesn't round down
  // to the previous point, e.g. 11 * (98 / 11) is just below 98.
  const bucketStart = index => start + 1 + Math.floor(index * (count - 2) / (samples - 2));
  let rangeOffs = bucketStart(0);
  let avgRangeStart = bucketStart(1);
  let sampledIndex = 0;
  const endIndex = start + count - 1;
  // A bucket without values shows a gap. A gap without such a bucket takes the place of a
  // selected point, when it is wider than two times the average distance between the samples.
  const maxGap = 2 * Math.abs(data[endIndex].x - data[start].x) / samples;
  let lastIndex = start;
  const isLostGap = (index, bucket) => lastIndex < index - 1
    && lastIndex >= bucketStart(bucket - 1)
    && isFinite(data[lastIndex].y)
    && Math.abs(data[index].x - data[lastIndex].x) > maxGap;
  // Puts a gap in the place of the last selected point, or of the one before it, when the last point
  // differs more from the values before and after the two. The points stay in the order of the data.
  const addGap = (gap, isGapBeforeLast, nextY) => {
    const before = decimated[sampledIndex - 3];
    const previous = decimated[sampledIndex - 2];
    const last = decimated[sampledIndex - 1];
    const keepsLast = before && isFinite(before.y) && isFinite(previous.y) && isFinite(last.y)
      && Math.min(Math.abs(last.y - before.y), Math.abs(last.y - nextY))
        > Math.max(Math.abs(previous.y - before.y), Math.abs(previous.y - nextY));

    if (!keepsLast) {
      decimated[sampledIndex - 1] = gap;
    } else if (isGapBeforeLast) {
      decimated[sampledIndex - 2] = gap;
    } else {
      decimated[sampledIndex - 2] = last;
      decimated[sampledIndex - 1] = gap;
    }
  };
  // Starting from offset
  let a = start;
  let maxAreaPoint, maxArea, area, nextA;

  decimated[sampledIndex++] = data[a];

  for (let i = 0; i < samples - 2; i++) {
    let avgX = 0;
    let avgY = 0;
    let avgCount = 0;
    let j;

    const avgRangeEnd = Math.min(bucketStart(i + 2), endIndex + 1);

    for (j = avgRangeStart; j < avgRangeEnd; j++) {
      const {x, y} = data[j];
      if (isFinite(y)) {
        avgX += x;
        avgY += y;
        avgCount++;
      }
    }

    if (avgCount > 0) {
      avgX /= avgCount;
      avgY /= avgCount;
    }

    const {x: pointAx, y: pointAy} = data[a];
    const hasPointA = isFinite(pointAy);

    // A point with an area of 0, as in a flat trace, is still picked, so this starts below 0.
    maxArea = area = -1;
    // A bucket without values keeps its first point, and `a` stays at the last value.
    maxAreaPoint = data[rangeOffs];
    nextA = a;
    let gapIndex = -1;

    for (j = rangeOffs; j < avgRangeStart; j++) {
      const {x, y} = data[j];
      if (!isFinite(y)) {
        continue;
      }
      if (isLostGap(j, i)) {
        gapIndex = j - 1;
      }
      lastIndex = j;

      if (hasPointA && avgCount > 0) {
        area = 0.5 * Math.abs(
          (pointAx - avgX) * (y - pointAy) -
          (pointAx - x) * (avgY - pointAy)
        );
      } else {
        area = Math.abs(y - (hasPointA ? pointAy : avgY));
      }

      if (area > maxArea) {
        maxArea = area;
        maxAreaPoint = data[j];
        nextA = j;
      }
    }

    // The last point is not in a bucket, so a gap before it belongs to the last bucket.
    if (i === samples - 3 && isFinite(data[endIndex].y) && isLostGap(endIndex, i + 1)) {
      gapIndex = endIndex - 1;
    }

    decimated[sampledIndex++] = maxAreaPoint;
    if (gapIndex >= 0) {
      addGap(data[gapIndex], gapIndex < Math.max(nextA, rangeOffs), avgCount > 0 ? avgY : undefined);
    }
    a = nextA;
    rangeOffs = avgRangeStart;
    avgRangeStart = avgRangeEnd;
  }

  // Include the last point
  decimated[sampledIndex++] = data[endIndex];

  return decimated;
}

/**
 * Adds the points of a min-max interval that follow its starting point.
 */
function addInterval(decimated, data, {startIndex, minIndex, maxIndex, lastIndex, avgX}) {
  if (!isNullOrUndef(minIndex) && !isNullOrUndef(maxIndex)) {
    // The interval is defined by 4 points: start, min, max, end.
    // The starting point is already considered at this point, so we need to determine which
    // of the other points to add. We need to sort these points to ensure the decimated data
    // is still sorted and then ensure there are no duplicates.
    const intermediateIndex1 = Math.min(minIndex, maxIndex);
    const intermediateIndex2 = Math.max(minIndex, maxIndex);

    if (intermediateIndex1 !== startIndex && intermediateIndex1 !== lastIndex) {
      decimated.push({
        ...data[intermediateIndex1],
        x: avgX,
      });
    }
    if (intermediateIndex2 !== intermediateIndex1 && intermediateIndex2 !== startIndex && intermediateIndex2 !== lastIndex) {
      decimated.push({
        ...data[intermediateIndex2],
        x: avgX
      });
    }
  }

  // lastIndex === startIndex will occur when a range has only 1 point which could
  // happen with very uneven data
  if (lastIndex !== startIndex) {
    decimated.push(data[lastIndex]);
  }
}

function minMaxDecimation(data, start, count, availableWidth) {
  let avgX = 0;
  let countX = 0;
  let i, point, x, y, prevX, minIndex, maxIndex, startIndex, minY, maxY;
  const decimated = [];
  const endIndex = start + count - 1;

  const xMin = data[start].x;
  const xMax = data[endIndex].x;
  const dx = xMax - xMin;

  for (i = start; i < start + count; ++i) {
    point = data[i];
    x = (point.x - xMin) / dx * availableWidth;
    y = point.y;
    const truncX = x | 0;

    if (truncX === prevX) {
      // Determine `minY` / `maxY` and `avgX` while we stay within same x-position
      if (isFinite(y)) {
        if (isNullOrUndef(minIndex)) {
          minY = maxY = y;
          minIndex = maxIndex = i;
        } else if (y < minY) {
          minY = y;
          minIndex = i;
        } else if (y > maxY) {
          maxY = y;
          maxIndex = i;
        }
      }
      // For first point in group, countX is `0`, so average will be `x` / 1.
      // Use point.x here because we're computing the average data `x` value
      avgX = (countX * avgX + point.x) / ++countX;
    } else {
      // Push up to 4 points, 3 for the last interval and the first point for this interval
      if (i > 0) {
        addInterval(decimated, data, {startIndex, minIndex, maxIndex, lastIndex: i - 1, avgX});
      }

      // Start of the new interval
      decimated.push(point);
      prevX = truncX;
      countX = 0;
      startIndex = i;
      if (isFinite(y)) {
        minY = maxY = y;
        minIndex = maxIndex = i;
      } else {
        minY = maxY = minIndex = maxIndex = undefined;
      }
    }
  }

  addInterval(decimated, data, {startIndex, minIndex, maxIndex, lastIndex: endIndex, avgX});

  return decimated;
}

function cleanDecimatedDataset(dataset) {
  if (dataset._decimated && !Object.isSealed(dataset)) {
    const data = dataset._data;
    delete dataset._decimated;
    delete dataset._data;
    Object.defineProperty(dataset, 'data', {
      configurable: true,
      enumerable: true,
      writable: true,
      value: data,
    });
  }
}

function cleanDecimatedData(chart) {
  chart.data.datasets.forEach((dataset) => {
    cleanDecimatedDataset(dataset);
  });
}

function getStartAndCountOfVisiblePointsSimplified(meta, points) {
  const pointCount = points.length;

  let start = 0;
  let count;

  const {iScale} = meta;
  const {min, max, minDefined, maxDefined} = iScale.getUserBounds();

  if (minDefined) {
    start = _limitValue(_lookupByKey(points, iScale.axis, min).lo, 0, pointCount - 1);
  }
  if (maxDefined) {
    count = _limitValue(_lookupByKey(points, iScale.axis, max, true).hi + 1, start, pointCount) - start;
  } else {
    count = pointCount - start;
  }

  return {start, count};
}

export default {
  id: 'decimation',

  defaults: {
    algorithm: 'min-max',
    enabled: false,
  },

  beforeElementsUpdate: (chart, args, options) => {
    if (!options.enabled) {
      // The decimation plugin may have been previously enabled. Need to remove old `dataset._data` handlers
      cleanDecimatedData(chart);
      return;
    }

    // Assume the entire chart is available to show a few more points than needed
    const availableWidth = chart.width;

    chart.data.datasets.forEach((dataset, datasetIndex) => {
      const {_data} = dataset;
      const meta = chart.getDatasetMeta(datasetIndex);
      const data = _data || dataset.data;

      if (!Object.isExtensible(dataset)) {
        return;
      }

      if (meta.indexAxis !== 'x') {
        // Decimation is only supported for lines that have an X indexAxis
        return;
      }

      if (!meta.controller.supportsDecimation) {
        // Only line datasets are supported
        return;
      }

      const xAxis = chart.scales[meta.xAxisID];
      if (xAxis.type !== 'linear' && xAxis.type !== 'time') {
        // Only linear interpolation is supported
        return;
      }

      const threshold = options.threshold || 4 * availableWidth;
      if (!dataset._decimated && data && data.length <= threshold) {
        // Too few points to decimate and nothing to clean up
        return;
      }

      const {config} = chart;
      const scopes = config.getOptionScopes(dataset, config.datasetScopeKeys(meta.type));
      const {parsing} = config.createResolver(scopes, meta.controller.getContext());
      if (parsing || !Array.isArray(data)) {
        // Plugin only supports an array of data that does not need parsing
        if (dataset.data === dataset._decimated) {
          cleanDecimatedDataset(dataset);
        }
        return;
      }

      let {start, count} = getStartAndCountOfVisiblePointsSimplified(meta, data);
      if (count <= threshold) {
        // No decimation is required until we are above this threshold
        cleanDecimatedDataset(dataset);
        return;
      }

      if (isNullOrUndef(_data)) {
        // First time we are seeing this dataset
        // We override the 'data' property with a setter that stores the
        // raw data in _data, but reads the decimated data from _decimated
        dataset._data = data;
        delete dataset.data;
        Object.defineProperty(dataset, 'data', {
          configurable: true,
          enumerable: true,
          get: function() {
            return this._decimated;
          },
          set: function(d) {
            this._data = d;
          }
        });
      }

      // Point the chart to the decimated data
      let decimated;
      switch (options.algorithm) {
      case 'lttb':
        decimated = lttbDecimation(data, start, count, availableWidth, options);
        break;
      case 'min-max':
        decimated = minMaxDecimation(data, start, count, availableWidth);
        break;
      default:
        throw new Error(`Unsupported decimation algorithm '${options.algorithm}'`);
      }

      dataset._decimated = decimated;
    });
  },

  stop(chart) {
    cleanDecimatedData(chart);
  }
};
