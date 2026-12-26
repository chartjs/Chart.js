import {rollup} from 'rollup';
import builds from '../../rollup.config.js';

it('should resolve every ES module import within the browser build', async() => {
  const {output, ...input} = builds.find((build) => build.output.format === 'esm');
  const bundle = await rollup(input);
  try {
    const {output: files} = await bundle.generate(output);
    const names = files.map((file) => file.fileName);
    for (const file of files) {
      if (file.type === 'chunk') {
        for (const dependency of file.imports) {
          expect(names).toContain(dependency);
        }
      }
    }
  } finally {
    await bundle.close();
  }
}, 30000);
