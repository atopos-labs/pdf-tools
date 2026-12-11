'use client';

import { useState } from 'react';
import { degrees, PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import Dropzone from '@/components/Dropzone';
import ToolLayout from '@/components/ToolLayout';
import { downloadFile } from '@/lib/browser-download';

const field = 'block w-full rounded-md border border-gray-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800';
type Position = 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export default function Watermark() {
    const [file, setFile] = useState<File | null>(null);
    const [kind, setKind] = useState<'text' | 'image'>('text');
    const [text, setText] = useState('');
    const [image, setImage] = useState<File | null>(null);
    const [font, setFont] = useState(StandardFonts.Helvetica);
    const [size, setSize] = useState(44);
    const [opacity, setOpacity] = useState(30);
    const [position, setPosition] = useState<Position>('center');
    const [working, setWorking] = useState(false);
    const [error, setError] = useState('');

    async function watermark() {
        if (!file || working) return;
        setWorking(true);
        setError('');
        try {
            const pdf = await PDFDocument.load(await file.arrayBuffer());
            const watermarkText = text.trim();
            const textFont = kind === 'text' ? await pdf.embedFont(font) : null;
            const imageBytes = kind === 'image' && image ? await image.arrayBuffer() : null;
            const stamp = imageBytes && image
                ? (/\.png$/i.test(image.name) ? await pdf.embedPng(imageBytes) : await pdf.embedJpg(imageBytes))
                : null;
            if (!stamp && (!textFont || !watermarkText)) throw new Error('Choose a watermark.');

            const textWidth = textFont?.widthOfTextAtSize(watermarkText, size) ?? 0;
            for (const page of pdf.getPages()) {
                const box = page.getCropBox();
                const rotation = (page.getRotation().angle % 360 + 360) % 360;
                const sideways = rotation === 90 || rotation === 270;
                const visibleWidth = sideways ? box.height : box.width;
                const visibleHeight = sideways ? box.width : box.height;
                const padding = Math.min(24, visibleWidth / 10, visibleHeight / 10);
                const fit = Math.min(1, (visibleWidth - padding * 2) / Math.max(textWidth, 1), (visibleHeight - padding * 2) / size);
                const marks = stamp ? stamp.scaleToFit(visibleWidth * 0.45, visibleHeight * 0.3) : { width: textWidth * fit, height: size * fit };
                const left = position.endsWith('left') ? padding
                    : position.endsWith('right') ? visibleWidth - padding - marks.width
                    : (visibleWidth - marks.width) / 2;
                const bottom = position.startsWith('bottom') ? padding
                    : position.startsWith('top') ? visibleHeight - padding - marks.height
                    : (visibleHeight - marks.height) / 2;
                const [x, y] = rotation === 90 ? [box.width - bottom, left]
                    : rotation === 180 ? [box.width - left, box.height - bottom]
                    : rotation === 270 ? [bottom, box.height - left] : [left, bottom];
                const options = { x: x + box.x, y: y + box.y, opacity: opacity / 100, rotate: degrees(rotation) };
                if (stamp) page.drawImage(stamp, { ...options, ...marks });
                else if (textFont) page.drawText(watermarkText, { ...options, font: textFont, size: size * fit, color: rgb(0.1, 0.1, 0.1) });
            }

            downloadFile(new Blob([new Uint8Array(await pdf.save())], { type: 'application/pdf' }), 'watermarked_' + file.name);
        } catch (error) {
            setError(error instanceof Error && error.message.includes('WinAnsi')
                ? 'The selected font cannot display one or more characters. Use a PNG image for this watermark.'
                : 'The watermark could not be applied. Check the PDF and watermark file.');
        } finally {
            setWorking(false);
        }
    }

    return (
        <ToolLayout title="Watermark PDF" description="Place text or an image on every page.">
            {!file ? <Dropzone onDrop={files => setFile(files[0])} multiple={false} className="max-w-3xl" /> : (
                <form onSubmit={event => { event.preventDefault(); void watermark(); }}
                    className="w-full max-w-2xl space-y-4 rounded-2xl bg-white p-6 text-gray-900 shadow-xl dark:bg-slate-900 dark:text-white">
                    <p className="break-all font-semibold">{file.name}</p>
                    <fieldset disabled={working} className="grid gap-4 sm:grid-cols-2">
                        <label>Watermark type
                            <select className={field} value={kind} onChange={event => setKind(event.target.value as 'text' | 'image')}>
                                <option value="text">Text</option><option value="image">Image</option>
                            </select>
                        </label>
                        <label>Position
                            <select className={field} value={position} onChange={event => setPosition(event.target.value as Position)}>
                                <option value="center">Center</option><option value="top-left">Top left</option>
                                <option value="top-right">Top right</option><option value="bottom-left">Bottom left</option>
                                <option value="bottom-right">Bottom right</option>
                            </select>
                        </label>
                        {kind === 'text' ? (
                            <>
                                <label className="sm:col-span-2">Text
                                    <input className={field} value={text} onChange={event => setText(event.target.value)} required maxLength={150} />
                                </label>
                                <label>Font
                                    <select className={field} value={font} onChange={event => setFont(event.target.value as StandardFonts)}>
                                        <option value={StandardFonts.Helvetica}>Helvetica</option>
                                        <option value={StandardFonts.TimesRoman}>Times</option>
                                        <option value={StandardFonts.Courier}>Courier</option>
                                    </select>
                                </label>
                                <label>Font size (pt)
                                    <input className={field} type="number" required min="8" max="160" value={size}
                                        onChange={event => setSize(event.target.valueAsNumber)} />
                                </label>
                            </>
                        ) : (
                            <label className="sm:col-span-2">PNG or JPG
                                <input className={field} type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" required
                                    onChange={event => setImage(event.target.files?.[0] ?? null)} />
                            </label>
                        )}
                        <label>Opacity ({opacity}%)
                            <input className="block w-full" type="range" min="5" max="100" value={opacity}
                                onChange={event => setOpacity(event.target.valueAsNumber)} />
                        </label>
                    </fieldset>
                    {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
                    <div className="flex flex-wrap gap-3">
                        <button type="submit" disabled={working} className="rounded-xl bg-[#E5322D] px-5 py-3 font-bold text-white disabled:opacity-60">
                            {working ? 'Applying watermark…' : 'Download watermarked PDF'}
                        </button>
                        <button type="button" disabled={working} onClick={() => { setFile(null); setImage(null); setError(''); }}
                            className="rounded-xl border px-5 py-3 disabled:opacity-60">Choose another PDF</button>
                    </div>
                </form>
            )}
        </ToolLayout>
    );
}
