import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

// Resolve explicit ESM paths just like the browser. Avoid implicit extensions,
// ancestor configs, and the legacy CommonJS entry point in Three.js r128.
const modules = {
  name: 'native-modules',
  setup(builder) {
    builder.onResolve({ filter: /.*/ }, ({ path, importer }) => {
      if (path === 'three') path = 'three/build/three.module.js';
      const base = path.startsWith('three/') ? 'node_modules' : dirname(importer);
      return { path: resolve(base, path), namespace: 'esm' };
    });
    builder.onLoad({ filter: /.*/, namespace: 'esm' }, async ({ path }) => ({
      contents: await readFile(path, 'utf8'),
    }));
  },
};

export function bundle(options) {
  return build({
    plugins: [modules],
    bundle: true,
    minify: true,
    target: 'es2022',
    legalComments: 'inline',
    ...options,
  });
}
