import { degrees, type PDFPage, type PDFFont } from 'pdf-lib';

export function displayPage(page: PDFPage) {
    const box = page.getCropBox();
    const angle = (page.getRotation().angle % 360 + 360) % 360;
    const sideways = angle === 90 || angle === 270;
    return {
        width: sideways ? box.height : box.width,
        height: sideways ? box.width : box.height,
        position(left: number, bottom: number) {
            const [x, y] = angle === 90 ? [box.width - bottom, left]
                : angle === 180 ? [box.width - left, box.height - bottom]
                : angle === 270 ? [bottom, box.height - left] : [left, bottom];
            return { x: x + box.x, y: y + box.y, rotate: degrees(angle) };
        },
    };
}

export function stampPage(page: PDFPage, font: PDFFont, text: string, edge: 'top' | 'bottom', opacity = 1) {
    if (!text) return;
    const visible = displayPage(page);
    const inset = Math.min(24, visible.width / 10, visible.height / 10);
    const size = Math.min(12, (visible.width - 2 * inset) / font.widthOfTextAtSize(text, 1), visible.height / 4);
    const width = font.widthOfTextAtSize(text, size);
    const y = edge === 'top' ? visible.height - inset - size : inset;
    page.drawText(text, { ...visible.position((visible.width - width) / 2, y), size, font, opacity });
}
