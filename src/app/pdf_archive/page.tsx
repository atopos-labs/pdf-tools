'use client';

import { useEffect, useState } from 'react';
import Dropzone from '@/components/Dropzone';
import ToolLayout from '@/components/ToolLayout';
import { actionStyle, inputStyle, panelStyle } from '@/components/PdfAction';
import { downloadFile } from '@/lib/browser-download';

type Report = { profile: string; compliant: boolean; violations: { description?: string; clause?: string }[] };

export default function ArchivePdf() {
    const [available, setAvailable] = useState<boolean | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const [profile, setProfile] = useState('PDF/A-2b');
    const [busy, setBusy] = useState(false);
    const [report, setReport] = useState<Report | null>(null);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/pdf-archive', { signal: controller.signal })
            .then(response => response.json()).then(data => setAvailable(data.available === true))
            .catch(() => { if (!controller.signal.aborted) setAvailable(false); });
        return () => controller.abort();
    }, []);

    async function run(operation: 'validate' | 'remediate') {
        if (!file || busy) return;
        setBusy(true);
        setError('');
        setReport(null);
        setMessage('');
        try {
            const query = new URLSearchParams({ operation, profile, name: file.name });
            const response = await fetch('/api/pdf-archive?' + query, { method: 'POST', body: file });
            if (!response.ok) throw new Error((await response.json()).error ?? 'PDF/A processing failed.');
            if (operation === 'validate') {
                setReport(await response.json());
            } else {
                const residual = response.headers.get('X-Pdf-Residual');
                const name = file.name.replace(/\.pdf$/i, '');
                downloadFile(await response.blob(), name + (residual === '0' ? '-pdfa.pdf' : '-remediated.pdf'));
                setMessage(residual === '0' ? 'Converted to ' + profile + '.'
                    : residual === null ? 'Conversion finished. Validate the output to check compliance.'
                        : residual + ' issues remain. Validate the downloaded PDF for details.');
            }
        } catch (error) {
            setError(error instanceof Error ? error.message : 'PDF/A processing failed.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <ToolLayout title="PDF/A Convert & Validate" description="Convert an archival copy or check an existing PDF against a PDF/A profile.">
            <div className="w-full max-w-3xl space-y-4">
                {available === null ? <p role="status">Checking the PDF/A service…</p> : !available ? (
                    <p role="status">PDF/A tools require a configured Gotenberg 9 server.</p>
                ) : <>
                    <p className="text-sm">This tool uploads the PDF to this server for processing.</p>
                    {!file ? <Dropzone onDrop={files => setFile(files[0])} multiple={false} /> : <div className={panelStyle}>
                        <p className="break-all font-semibold">{file.name}</p>
                        <label className="block max-w-xs">PDF/A profile
                            <select className={inputStyle} value={profile} disabled={busy} onChange={event => { setProfile(event.target.value); setReport(null); setMessage(''); }}>
                                {['PDF/A-1b', 'PDF/A-2b', 'PDF/A-3b', 'PDF/A-4'].map(item => <option key={item}>{item}</option>)}
                            </select>
                        </label>
                        <div className="flex flex-wrap gap-3">
                            <button type="button" className={actionStyle} disabled={busy} onClick={() => run('remediate')}>Convert and download</button>
                            <button type="button" className="rounded-xl border px-5 py-3" disabled={busy} onClick={() => run('validate')}>Validate PDF</button>
                            <button type="button" className="rounded-xl border px-5 py-3" disabled={busy}
                                onClick={() => { setFile(null); setReport(null); setMessage(''); setError(''); }}>Choose another PDF</button>
                        </div>
                        {busy && <p role="status">Processing…</p>}
                        {message && <p role="status">{message}</p>}
                        {error && <p role="alert" className="text-red-600">{error}</p>}
                        {report && <div role="status">
                            <p className="font-semibold">{report.compliant ? 'Valid' : 'Issues found'} · {report.profile}</p>
                            {report.violations.length > 0 && <ul className="mt-2 max-h-56 list-inside list-disc overflow-auto text-sm">
                                {report.violations.map((issue, i) => <li key={i}>{issue.clause ? issue.clause + ' - ' : ''}{issue.description}</li>)}
                            </ul>}
                        </div>}
                    </div>}
                </>}
            </div>
        </ToolLayout>
    );
}
