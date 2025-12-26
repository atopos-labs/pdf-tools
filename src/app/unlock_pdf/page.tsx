'use client';

import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import ToolLayout from '@/components/ToolLayout';
import Dropzone from '@/components/Dropzone';
import { Loader2, Unlock, AlertCircle, CheckCircle, Lock } from 'lucide-react';

export default function UnlockPdf() {
    const [file, setFile] = useState<File | null>(null);
    const [password, setPassword] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleDrop = (acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
            setFile(acceptedFiles[0]);
            setDownloadUrl(null);
            setPassword('');
            setError(null);
        }
    };

    const handleUnlock = async () => {
        if (!file) return;
        if (!password) {
            setError('Please enter the password.');
            return;
        }

        setIsProcessing(true);
        setError(null);

        try {
            const arrayBuffer = await file.arrayBuffer();

            // Attempt to load with password
            // If password is wrong, this will throw
            const pdfDoc = await PDFDocument.load(arrayBuffer, { password } as any);

            // Save without encryption
            const pdfBytes = await pdfDoc.save();
            const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);

            setDownloadUrl(url);

        } catch (err: any) {
            console.error('Error unlocking PDF:', err);
            // pdf-lib usually throws "Incorrect password" or similar
            if (err.message && err.message.toLowerCase().includes('password')) {
                setError('Incorrect password. Please try again.');
            } else {
                setError('Failed to unlock PDF. The file might be corrupted or the password is incorrect.');
            }
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <ToolLayout
            title="Unlock PDF"
            description="Remove PDF password security, giving you the freedom to use your PDFs as you want."
        >
            {downloadUrl ? (
                <div className="text-center bg-white p-10 rounded-2xl shadow-xl animate-in fade-in zoom-in duration-300 max-w-lg w-full">
                    <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                        <CheckCircle size={40} />
                    </div>
                    <h2 className="text-3xl font-bold text-gray-800 mb-2">PDF Unlocked!</h2>
                    <p className="text-gray-600 mb-8 text-lg">Your document is now password-free.</p>

                    <div className="flex flex-col gap-4">
                        <a
                            href={downloadUrl}
                            download={`unlocked_${file?.name}`}
                            className="bg-[#E5322D] hover:bg-[#d42c27] text-white px-8 py-4 rounded-xl font-bold text-xl flex items-center justify-center gap-3 shadow-lg hover:-translate-y-1 transition-all"
                        >
                            <Unlock size={24} /> Download Unlocked PDF
                        </a>
                        <button
                            onClick={() => {
                                setFile(null);
                                setDownloadUrl(null);
                                setPassword('');
                                setError(null);
                            }}
                            className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-4 rounded-xl font-medium transition-colors border border-gray-200"
                        >
                            Unlock another PDF
                        </button>
                    </div>
                </div>
            ) : !file ? (
                <Dropzone onDrop={handleDrop} multiple={false} className="max-w-4xl w-full text-center" />
            ) : (
                <div className="w-full flex flex-col items-center gap-8 max-w-l">
                    <div className="w-full bg-white p-8 rounded-2xl shadow-xl border border-gray-100 max-w-md">

                        <div className="flex flex-col items-center mb-6">
                            <div className="bg-red-50 p-4 rounded-full text-[#E5322D] mb-4">
                                <Lock size={32} />
                            </div>
                            <h3 className="font-bold text-xl text-gray-900 text-center">{file.name}</h3>
                            <p className="text-gray-500 text-sm">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>

                        <div className="mb-6">
                            <label className="block text-gray-700 text-sm font-bold mb-2 text-left" htmlFor="password">
                                Enter Password
                            </label>
                            <input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
                                className={`w-full px-4 py-3 rounded-lg border ${error ? 'border-red-500 focus:ring-red-200' : 'border-gray-300 focus:border-[#E5322D] focus:ring-red-100'} focus:outline-none focus:ring-4 transition-all`}
                                placeholder="Type PDF password..."
                                autoFocus
                            />
                            {error && (
                                <p className="text-red-500 text-sm mt-2 flex items-center gap-1">
                                    <AlertCircle size={14} /> {error}
                                </p>
                            )}
                        </div>

                        <button
                            onClick={handleUnlock}
                            disabled={isProcessing}
                            className="w-full bg-[#E5322D] hover:bg-[#d42c27] text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-red-900/20 transition-all hover:-translate-y-1 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {isProcessing ? (
                                <><Loader2 className="animate-spin" /> Unlocking...</>
                            ) : (
                                <>Unlock PDF <Unlock size={20} /></>
                            )}
                        </button>

                        <button
                            onClick={() => setFile(null)}
                            className="mt-4 text-gray-500 hover:text-gray-700 text-sm font-medium"
                        >
                            Remove file
                        </button>
                    </div>
                </div>
            )}
        </ToolLayout>
    );
}
