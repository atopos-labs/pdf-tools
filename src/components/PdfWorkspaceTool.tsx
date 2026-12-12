'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import type { Viewer } from '@embedpdf/viewer-react';
import { PDFDocument, PDFName, PDFSignature } from 'pdf-lib';
import ToolLayout from '@/components/ToolLayout';
import Dropzone from '@/components/Dropzone';
import { actionStyle } from '@/components/PdfAction';
import { downloadFile } from '@/lib/browser-download';
import { processPdf } from '@/lib/qpdf';

const PdfViewer = dynamic(() => import('@embedpdf/viewer-react').then(module => module.PDFViewer), { ssr: false });

const tools = {
    organize: { title: 'Organize Pages', description: 'Reorder, delete, duplicate, insert, and rotate individual pages in the thumbnails panel.' },
    redact: { title: 'Redact & Sanitize', description: 'Mark and apply redactions, then export a rewritten PDF with its document metadata removed.' },
    forms: { title: 'PDF Forms', description: 'Fill existing fields, design new ones, or export a flattened copy.' },
    bookmarks: { title: 'PDF Bookmarks', description: 'Add, rename, move, and delete bookmarks in the outline panel.' },
};

export default function PdfWorkspaceTool({ kind }: { kind: keyof typeof tools }) {
    const [file, setFile] = useState<File | null>(null);
    const [viewer, setViewer] = useState<Viewer | null>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const { title, description } = tools[kind];

    async function save() {
        if (!viewer || !file || busy) return;
        const id = viewer.documents.getActiveId();
        if (!id) return;
        setError('');
        setBusy(true);
        try {
            const scoped = viewer.forDocument(id);
            if (kind === 'redact' && scoped.get('redaction').getPendingCount()) {
                throw new Error('Apply all pending redactions before exporting.');
            }
            const bytes = await viewer.documents.download(id, { mode: kind === 'redact' ? 'rewrite' : 'incremental' });
            const type = 'application/pdf';
            const name = file.name.replace(/\.pdf$/i, '');
            if (kind === 'redact') {
                const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
                pdf.context.trailerInfo.Info = undefined;
                pdf.catalog.delete(PDFName.of('Metadata'));
                const rewritten = new File([new Uint8Array(await pdf.save())], file.name, { type });
                const result = await processPdf(rewritten, { kind: 'sanitize' });
                downloadFile(result, name + '-sanitized.pdf');
            } else if (kind === 'forms') {
                const pdf = await PDFDocument.load(bytes);
                const form = pdf.getForm();
                if (form.getFields().some(field => field instanceof PDFSignature)) {
                    throw new Error('Flattening requires a PDF without signature fields.');
                }
                form.flatten({ updateFieldAppearances: false });
                downloadFile(new Blob([new Uint8Array(await pdf.save())], { type }), name + '-flattened.pdf');
            } else {
                downloadFile(new Blob([new Uint8Array(bytes)], { type }), name + '-' + kind + '.pdf');
            }
        } catch (error) {
            setError(error instanceof Error ? error.message : 'The PDF could not be exported.');
        } finally {
            setBusy(false);
        }
    }

    function openTools() {
        if (!viewer) return;
        setError('');
        if (kind === 'organize' || kind === 'bookmarks') {
            viewer.get('shell').open(kind === 'organize' ? 'thumbnails' : 'outline');
        } else {
            void viewer.commands.execute(kind === 'forms' ? 'mode:form' : 'mode:redact')
                .catch(() => setError('The editor is still opening this PDF.'));
        }
    }

    return (
        <ToolLayout title={title} description={description}>
            <div className="w-full space-y-4">
                {!file ? <Dropzone onDrop={files => setFile(files[0])} multiple={false} className="mx-auto max-w-3xl" /> : (
                    <>
                        <div className="flex flex-wrap items-center gap-3">
                            <button type="button" disabled={!viewer || busy} onClick={openTools} className="rounded-xl border px-4 py-3 disabled:opacity-60">
                                {kind === 'organize' ? 'Open thumbnails' : kind === 'bookmarks' ? 'Open outline' : kind === 'redact' ? 'Open redaction tools' : 'Open form tools'}
                            </button>
                            <button type="button" disabled={!viewer || busy} onClick={save} className={actionStyle}>
                                {busy ? 'Exporting…' : kind === 'forms' ? 'Download flattened PDF' : kind === 'redact' ? 'Download sanitized PDF' : 'Download PDF'}
                            </button>
                            <button type="button" disabled={busy} onClick={() => { setFile(null); setViewer(null); setError(''); }}
                                className="rounded-xl border px-4 py-3 disabled:opacity-60">Choose another PDF</button>
                        </div>
                        {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
                        <div className="overflow-hidden rounded-2xl border shadow-xl">
                            <PdfViewer src={file} onReady={setViewer} theme="system" features={{ redaction: true, forms: true }}
                                disable={kind === 'redact' ? ['documents.download'] : undefined}
                                style={{ height: 'min(80vh, 900px)' }} />
                        </div>
                    </>
                )}
            </div>
        </ToolLayout>
    );
}
