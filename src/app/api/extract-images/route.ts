import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import JSZip from 'jszip';
import { runNative, withTemporaryFiles } from '@/lib/server/native';
import { readUpload, UploadError } from '@/lib/server/upload';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const inputLimit = 32 * 1024 * 1024;
const outputLimit = 128 * 1024 * 1024;

export function GET() {
    return Response.json({ available: Boolean(process.env.POPPLER_PDFIMAGES_PATH) });
}

export async function POST(request: Request) {
    const executable = process.env.POPPLER_PDFIMAGES_PATH;
    if (!executable) return Response.json({ error: 'Embedded-image extraction is unavailable on this server.' }, { status: 503 });

    try {
        const { bytes } = await readUpload(request, ['pdf'], inputLimit);
        const archive = await withTemporaryFiles(async directory => {
            const input = join(directory, 'input.pdf');
            await writeFile(input, bytes);
            await runNative(executable, ['-png', '-j', '-p', input, join(directory, 'image')], 90_000);
            const files = (await readdir(directory)).filter(file => /^image[-0-9]+\.(png|jpg)$/.test(file)).sort();
            if (!files.length) throw new UploadError('This PDF has no embedded raster images.', 422);

            let totalSize = 0;
            const zip = new JSZip();
            for (const file of files) {
                const path = join(directory, file);
                totalSize += (await stat(path)).size;
                if (totalSize > outputLimit) throw new UploadError('The extracted images are too large to package.', 413);
                zip.file(file, await readFile(path));
            }
            return zip.generateAsync({ type: 'uint8array' });
        });
        return new Response(new Uint8Array(archive), {
            headers: { 'Content-Type': 'application/zip', 'Cache-Control': 'no-store' },
        });
    } catch (error) {
        if (error instanceof UploadError) return Response.json({ error: error.message }, { status: error.status });
        return Response.json({ error: 'Image extraction failed. Check that the PDF is unlocked and opens normally.' }, { status: 422 });
    }
}
