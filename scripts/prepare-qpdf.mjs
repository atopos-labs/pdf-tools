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
