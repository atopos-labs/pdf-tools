export const pdfOfficeFormats = {
    docx: { title: 'PDF to Word', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
    xlsx: { title: 'PDF to Excel', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
    pptx: { title: 'PDF to PowerPoint', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' },
    doc: { title: 'PDF to Word', mime: 'application/msword' },
    ppt: { title: 'PDF to PowerPoint', mime: 'application/vnd.ms-powerpoint' },
} as const;

export type PdfOfficeFormat = keyof typeof pdfOfficeFormats;
export type ModernOfficeFormat = Extract<PdfOfficeFormat, 'docx' | 'xlsx' | 'pptx'>;

export function isPdfOfficeFormat(format: string | null): format is PdfOfficeFormat {
    return format !== null && Object.hasOwn(pdfOfficeFormats, format);
}
