'use client';

import { useState } from 'react';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import PdfAction, { inputStyle } from '@/components/PdfAction';
import { processPdf } from '@/lib/qpdf';
import { stampPage } from '@/lib/page-layout';

export default function BatchPdf() {
    const [mode, setMode] = useState('compress');
    return (
        <PdfAction title="Batch Process PDFs" description="Compress, watermark, or password-protect multiple PDFs and download one ZIP." multiple label="Run batch and download ZIP"
            action={async (files, fields, progress) => {
                const zip = new JSZip();
                const failures: string[] = [];
                let successes = 0;
                for (const [index, file] of files.entries()) {
                    progress('Processing ' + (index + 1) + ' of ' + files.length + '…');
                    const name = file.name.replace(/[\\/\r\n]/g, '_');
                    try {
                        let data: ArrayBuffer | Uint8Array;
                        if (fields.get('mode') === 'watermark') {
                            const pdf = await PDFDocument.load(await file.arrayBuffer());
                            const font = await pdf.embedFont(StandardFonts.HelveticaBold);
                            const text = String(fields.get('watermark')).trim();
                            if (!text) throw new Error('Enter watermark text.');
                            for (const page of pdf.getPages()) stampPage(page, font, text, 'top', Number(fields.get('opacity')) / 100);
                            data = await pdf.save();
                        } else {
                            const result = await processPdf(file, fields.get('mode') === 'protect'
                                ? { kind: 'protect', password: String(fields.get('password')) } : { kind: 'compress' });
                            data = await result.arrayBuffer();
                        }
                        zip.file(String(index + 1) + '_' + name, data);
                        successes++;
                    } catch (error) {
                        failures.push(name + ' - ' + (error instanceof Error ? error.message : 'Failed to process.'));
                    }
                }
                if (!successes) throw new Error(failures[0] ?? 'No PDFs could be processed.');
                if (failures.length) zip.file('failed-files.txt', failures.join('\n'));
                return { blob: await zip.generateAsync({ type: 'blob' }), name: 'batch-pdfs.zip',
                    message: successes + ' processed. ' + (failures.length ? failures.length + ' failed; see failed-files.txt in the ZIP.' : 'Download ready.') };
            }}>
            <label>Operation
                <select name="mode" value={mode} onChange={event => setMode(event.target.value)} className={inputStyle}>
                    <option value="compress">Compress</option><option value="watermark">Text watermark</option><option value="protect">Password protection</option>
                </select>
            </label>
            {mode === 'watermark' && <>
                <label>Watermark text <input name="watermark" maxLength={150} required className={inputStyle} /></label>
                <label>Opacity (%) <input name="opacity" type="number" min="5" max="100" defaultValue="30" required className={inputStyle} /></label>
            </>}
            {mode === 'protect' && <label>Password <input name="password" type="password" autoComplete="new-password" required className={inputStyle} /></label>}
        </PdfAction>
    );
}
