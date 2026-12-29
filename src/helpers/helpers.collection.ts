import {_capitalize} from './helpers.core.js';

/**
 * Binary search
 * @param table - the table search. must be sorted!
 * @param value - value to find
 * @param cmp
 * @private
 */
export function _lookup(
  table: number[],
  value: number,
  cmp?: (value: number) => boolean
): {lo: number, hi: number};
export function _lookup<T>(
  table: T[],
  value: number,
  cmp: (value: number) => boolean
): {lo: number, hi: number};
export function _lookup(
  table: unknown[],
  value: number,
  cmp?: (value: number) => boolean
) {
  let hi = table.length - 1;
  let lo = 0;

  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    const below = cmp ? cmp(mid) : (table[mid] as number) < value;
    if (below) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return {lo, hi};
}

/**
 * Binary search
 * @param table - the table search. must be sorted!
 * @param key - property name for the value in each entry
 * @param value - value to find
 * @param last - lookup last index
 * @private
 */
export function _lookupByKey(
  table: Record<string, number>[],
  key: string,
  value: number,
  last?: boolean
) {
  let hi = table.length - 1;
  let lo = 0;

  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    const v = table[mid][key];
    if (v < value || last && v === value && table[mid + 1][key] === value) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return {lo, hi};
}

/**
 * Reverse binary search
 * @param table - the table search. must be sorted!
 * @param key - property name for the value in each entry
 * @param value - value to find
 * @private
 */
export function _rlookupByKey(
  table: Record<string, number>[],
  key: string,
  value: number
) {
  let hi = table.length - 1;
  let lo = 0;

  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (table[mid][key] >= value) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return {lo, hi};
}

/**
 * Return subset of `values` between `min` and `max` inclusive.
 * Values are assumed to be in sorted order.
 * @param values - sorted array of values
 * @param min - min value
 * @param max - max value
 */
export function _filterBetween(values: number[], min: number, max: number) {
  let start = 0;
  let end = values.length;

  while (start < end && values[start] < min) {
    start++;
  }
  while (end > start && values[end - 1] > max) {
    end--;
  }

  return start > 0 || end < values.length
    ? values.slice(start, end)
    : values;
}

const arrayEvents = ['push', 'pop', 'shift', 'splice', 'unshift'] as const;

export interface ArrayListener<T> {
  _onDataPush?(...item: T[]): void;
  _onDataPop?(): void;
  _onDataShift?(): void;
  _onDataSplice?(index: number, deleteCount: number, ...items: T[]): void;
  _onDataUnshift?(...item: T[]): void;
}

function applySplice(array, base, args) {
  const length = array.length;
  const start = args[0];
  const normalizeStart = () => {
    const relative = Math.trunc(+start) || 0;
    args[0] = relative < 0 ? Math.max(length + relative, 0) : Math.min(relative, length);
    return args[0];
  };

  const native = base === Array.prototype.splice;
  if (native && start !== null && (typeof start === 'object' || typeof start === 'function')) {
    // Native splice snapshots the length before running user-defined coercions.
    args[0] = {valueOf: normalizeStart};
  } else {
    normalizeStart();
  }
  if (!native) {
    const remaining = length - args[0];
    args[1] = args.length === 1 ? remaining : Math.min(Math.max(Math.trunc(+args[1]) || 0, 0), remaining);
  }

  const removed = base.apply(array, args);
  if (native) {
    args[1] = removed.length;
  }
  return removed;
}

/**
 * Hooks the array methods that add or remove values ('push', pop', 'shift', 'splice',
 * 'unshift') and notify the listener AFTER the array has been altered. Listeners are
 * called on the '_onData*' callbacks (e.g. _onDataPush). Splice listeners receive
 * the effective start and delete count.
 */
export function listenArrayEvents<T>(array: T[], listener: ArrayListener<T>): void;
export function listenArrayEvents(array, listener) {
  if (array._chartjs) {
    array._chartjs.listeners.push(listener);
    return;
  }

  const descriptors = Object.create(null);
  Object.defineProperty(array, '_chartjs', {
    configurable: true,
    enumerable: false,
    value: {
      listeners: [listener],
      descriptors
    }
  });

  arrayEvents.forEach((key) => {
    const method = '_onData' + _capitalize(key);
    const base = array[key];
    const descriptor = Object.getOwnPropertyDescriptor(array, key);
    if (descriptor) {
      descriptors[key] = descriptor;
    }

    Object.defineProperty(array, key, {
      configurable: true,
      enumerable: false,
      value(...args) {
        const res = key === 'splice' && args.length ? applySplice(this, base, args) : base.apply(this, args);

        array._chartjs.listeners.forEach((object) => {
          if (typeof object[method] === 'function') {
            object[method](...args);
          }
        });

        return res;
      }
    });
  });
}


/**
 * Removes the given array event listener and cleanup extra attached properties (such as
 * the _chartjs stub and overridden methods) if array doesn't have any more listeners.
 */
export function unlistenArrayEvents<T>(array: T[], listener: ArrayListener<T>): void;
export function unlistenArrayEvents(array, listener) {
  const stub = array._chartjs;
  if (!stub) {
    return;
  }

  const listeners = stub.listeners;
  const index = listeners.indexOf(listener);
  if (index === -1) {
    return;
  }

  if (listeners.length > 1) {
    // Keep the list stable for any notification already in progress.
    stub.listeners = listeners.slice();
    stub.listeners.splice(index, 1);
    return;
  }

  arrayEvents.forEach((key) => {
    const descriptor = stub.descriptors && stub.descriptors[key];
    if (descriptor) {
      Object.defineProperty(array, key, descriptor);
    } else {
      delete array[key];
    }
  });

  delete array._chartjs;
}

/**
 * @param items
 */
export function _arrayUnique<T>(items: T[]) {
  const set = new Set<T>(items);

  if (set.size === items.length) {
    return items;
  }

  return [...set];
}
