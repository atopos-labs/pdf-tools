'use client';

import { useEffect, useState } from 'react';
import Dropzone from '@/components/Dropzone';

export default function SignatureRequest({ connectionFailed }: { connectionFailed: boolean }) {
    const [status, setStatus] = useState<{ available: boolean; connected: boolean } | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const [working, setWorking] = useState(false);
    const [error, setError] = useState(connectionFailed ? 'Could not connect to DocuSign. Please try again.' : '');

    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/docusign', { signal: controller.signal, cache: 'no-store' })
            .then(response => response.json())
            .then(data => setStatus(data))
            .catch(() => { if (!controller.signal.aborted) setStatus({ available: false, connected: false }); });
        return () => controller.abort();
    }, []);

    async function openDraft() {
        if (!file || working) return;
        setWorking(true);
        setError('');
        try {
            const response = await fetch('/api/docusign?name=' + encodeURIComponent(file.name), { method: 'POST', body: file });
            const data = await response.json();
            if (response.status === 401) setStatus({ available: true, connected: false });
            if (!response.ok) throw new Error(data.error ?? 'Could not open the DocuSign draft.');
            window.location.assign(data.url);
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Could not open the DocuSign draft.');
            setWorking(false);
        }
    }

    return (
        <div className="mx-auto max-w-2xl space-y-4 rounded-2xl bg-white p-6 shadow dark:bg-slate-900">
            {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
            {!status ? <p role="status">Checking DocuSign connection…</p>
                : !status.available ? <p role="status">Signature requests require a configured DocuSign integration.</p>
                : !status.connected ? (
                    <a href="/api/docusign?action=connect" className="inline-flex rounded-xl bg-[#E5322D] px-5 py-3 font-bold text-white">Connect DocuSign</a>
                ) : (
                    <>
                        <p>Your PDF is uploaded to DocuSign as a draft. Add recipients and confirm sending in DocuSign.</p>
                        {!file ? <Dropzone onDrop={files => setFile(files[0])} multiple={false} /> : (
                            <>
                                <p className="break-all font-semibold">{file.name}</p>
                                <div className="flex flex-wrap gap-3">
                                    <button type="button" onClick={openDraft} disabled={working}
                                        className="rounded-xl bg-[#E5322D] px-5 py-3 font-bold text-white disabled:opacity-60">
                                        {working ? 'Opening DocuSign…' : 'Open draft in DocuSign'}
                                    </button>
                                    <button type="button" disabled={working} onClick={() => setFile(null)}
                                        className="rounded-xl border px-5 py-3 disabled:opacity-60">Choose another PDF</button>
                                </div>
                            </>
                        )}
                    </>
                )}
        </div>
    );
}
