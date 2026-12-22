// Gói three.js thành một tệp duy nhất cho trình duyệt: node tools/build-vendor.mjs
import { build } from 'esbuild';
import { writeFileSync, readFileSync, copyFileSync } from 'node:fs';

const version = JSON.parse(readFileSync('node_modules/three/package.json', 'utf8')).version;
await build({
  stdin: {
    contents: `
      export * from 'three';
      export { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
      export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  legalComments: 'none',
  banner: { js: `/* three.js r${version} - MIT License - https://threejs.org */` },
  outfile: 'public/vendor/three.js',
});
copyFileSync('node_modules/three/LICENSE', 'public/vendor/three.LICENSE.txt');
console.log('three.js', version, Math.round(readFileSync('public/vendor/three.js').length / 1024), 'KB');
