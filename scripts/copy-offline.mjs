import { copyFileSync, mkdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const src = resolve('dist/index.html');
const outDir = resolve('release');
const dest = resolve(outDir, 'jee-risk-and-score-simulator.html');

mkdirSync(outDir, { recursive: true });
copyFileSync(src, dest);
const sizeKb = (statSync(dest).size / 1024).toFixed(1);
console.log(`Standalone offline file written to release/jee-risk-and-score-simulator.html (${sizeKb} KB)`);
