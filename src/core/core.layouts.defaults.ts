import type {Defaults} from './core.defaults.js';

export function applyLayoutsDefaults(defaults: Defaults) {
  defaults.set('layout', {
    autoPadding: true,
    // x/y shorthand, so that a user's `x` and `y` replace it
    padding: {
      x: 0,
      y: 0
    }
  });
}
