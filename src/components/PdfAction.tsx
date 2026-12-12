'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import Dropzone from '@/components/Dropzone';
import ToolLayout from '@/components/ToolLayout';
import { downloadFile } from '@/lib/browser-download';

export const inputStyle = 'mt-1 block w-full rounded-md border bg-white px-3 py-2 dark:bg-slate-800';
export const actionStyle = 'rounded-xl bg-[#E5322D] px-5 py-3 font-bold text-white disabled:opacity-60';
export const panelStyle = 'w-full space-y-4 rounded-2xl bg-white p-6 text-gray-900 shadow dark:bg-slate-900 dark:text-white';

export type PdfOutput = { blob: Blob; name: string; message?: string };

export default function PdfAction({ title, description, action, multiple = false, label = 'Download PDF', children }: {
    title: string;
    description: string;
    action: (files: File[], fields: FormData, setMessage: (value: string) => void) => Promise<PdfOutput>;
    multiple?: boolean;
    label?: string;
    children?: ReactNode;
}) {
    const [files, setFiles] = useState<File[]>([]);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy || !files.length) return;
        const fields = new FormData(event.currentTarget);
        setBusy(true);
        setError('');
        setMessage('');
        try {
            const result = await action(files, fields, setMessage);
            downloadFile(result.blob, result.name);
            setMessage(result.message ?? 'Download ready.');
        } catch (error) {
            setMessage('');
            setError(error instanceof Error ? error.message : 'The PDF could not be processed.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <ToolLayout title={title} description={description}>
            <div className="w-full max-w-3xl">
                {!files.length ? <Dropzone onDrop={selected => { setFiles(selected); setError(''); setMessage(''); }} multiple={multiple} /> : (
                    <form onSubmit={submit} className={panelStyle}>
                        <ul className="max-h-40 overflow-auto break-all text-sm">
                            {files.map((file, i) => <li key={i}>{file.name}</li>)}
                        </ul>
                        {children && <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">{children}</fieldset>}
                        {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
                        {message && <p role="status" className="text-sm">{message}</p>}
                        <div className="flex flex-wrap gap-3">
                            <button disabled={busy} className={actionStyle}>{busy ? 'Processing…' : label}</button>
                            <button type="button" disabled={busy} onClick={() => setFiles([])}
                                className="rounded-xl border px-5 py-3 disabled:opacity-60">Choose different files</button>
                        </div>
                    </form>
                )}
            </div>
        </ToolLayout>
    );
}
