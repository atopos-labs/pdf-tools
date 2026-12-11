'use client';

import { useEffect, useState } from 'react';
import ToolLayout from '@/components/ToolLayout';
import Dropzone from '@/components/Dropzone';
import { Loader2, Download, ArrowRight, Image as ImageIcon, Archive } from 'lucide-react';
import JSZip from 'jszip';

function encodeJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
    return new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
            if (blob) resolve(blob);
            else reject(new Error('Could not encode the page as JPEG.'));
        }, 'image/jpeg', quality);
    });
}

export default function PdfToJpg() {
    const [file, setFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
    const [progress, setProgress] = useState(0);
    const [singleImage, setSingleImage] = useState<boolean>(false); // If single page PDF
    const [canExtractImages, setCanExtractImages] = useState(false);
    const [extractImages, setExtractImages] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/extract-images', { signal: controller.signal })
            .then(response => response.ok ? response.json() : null)
            .then(result => { if (result?.available) setCanExtractImages(true); })
            .catch(() => {});
        return () => controller.abort();
    }, []);

    useEffect(() => {
        if (downloadUrl) return () => URL.revokeObjectURL(downloadUrl);
    }, [downloadUrl]);

    const handleDrop = (acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
            setFile(acceptedFiles[0]);
            setDownloadUrl(null);
            setProgress(0);
            setSingleImage(false);
            setError('');
        }
    };

    const handleConvert = async () => {
        if (!file || isProcessing) return;

        setIsProcessing(true);
        setProgress(0);
        setError('');

        try {
            if (extractImages) {
                const response = await fetch('/api/extract-images?name=' + encodeURIComponent(file.name), {
                    method: 'POST',
                    body: file,
                });
                if (!response.ok) throw new Error((await response.json()).error ?? 'Image extraction failed.');
                setDownloadUrl(URL.createObjectURL(await response.blob()));
                setSingleImage(false);
                setProgress(100);
                return;
            }

            // Dynamic import
            const pdfjsLib = await import('pdfjs-dist');
            if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
                pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
            }

            const arrayBuffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

            const totalPages = pdf.numPages;

            // If only 1 page, we just download that image directly
            // If multiple, we create a ZIP

            if (totalPages === 1) {
                const page = await pdf.getPage(1);
                const viewport = page.getViewport({ scale: 2.0 }); // High quality

                const canvas = document.createElement('canvas');
                canvas.width = viewport.width;
                canvas.height = viewport.height;
                const context = canvas.getContext('2d');

                if (!context) throw new Error('Canvas context failed');

                await page.render({
                    canvas,
                    canvasContext: context,
                    viewport,
                }).promise;

                const blob = await encodeJpeg(canvas, 0.95);
                const url = URL.createObjectURL(blob);

                setDownloadUrl(url);
                setSingleImage(true);
                setProgress(100);
            } else {
                // Multiple pages -> ZIP
                const zip = new JSZip();

                for (let i = 1; i <= totalPages; i++) {
                    setProgress(Math.round(((i - 1) / totalPages) * 100));

                    const page = await pdf.getPage(i);
                    const viewport = page.getViewport({ scale: 2.0 }); // High quality w/ decent speed

                    const canvas = document.createElement('canvas');
                    canvas.width = viewport.width;
                    canvas.height = viewport.height;
                    const context = canvas.getContext('2d');

                    if (!context) throw new Error('Canvas context failed.');

                    await page.render({
                        canvas,
                        canvasContext: context,
                        viewport,
                    }).promise;

                    // Convert to blob
                    const blob = await encodeJpeg(canvas, 0.9);

                    // Add to zip
                    const fileName = `${file.name.replace('.pdf', '')}_page_${i}.jpg`;
                    zip.file(fileName, blob);
                }

                // Pack zip
                setProgress(95);
                const content = await zip.generateAsync({ type: 'blob' });
                const url = URL.createObjectURL(content);

                setDownloadUrl(url);
                setSingleImage(false);
                setProgress(100);
            }

        } catch (error) {
            setError(extractImages && error instanceof Error ? error.message : 'Failed to convert PDF.');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <ToolLayout
            title="PDF to JPG"
            description="Convert each PDF page into a JPG or extract all images contained in a PDF."
        >
            {downloadUrl ? (
                <div className="text-center bg-white p-10 rounded-2xl shadow-xl animate-in fade-in zoom-in duration-300 max-w-lg w-full">
                    <div className="w-20 h-20 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                        {singleImage ? <ImageIcon size={40} /> : <Archive size={40} />}
                    </div>
                    <h2 className="text-3xl font-bold text-gray-800 mb-2">Conversion Complete!</h2>
                    <p className="text-gray-600 mb-8 text-lg">Your images are ready to download.</p>

                    <div className="flex flex-col gap-4">
                        <a
                            href={downloadUrl}
                            download={singleImage ? `${file?.name.replace('.pdf', '')}.jpg` : `${file?.name.replace('.pdf', '')}_images.zip`}
                            className="bg-[#E5322D] hover:bg-[#d42c27] text-white px-8 py-4 rounded-xl font-bold text-xl flex items-center justify-center gap-3 shadow-lg hover:-translate-y-1 transition-all"
                        >
                            <Download size={24} /> {singleImage ? 'Download JPG Image' : 'Download Images as ZIP'}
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
                                <ImageIcon size={32} />
                            </div>
                            <div>
                                <h3 className="font-bold text-xl text-gray-900">{file.name}</h3>
                                <p className="text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                            </div>
                        </div>

                        {canExtractImages && (
                            <label className="mb-4 block text-sm text-gray-800">
                                Output
                                <select value={extractImages ? 'embedded' : 'pages'} disabled={isProcessing}
                                    onChange={event => setExtractImages(event.target.value === 'embedded')}
                                    className="mt-1 block w-full rounded-lg border bg-white px-3 py-2">
                                    <option value="pages">Render pages as JPG</option>
                                    <option value="embedded">Extract embedded images (ZIP)</option>
                                </select>
                            </label>
                        )}
                        {extractImages && <p className="mb-4 text-sm text-gray-600">This option uploads the PDF to this server for processing.</p>}
                        {error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}
                        <button
                            onClick={handleConvert}
                            disabled={isProcessing}
                            className="w-full bg-[#E5322D] hover:bg-[#d42c27] text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-red-900/20 transition-all hover:-translate-y-1 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {isProcessing ? (
                                <><Loader2 className="animate-spin" /> {extractImages ? 'Extracting…' : 'Converting ' + progress + '%…'}</>
                            ) : (
                                <>{extractImages ? 'Extract images' : 'Convert to JPG'} <ArrowRight size={20} strokeWidth={3} /></>
                            )}
                        </button>
                    </div>
                </div>
            )}
        </ToolLayout>
    );
}
