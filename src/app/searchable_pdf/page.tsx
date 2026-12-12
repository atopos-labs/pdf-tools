'use client';

import { degrees, PDFDocument } from 'pdf-lib';
import type { Worker } from 'tesseract.js';
import PdfAction, { inputStyle } from '@/components/PdfAction';
import { openPdf, pageText, renderPage } from '@/lib/browser-pdf';

export default function SearchablePdf() {
    return (
        <PdfAction title="Searchable PDF" description="Recognize English text in scanned pages. Files stay in your browser." label="Run OCR and download"
            action={async ([file], fields, progress) => {
                const asText = fields.get('output') === 'text';
                const input = await openPdf(file);
                let worker: Worker | undefined;
                try {
                    const pdf = asText ? null : await PDFDocument.load(await file.arrayBuffer());
                    const texts: string[] = [];
                    let scanned = 0;
                    for (let i = 1; i <= input.numPages; i++) {
                        progress('Reading page ' + i + ' of ' + input.numPages + '…');
                        const page = await input.getPage(i);
                        const text = await pageText(page);
                        if (text) {
                            texts.push(text);
                            continue;
                        }
                        if (!worker) {
                            progress('Loading English OCR…');
                            const { createWorker } = await import('tesseract.js');
                            worker = await createWorker('eng', undefined, {
                                workerPath: '/ocr/worker.min.js', corePath: '/ocr/tesseract-core-lstm.wasm.js', langPath: '/ocr',
                            });
                        }
                        const canvas = await renderPage(page, 200 / 72);
                        try {
                            const dpi = Math.round(72 * canvas.width / page.getViewport({ scale: 1 }).width);
                            await worker.setParameters({ user_defined_dpi: String(dpi) });
                            const { data } = await worker.recognize(canvas, { pdfTextOnly: true }, { text: true, pdf: Boolean(pdf) });
                            texts.push(data.text.trim());
                            if (!pdf || !data.pdf?.length || !data.text.trim()) continue;
                            const [layer] = await pdf.embedPdf(Uint8Array.from(data.pdf));
                            const outputPage = pdf.getPage(i - 1);
                            const box = outputPage.getCropBox();
                            const rotation = (outputPage.getRotation().angle % 360 + 360) % 360;
                            const sideways = rotation === 90 || rotation === 270;
                            outputPage.drawPage(layer, {
                                x: box.x + (rotation === 90 || rotation === 180 ? box.width : 0),
                                y: box.y + (rotation === 180 || rotation === 270 ? box.height : 0),
                                width: sideways ? box.height : box.width,
                                height: sideways ? box.width : box.height,
                                rotate: degrees(rotation),
                            });
                            scanned++;
                        } finally {
                            canvas.width = canvas.height = 0;
                        }
                    }

                    const stem = file.name.replace(/\.pdf$/i, '');
                    if (!texts.some(Boolean)) throw new Error('No readable text was found in this PDF.');
                    return pdf
                        ? { blob: scanned ? new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' }) : file,
                            name: stem + '-searchable.pdf', message: scanned ? 'Text added to ' + scanned + ' scanned page(s).' : 'The original PDF already has selectable text.' }
                        : { blob: new Blob([texts.join('\n\n\f\n\n')], { type: 'text/plain;charset=utf-8' }), name: stem + '.txt' };
                } finally {
                    await Promise.all([worker?.terminate(), input.destroy()]);
                }
            }}>
            <label>Output
                <select name="output" className={inputStyle}>
                    <option value="pdf">Searchable PDF</option>
                    <option value="text">Plain text (.txt)</option>
                </select>
            </label>
        </PdfAction>
    );
}
