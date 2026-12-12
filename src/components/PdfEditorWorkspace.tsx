'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Dropzone from '@/components/Dropzone';
import ToolLayout from '@/components/ToolLayout';
import SignatureRequest from '@/components/SignatureRequest';

const PdfViewer = dynamic(() => import('@embedpdf/viewer-react').then(module => module.PDFViewer), {
    ssr: false,
    loading: () => <p role="status" className="p-5">Loading PDF editor…</p>,
});

export default function PdfEditorWorkspace({ signing = false, request = '' }: { signing?: boolean; request?: string }) {
    const [send, setSend] = useState(Boolean(request));
    const [file, setFile] = useState<File | null>(null);

    return (
        <ToolLayout title={signing ? 'Sign PDF' : 'Edit PDF'}
            description={signing ? 'Place your signature or request a signature through DocuSign.'
                : 'Add text, images, shapes, and freehand marks, then download the edited PDF.'}>
            <div className="w-full space-y-4">
                {signing && (
                    <div className="flex flex-wrap justify-center gap-3">
                        <button type="button" aria-pressed={!send} onClick={() => setSend(false)}
                            className="rounded-xl border px-4 py-2 aria-pressed:bg-[#E5322D] aria-pressed:text-white">Sign yourself</button>
                        <button type="button" aria-pressed={send} onClick={() => setSend(true)}
                            className="rounded-xl border px-4 py-2 aria-pressed:bg-[#E5322D] aria-pressed:text-white">Request signatures</button>
                    </div>
                )}
                {send && <SignatureRequest connectionFailed={request === 'failed'} />}
                <div hidden={send}>
                    {!file ? (
                        <Dropzone onDrop={files => setFile(files[0])}
                            multiple={false} className="mx-auto max-w-3xl" />
                    ) : (
                        <>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="break-all font-semibold">{file.name}</p>
                                <button type="button" onClick={() => setFile(null)} className="rounded-xl border px-4 py-2">Choose another PDF</button>
                            </div>
                            {signing && <p className="mb-3 text-sm">Choose Signature from the Insert tools to draw, type, or upload your signature.</p>}
                            <div className="min-h-[520px] overflow-hidden rounded-2xl border shadow-xl">
                                <PdfViewer src={file} theme="system" style={{ height: 'min(80vh, 900px)' }} />
                            </div>
                        </>
                    )}
                </div>
            </div>
        </ToolLayout>
    );
}
