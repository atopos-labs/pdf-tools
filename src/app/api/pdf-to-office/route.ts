import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isPdfOfficeFormat, pdfOfficeFormats } from '@/lib/pdf-office-formats';
import { runNative, withTemporaryFiles } from '@/lib/server/native';
import { readUpload, UploadError } from '@/lib/server/upload';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function GET() {
    return Response.json({
        available: Boolean(process.env.APRYSE_DOCPUB_PATH && process.env.APRYSE_LICENSE_KEY),
        ocr: Boolean(process.env.OCRMYPDF_PATH),
        legacy: Boolean(process.env.SOFFICE_PATH),
    });
}

export async function POST(request: Request) {
    const docpub = process.env.APRYSE_DOCPUB_PATH;
    const license = process.env.APRYSE_LICENSE_KEY;
    if (!docpub || !license) return Response.json({ error: 'PDF to Office is unavailable on this server.' }, { status: 503 });

    const query = new URL(request.url).searchParams;
    const format = query.get('format');
    if (!isPdfOfficeFormat(format)) {
        return Response.json({ error: 'Unsupported Office format.' }, { status: 400 });
    }

    const ocr = query.get('ocr') === 'true';
    const ocrPath = process.env.OCRMYPDF_PATH;
    const legacy = format === 'doc' || format === 'ppt';
    const soffice = process.env.SOFFICE_PATH;
    if ((ocr && !ocrPath) || (legacy && !soffice)) {
        return Response.json({ error: 'This conversion option is unavailable on this server.' }, { status: 503 });
    }

    try {
        const { bytes } = await readUpload(request, ['pdf'], 32 * 1024 * 1024);
        if (!bytes.subarray(0, 1024).includes('%PDF-')) throw new UploadError('Choose a valid PDF.', 415);

        const file = await withTemporaryFiles(async directory => {
            let input = join(directory, 'input.pdf');
            await writeFile(input, bytes);
            if (ocr && ocrPath) {
                const searchable = join(directory, 'searchable.pdf');
                await runNative(ocrPath, ['--skip-text', '--output-type', 'pdf', '--optimize', '0', input, searchable], 120_000);
                input = searchable;
            }

            const output = join(directory, 'output');
            await mkdir(output);
            const modern = format === 'doc' ? 'docx' : format === 'ppt' ? 'pptx' : format;
            await runNative(docpub, ['-f', modern, '-o', output, input, '--lic_key', license], 120_000);

            const entry = (await readdir(output)).find(name => name.toLowerCase().endsWith('.' + modern));
            if (!entry) throw new Error('Missing converted document.');

            let result = join(output, entry);
            if (legacy && soffice) {
                const profile = pathToFileURL(join(directory, 'libreoffice-profile')).href;
                const filter = format === 'doc' ? 'doc:MS Word 97' : 'ppt:MS PowerPoint 97';
                await runNative(soffice, ['-env:UserInstallation=' + profile, '--headless', '--convert-to', filter, '--outdir', directory, result], 60_000);
                result = join(directory, entry.slice(0, -(modern.length + 1)) + '.' + format);
            }

            if ((await stat(result)).size > 128 * 1024 * 1024) {
                throw new UploadError('The converted document is too large to download.', 413);
            }
            const data = await readFile(result);
            const header = legacy ? 'd0cf11e0' : '504b0304';
            if (data.subarray(0, 4).toString('hex') !== header) throw new Error('Invalid converted document.');
            return data;
        });

        return new Response(new Uint8Array(file), {
            headers: { 'Content-Type': pdfOfficeFormats[format].mime, 'Cache-Control': 'no-store' },
        });
    } catch (error) {
        if (error instanceof UploadError) return Response.json({ error: error.message }, { status: error.status });
        if (error instanceof Error && (error as NodeJS.ErrnoException).code === 'ENOENT') {
            return Response.json({ error: 'The conversion engine is unavailable or did not produce an output file.' }, { status: 503 });
        }
        return Response.json({ error: 'Conversion failed. Check that the PDF is unlocked and try again.' }, { status: 422 });
    }
}
