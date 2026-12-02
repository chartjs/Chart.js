import animator from './core.animator.js';
import Animation from './core.animation.js';
import defaults from './core.defaults.js';
import {isArray, isFinite, isFunction, isObject, _splitKey} from '../helpers/helpers.core.js';
import {_descriptors} from '../helpers/helpers.config.js';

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

    const animations = this._createAnimations(options, newOptions);
    if (newOptions.$shared) {
      // Going to shared options:
      // After all animations are done, assign the shared options object to the element
      // So any new updates to the shared options are observed
      awaitAll(target.options.$animations, newOptions, this._pathProperties).then(() => {
        target.options = newOptions;
      }, () => {
        // rejected, noop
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
      if (items) {
        animatePaths(animatedProps, running, target, prop, value, items, date, animations);
      } else {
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
 * The inner object at `path`, starting from `path[1]` in `root`.
 * @returns {object|undefined} - undefined when a part of the path is not an object
 */
function innerObject(root, path) {
  let obj = root;
  for (let i = 1; i < path.length && isObject(obj); i++) {
    obj = obj[path[i]];
  }
  return isObject(obj) ? obj : undefined;
}

/**
 * The value of `key` at `path` in the previous `root`. A number on the way stands for every
 * property under it, as `borderRadius: 4` does for each corner.
 * @returns {*} - undefined when the path does not lead to a value
 */
function previousValue(root, path, key) {
  let obj = root;
  for (let i = 1; i < path.length && isObject(obj); i++) {
    obj = obj[path[i]];
  }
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
 * The paths of `items` that resolve to a property in `value` and have a duration
 * or an animation running. Cancels the animations of the others.
 */
function animatedPaths(animatedProps, running, value, items) {
  const animated = [];
  for (const item of items) {
    const animation = running[item.prop];
    const active = animation && animation.active();
    const inner = innerObject(value, item.path);
    if (inner && item.key in inner && (active || animatedProps.get(item.prop).duration)) {
      animated.push(item);
    } else if (active) {
      animation.cancel();
    }
  }
  return animated;
}

/**
 * Updates `target[root]` to `value`, animating the properties of its inner objects in `items`.
 * The animated inner objects are copies, so neither the previous nor the new objects,
 * which can be shared or belong to the user's configuration, are written into.
 */
function animatePaths(animatedProps, running, target, root, value, items, date, animations) {
  const animated = animatedPaths(animatedProps, running, value, items);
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
    const animation = running[item.prop];
    if (animation && animation.active()) {
      // The running animation goes on in the new copy
      animation.retarget(obj);
    }
    animateProperty(animatedProps.get(item.prop), running, item.prop, obj, key, to, date, animations);
  }
}

function awaitAll(animations, properties, paths) {
  const running = [];
  const keys = Object.keys(properties);
  for (let i = 0; i < keys.length; i++) {
    const anim = animations[keys[i]];
    if (anim && anim.active()) {
      running.push(anim.wait());
    }
    const items = paths.get(keys[i]);
    if (items) {
      for (const item of items) {
        const pathAnim = animations[item.prop];
        if (pathAnim && pathAnim.active()) {
          running.push(pathAnim.wait());
        }
      }
    }
  }
  // @ts-ignore
  return Promise.all(running);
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
