import { officeFormats } from '@/lib/office-formats';
import { readUpload, UploadError } from '@/lib/server/upload';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function conversionUrl() {
    const origin = process.env.GOTENBERG_URL?.trim();
    if (!origin) return null;
    try {
        const base = new URL(origin.endsWith('/') ? origin : origin + '/');
        if (base.protocol !== 'http:' && base.protocol !== 'https:') return null;
        return new URL('forms/libreoffice/convert', base);
    } catch {
        return null;
    }
}

export function GET() {
    return Response.json({ available: Boolean(conversionUrl()) });
}

export async function POST(request: Request) {
    const target = conversionUrl();
    if (!target) return Response.json({ error: 'Office conversion is unavailable on this server.' }, { status: 503 });

    const kind = new URL(request.url).searchParams.get('kind');
    if (kind !== 'word' && kind !== 'excel' && kind !== 'powerpoint') {
        return Response.json({ error: 'Unsupported Office conversion.' }, { status: 400 });
    }

    try {
        const { bytes, extension } = await readUpload(request, officeFormats[kind].extensions, 32 * 1024 * 1024);
        const files = new FormData();
        files.append('files', new Blob([new Uint8Array(bytes)]), 'input.' + extension);
        const response = await fetch(target, {
            method: 'POST',
            body: files,
            cache: 'no-store',
            redirect: 'error',
            signal: AbortSignal.any([request.signal, AbortSignal.timeout(90_000)]),
        });

        if (!response.ok) {
            const rejected = response.status >= 400 && response.status < 500;
            await response.body?.cancel();
            return Response.json({
                error: rejected ? 'LibreOffice could not open this document. Check the file type and remove any password.' : 'The conversion service is temporarily unavailable.',
            }, { status: rejected ? 422 : 502 });
        }
        if (!response.body || !response.headers.get('content-type')?.startsWith('application/pdf')) {
            await response.body?.cancel();
            return Response.json({ error: 'The conversion service did not return a PDF.' }, { status: 502 });
        }

        return new Response(response.body, { headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' } });
    } catch (error) {
        if (error instanceof UploadError) return Response.json({ error: error.message }, { status: error.status });
        if (error instanceof Error && error.name === 'TimeoutError') {
            return Response.json({ error: 'Conversion took too long. Try a smaller document.' }, { status: 504 });
        }
        return Response.json({ error: 'The conversion service is temporarily unavailable.' }, { status: 502 });
    }
}
