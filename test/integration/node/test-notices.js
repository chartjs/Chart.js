import assert from 'node:assert/strict';
import fs from 'node:fs';

// The published declarations carry the MIT notice of the DeepPartial
// implementation, which comes from the utility-types package. tsc keeps a
// `/*! */` comment in the emitted declarations and drops a `//` one.
const utils = new URL('./types/utils.d.ts', import.meta.resolve('chart.js'));
assert.match(fs.readFileSync(utils, 'utf8'), /Copyright \(c\) 2016 Piotr Witek/);
