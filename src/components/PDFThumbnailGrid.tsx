'use client';

import { useEffect, useState, useRef, memo } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

// IMPORTANT: Set this to a CDN for the worker
if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
}

interface PDFThumbnailGridProps {
    file: File;
    selectedPages: number[]; // 1-based indices
    onTogglePage: (pageIndex: number) => void;
}

export default function PDFThumbnailGrid({ file, selectedPages, onTogglePage }: PDFThumbnailGridProps) {
    const [numPages, setNumPages] = useState<number>(0);
    const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadPdf = async () => {
            try {
                setIsLoading(true);
                const arrayBuffer = await file.arrayBuffer();
                const loadedPdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
                setPdfDoc(loadedPdf);
                setNumPages(loadedPdf.numPages);
            } catch (error) {
                console.error("Failed to load PDF", error);
            } finally {
                setIsLoading(false);
            }
        };
        loadPdf();
    }, [file]);

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                <Loader2 className="w-10 h-10 animate-spin mb-4 text-[#E5322D]" />
                <p>Loading PDF pages...</p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6 p-4 w-full">
            {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => (
                <div
                    key={pageNum}
                    onClick={() => onTogglePage(pageNum)}
                    className={clsx(
                        "cursor-pointer relative group flex flex-col items-center transition-all duration-200",
                        "hover:scale-105"
                    )}
                >
                    <div className={clsx(
                        "relative rounded-lg overflow-hidden border-2 shadow-sm transition-all duration-200 w-full aspect-[1/1.4] bg-gray-100 dark:bg-slate-800 flex items-center justify-center",
                        selectedPages.includes(pageNum)
                            ? "border-[#E5322D] ring-4 ring-[#E5322D]/20 shadow-md"
                            : "border-transparent border-gray-200 dark:border-slate-700 hover:border-gray-400 dark:hover:border-slate-500 hover:shadow-md"
                    )}>
                        <PDFPageThumbnail pdf={pdfDoc} pageNumber={pageNum} />

                        {/* Overlay for not selected - subtle darken on hover */}
                        <div className={clsx(
                            "absolute inset-0 bg-black/5 transition-opacity duration-200",
                            selectedPages.includes(pageNum) ? "opacity-0" : "opacity-0 group-hover:opacity-10"
                        )} />

                        {/* Selection Checkmark Overlay */}
                        <div className={clsx(
                            "absolute top-3 right-3 w-6 h-6 rounded-full border-2 border-white/80 shadow-sm flex items-center justify-center text-xs text-white font-bold transition-all duration-200 z-10",
                            selectedPages.includes(pageNum) ? "bg-[#E5322D] scale-110" : "bg-black/20 hover:bg-black/40"
                        )}>
                            {selectedPages.includes(pageNum) && "✓"}
                        </div>
                    </div>

                    <span className={clsx(
                        "mt-2 text-sm font-medium transition-colors",
                        selectedPages.includes(pageNum) ? "text-[#E5322D] font-bold" : "text-gray-500 dark:text-gray-400"
                    )}>
                        Page {pageNum}
                    </span>
                </div>
            ))}
        </div>
    );
}

// Sub-component to render individual page
// Use memo to prevent re-rendering of canvas when selection changes
const PDFPageThumbnail = memo(function PDFPageThumbnail({ pdf, pageNumber }: { pdf: pdfjsLib.PDFDocumentProxy | null, pageNumber: number }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [rendered, setRendered] = useState(false);

    useEffect(() => {
        if (!pdf || !canvasRef.current || rendered) return;

        const renderPage = async () => {
            try {
                const page = await pdf.getPage(pageNumber);
                // Adjust scale for better resolution on high DPI screens, but keep small for performance
                const viewport = page.getViewport({ scale: 0.5 });
                const canvas = canvasRef.current;
                const context = canvas?.getContext('2d');

                if (canvas && context) {
                    canvas.height = viewport.height;
                    canvas.width = viewport.width;

                    const renderContext = {
                        canvasContext: context,
                        viewport: viewport,
                    };
                    await page.render(renderContext as any).promise;
                    setRendered(true);
                }
            } catch (err) {
                console.error(`Error rendering page ${pageNumber}`, err);
            }
        };
        renderPage();
    }, [pdf, pageNumber]); // Remove 'rendered' from dependency to allow retry? No, simpler is better.

    return <canvas ref={canvasRef} className="w-full h-full object-contain" />;
});
