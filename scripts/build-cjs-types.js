// Adds the CommonJS type entry (dist/index.d.cts) after `tsc -p .` has
// generated the ESM declarations.
//
// A .d.cts file cannot import the ESM declarations without a
// `resolution-mode` attribute, which needs TypeScript 5.3+. Copying the class
// declarations to a .d.cts file keeps the CommonJS types self-contained, so
// they also work with older TypeScript versions.
import { copyFileSync } from 'node:fs';

copyFileSync('dist/core/domPanZoom.d.ts', 'dist/core/domPanZoom.d.cts');
copyFileSync('src/index.d.cts', 'dist/index.d.cts');
