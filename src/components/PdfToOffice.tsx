'use client';

import { useEffect, useState } from 'react';
import Dropzone from '@/components/Dropzone';
import ToolLayout from '@/components/ToolLayout';
import { downloadFile } from '@/lib/browser-download';
import { pdfOfficeFormats, type ModernOfficeFormat, type PdfOfficeFormat } from '@/lib/pdf-office-formats';

type Capabilities = { available: boolean; ocr: boolean; legacy: boolean };

export default function PdfToOffice({ format }: { format: ModernOfficeFormat }) {
    const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
    const [output, setOutput] = useState<PdfOfficeFormat>(format);
    const [file, setFile] = useState<File | null>(null);
    const [ocr, setOcr] = useState(false);
    const [working, setWorking] = useState(false);
    const [error, setError] = useState('');
    const legacy = format === 'docx' ? 'doc' : format === 'pptx' ? 'ppt' : null;

    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/pdf-to-office', { signal: controller.signal, cache: 'no-store' })
            .then(response => response.json())
            .then(data => setCapabilities(data))
            .catch(() => {
                if (!controller.signal.aborted) setCapabilities({ available: false, ocr: false, legacy: false });
            });
        return () => controller.abort();
    }, []);

    async function convert() {
        if (!file || working) return;
        setError('');
        setWorking(true);
        try {
            const query = new URLSearchParams({ format: output, name: file.name, ocr: String(ocr) });
            const response = await fetch('/api/pdf-to-office?' + query, { method: 'POST', body: file });
            if (!response.ok) {
                const result = await response.json().catch(() => null);
                throw new Error(result?.error ?? 'Conversion failed.');
            }
            downloadFile(await response.blob(), file.name.replace(/\.pdf$/i, '') + '.' + output);
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Conversion failed.');
        } finally {
            setWorking(false);
        }
    }

    return (
        <ToolLayout title={pdfOfficeFormats[format].title} description={'Convert PDFs into editable ' + format.toUpperCase() + ' files.'}>
            <div className="w-full max-w-3xl space-y-4">
                {!capabilities ? <p role="status" className="text-center">Checking conversion service…</p>
                    : !capabilities.available ? <p role="status" className="text-center">This conversion requires a configured Apryse server.</p>
                    : (
                        <>
                            <p className="text-center text-sm">When you convert, your PDF is uploaded to this server.</p>
                            {!file ? <Dropzone onDrop={files => { setFile(files[0]); setError(''); }} multiple={false} /> : (
                                <div className="space-y-4 rounded-2xl bg-white p-6 text-gray-900 shadow dark:bg-slate-900 dark:text-white">
                                    <p className="break-all font-semibold">{file.name}</p>
                                    {capabilities.legacy && legacy && (
                                        <label className="block">Output
                                            <select disabled={working} value={output} onChange={event => setOutput(event.target.value as PdfOfficeFormat)}
                                                className="ml-2 rounded-md border bg-transparent px-2 py-1 dark:bg-slate-800">
                                                <option value={format}>{format.toUpperCase()}</option>
                                                <option value={legacy}>{legacy.toUpperCase()}</option>
                                            </select>
                                        </label>
                                    )}
                                    {capabilities.ocr && (
                                        <label className="flex items-center gap-2">
                                            <input type="checkbox" checked={ocr} disabled={working} onChange={event => setOcr(event.target.checked)} />
                                            Recognize text in scanned pages (OCR)
                                        </label>
                                    )}
                                    {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
                                    <div className="flex flex-wrap gap-3">
                                        <button type="button" onClick={convert} disabled={working}
                                            className="rounded-xl bg-[#E5322D] px-5 py-3 font-bold text-white disabled:opacity-60">
                                            {working ? 'Converting…' : 'Download ' + output.toUpperCase()}
                                        </button>
                                        <button type="button" disabled={working} onClick={() => setFile(null)}
                                            className="rounded-xl border px-5 py-3 disabled:opacity-60">Choose another PDF</button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
            </div>
        </ToolLayout>
    );
}
