'use client';

import { PDFDocument, StandardFonts } from 'pdf-lib';
import PdfAction, { inputStyle } from '@/components/PdfAction';
import { stampPage } from '@/lib/page-layout';

export default function PageNumbers() {
    return <PdfAction title="Page Numbers, Headers & Footers" description="Add running page numbers, a header, or a footer."
        action={async ([file], fields) => {
            const pdf = await PDFDocument.load(await file.arrayBuffer());
            const font = await pdf.embedFont(StandardFonts.Helvetica);
            const start = Number(fields.get('start'));
            const header = String(fields.get('header') ?? '').trim();
            const footer = String(fields.get('footer') ?? '').trim();
            const numbering = fields.get('numbers');
            for (const [i, page] of pdf.getPages().entries()) {
                const label = String(start + i);
                stampPage(page, font, [header, numbering === 'top' ? label : ''].filter(Boolean).join(' · '), 'top');
                stampPage(page, font, [footer, numbering === 'bottom' ? label : ''].filter(Boolean).join(' · '), 'bottom');
            }
            return { blob: new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' }),
                name: file.name.replace(/\.pdf$/i, '') + '-numbered.pdf' };
        }}>
        <label>Page numbers
            <select name="numbers" className={inputStyle}>
                <option value="bottom">Footer</option><option value="top">Header</option><option value="off">Off</option>
            </select>
        </label>
        <label>Starting page number <input name="start" type="number" min="0" max="999999" defaultValue="1" required className={inputStyle} /></label>
        <label>Header text <input name="header" maxLength={150} className={inputStyle} /></label>
        <label>Footer text <input name="footer" maxLength={150} className={inputStyle} /></label>
    </PdfAction>;
}
