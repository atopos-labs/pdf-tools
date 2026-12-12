'use client';

import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import ToolLayout from '@/components/ToolLayout';
import Dropzone from '@/components/Dropzone';
import { Reorder } from 'framer-motion';
import { imageAccept, pngFrames } from '@/lib/browser-images';
import { X, Image as ImageIcon, Download, ArrowRight, Loader2 } from 'lucide-react';

export default function JpgToPdf() {
    const [files, setFiles] = useState<File[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
    const [orientation, setOrientation] = useState('image');
    const [margin, setMargin] = useState(0);

    const handleDrop = (acceptedFiles: File[]) => {
        setFiles((prev) => [...prev, ...acceptedFiles]);
    };

    const removeFile = (indexToRemove: number) => {
        setFiles((prev) => prev.filter((_, index) => index !== indexToRemove));
    };

    const handleConvert = async () => {
        if (files.length === 0 || isProcessing) return;

        setIsProcessing(true);
        try {
            const pdfDoc = await PDFDocument.create();

            function appendImage(image: Awaited<ReturnType<PDFDocument['embedPng']>>) {
                const [pageWidth, pageHeight] = orientation === 'image'
                    ? [image.width + margin * 2, image.height + margin * 2]
                    : orientation === 'landscape' ? [841.89, 595.28] : [595.28, 841.89];
                const scaled = image.scaleToFit(pageWidth - margin * 2, pageHeight - margin * 2);
                const page = pdfDoc.addPage([pageWidth, pageHeight]);
                page.drawImage(image, {
                    x: (pageWidth - scaled.width) / 2,
                    y: (pageHeight - scaled.height) / 2,
                    ...scaled,
                });
            }
            for (const file of files) {
                if (file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)) {
                    appendImage(await pdfDoc.embedJpg(await file.arrayBuffer()));
                } else if (file.type === 'image/png' || /\.png$/i.test(file.name)) {
                    appendImage(await pdfDoc.embedPng(await file.arrayBuffer()));
                } else {
                    for await (const frame of pngFrames(file)) appendImage(await pdfDoc.embedPng(frame));
                }
            }

            const pdfBytes = await pdfDoc.save();
            const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);
        } catch (error) {
            console.error('Error converting images:', error);
            alert(error instanceof Error ? error.message : 'Could not convert the selected images.');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <ToolLayout
            title="Images to PDF"
            description="Combine JPG, PNG, WebP, and TIFF files into one PDF with your preferred orientation and margins."
        >
            {downloadUrl ? (
                <div className="text-center bg-white p-8 rounded-xl shadow-lg animate-in fade-in zoom-in duration-300">
                    <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <ArrowRight size={32} />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">Images converted to PDF!</h2>
                    <p className="text-gray-600 mb-8">Download your new PDF document.</p>

                    <div className="flex gap-4">
                        <a
                            href={downloadUrl}
                            download="ilovepdf_converted.pdf"
                            className="bg-[#E5322D] hover:bg-[#d42c27] text-white px-8 py-4 rounded-lg font-bold text-lg flex items-center gap-2 shadow-xl hover:-translate-y-1 transition-all"
                        >
                            <Download size={24} /> Download PDF
                        </a>
                        <button
                            onClick={() => {
                                setFiles([]);
                                setDownloadUrl(null);
                            }}
                            className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-4 rounded-lg font-medium transition-colors"
                        >
                            Convert More
                        </button>
                    </div>
                </div>
            ) : files.length === 0 ? (
                <Dropzone
                    onDrop={handleDrop}
                    accept={imageAccept}
                    className="max-w-4xl w-full"
                />
            ) : (
                <div className="w-full flex flex-col items-center">
                    {/* Toolbar */}
                    <div className="w-full flex justify-between items-center mb-6 px-4">
                        <h3 className="text-white font-medium text-lg">{files.length} images selected</h3>
                        <Dropzone
                            onDrop={handleDrop}
                            accept={imageAccept}
                            className="!w-auto !h-auto !bg-[#E5322D] !border-none !text-white !p-2 !rounded-md"
                        />
                    </div>

                    {/* Grid of Files */}
                    <div className="w-full mb-8 overflow-x-auto pb-4">
                        <Reorder.Group
                            axis="x"
                            values={files}
                            onReorder={setFiles}
                            className="flex gap-4 justify-center min-w-max px-4"
                        >
                            {files.map((file, index) => (
                                <Reorder.Item
                                    key={`${file.name}-${index}`}
                                    value={file}
                                    className="relative cursor-grab active:cursor-grabbing group"
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                >
                                    <div className="w-40 h-52 bg-white rounded-lg shadow-md flex flex-col relative overflow-hidden transition-transform group-hover:scale-105">
                                        <div className="flex-1 flex items-center justify-center bg-gray-50 overflow-hidden">
                                            {/* Preview Image */}
                                            {/\.tiff?$/i.test(file.name) ? <ImageIcon aria-label="TIFF image" /> : <img
                                                src={URL.createObjectURL(file)}
                                                alt={file.name}
                                                className="w-full h-full object-cover"
                                                onLoad={(e) => URL.revokeObjectURL((e.target as HTMLImageElement).src)}
                                            />}
                                        </div>
                                        <div className="h-10 px-2 bg-white border-t flex items-center justify-center text-xs text-center text-gray-600 truncate">
                                            {file.name}
                                        </div>

                                        <button
                                            onClick={(e) => { e.stopPropagation(); removeFile(index); }}
                                            className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                </Reorder.Item>
                            ))}
                        </Reorder.Group>
                    </div>

                    <div className="mb-6 flex flex-wrap gap-4 rounded-2xl bg-white p-4 text-gray-900 shadow dark:bg-slate-900 dark:text-white">
                        <label>Page orientation
                            <select value={orientation} onChange={event => setOrientation(event.target.value)} disabled={isProcessing}
                                className="ml-2 rounded-md border bg-transparent px-2 py-1 dark:bg-slate-800">
                                <option value="image">Match image</option>
                                <option value="portrait">A4 portrait</option>
                                <option value="landscape">A4 landscape</option>
                            </select>
                        </label>
                        <label>Margins
                            <select value={margin} onChange={event => setMargin(Number(event.target.value))} disabled={isProcessing}
                                className="ml-2 rounded-md border bg-transparent px-2 py-1 dark:bg-slate-800">
                                <option value={0}>None</option><option value={12}>12 pt</option>
                                <option value={24}>24 pt</option><option value={36}>36 pt</option>
                            </select>
                        </label>
                    </div>
                    <button
                        onClick={handleConvert}
                        disabled={isProcessing}
                        className="bg-[#E5322D] hover:bg-[#d42c27] text-white px-12 py-5 rounded-lg font-bold text-2xl shadow-xl hover:shadow-2xl transition-all hover:-translate-y-1 flex items-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed sticky bottom-6"
                    >
                        {isProcessing ? (
                            <><Loader2 className="animate-spin" /> Converting Images...</>
                        ) : (
                            "Convert to PDF"
                        )}
                    </button>
                </div>
            )}
        </ToolLayout>
    );
}
