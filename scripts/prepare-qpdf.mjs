import { copyFile, mkdir } from 'node:fs/promises';

const target = new URL('../public/qpdf/', import.meta.url);
await mkdir(target, { recursive: true });

const assets = {
    'worker.js': 'qpdf-run/worker',
    'qpdf.js': 'qpdf-run/qpdf.js',
    'qpdf.wasm': 'qpdf-run/qpdf.wasm',
};

await Promise.all(Object.entries(assets).map(([name, source]) =>
    copyFile(new URL(import.meta.resolve(source)), new URL(name, target))
));

const ocr = new URL('../public/ocr/', import.meta.url);
await mkdir(ocr, { recursive: true });
const ocrAssets = {
    'worker.min.js': 'tesseract.js/dist/worker.min.js',
    'tesseract-core-lstm.wasm.js': 'tesseract.js-core/tesseract-core-lstm.wasm.js',
    'tesseract-core-lstm.wasm': 'tesseract.js-core/tesseract-core-lstm.wasm',
    'eng.traineddata.gz': '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
};
await Promise.all(Object.entries(ocrAssets).map(([name, source]) =>
    copyFile(new URL(import.meta.resolve(source)), new URL(name, ocr))
));
