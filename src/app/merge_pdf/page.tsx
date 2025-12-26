'use client';

import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import ToolLayout from '@/components/ToolLayout';
import Dropzone from '@/components/Dropzone';
import dynamic from 'next/dynamic';
const PDFCoverThumbnail = dynamic(() => import('@/components/PDFCoverThumbnail'), { ssr: false });
import { Reorder, motion, AnimatePresence } from 'framer-motion';
import { X, Download, ArrowRight, Loader2, FileText } from 'lucide-react';

export default function MergePDF() {
    const [files, setFiles] = useState<File[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

    const handleDrop = (acceptedFiles: File[]) => {
        setFiles((prev) => [...prev, ...acceptedFiles]);
    };

    const removeFile = (indexToRemove: number) => {
        setFiles((prev) => prev.filter((_, index) => index !== indexToRemove));
    };

    const handleMerge = async () => {
        if (files.length === 0) return;

        setIsProcessing(true);
        try {
            const mergedPdf = await PDFDocument.create();

            for (const file of files) {
                const arrayBuffer = await file.arrayBuffer();
                const pdf = await PDFDocument.load(arrayBuffer);
                const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
                copiedPages.forEach((page) => mergedPdf.addPage(page));
            }

            const pdfBytes = await mergedPdf.save();
            const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);
        } catch (error) {
            console.error('Error merging PDFs:', error);
            alert('Failed to merge PDFs. Please maintain valid PDF files.');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <ToolLayout
            title="Merge PDF files"
            description="Combine PDFs in the order you want with the easiest PDF merger available."
        >
            {downloadUrl ? (
                <div className="text-center bg-white dark:bg-slate-900 p-10 rounded-2xl shadow-xl animate-in fade-in zoom-in duration-300 max-w-lg w-full mx-auto">
                    <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                        <ArrowRight size={40} />
                    </div>
                    <h2 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">PDFs Merged!</h2>
                    <p className="text-gray-600 dark:text-gray-300 mb-8 text-lg">Your merged PDF is ready to download.</p>

                    <div className="flex flex-col gap-4">
                        <a
                            href={downloadUrl}
                            download="merged_document.pdf"
                            className="bg-[#E5322D] hover:bg-[#d42c27] text-white px-8 py-4 rounded-xl font-bold text-xl flex items-center justify-center gap-3 shadow-lg hover:-translate-y-1 transition-all"
                        >
                            <Download size={24} /> Download Merged PDF
                        </a>

                        <button
                            onClick={() => {
                                setFiles([]);
                                setDownloadUrl(null);
                            }}
                            className="bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 px-6 py-4 rounded-xl font-medium transition-colors border border-gray-200 dark:border-slate-700"
                        >
                            Merge More Files
                        </button>
                    </div>
                </div>
            ) : files.length === 0 ? (
                <div className="group w-full max-w-5xl mx-auto flex justify-center">
                    <Dropzone
                        onDrop={handleDrop}
                        className="max-w-4xl w-full text-center"
                    />
                </div>
            ) : (
                <div className="w-full flex flex-col items-center gap-8">
                    {/* Sticky Toolbar */}
                    <div className="w-full bg-white dark:bg-slate-900 p-4 rounded-xl shadow-md border border-gray-100 dark:border-slate-800 flex flex-col md:flex-row justify-between items-center gap-6 sticky top-20 z-40 transition-shadow">
                        <div className="flex items-center gap-4 w-full md:w-auto">
                            <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-full text-[#E5322D]">
                                <FileText size={24} />
                            </div>
                            <div className="flex flex-col">
                                <h3 className="font-bold text-gray-900 dark:text-white leading-tight">Merge Order</h3>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Drag to reorder files</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap bg-gray-100 dark:bg-slate-800 px-3 py-1 rounded-full">
                                {files.length} files selected
                            </span>
                            <div className="scale-90 origin-right">
                                <Dropzone onDrop={handleDrop} className="!w-auto !h-auto !bg-gray-50 hover:!bg-white dark:!bg-slate-800 dark:hover:!bg-slate-700 !border-2 !border-dashed !border-gray-200 dark:!border-slate-700 hover:!border-[#E5322D] dark:hover:!border-[#E5322D] !text-gray-600 hover:!text-[#E5322D] dark:!text-gray-400 dark:hover:!text-[#E5322D] !px-8 !py-2 !rounded-lg !shadow-none transition-colors !min-h-0" />
                            </div>
                        </div>
                    </div>

                    {/* Grid Files */}
                    <div className="w-full bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-8 min-h-[500px] border border-gray-100 dark:border-slate-800 mb-20">
                        <Reorder.Group
                            axis="y"
                            values={files}
                            onReorder={setFiles}
                            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6"
                        >
                            <AnimatePresence>
                                {files.map((file, index) => (
                                    <Reorder.Item
                                        key={`${file.name}-${index}`}
                                        value={file}
                                        className="relative cursor-grab active:cursor-grabbing group"
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.2 } }}
                                        whileHover={{ scale: 1.05, zIndex: 10 }}
                                        whileDrag={{ scale: 1.1, cursor: 'grabbing', zIndex: 50 }}
                                    >
                                        <div className="flex flex-col items-center transition-all duration-200">
                                            <div className="relative rounded-lg overflow-hidden border-2 border-gray-100 dark:border-slate-700 shadow-sm transition-all duration-200 w-full aspect-[1/1.4] bg-gray-100 dark:bg-slate-800 flex items-center justify-center hover:shadow-md hover:border-gray-300 dark:hover:border-slate-500">
                                                <PDFCoverThumbnail file={file} className="w-full h-full object-contain" />

                                                {/* Remove Button */}
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); removeFile(index); }}
                                                    className="absolute top-2 right-2 bg-white dark:bg-slate-700 text-gray-400 dark:text-gray-300 border border-gray-200 dark:border-slate-600 rounded-full p-1.5 shadow-sm opacity-0 group-hover:opacity-100 transition-all hover:bg-[#E5322D] hover:text-white hover:scale-110 z-20"
                                                >
                                                    <X size={14} strokeWidth={2.5} />
                                                </button>

                                                {/* Index Badge */}
                                                <div className="absolute top-2 left-2 bg-gray-900/80 dark:bg-black/80 text-white text-[10px] font-bold w-6 h-6 flex items-center justify-center rounded-full backdrop-blur-sm z-10">
                                                    {index + 1}
                                                </div>
                                            </div>
                                            <p className="mt-2 text-sm font-medium text-gray-600 dark:text-gray-400 truncate w-full text-center px-1">
                                                {file.name}
                                            </p>
                                        </div>
                                    </Reorder.Item>
                                ))}
                            </AnimatePresence>
                        </Reorder.Group>
                    </div>

                    {/* Sticky Bottom Action */}
                    <div className="sticky bottom-8 z-50 animate-in fade-in slide-in-from-bottom-4">
                        <button
                            onClick={handleMerge}
                            disabled={isProcessing}
                            className="bg-[#E5322D] hover:bg-[#d42c27] text-white px-16 py-5 rounded-full font-bold text-2xl shadow-2xl hover:shadow-red-900/20 transition-all hover:-translate-y-1 flex items-center gap-3 disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed group"
                        >
                            {isProcessing ? (
                                <><Loader2 className="animate-spin" /> Merging...</>
                            ) : (
                                <>Merge PDF <ArrowRight className="group-hover:translate-x-1 transition-transform" strokeWidth={3} /></>
                            )}
                        </button>
                    </div>
                </div>
            )}
        </ToolLayout>
    );
}
