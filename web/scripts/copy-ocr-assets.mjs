// Copies the OCR engine and language files out of node_modules into public/ocr/,
// so the site serves them itself. Tesseract.js would otherwise download them
// from a public CDN. Runs before `npm run dev` and `npm run build`.

import { copyFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const modules = new URL('../node_modules/', import.meta.url);
const target = new URL('../public/ocr/', import.meta.url);
mkdirSync(fileURLToPath(target), { recursive: true });

const files = [
  'tesseract.js/dist/worker.min.js',
  // One engine per level of processor support; the browser picks one.
  'tesseract.js-core/tesseract-core-lstm.wasm.js',
  'tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
  'tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js',
  '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
  '@tesseract.js-data/urd/4.0.0_best_int/urd.traineddata.gz',
];
for (const file of files) {
  copyFileSync(fileURLToPath(new URL(file, modules)), fileURLToPath(new URL(file.split('/').at(-1), target)));
}
