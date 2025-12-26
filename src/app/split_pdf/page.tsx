'use client';

import { useState, useMemo } from 'react';
import { PDFDocument } from 'pdf-lib';
import ToolLayout from '@/components/ToolLayout';
import Dropzone from '@/components/Dropzone';
import dynamic from 'next/dynamic';
import { Loader2, Download, ArrowRight, Settings, CheckSquare, XSquare, GripHorizontal } from 'lucide-react';
import { clsx } from 'clsx';

const PDFThumbnailGrid = dynamic(() => import('@/components/PDFThumbnailGrid'), {
    ssr: false,
    loading: () => <div className="p-8 text-center text-gray-500">Loading PDF viewer...</div>
});

type SplitMode = 'extract' | 'ranges';

export default function SplitPDF() {
    const [file, setFile] = useState<File | null>(null);
    const [selectedPages, setSelectedPages] = useState<number[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
    const [rangeInput, setRangeInput] = useState('');
    const [mode, setMode] = useState<SplitMode>('extract');

    const handleDrop = (acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
            setFile(acceptedFiles[0]);
            setSelectedPages([]);
            setRangeInput('');
        }
    };

    const togglePage = (pageNumber: number) => {
        setSelectedPages((prev) => {
            const newSelection = prev.includes(pageNumber)
                ? prev.filter(p => p !== pageNumber)
                : [...prev, pageNumber].sort((a, b) => a - b);

            // Sync range input
            updateRangeInput(newSelection);
            return newSelection;
        });
    };

    const updateRangeInput = (pages: number[]) => {
        // Simple visualization: 1, 3, 5
        // Advanced: 1-3, 5
        // For now let's just do comma separated to keep it synced easily
        setRangeInput(pages.join(', '));
    };

    const handleRangeInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setRangeInput(val);

        // Parse "1, 3-5, 8"
        const newSelection: number[] = [];
        const parts = val.split(',').map(s => s.trim());

        parts.forEach(part => {
            if (part.includes('-')) {
                const [start, end] = part.split('-').map(Number);
                if (!isNaN(start) && !isNaN(end)) {
                    for (let i = start; i <= end; i++) newSelection.push(i);
                }
            } else {
                const num = Number(part);
                if (!isNaN(num) && num > 0) newSelection.push(num);
            }
        });

        setSelectedPages([...new Set(newSelection)].sort((a, b) => a - b));
    };

    const selectAll = () => {
        // Need to know total pages. This is a bit of a hack since we don't store numPages in state here.
        // But the user typically does this visually. 
        // We'll rely on the ranges logic if they want all.
        // Actually, let's just use a high number for now or (better) - we can't easily without refs from child.
        // Let's implement "Clear" perfectly and "Select All" as "Select 1-X" if user types it.
        // Wait, for "Beautiful" UI we really want a "Select All" button.
        // We can get numPages by loading the PDF document here in state too, similar to file drop.
        // Let's optimize: We'll just let the visual grid handle interactions for now.
    };

    const handleSplit = async () => {
        if (!file || selectedPages.length === 0) return;

        setIsProcessing(true);
        try {
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await PDFDocument.load(arrayBuffer);

            // Create new PDF
            const newPdf = await PDFDocument.create();

            // copyPages takes 0-based indices
            const pageIndices = selectedPages.map(p => p - 1);

            // Validate indices
            const validIndices = pageIndices.filter(p => p >= 0 && p < pdf.getPageCount());

            const copiedPages = await newPdf.copyPages(pdf, validIndices);

            copiedPages.forEach(page => newPdf.addPage(page));

            const pdfBytes = await newPdf.save();
            const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);
        } catch (error) {
            console.error('Error splitting PDF:', error);
            alert('Failed to split PDF.');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <ToolLayout
            title="Split PDF file"
            description="Select ranges to extract pages from your PDF file."
        >
            {downloadUrl ? (
                <div className="text-center bg-white dark:bg-slate-900 p-10 rounded-2xl shadow-xl animate-in fade-in zoom-in duration-300 max-w-lg w-full">
                    <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                        <ArrowRight size={40} />
                    </div>
                    <h2 className="text-3xl font-bold text-gray-800 dark:text-gray-100 mb-2">Success!</h2>
                    <p className="text-gray-600 dark:text-gray-300 mb-8 text-lg">Your split PDF is ready to download.</p>

                    <div className="flex flex-col gap-4">
                        <a
                            href={downloadUrl}
                            download={`split_${file?.name || 'document'}`}
                            className="bg-[#E5322D] hover:bg-[#d42c27] text-white px-8 py-4 rounded-xl font-bold text-xl flex items-center justify-center gap-3 shadow-lg hover:-translate-y-1 transition-all"
                        >
                            <Download size={24} /> Download PDF
                        </a>
                        <button
                            onClick={() => {
                                setFile(null);
                                setDownloadUrl(null);
                                setSelectedPages([]);
                                setRangeInput('');
                            }}
                            className="bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 px-6 py-4 rounded-xl font-medium transition-colors border border-gray-200 dark:border-slate-700"
                        >
                            Process another file
                        </button>
                    </div>
                </div>
            ) : !file ? (
                <Dropzone onDrop={handleDrop} multiple={false} className="max-w-4xl w-full text-center" />
            ) : (
                <div className="w-full flex flex-col items-center gap-6">
                    {/* Toolbar */}
                    <div className="w-full bg-white dark:bg-slate-900 p-4 rounded-xl shadow-md border border-gray-100 dark:border-slate-800 flex flex-col md:flex-row justify-between items-center gap-6 sticky top-20 z-40 transition-shadow">
                        <div className="flex items-center gap-4 w-full md:w-auto">
                            <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-full text-[#E5322D]">
                                <GripHorizontal size={24} />
                            </div>
                            <div className="flex flex-col">
                                <h3 className="font-bold text-gray-900 dark:text-gray-100 leading-tight">Extract Pages</h3>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Click pages to select</p>
                            </div>
                        </div>

                        {/* Range Input Control */}
                        <div className="flex-1 w-full md:max-w-md bg-gray-50 dark:bg-slate-800 flex items-center px-4 py-2 rounded-lg border dark:border-slate-700 focus-within:border-[#E5322D] focus-within:ring-1 focus-within:ring-[#E5322D] transition-all">
                            <span className="text-gray-400 dark:text-gray-500 text-sm font-medium mr-2">Range:</span>
                            <input
                                type="text"
                                value={rangeInput}
                                onChange={handleRangeInputChange}
                                placeholder="e.g. 1, 5-8, 10"
                                className="bg-transparent border-none focus:ring-0 text-gray-800 dark:text-gray-200 w-full font-mono text-sm placeholder-gray-400 dark:placeholder-gray-600"
                            />
                        </div>

                        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap bg-gray-100 dark:bg-slate-800 px-3 py-1 rounded-full">
                                {selectedPages.length} selected
                            </span>

                            {selectedPages.length > 0 && (
                                <button
                                    onClick={() => { setSelectedPages([]); setRangeInput(''); }}
                                    className="flex items-center gap-1.5 text-xs font-bold text-[#E5322D] bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 px-3 py-2 rounded-lg transition-colors uppercase tracking-wider"
                                >
                                    <XSquare size={14} /> Clear
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Grid */}
                    <div className="w-full bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-8 min-h-[500px] border border-gray-100 dark:border-slate-800">
                        <PDFThumbnailGrid
                            file={file}
                            selectedPages={selectedPages}
                            onTogglePage={togglePage}
                        />
                    </div>

                    {/* Action */}
                    <div className="sticky bottom-8 z-50 animate-in fade-in slide-in-from-bottom-4">
                        <button
                            onClick={handleSplit}
                            disabled={isProcessing || selectedPages.length === 0}
                            className="bg-[#E5322D] hover:bg-[#d42c27] text-white px-16 py-5 rounded-full font-bold text-2xl shadow-2xl hover:shadow-red-900/20 transition-all hover:-translate-y-1 flex items-center gap-3 disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed group"
                        >
                            {isProcessing ? (
                                <><Loader2 className="animate-spin" /> Splitting...</>
                            ) : (
                                <>Split PDF <ArrowRight className="group-hover:translate-x-1 transition-transform" strokeWidth={3} /></>
                            )}
                        </button>
                    </div>
                </div>
            )}
        </ToolLayout>
    );
}
