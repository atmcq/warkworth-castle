// The site itself needs no build. Only the downloadable file bundles the modules.
import { bundle } from './bundle.js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const shell = await readFile('index.html', 'utf8');
const css = await readFile('src/ui/styles.css', 'utf8');
const { outputFiles } = await bundle({
  entryPoints: ['src/main.js'],
  write: false,
  format: 'iife',
});

const html = shell
  .replace(
    /<link\s+rel="stylesheet"\s+href="\.\/src\/ui\/styles\.css"\s*\/?>/,
    () => '<style>' + css + '</style>',
  )
  .replace(
    /<script\s+type="module"\s+src="\.\/src\/main\.js"><\/script>/,
    () => '<script>' + outputFiles[0].text + '</script>',
  );

if (/<script[^>]*\bsrc=|<link[^>]*rel="stylesheet"/.test(html) || !html.includes('three.js authors')) {
  throw new Error('The offline file must include its scripts, styles and Three.js licence.');
}
await mkdir('dist', { recursive: true });
await writeFile('dist/Warkworth.html', html);
console.log('Built dist/Warkworth.html');
