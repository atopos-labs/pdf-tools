'use client';

import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import PdfAction, { inputStyle } from '@/components/PdfAction';
import { encodeImage, type ImageFormat } from '@/lib/browser-images';
import { openPdf, renderPage } from '@/lib/browser-pdf';

export default function PdfToImages() {
    const [canExtract, setCanExtract] = useState(false);
    const [format, setFormat] = useState<ImageFormat | 'embedded'>('jpg');
    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/extract-images', { signal: controller.signal }).then(response => response.json())
            .then(data => setCanExtract(data.available === true)).catch(() => {});
        return () => controller.abort();
    }, []);

    return (
        <PdfAction title="PDF to Images" description="Render PDF pages as JPG, PNG, WebP, or TIFF." label="Convert and download"
            action={async ([file], fields, progress) => {
                const choice = fields.get('format') as ImageFormat | 'embedded';
                const stem = file.name.replace(/\.pdf$/i, '');
                if (choice === 'embedded') {
                    const response = await fetch('/api/extract-images?name=' + encodeURIComponent(file.name), { method: 'POST', body: file });
                    if (!response.ok) throw new Error((await response.json()).error ?? 'Image extraction failed.');
                    return { blob: await response.blob(), name: stem + '_images.zip' };
                }

                const pdf = await openPdf(file);
                try {
                    const zip = new JSZip();
                    for (let i = 1; i <= pdf.numPages; i++) {
                        progress('Rendering page ' + i + ' of ' + pdf.numPages + '…');
                        const canvas = await renderPage(await pdf.getPage(i), 2);
                        try {
                            const blob = await encodeImage(canvas, choice);
                            if (pdf.numPages === 1) return { blob, name: stem + '.' + choice };
                            zip.file(stem.replace(/[\\/]/g, '_') + '_page_' + i + '.' + choice, blob);
                        } finally {
                            canvas.width = canvas.height = 0;
                        }
                    }
                    return { blob: await zip.generateAsync({ type: 'blob' }), name: stem + '_images.zip' };
                } finally {
                    await pdf.destroy();
                }
            }}>
            <label>Output
                <select name="format" className={inputStyle} value={format} onChange={event => setFormat(event.target.value as typeof format)}>
                    <option value="jpg">JPG</option><option value="png">PNG</option><option value="webp">WebP</option><option value="tiff">TIFF</option>
                    {canExtract && <option value="embedded">Extract embedded images (ZIP)</option>}
                </select>
            </label>
            {format === 'embedded' && <p className="self-end text-sm">This option uploads the PDF to this server.</p>}
        </PdfAction>
    );
}
