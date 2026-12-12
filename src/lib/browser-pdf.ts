import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';

export async function openPdf(file: Blob): Promise<PDFDocumentProxy> {
    const pdfjs = await import('pdfjs-dist');
    if (!pdfjs.GlobalWorkerOptions.workerSrc) pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
    try {
        return await task.promise;
    } catch (error) {
        await task.destroy();
        throw error;
    }
}

export async function renderPage(page: PDFPageProxy, preferredScale: number) {
    const original = page.getViewport({ scale: 1 });
    const scale = Math.min(preferredScale, 3600 / Math.max(original.width, original.height));
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(viewport.width));
    canvas.height = Math.max(1, Math.ceil(viewport.height));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not render this page.');
    await page.render({ canvas, canvasContext: context, viewport, background: '#ffffff' }).promise;
    return canvas;
}

export async function pageText(page: PDFPageProxy) {
    const content = await page.getTextContent();
    return content.items.filter(item => 'str' in item).map(item => item.str + (item.hasEOL ? '\n' : ' ')).join('').trim();
}

export function encodeCanvas(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
    return new Promise((resolve, reject) => canvas.toBlob(blob => {
        if (blob?.type === type) resolve(blob);
        else reject(new Error('This browser could not encode the selected image format.'));
    }, type, quality));
}
