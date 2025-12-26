'use client';

import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import ToolLayout from '@/components/ToolLayout';
import Dropzone from '@/components/Dropzone';
import { Loader2, Download, ArrowRight, Settings, Minimize2, AlertTriangle } from 'lucide-react';
import { clsx } from 'clsx';

type CompressionLevel = 'extreme' | 'recommended' | 'less';

const COMPRESSION_SETTINGS = {
    extreme: { scale: 1.0, quality: 0.3, label: 'Extreme Compression', desc: 'Less quality, high compression', estimatedRatio: 0.3 },
    recommended: { scale: 1.5, quality: 0.6, label: 'Recommended Compression', desc: 'Good quality, good compression', estimatedRatio: 0.55 },
    less: { scale: 2.0, quality: 0.8, label: 'Less Compression', desc: 'High quality, less compression', estimatedRatio: 0.85 }
};

export default function CompressPDF() {
    const [file, setFile] = useState<File | null>(null);
    const [compressionLevel, setCompressionLevel] = useState<CompressionLevel>('recommended');
    const [isProcessing, setIsProcessing] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
    const [progress, setProgress] = useState(0);

    const handleDrop = (acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
            setFile(acceptedFiles[0]);
            setDownloadUrl(null);
            setProgress(0);
        }
    };

    const handleCompress = async () => {
        if (!file) return;

        setIsProcessing(true);
        setProgress(0);
        try {
            // Dynamically import pdfjs-dist to avoid SSG issues
            const pdfjsLib = await import('pdfjs-dist');
            if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
                pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
            }

            const arrayBuffer = await file.arrayBuffer();
            // Load using pdf.js to render pages
            const pdfProxy = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

            // Create new PDF
            const newPdf = await PDFDocument.create();
            const setting = COMPRESSION_SETTINGS[compressionLevel];

            for (let i = 1; i <= pdfProxy.numPages; i++) {
                // Update progress
                setProgress(Math.round(((i - 1) / pdfProxy.numPages) * 100));

                const page = await pdfProxy.getPage(i);
                const viewport = page.getViewport({ scale: setting.scale });

                // Create canvas
                const canvas = document.createElement('canvas');
                canvas.width = viewport.width;
                canvas.height = viewport.height;
                const context = canvas.getContext('2d');

                if (!context) throw new Error('Could not create canvas context');

                await page.render({
                    canvasContext: context,
                    viewport: viewport
                } as any).promise;

                // Convert to JPEG with quality setting
                const imgDataUrl = canvas.toDataURL('image/jpeg', setting.quality);

                // Embed in new PDF
                const imgBytes = await fetch(imgDataUrl).then(res => res.arrayBuffer());
                const embeddedImage = await newPdf.embedJpg(imgBytes);

                const newPage = newPdf.addPage([viewport.width, viewport.height]);
                newPage.drawImage(embeddedImage, {
                    x: 0,
                    y: 0,
                    width: viewport.width,
                    height: viewport.height,
                });
            }

            const pdfBytes = await newPdf.save();
            const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);
            setProgress(100);
        } catch (error) {
            console.error('Error compressing PDF:', error);
            alert('Failed to compress PDF.');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <ToolLayout
            title="Compress PDF file"
            description="Reduce file size while optimizing for maximal PDF quality."
        >
            {downloadUrl ? (
                <div className="text-center bg-white dark:bg-slate-900 p-10 rounded-2xl shadow-xl animate-in fade-in zoom-in duration-300 max-w-lg w-full">
                    <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                        <ArrowRight size={40} />
                    </div>
                    <h2 className="text-3xl font-bold text-gray-800 dark:text-gray-100 mb-2">PDF Compressed!</h2>
                    <p className="text-gray-600 dark:text-gray-300 mb-8 text-lg">Your file is now smaller.</p>

                    <div className="flex flex-col gap-4">
                        <a
                            href={downloadUrl}
                            download={`compressed_${file?.name || 'document.pdf'}`}
                            className="bg-[#E5322D] hover:bg-[#d42c27] text-white px-8 py-4 rounded-xl font-bold text-xl flex items-center justify-center gap-3 shadow-lg hover:-translate-y-1 transition-all"
                        >
                            <Download size={24} /> Download Compressed PDF
                        </a>
                        <button
                            onClick={() => {
                                setFile(null);
                                setDownloadUrl(null);
                                setProgress(0);
                            }}
                            className="bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 px-6 py-4 rounded-xl font-medium transition-colors border border-gray-200 dark:border-slate-700"
                        >
                            Compress another PDF
                        </button>
                    </div>
                </div>
            ) : !file ? (
                <Dropzone onDrop={handleDrop} multiple={false} className="max-w-4xl w-full text-center" />
            ) : (
                <div className="w-full flex flex-col items-center gap-8 max-w-4xl">
                    {/* Settings Panel */}
                    <div className="w-full bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl shadow-xl border border-gray-100 dark:border-slate-800 flex flex-col md:flex-row gap-8">
                        <div className="flex-1">
                            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4 flex items-center gap-2">
                                <Settings size={20} className="text-[#E5322D]" /> Compression Level
                            </h3>
                            <div className="flex flex-col gap-3">
                                {(['extreme', 'recommended', 'less'] as CompressionLevel[]).map((lvl) => (
                                    <button
                                        key={lvl}
                                        onClick={() => setCompressionLevel(lvl)}
                                        className={clsx(
                                            "flex items-center p-4 rounded-xl border-2 text-left transition-all duration-200 hover:bg-red-50 dark:hover:bg-red-900/10",
                                            compressionLevel === lvl
                                                ? "border-[#E5322D] bg-red-50 dark:bg-red-900/20 ring-1 ring-[#E5322D]"
                                                : "border-gray-200 dark:border-slate-700 hover:border-red-200 dark:hover:border-red-900/30"
                                        )}
                                    >
                                        <div className={clsx(
                                            "w-5 h-5 rounded-full border-2 mr-4 flex items-center justify-center flex-shrink-0",
                                            compressionLevel === lvl ? "border-[#E5322D]" : "border-gray-300 dark:border-slate-600"
                                        )}>
                                            {compressionLevel === lvl && <div className="w-2.5 h-2.5 rounded-full bg-[#E5322D]" />}
                                        </div>
                                        <div>
                                            <div className="font-bold text-gray-800 dark:text-gray-100 text-sm sm:text-base">{COMPRESSION_SETTINGS[lvl].label}</div>
                                            <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">{COMPRESSION_SETTINGS[lvl].desc}</div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex-1 flex flex-col justify-between border-t md:border-t-0 md:border-l border-gray-100 dark:border-slate-800 md:pl-8 pt-6 md:pt-0">
                            <div>
                                <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-2">Selected File</h3>
                                <div className="bg-gray-50 dark:bg-slate-800 p-4 rounded-lg flex items-center gap-3 mb-4">
                                    <div className="bg-white dark:bg-slate-700 p-2 rounded shadow-sm text-[#E5322D]">
                                        <Minimize2 size={24} />
                                    </div>
                                    <div className="truncate">
                                        <div className="font-medium text-gray-900 dark:text-gray-100 truncate">{file.name}</div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400">{(file.size / 1024 / 1024).toFixed(2)} MB</div>
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-sm text-gray-600 dark:text-gray-400">Estimated Final Size:</span>
                                        <span className="text-sm font-bold text-[#E5322D]">
                                            ~{((file.size * COMPRESSION_SETTINGS[compressionLevel].estimatedRatio) / 1024 / 1024).toFixed(2)} MB
                                        </span>
                                    </div>
                                    <div className="w-full bg-gray-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                                        <div
                                            className="bg-[#E5322D] h-full transition-all duration-300"
                                            style={{ width: `${COMPRESSION_SETTINGS[compressionLevel].estimatedRatio * 100}%` }}
                                        />
                                    </div>
                                </div>

                                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-100 dark:border-yellow-900/30 rounded-lg p-3 text-xs text-yellow-800 dark:text-yellow-200 flex items-start gap-2 mb-4">
                                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                                    <p>Note: This tool uses client-side visual compression. The PDF will be flattened into images. Select text might not be preserved.</p>
                                </div>
                            </div>

                            <button
                                onClick={handleCompress}
                                disabled={isProcessing}
                                className="w-full bg-[#E5322D] hover:bg-[#d42c27] text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-red-900/20 transition-all hover:-translate-y-1 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {isProcessing ? (
                                    <><Loader2 className="animate-spin" /> Compressing {progress}%...</>
                                ) : (
                                    <>Compress PDF <ArrowRight size={20} strokeWidth={3} /></>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </ToolLayout>
    );
}
