'use client';

import { useState } from 'react';
import ToolLayout from '@/components/ToolLayout';
import Dropzone from '@/components/Dropzone';
import { Loader2, Download, ArrowRight, FileText, AlertTriangle } from 'lucide-react';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import PdfToOffice from '@/components/PdfToOffice';

export default function PdfToWord() {
    const [serverConversion, setServerConversion] = useState(false);

    return (
        <>
            <div className="flex flex-wrap justify-center gap-3 px-4 pt-6">
                <button type="button" aria-pressed={!serverConversion} onClick={() => setServerConversion(false)}
                    className="rounded-xl border px-4 py-2 aria-pressed:bg-[#E5322D] aria-pressed:text-white">
                    Browser text export
                </button>
                <button type="button" aria-pressed={serverConversion} onClick={() => setServerConversion(true)}
                    className="rounded-xl border px-4 py-2 aria-pressed:bg-[#E5322D] aria-pressed:text-white">
                    Server conversion
                </button>
            </div>
            <div hidden={serverConversion}><PdfToWordText /></div>
            {serverConversion && <PdfToOffice format="docx" />}
        </>
    );
}

function PdfToWordText() {
    const [file, setFile] = useState<File | null>(null);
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

    const handleConvert = async () => {
        if (!file) return;

        setIsProcessing(true);
        setProgress(0);
        try {
            // Dynamically import pdfjs-dist
            const pdfjsLib = await import('pdfjs-dist');
            if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
                pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
            }

            const arrayBuffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

            const paragraphs: Paragraph[] = [];

            for (let i = 1; i <= pdf.numPages; i++) {
                setProgress(Math.round(((i - 1) / pdf.numPages) * 100));

                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();

                // 1. Sort items by Y (descending) then X (ascending)
                // This fixes the "drawing order" vs "reading order" issue
                const items = textContent.items.filter(item => 'str' in item).map(item => ({
                    str: item.str,
                    x: item.transform[4],
                    y: item.transform[5],
                    fontName: item.fontName,
                    fontSize: Math.abs(item.transform[0]),
                }));

                // Sort by Y position (top to bottom), then X (left to right)
                items.sort((a, b) => {
                    // Y tolerance of 5 units to group into lines
                    if (Math.abs(a.y - b.y) > 5) {
                        return b.y - a.y; // Higher Y is higher on page (usually)
                    }
                    return a.x - b.x;
                });

                // 2. Group into lines based on Y
                // We'll create a list of logical lines
                let currentY = -1;
                let currentLineRuns: TextRun[] = [];

                items.forEach(item => {
                    // Check if new line
                    if (currentY === -1 || Math.abs(item.y - currentY) > 5) { // 5 unit tolerance
                        // Push previous line
                        if (currentLineRuns.length > 0) {
                            paragraphs.push(new Paragraph({
                                children: currentLineRuns,
                                spacing: { after: 120 } // Minimal spacing
                            }));
                            currentLineRuns = [];
                        }
                        currentY = item.y;
                    }

                    if (item.str) {
                        const fontName = item.fontName ? item.fontName.toLowerCase() : '';
                        const isBold = fontName.includes('bold');
                        const isItalic = fontName.includes('italic');

                        // Add space if needed? Simple heuristic: we just add a trailing space.
                        // Accurate gap detection would require checking previous item width + x.
                        let text = item.str;
                        // Only add space if not empty to avoid huge gaps
                        if (text.trim().length > 0) text += ' ';

                        currentLineRuns.push(new TextRun({
                            text: text,
                            bold: isBold,
                            italics: isItalic,
                            // Docx uses half-points. 
                            // If PDF says 12, Docx needs 24.
                            // We clamp min size to 8pt (16 half-points) to be readable.
                            size: Math.max(item.fontSize * 2, 16),
                        }));
                    }
                });

                // Push last line of page
                if (currentLineRuns.length > 0) {
                    paragraphs.push(new Paragraph({
                        children: currentLineRuns,
                        spacing: { after: 120 }
                    }));
                }

                // Add page break if not last page? docx handles paging naturally usually, 
                // but we could enforce it. For now, let's just let it flow.
            }

            if (!paragraphs.length) {
                alert('This PDF has no selectable text. Use server conversion with OCR for scans.');
                return;
            }

            // Create Document
            const doc = new Document({
                sections: [{
                    properties: {},
                    children: paragraphs,
                }],
            });

            // Pack to Blob
            const blob = await Packer.toBlob(doc);
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);
            setProgress(100);

        } catch (error) {
            console.error('Error converting PDF to Word:', error);
            alert('Failed to convert PDF to Word.');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <ToolLayout
            title="PDF to Word"
            description="Convert your PDF files to editable Word documents (DOCX)."
        >
            {downloadUrl ? (
                <div className="text-center bg-white p-10 rounded-2xl shadow-xl animate-in fade-in zoom-in duration-300 max-w-lg w-full">
                    <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                        <FileText size={40} />
                    </div>
                    <h2 className="text-3xl font-bold text-gray-800 mb-2">Conversion Complete!</h2>
                    <p className="text-gray-600 mb-8 text-lg">Your Word document is ready.</p>

                    <div className="flex flex-col gap-4">
                        <a
                            href={downloadUrl}
                            download={`converted_${file?.name.replace('.pdf', '') || 'document'}.docx`}
                            className="bg-[#E5322D] hover:bg-[#d42c27] text-white px-8 py-4 rounded-xl font-bold text-xl flex items-center justify-center gap-3 shadow-lg hover:-translate-y-1 transition-all"
                        >
                            <Download size={24} /> Download WORD
                        </a>
                        <button
                            onClick={() => {
                                setFile(null);
                                setDownloadUrl(null);
                                setProgress(0);
                            }}
                            className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-4 rounded-xl font-medium transition-colors border border-gray-200"
                        >
                            Convert another file
                        </button>
                    </div>
                </div>
            ) : !file ? (
                <Dropzone onDrop={handleDrop} multiple={false} className="max-w-4xl w-full text-center" />
            ) : (
                <div className="w-full flex flex-col items-center gap-8 max-w-l">
                    <div className="w-full bg-white p-6 sm:p-8 rounded-2xl shadow-xl border border-gray-100">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="bg-red-50 p-3 rounded-lg text-[#E5322D]">
                                <FileText size={32} />
                            </div>
                            <div>
                                <h3 className="font-bold text-xl text-gray-900">{file.name}</h3>
                                <p className="text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                            </div>
                        </div>

                        <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-4 text-sm text-yellow-800 flex items-start gap-3 mb-6">
                            <AlertTriangle size={20} className="mt-0.5 shrink-0" />
                            <div>
                                <p className="font-bold mb-1">Text Extraction Mode</p>
                                <p>This tool extracts text and rebuilds the document. Complex formatting, tables, and images might not be perfectly preserved.</p>
                            </div>
                        </div>

                        <button
                            onClick={handleConvert}
                            disabled={isProcessing}
                            className="w-full bg-[#E5322D] hover:bg-[#d42c27] text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-red-900/20 transition-all hover:-translate-y-1 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {isProcessing ? (
                                <><Loader2 className="animate-spin" /> Converting {progress}%...</>
                            ) : (
                                <>Convert to Word <ArrowRight size={20} strokeWidth={3} /></>
                            )}
                        </button>
                    </div>
                </div>
            )}
        </ToolLayout>
    );
}
