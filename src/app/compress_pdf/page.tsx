'use client';

import { useEffect, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import Dropzone from '@/components/Dropzone';
import ToolLayout from '@/components/ToolLayout';
import { processPdf } from '@/lib/qpdf';

export default function CompressPDF() {
    const [file, setFile] = useState<File | null>(null);
    const [result, setResult] = useState<{ url: string; bytes: number } | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (result) return () => URL.revokeObjectURL(result.url);
    }, [result]);

    async function compress() {
        if (!file || isProcessing) return;
        setIsProcessing(true);
        setError('');
        try {
            const output = await processPdf(file, { kind: 'compress' });
            setResult({ url: URL.createObjectURL(output), bytes: output.size });
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Failed to compress PDF.');
        } finally {
            setIsProcessing(false);
        }
    }

    function reset() {
        setFile(null);
        setResult(null);
        setError('');
    }

    return (
        <ToolLayout title="Compress PDF" description="Optimize PDF size while keeping selectable text, links, and forms.">
            {!file ? (
                <Dropzone onDrop={files => setFile(files[0])} multiple={false} className="max-w-4xl" />
            ) : (
                <div className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-8 text-center shadow-xl dark:bg-slate-900">
                    <h2 className="break-all text-xl font-bold text-gray-900 dark:text-white">{file.name}</h2>
                    <p className="text-gray-600 dark:text-gray-300">
                        {result
                            ? result.bytes < file.size
                                ? `Saved ${(100 * (file.size - result.bytes) / file.size).toFixed(1)}% (${(file.size - result.bytes).toLocaleString()} bytes).`
                                : 'This PDF is already optimized. Your download is the original file.'
                            : `${file.size.toLocaleString()} bytes`}
                    </p>
                    {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
                    <div className="flex flex-wrap justify-center gap-3">
                        {result ? (
                            <a href={result.url} download={result.bytes < file.size ? `compressed_${file.name}` : file.name}
                                className="inline-flex items-center gap-2 rounded-xl bg-[#E5322D] px-5 py-3 font-bold text-white">
                                <Download size={18} /> Download PDF
                            </a>
                        ) : (
                            <button type="button" onClick={compress} disabled={isProcessing}
                                className="inline-flex items-center gap-2 rounded-xl bg-[#E5322D] px-5 py-3 font-bold text-white disabled:opacity-60">
                                {isProcessing ? <><Loader2 size={18} className="animate-spin" /> Compressing…</> : 'Compress PDF'}
                            </button>
                        )}
                        <button type="button" onClick={reset} disabled={isProcessing}
                            className="rounded-xl border px-5 py-3 text-gray-700 disabled:opacity-60 dark:text-gray-200">
                            Choose another PDF
                        </button>
                    </div>
                </div>
            )}
        </ToolLayout>
    );
}
