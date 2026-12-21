import animator from './core.animator.js';
import Animation from './core.animation.js';
import defaults from './core.defaults.js';
import {isArray, isFinite, isFunction, isObject, _hasOwn, _splitKey} from '../helpers/helpers.core.js';
import {_descriptors} from '../helpers/helpers.config.js';

// Keep paths separate from literal properties and retain their roots across animation configurations.
/** @type {WeakMap<object, Map<string, Record<string, Animation>>>} */
const runningPaths = new WeakMap();
/** @type {WeakMap<object, Promise<unknown[]>>} */
const pendingShares = new WeakMap();

export default class Animations {
  constructor(chart, config) {
    this._chart = chart;
    this._properties = new Map();
    this._pathProperties = new Map();
    this.configure(config);
  }

  configure(config) {
    if (!isObject(config)) {
      return;
    }

    const animationOptions = Object.keys(defaults.animation);
    const animatedProps = this._properties;

    Object.getOwnPropertyNames(config).forEach(key => {
      const cfg = config[key];
      if (!isObject(cfg)) {
        return;
      }
      const resolved = {};
      for (const option of animationOptions) {
        resolved[option] = cfg[option];
      }

      (isArray(cfg.properties) && cfg.properties || [key]).forEach((prop) => {
        if (prop === key || !animatedProps.has(prop)) {
          animatedProps.set(prop, resolved);
        }
      });
    });

    loadPaths(animatedProps, this._pathProperties);
  }

  /**
	 * Utility to handle animation of `options`.
	 * @private
	 */
  _animateOptions(target, values) {
    const newOptions = values.options;
    const options = resolveTargetOptions(target, newOptions);
    if (!options) {
      return [];
    }

    pendingShares.delete(target);
    const animations = this._createAnimations(options, newOptions);
    if (newOptions.$shared) {
      const pending = awaitAll(options.$animations, newOptions);
      pendingShares.set(target, pending);
      pending.then(() => {
        // Another update may reuse or replace the options while the promise is pending.
        if (finishShare(target, pending) && target.options === options) {
          target.options = newOptions;
        }
      }, () => {
        finishShare(target, pending);
      });
    }

    return animations;
  }

  /**
	 * @private
	 */
  _createAnimations(target, values) {
    const animatedProps = this._properties;
    const paths = this._pathProperties;
    const animations = [];
    const running = target.$animations || (target.$animations = {});
    const pathsByRoot = runningPaths.get(running);
    const props = Object.keys(values);
    const date = Date.now();
    let i;

    for (i = props.length - 1; i >= 0; --i) {
      const prop = props[i];
      if (prop.charAt(0) === '$') {
        continue;
      }

      if (prop === 'options') {
        animations.push(...this._animateOptions(target, values));
        continue;
      }
      const value = values[prop];
      const items = paths.get(prop);
      const activePaths = pathsByRoot && pathsByRoot.get(prop);
      if (items) {
        animatePaths(animatedProps, running, activePaths, target, prop, value, items, date, animations);
      } else {
        if (activePaths) {
          cancelPaths(activePaths);
          pathsByRoot.delete(prop);
        }
        animateProperty(animatedProps.get(prop), running, prop, target, prop, value, date, animations);
      }
    }
    return animations;
  }


  /**
	 * Update `target` properties to new values, using configured animations
	 * @param {object} target - object to update
	 * @param {object} values - new target properties
	 * @returns {boolean|undefined} - `true` if animations were started
	 **/
  update(target, values) {
    if (this._properties.size === 0) {
      // Nothing is animated, just apply the new values.
      _cancelReplacedAnimations(target, values);
      Object.assign(target, values);
      return;
    }

    const animations = this._createAnimations(target, values);

    if (animations.length) {
      animator.add(this._chart, animations);
      return true;
    }
  }
}

/**
 * Whether an option resolves through the context: a scriptable function or an indexable array
 */
function readsContext(descriptors, prop, value) {
  return (descriptors.isScriptable(prop) && isFunction(value))
    || (descriptors.isIndexable(prop) && isArray(value));
}

/**
 * Whether the `animations` of a resolver would resolve differently with an element's context.
 * Checks the options that `Animations.configure` reads, with the descriptors
 * that a resolver with a context would use for them. Not `needContext` of the config:
 * it counts any function in an object, so callbacks like `onComplete` would stop the sharing.
 * @param {object} resolver - options resolver without a context
 * @returns {boolean}
 * @private
 */
export function _animationsNeedContext(resolver) {
  const descriptors = _descriptors(resolver);
  const config = resolver.animations;
  if (readsContext(descriptors, 'animations', config)) {
    return true;
  }
  if (!isObject(config)) {
    return false;
  }

  const configDescriptors = _descriptors(/** @type {any} */ (config), descriptors);
  const options = [...Object.keys(defaults.animation), 'properties'];
  for (const key of Object.getOwnPropertyNames(config)) {
    const cfg = config[key];
    if (readsContext(configDescriptors, key, cfg)) {
      return true;
    }
    if (!isObject(cfg)) {
      continue;
    }
    const cfgDescriptors = _descriptors(/** @type {any} */ (cfg), configDescriptors);
    for (const option of options) {
      if (readsContext(cfgDescriptors, option, cfg[option])) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Collects the animated properties that are paths into an inner object, such as `font.size`,
 * by the key of the object they start from (`font`).
 * @param {Map<string, object>} props - the animated properties
 * @param {Map<string, {prop: string, path: string[], key: string}[]>} paths - map to fill
 */
function loadPaths(props, paths) {
  paths.clear();
  for (const prop of props.keys()) {
    const item = parsePath(prop);
    if (item) {
      const root = item.path[0];
      const items = paths.get(root);
      if (items) {
        items.push(item);
      } else {
        paths.set(root, [item]);
      }
    }
  }
}

/**
 * Splits `prop` into the path of the inner object and the key in it.
 * `\.` is a dot in a key, not a separator.
 * @param {string} prop
 * @returns {{prop: string, path: string[], key: string}|undefined} - undefined when `prop` is not a path
 */
function parsePath(prop) {
  if (!prop.includes('.')) {
    return;
  }
  const keys = _splitKey(prop);
  if (keys.length < 2 || keys.some(k => !k.trim())) {
    return;
  }
  return {prop, path: keys.slice(0, -1), key: keys[keys.length - 1]};
}

/**
 * The parent of a path's leaf, or the first scalar on the way there.
 */
function pathParent(root, path) {
  let obj = root;
  for (let i = 1; i < path.length && isObject(obj); i++) {
    obj = obj[path[i]];
  }
  return obj;
}

/**
 * The value of `key` at `path` in the previous `root`. A number on the way stands for every
 * property under it, as `borderRadius: 4` does for each corner.
 * @returns {*} - undefined when the path does not lead to a value
 */
function previousValue(root, path, key) {
  const obj = pathParent(root, path);
  if (isFinite(obj)) {
    return obj;
  }
  return isObject(obj) ? obj[key] : undefined;
}

/**
 * Copies the own keys of `obj`, also those an options resolver reads from its other scopes.
 */
function copyObject(obj) {
  const copy = {};
  for (const key of Object.getOwnPropertyNames(obj)) {
    copy[key] = obj[key];
  }
  return copy;
}

/**
 * The inner object at `path` in `copy`, copied from `value` where `copy` still shares it.
 */
function ownInnerObject(copy, value, path) {
  let obj = copy;
  let source = value;
  for (let i = 1; i < path.length; i++) {
    const key = path[i];
    source = source[key];
    if (obj[key] === source) {
      obj[key] = copyObject(source);
    }
    obj = obj[key];
  }
  return obj;
}

/**
 * Updates `target[key]` to `value`, animating it when `cfg` says so.
 * `name` is the key of the animation in `running`.
 */
function animateProperty(cfg, running, name, target, key, value, date, animations) {
  let animation = running[name];

  if (animation) {
    if (cfg && animation.active()) {
      // There is an existing active animation, let's update that
      animation.update(cfg, value, date);
      return;
    }
    animation.cancel();
  }
  if (!cfg || !cfg.duration) {
    // not animated, set directly to new value
    target[key] = value;
    return;
  }

  running[name] = animation = new Animation(cfg, target, key, value);
  animations.push(animation);
}

/**
 * The paths of `items` that are animated in `value`: those that lead to an inner object
 * and have a duration or an animation running. Cancels the animations of the others.
 */
function animatedPaths(animatedProps, activePaths, value, items) {
  const animated = [];
  if (activePaths) {
    for (const prop of Object.keys(activePaths)) {
      if (!animatedProps.has(prop)) {
        activePaths[prop].cancel();
        delete activePaths[prop];
      }
    }
  }
  for (const item of items) {
    const animation = activePaths && activePaths[item.prop];
    const active = animation && animation.active();
    const inner = pathParent(value, item.path);
    if (isObject(inner) && _hasOwn(inner, item.key) && inner[item.key] !== undefined
      && (active || animatedProps.get(item.prop).duration)) {
      animated.push(item);
    } else if (animation) {
      animation.cancel();
      delete activePaths[item.prop];
    }
  }
  return animated;
}

/**
 * Updates `target[root]` to `value`, animating the properties of its inner objects in `items`.
 * The animated inner objects are copies, so neither the previous nor the new objects,
 * which can be shared or belong to the user's configuration, are written into.
 */
function animatePaths(animatedProps, running, activePaths, target, root, value, items, date, animations) {
  const animated = animatedPaths(animatedProps, activePaths, value, items);
  if (!animated.length) {
    // No path applies: `root` updates as a whole, animated when it is configured itself
    animateProperty(animatedProps.get(root), running, root, target, root, value, date, animations);
    return;
  }

  const rootAnimation = running[root];
  if (rootAnimation) {
    // The paths take over from an animation of the whole property, at its current value
    rootAnimation.cancel();
  }
  if (!activePaths) {
    let pathsByRoot = runningPaths.get(running);
    if (!pathsByRoot) {
      pathsByRoot = new Map();
      runningPaths.set(running, pathsByRoot);
    }
    activePaths = Object.create(null);
    pathsByRoot.set(root, activePaths);
  }
  const previous = target[root];
  const copy = target[root] = copyObject(value);
  for (const item of animated) {
    const obj = ownInnerObject(copy, value, item.path);
    const key = item.key;
    const to = obj[key];
    const from = previousValue(previous, item.path, key);
    if (from !== undefined) {
      // Start from the current value, which a running animation writes into the previous copy
      obj[key] = from;
    }
    const animation = activePaths[item.prop];
    if (animation && animation.active()) {
      // The running animation goes on in the new copy
      animation.retarget(obj);
    }
    animateProperty(animatedProps.get(item.prop), activePaths, item.prop, obj, key, to, date, animations);
  }
}

function cancelPaths(paths) {
  for (const animation of Object.values(paths)) {
    animation.cancel();
  }
}

function cancelReplacedPaths(animations, values) {
  const pathsByRoot = runningPaths.get(animations);
  if (pathsByRoot && values) {
    cancelPathRoots(pathsByRoot, Object.keys(values));
  }
}

function cancelPathRoots(pathsByRoot, roots) {
  for (const prop of roots) {
    const paths = pathsByRoot.get(prop);
    if (paths) {
      cancelPaths(paths);
      pathsByRoot.delete(prop);
    }
  }
}

/** @private */
export function _cancelAnimationPaths(target, ...roots) {
  const pathsByRoot = runningPaths.get(target.$animations);
  if (pathsByRoot) {
    cancelPathRoots(pathsByRoot, roots);
  }
}

/** @private */
export function _cancelDiscardedOptionPaths(previous, next) {
  if (previous && previous !== next && !previous.$shared) {
    const pathsByRoot = runningPaths.get(previous.$animations);
    if (pathsByRoot) {
      for (const paths of pathsByRoot.values()) {
        cancelPaths(paths);
      }
      pathsByRoot.clear();
    }
  }
}

/** @private */
export function _cancelReplacedAnimations(target, values) {
  cancelReplacedPaths(target.$animations, values);
  if (values && _hasOwn(values, 'options')) {
    _cancelDiscardedOptionPaths(target.options, values.options);
  }
}

/** @private */
export function _cancelAnimations(target, values) {
  const animations = target.$animations;
  if (!animations) {
    return;
  }
  for (const animation of Object.values(/** @type {Record<string, Animation>} */ (animations))) {
    if (!animation._loop) {
      animation.cancel();
    }
  }
  // The direct update replaces these root objects. No nested animation can follow it.
  cancelReplacedPaths(animations, values);
}

function awaitAll(animations, properties) {
  const running = [];
  const keys = Object.keys(properties);
  const pathsByRoot = runningPaths.get(animations);
  for (let i = 0; i < keys.length; i++) {
    const anim = animations[keys[i]];
    if (anim && anim.active()) {
      running.push(anim.wait());
    }
    const paths = pathsByRoot && pathsByRoot.get(keys[i]);
    if (paths) {
      for (const pathAnim of Object.values(paths)) {
        if (pathAnim.active()) {
          running.push(pathAnim.wait());
        }
      }
    }
  }
  // @ts-ignore
  return Promise.all(running);
}

function finishShare(target, pending) {
  if (pendingShares.get(target) !== pending) {
    return false;
  }
  pendingShares.delete(target);
  return true;
}

function resolveTargetOptions(target, newOptions) {
  if (!newOptions) {
    return;
  }
  let options = target.options;
  if (!options) {
    target.options = newOptions;
    return;
  }
  if (options.$shared) {
    // Going from shared options to distinct one:
    // Create new options object containing the old shared values and start updating that.
    target.options = options = Object.assign({}, options, {$shared: false, $animations: {}});
  }
  return options;
}
