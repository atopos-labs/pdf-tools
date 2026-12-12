'use client';

import { PDFDocument } from 'pdf-lib';
import PdfAction from '@/components/PdfAction';
import { processPdf } from '@/lib/qpdf';

async function repair(file: File) {
    try {
        return await processPdf(file, { kind: 'repair' });
    } catch {
        try {
            const pdf = await PDFDocument.load(await file.arrayBuffer(), {
                throwOnInvalidObject: true,
                updateMetadata: false,
            });
            if (!pdf.getPageCount()) throw new Error('No pages recovered.');
            return new Blob([new Uint8Array(await pdf.save({ addDefaultPage: false }))], { type: 'application/pdf' });
        } catch {
            throw new Error('The PDF is locked or too damaged to recover its pages.');
        }
    }
}

export default function RepairPdf() {
    return <PdfAction title="Repair PDF" description="Recover readable pages by rebuilding a damaged PDF structure." label="Repair and download"
        action={async ([file]) => ({
            blob: await repair(file),
            name: file.name.replace(/\.pdf$/i, '') + '-repaired.pdf',
        })} />;
}
