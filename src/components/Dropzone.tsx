'use client';

import { useDropzone } from 'react-dropzone';
import { Upload, File } from 'lucide-react';
import { useCallback } from 'react';
import { clsx } from 'clsx';

interface DropzoneProps {
    onDrop: (files: File[]) => void;
    accept?: Record<string, string[]>;
    multiple?: boolean;
    className?: string;
}

export default function Dropzone({ onDrop, accept = { 'application/pdf': ['.pdf'] }, multiple = true, className }: DropzoneProps) {
    const handleDrop = useCallback((acceptedFiles: File[]) => {
        if (acceptedFiles?.length > 0) {
            onDrop(acceptedFiles);
        }
    }, [onDrop]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: handleDrop,
        accept,
        multiple
    });

    return (
        <div
            {...getRootProps()}
            className={clsx(
                "flex flex-col items-center justify-center w-full h-80 border-2 border-dashed rounded-xl cursor-pointer transition-colors duration-200 bg-white/60 dark:bg-slate-800/50",
                isDragActive ? "border-[#E5322D] bg-red-50 dark:bg-red-900/10" : "border-gray-300 dark:border-slate-700 hover:border-[#E5322D] hover:bg-white dark:hover:bg-slate-800",
                className
            )}
        >
            <input {...getInputProps()} />
            <div className="bg-[#E5322D] p-4 rounded-full mb-4 shadow-lg text-white">
                <Upload size={40} strokeWidth={2.5} />
                {/* Or we could use the specific icon SVG from ilovepdf if we wanted absolute clone, but lucide is good */}
            </div>
            <p className="text-xl sm:text-2xl font-medium text-gray-700 dark:text-gray-200 mb-2">
                {isDragActive ? "Drop PDF files here" : "Select PDF files"}
            </p>
            <p className="text-gray-500 text-sm mb-6">
                or drop PDF files here
            </p>
            <button suppressHydrationWarning={true} className="bg-[#E5322D] hover:bg-[#d42c27] text-white px-8 py-4 rounded-lg font-bold text-lg shadow-md transition-transform hover:scale-105 active:scale-95">
                Select PDF files
            </button>
        </div>
    );
}
