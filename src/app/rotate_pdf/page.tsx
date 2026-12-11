'use client';

import { useState } from 'react';
import { degrees, PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import Dropzone from '@/components/Dropzone';
import ToolLayout from '@/components/ToolLayout';
import { downloadFile } from '@/lib/browser-download';

export default function RotatePdf() {
    const [files, setFiles] = useState<File[]>([]);
    const [angle, setAngle] = useState(90);
    const [working, setWorking] = useState(false);
    const [error, setError] = useState('');

    async function rotate() {
        if (!files.length || working) return;
        setWorking(true);
        setError('');
        try {
            const zip = new JSZip();
            for (const [index, file] of files.entries()) {
                const pdf = await PDFDocument.load(await file.arrayBuffer());
                for (const page of pdf.getPages()) {
                    page.setRotation(degrees((page.getRotation().angle + angle + 360) % 360));
                }

                const bytes = await pdf.save();
                const name = 'rotated_' + file.name.replace(/[\\/]/g, '_');
                if (files.length === 1) {
                    downloadFile(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), name);
                } else {
                    zip.file(String(index + 1) + '_' + name, bytes);
                }
            }
            if (files.length > 1) downloadFile(await zip.generateAsync({ type: 'blob' }), 'rotated_pdfs.zip');
        } catch {
            setError('One or more PDFs could not be rotated. Check that the files open and are unlocked.');
        } finally {
            setWorking(false);
        }
    }

    return (
        <ToolLayout title="Rotate PDF" description="Rotate every page in one or more PDFs.">
            <div className="w-full max-w-3xl space-y-5">
                {!files.length ? (
                    <Dropzone onDrop={setFiles} />
                ) : (
                    <div className="space-y-4 rounded-2xl bg-white p-6 text-gray-900 shadow-xl dark:bg-slate-900 dark:text-white">
                        <ul className="list-inside list-disc break-all">
                            {files.map((file, index) => <li key={index}>{file.name}</li>)}
                        </ul>
                        <label className="block">
                            Rotation
                            <select className="ml-3 rounded-md border bg-transparent px-2 py-1 dark:bg-slate-800"
                                value={angle} onChange={event => setAngle(Number(event.target.value))} disabled={working}>
                                <option value={90}>90° clockwise</option>
                                <option value={180}>180°</option>
                                <option value={-90}>90° counterclockwise</option>
                            </select>
                        </label>
                        <div className="flex flex-wrap gap-3">
                            <button type="button" onClick={rotate} disabled={working}
                                className="rounded-xl bg-[#E5322D] px-5 py-3 font-bold text-white disabled:opacity-60">
                                {working ? 'Rotating…' : files.length > 1 ? 'Download rotated ZIP' : 'Download rotated PDF'}
                            </button>
                            <button type="button" disabled={working} onClick={() => { setFiles([]); setError(''); }}
                                className="rounded-xl border px-5 py-3 disabled:opacity-60">Choose other PDFs</button>
                        </div>
                    </div>
                )}
                {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
            </div>
        </ToolLayout>
    );
}
