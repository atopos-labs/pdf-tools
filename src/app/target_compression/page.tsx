'use client';

import { useEffect, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import Dropzone from '@/components/Dropzone';
import ToolLayout from '@/components/ToolLayout';
import { actionStyle, inputStyle, panelStyle } from '@/components/PdfAction';
import { encodeCanvas, openPdf, renderPage } from '@/lib/browser-pdf';
import { processPdf } from '@/lib/qpdf';

async function compressToTarget(file: File, target: number, flatten: boolean, progress: (message: string) => void) {
    if (file.size <= target) return file;
    let best = await processPdf(file, { kind: 'compress' });
    if (best.size <= target) return best;
    const optimized = await processPdf(file, { kind: 'compress', optimizeImages: true });
    if (optimized.size < best.size) best = optimized;
    if (best.size <= target || !flatten) return best;

    const input = await openPdf(file);
    try {
        for (const [scale, quality] of [[1.6, 0.76], [1.2, 0.61], [0.8, 0.48], [0.52, 0.36]]) {
            const output = await PDFDocument.create();
            for (let i = 1; i <= input.numPages; i++) {
                progress('Rendering page ' + i + ' of ' + input.numPages + '…');
                const source = await input.getPage(i);
                const size = source.getViewport({ scale: 1 });
                const canvas = await renderPage(source, scale);
                try {
                    const image = await output.embedJpg(await (await encodeCanvas(canvas, 'image/jpeg', quality)).arrayBuffer());
                    output.addPage([size.width, size.height]).drawImage(image, { x: 0, y: 0, width: size.width, height: size.height });
                } finally {
                    canvas.width = canvas.height = 0;
                }
            }
            const result = new Blob([new Uint8Array(await output.save())], { type: 'application/pdf' });
            if (result.size < best.size) best = result;
            if (best.size <= target) break;
        }
    } finally {
        await input.destroy();
    }
    return best;
}

const formatSize = (bytes: number) => (bytes / 1024).toLocaleString(undefined, { maximumFractionDigits: 1 }) + ' KiB';

export default function TargetCompression() {
    const [file, setFile] = useState<File | null>(null);
    const [result, setResult] = useState<{ bytes: number; limit: number; url: string } | null>(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (result) return () => URL.revokeObjectURL(result.url);
    }, [result]);

    return (
        <ToolLayout title="Target-Size Compression" description="Aim for an upload limit and preview the smallest result.">
            <div className="w-full max-w-3xl">
                {!file ? <Dropzone onDrop={files => setFile(files[0])} multiple={false} /> : (
                    <form className={panelStyle} onSubmit={async event => {
                        event.preventDefault();
                        if (busy) return;
                        const fields = new FormData(event.currentTarget);
                        const target = Number(fields.get('target')) * 1024;
                        setBusy(true);
                        setError('');
                        setMessage('Optimizing the PDF…');
                        setResult(null);
                        try {
                            const output = await compressToTarget(file, target, fields.has('flatten'), setMessage);
                            setResult({ bytes: output.size, limit: target, url: URL.createObjectURL(output) });
                        } catch (error) {
                            setError(error instanceof Error ? error.message : 'The PDF could not be compressed.');
                        } finally {
                            setBusy(false);
                            setMessage('');
                        }
                    }}>
                        <p className="break-all font-semibold">{file.name} · {formatSize(file.size)}</p>
                        <fieldset disabled={busy} className="space-y-3">
                            <label className="block max-w-xs">Target size (KiB)
                                <input name="target" type="number" min="1" max="1048576" step="1" required defaultValue="1024" className={inputStyle} />
                            </label>
                            <label className="flex items-start gap-2 text-sm">
                                <input className="mt-1" type="checkbox" name="flatten" />
                                <span>Allow converting pages to images if needed. Image-only pages lose selectable text, links, and form fields.</span>
                            </label>
                        </fieldset>
                        {message && <p role="status">{message}</p>}
                        {error && <p role="alert" className="text-red-600">{error}</p>}
                        {result && <>
                            <p role="status">{formatSize(result.bytes)} · {result.bytes <= result.limit ? 'Target met' : 'Target not reached'}</p>
                            <iframe src={result.url} title="Compressed PDF preview" className="h-96 w-full rounded-lg border bg-gray-100" />
                            <a href={result.url} download={'compressed_' + file.name} className="inline-block font-semibold underline">Download result</a>
                        </>}
                        <div className="flex flex-wrap gap-3">
                            <button disabled={busy} className={actionStyle}>Compress and preview</button>
                            <button disabled={busy} type="button" className="rounded-xl border px-5 py-3" onClick={() => { setFile(null); setResult(null); setError(''); }}>
                                Choose another PDF
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </ToolLayout>
    );
}
