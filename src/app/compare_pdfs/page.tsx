'use client';

import { useEffect, useState } from 'react';
import { diffWordsWithSpace, type ChangeObject } from 'diff';
import pixelmatch from 'pixelmatch';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import ToolLayout from '@/components/ToolLayout';
import { actionStyle, inputStyle, panelStyle } from '@/components/PdfAction';
import { encodeCanvas, openPdf, pageText, renderPage } from '@/lib/browser-pdf';

type Comparison = { total: number; page: number; urls: string[]; changed: number; text: ChangeObject<string>[] | undefined; missing: string | null };

async function compare(left: File, right: File, requested: number): Promise<Comparison> {
    const documents: PDFDocumentProxy[] = [];
    try {
        documents.push(await openPdf(left));
        documents.push(await openPdf(right));
        const total = Math.max(...documents.map(doc => doc.numPages));
        const page = Math.min(requested, total);
        const pages = await Promise.all(documents.map(doc => page <= doc.numPages ? doc.getPage(page) : null));
        const originals = await Promise.all(pages.map(item => item ? renderPage(item, 1.1) : null));
        const width = Math.max(1, ...originals.map(canvas => canvas?.width ?? 0));
        const height = Math.max(1, ...originals.map(canvas => canvas?.height ?? 0));
        const canvases = [...originals, null].map(source => {
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const context = canvas.getContext('2d', { willReadFrequently: true });
            if (!context) throw new Error('The browser could not render the PDFs.');
            context.fillStyle = '#fff';
            context.fillRect(0, 0, width, height);
            if (source) context.drawImage(source, 0, 0);
            return { canvas, context };
        });
        const [before, after, differences] = canvases;
        try {
            const pixels = differences.context.createImageData(width, height);
            const changed = pixelmatch(before.context.getImageData(0, 0, width, height).data,
                after.context.getImageData(0, 0, width, height).data, pixels.data, width, height, { threshold: 0.1 });
            differences.context.putImageData(pixels, 0, 0);
            const [oldText, newText] = await Promise.all(pages.map(item => item ? pageText(item) : ''));
            const text = oldText.length + newText.length > 80000
                ? undefined : diffWordsWithSpace(oldText, newText, { maxEditLength: 6000 });
            const images = await Promise.all(canvases.map(({ canvas }) => encodeCanvas(canvas, 'image/png')));
            return { page, total, urls: images.map(blob => URL.createObjectURL(blob)), changed, text,
                missing: !pages[0] ? 'Original' : !pages[1] ? 'Revised' : null };
        } finally {
            for (const { canvas } of canvases) canvas.width = canvas.height = 0;
            for (const canvas of originals) if (canvas) canvas.width = canvas.height = 0;
        }
    } finally {
        await Promise.all(documents.map(doc => doc.destroy()));
    }
}

export default function ComparePdfs() {
    const [left, setLeft] = useState<File | null>(null);
    const [right, setRight] = useState<File | null>(null);
    const [comparison, setComparison] = useState<Comparison | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => () => comparison?.urls.forEach(url => URL.revokeObjectURL(url)), [comparison]);

    async function run(page: number) {
        if (!left || !right || busy) return;
        setError('');
        setBusy(true);
        try {
            setComparison(await compare(left, right, page));
        } catch (error) {
            setError(error instanceof Error ? error.message : 'The PDFs could not be compared.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <ToolLayout title="Compare PDFs" description="Compare each page visually and see additions and deletions in its text.">
            <div className={panelStyle}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <label>Original PDF <input type="file" accept="application/pdf,.pdf" disabled={busy} className={inputStyle}
                        onChange={event => { setLeft(event.target.files?.[0] ?? null); setComparison(null); setError(''); }} /></label>
                    <label>Revised PDF <input type="file" accept="application/pdf,.pdf" disabled={busy} className={inputStyle}
                        onChange={event => { setRight(event.target.files?.[0] ?? null); setComparison(null); setError(''); }} /></label>
                </div>
                <button type="button" disabled={!left || !right || busy} className={actionStyle} onClick={() => run(1)}>
                    {busy ? 'Comparing…' : 'Compare PDFs'}
                </button>
                {error && <p role="alert" className="text-red-600">{error}</p>}
                {comparison && <>
                    <div className="flex flex-wrap items-center gap-3">
                        <button type="button" disabled={busy || comparison.page <= 1} className="rounded border px-3 py-2 disabled:opacity-50"
                            onClick={() => run(comparison.page - 1)}>Previous page</button>
                        <span>Page {comparison.page} of {comparison.total}</span>
                        <button type="button" disabled={busy || comparison.page >= comparison.total} className="rounded border px-3 py-2 disabled:opacity-50"
                            onClick={() => run(comparison.page + 1)}>Next page</button>
                        <span>{comparison.changed.toLocaleString()} changed pixels</span>
                    </div>
                    {comparison.missing && <p>{comparison.missing} PDF has no matching page.</p>}
                    <div className="grid gap-4 sm:grid-cols-3">
                        {['Original', 'Revised', 'Visual differences'].map((label, i) => <figure key={label}>
                            <figcaption className="mb-1 font-semibold">{label}</figcaption>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={comparison.urls[i]} alt={label} className="w-full rounded border bg-white" />
                        </figure>)}
                    </div>
                    <h2 className="font-semibold">Text differences</h2>
                    {comparison.text?.length ? <div className="max-h-80 overflow-auto whitespace-pre-wrap rounded border p-4 text-sm">
                        {comparison.text.map((part, i) => part.added
                            ? <ins key={i} className="bg-green-100 text-green-950">{part.value}</ins>
                            : part.removed ? <del key={i} className="bg-red-100 text-red-950">{part.value}</del>
                                : <span key={i}>{part.value}</span>)}
                    </div> : <p>{comparison.text ? 'Neither page contains selectable text.' : 'This page exceeds the text comparison limit.'}</p>}
                </>}
            </div>
        </ToolLayout>
    );
}
