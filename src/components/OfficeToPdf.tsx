'use client';

import { useEffect, useState } from 'react';
import Dropzone from '@/components/Dropzone';
import ToolLayout from '@/components/ToolLayout';
import { downloadFile } from '@/lib/browser-download';
import { officeFormats, type OfficeKind } from '@/lib/office-formats';

export default function OfficeToPdf({ kind }: { kind: OfficeKind }) {
    const { title, accept, extensions } = officeFormats[kind];
    const [available, setAvailable] = useState<boolean | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const [working, setWorking] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/office-to-pdf', { signal: controller.signal, cache: 'no-store' })
            .then(response => response.ok ? response.json() : null)
            .then(data => setAvailable(data?.available === true))
            .catch(() => { if (!controller.signal.aborted) setAvailable(false); });
        return () => controller.abort();
    }, []);

    async function convert() {
        if (!file || working) return;
        setWorking(true);
        setError('');
        try {
            const query = new URLSearchParams({ kind, name: file.name });
            const response = await fetch('/api/office-to-pdf?' + query, { method: 'POST', body: file });
            if (!response.ok) {
                const result = await response.json().catch(() => null);
                throw new Error(result?.error ?? 'Conversion failed.');
            }
            downloadFile(await response.blob(), file.name.replace(/\.[^.]+$/, '') + '.pdf');
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Conversion failed.');
        } finally {
            setWorking(false);
        }
    }

    return (
        <ToolLayout title={title} description={'Convert ' + extensions.map(extension => '.' + extension).join(' and ') + ' documents to PDF.'}>
            <div className="w-full max-w-3xl space-y-4 text-gray-800 dark:text-gray-200">
                {available === null ? <p role="status" className="text-center">Checking conversion service…</p>
                    : !available ? <p role="status" className="text-center">Office conversion requires a configured Gotenberg server.</p>
                    : (
                        <>
                            <p className="text-center text-sm">When you convert, your document is uploaded to this server.</p>
                            {!file ? (
                                <Dropzone accept={accept} onDrop={files => { setFile(files[0]); setError(''); }} multiple={false} />
                            ) : (
                                <div className="space-y-4 rounded-2xl bg-white p-6 shadow dark:bg-slate-900">
                                    <p className="break-all font-semibold">{file.name}</p>
                                    {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
                                    <div className="flex flex-wrap gap-3">
                                        <button type="button" onClick={convert} disabled={working}
                                            className="rounded-xl bg-[#E5322D] px-5 py-3 font-bold text-white disabled:opacity-60">
                                            {working ? 'Converting…' : 'Convert and download PDF'}
                                        </button>
                                        <button type="button" onClick={() => setFile(null)} disabled={working}
                                            className="rounded-xl border px-5 py-3 disabled:opacity-60">Choose another file</button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
            </div>
        </ToolLayout>
    );
}
