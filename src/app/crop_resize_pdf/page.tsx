'use client';

import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import PdfAction, { inputStyle } from '@/components/PdfAction';

export default function CropResizePdf() {
    const [mode, setMode] = useState('crop');
    return (
        <PdfAction title="Crop & Resize PDF" description="Trim page edges or scale every page and its contents."
            action={async ([file], fields) => {
                const pdf = await PDFDocument.load(await file.arrayBuffer());
                for (const page of pdf.getPages()) {
                    if (fields.get('mode') === 'resize') {
                        const scale = Number(fields.get('scale')) / 100;
                        page.scale(scale, scale);
                        continue;
                    }
                    const box = page.getCropBox();
                    const left = Number(fields.get('left'));
                    const right = Number(fields.get('right'));
                    const bottom = Number(fields.get('bottom'));
                    const top = Number(fields.get('top'));
                    if (left + right >= box.width || bottom + top >= box.height) {
                        throw new Error('Crop margins exceed the dimensions of a page.');
                    }
                    page.setCropBox(box.x + left, box.y + bottom, box.width - left - right, box.height - bottom - top);
                }
                return { blob: new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' }),
                    name: file.name.replace(/\.pdf$/i, '') + '-' + mode + '.pdf' };
            }}>
            <label>Operation
                <select name="mode" className={inputStyle} value={mode} onChange={event => setMode(event.target.value)}>
                    <option value="crop">Crop page bounds</option><option value="resize">Scale pages</option>
                </select>
            </label>
            {mode === 'crop' ? <>
                {['left', 'right', 'top', 'bottom'].map(side => <label key={side} className="capitalize">{side} crop (pt)
                    <input name={side} type="number" min="0" max="10000" step="0.1" defaultValue="12" required className={inputStyle} />
                </label>)}
                <p className="text-sm sm:col-span-2">Margins are measured before page rotation. Use Redact &amp; Sanitize to permanently remove content.</p>
            </> : <label>Scale (%)
                <input name="scale" type="number" min="10" max="400" defaultValue="100" required className={inputStyle} />
            </label>}
        </PdfAction>
    );
}
