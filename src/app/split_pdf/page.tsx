'use client';

import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import dynamic from 'next/dynamic';
import ToolLayout from '@/components/ToolLayout';
import Dropzone from '@/components/Dropzone';
import { downloadFile } from '@/lib/browser-download';

const PDFThumbnailGrid = dynamic(() => import('@/components/PDFThumbnailGrid'), {
    ssr: false,
    loading: () => <div className="p-8 text-center">Loading PDF viewer…</div>,
});

type SplitMode = 'combined' | 'pages' | 'ranges';

function parseRanges(input: string, pageCount: number): number[][] | null {
    if (!input.trim()) return [];
    const groups: number[][] = [];
    for (const part of input.split(',')) {
        const range = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part.trim());
        if (!range) return null;
        const first = Number(range[1]);
        const last = Number(range[2] ?? range[1]);
        if (first < 1 || last < first || last > pageCount) return null;
        groups.push(Array.from({ length: last - first + 1 }, (_, index) => first + index));
    }
    return groups;
}

async function copyPages(source: PDFDocument, pages: number[]) {
    const output = await PDFDocument.create();
    const copies = await output.copyPages(source, pages.map(page => page - 1));
    copies.forEach(page => output.addPage(page));
    return output.save();
}

export default function SplitPdf() {
    const [source, setSource] = useState<{ file: File; pdf: PDFDocument } | null>(null);
    const [range, setRange] = useState('');
    const [mode, setMode] = useState<SplitMode>('combined');
    const [working, setWorking] = useState(false);
    const [error, setError] = useState('');
    const parsed = parseRanges(range, source?.pdf.getPageCount() ?? 0);
    const selected = [...new Set((parsed ?? []).flat())].sort((a, b) => a - b);

    async function load(file: File) {
        setWorking(true);
        setError('');
        try {
            setSource({ file, pdf: await PDFDocument.load(await file.arrayBuffer()) });
            setRange('');
        } catch {
            setError('This PDF could not be opened. Check that it is a valid, unlocked PDF.');
        } finally {
            setWorking(false);
        }
    }

    function toggle(page: number) {
        const next = selected.includes(page) ? selected.filter(value => value !== page) : [...selected, page];
        setRange(next.sort((a, b) => a - b).join(', '));
    }

    async function split() {
        if (!source || !parsed || !selected.length || working) return;
        setWorking(true);
        setError('');
        try {
            const name = source.file.name.replace(/\.pdf$/i, '');
            if (mode === 'combined') {
                const bytes = await copyPages(source.pdf, selected);
                downloadFile(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), 'split_' + name + '.pdf');
                return;
            }
            const groups = mode === 'pages' ? selected.map(page => [page]) : parsed;
            const zip = new JSZip();
            for (const [index, group] of groups.entries()) {
                const label = group.length === 1 ? 'page-' + group[0] : 'pages-' + group[0] + '-' + group[group.length - 1];
                zip.file(String(index + 1) + '_' + label + '.pdf', await copyPages(source.pdf, group));
            }
            downloadFile(await zip.generateAsync({ type: 'blob' }), 'split_' + name + '.zip');
        } catch {
            setError('The selected pages could not be exported.');
        } finally {
            setWorking(false);
        }
    }

    return (
        <ToolLayout title="Split PDF" description="Extract pages into one PDF or separate files.">
            <div className="w-full space-y-4">
                {!source ? (
                    working ? <p role="status" className="text-center">Opening PDF…</p>
                        : <Dropzone onDrop={files => void load(files[0])} multiple={false} />
                ) : (
                    <>
                        <div className="flex flex-wrap items-end gap-4 rounded-2xl bg-white p-5 shadow dark:bg-slate-900">
                            <label className="min-w-52 flex-1">Pages and ranges
                                <input value={range} onChange={event => setRange(event.target.value)} placeholder="e.g. 1, 3-5"
                                    disabled={working} aria-invalid={parsed === null}
                                    className="mt-1 block w-full rounded-md border bg-transparent px-3 py-2" />
                            </label>
                            <label>Output
                                <select value={mode} onChange={event => setMode(event.target.value as SplitMode)} disabled={working}
                                    className="mt-1 block rounded-md border bg-white px-3 py-2 dark:bg-slate-800">
                                    <option value="combined">One PDF</option>
                                    <option value="pages">One PDF per page (ZIP)</option>
                                    <option value="ranges">One PDF per range (ZIP)</option>
                                </select>
                            </label>
                            <button type="button" disabled={working || !selected.length} onClick={split}
                                className="rounded-xl bg-[#E5322D] px-5 py-3 font-bold text-white disabled:opacity-60">
                                {working ? 'Splitting…' : 'Download split PDF' + (mode === 'combined' ? '' : 's')}
                            </button>
                            <button type="button" disabled={working} onClick={() => { setSource(null); setError(''); }}
                                className="rounded-xl border px-5 py-3 disabled:opacity-60">Choose another PDF</button>
                            {parsed === null && <p role="alert" className="basis-full text-red-600 dark:text-red-400">
                                Enter pages or ascending ranges between 1 and {source.pdf.getPageCount()}.
                            </p>}
                        </div>
                        <div className="rounded-2xl bg-white p-5 shadow dark:bg-slate-900">
                            <PDFThumbnailGrid file={source.file} selectedPages={selected} onTogglePage={page => { if (!working) toggle(page); }} />
                        </div>
                    </>
                )}
                {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
            </div>
        </ToolLayout>
    );
}
