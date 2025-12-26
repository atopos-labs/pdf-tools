'use client';

import { useEffect, useState, useRef, memo } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { Loader2, FileText } from 'lucide-react';

// Ensure worker is set
if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
}

interface PDFCoverThumbnailProps {
    file: File;
    className?: string;
}

const PDFCoverThumbnail = memo(function PDFCoverThumbnail({ file, className }: PDFCoverThumbnailProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        let isMounted = true;

        const loadAndRender = async () => {
            try {
                setIsLoading(true);
                setError(false);

                const arrayBuffer = await file.arrayBuffer();
                const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
                const page = await pdf.getPage(1);

                const viewport = page.getViewport({ scale: 0.5 }); // Thumbnail scale
                const canvas = canvasRef.current;

                if (canvas && isMounted) {
                    const context = canvas.getContext('2d');
                    if (context) {
                        canvas.height = viewport.height;
                        canvas.width = viewport.width;

                        await page.render({
                            canvasContext: context,
                            viewport: viewport
                        } as any).promise;
                    }
                }
            } catch (err) {
                console.error("Error rendering PDF thumbnail:", err);
                if (isMounted) setError(true);
            } finally {
                if (isMounted) setIsLoading(false);
            }
        };

        loadAndRender();

        return () => {
            isMounted = false;
        };
    }, [file]);

    if (error) {
        return (
            <div className={`flex items-center justify-center bg-gray-50 text-gray-400 ${className}`}>
                <FileText size={32} />
            </div>
        );
    }

    return (
        <div className={`relative overflow-hidden ${className}`}>
            {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-50 dark:bg-slate-800 z-10">
                    <Loader2 className="w-6 h-6 animate-spin text-gray-400 dark:text-gray-500" />
                </div>
            )}
            <canvas ref={canvasRef} className="w-full h-full object-contain" />
        </div>
    );
});

export default PDFCoverThumbnail;
