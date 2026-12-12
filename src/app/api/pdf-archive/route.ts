import { gotenbergUrl } from '@/lib/server/gotenberg';
import { readUpload, UploadError } from '@/lib/server/upload';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const profiles = ['PDF/A-1b', 'PDF/A-2b', 'PDF/A-3b', 'PDF/A-4'];

export function GET() {
    return Response.json({ available: Boolean(gotenbergUrl('health')) });
}

export async function POST(request: Request) {
    const query = new URL(request.url).searchParams;
    const operation = query.get('operation');
    const profile = query.get('profile');
    if ((operation !== 'validate' && operation !== 'remediate') || !profile || !profiles.includes(profile)) {
        return Response.json({ error: 'Choose a supported PDF/A operation and profile.' }, { status: 400 });
    }
    const target = gotenbergUrl('forms/pdf/' + operation);
    if (!target) return Response.json({ error: 'Configure Gotenberg 9 to use PDF/A tools.' }, { status: 503 });

    try {
        const { bytes } = await readUpload(request, ['pdf'], 32 * 1024 * 1024);
        if (!bytes.subarray(0, 1024).includes('%PDF-')) throw new UploadError('Choose a valid PDF.', 415);
        const form = new FormData();
        form.append('files', new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), 'input.pdf');
        form.append('profile', profile);
        const response = await fetch(target, {
            method: 'POST', body: form, cache: 'no-store', redirect: 'error',
            signal: AbortSignal.any([request.signal, AbortSignal.timeout(90_000)]),
        });

        if (!response.ok) {
            await response.body?.cancel();
            return Response.json({ error: response.status === 404
                ? 'The configured Gotenberg server needs PDF/A support from version 9.'
                : 'Gotenberg could not process this PDF.' }, { status: response.status === 404 ? 503 : 422 });
        }
        if (operation === 'validate') {
            const result = (await response.json())['input.pdf'];
            if (typeof result?.compliant !== 'boolean' || !Array.isArray(result.violations)) {
                return Response.json({ error: 'Gotenberg returned an unexpected validation report.' }, { status: 502 });
            }
            return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
        }

        if (!response.body || !response.headers.get('content-type')?.startsWith('application/pdf')) {
            await response.body?.cancel();
            return Response.json({ error: 'Gotenberg did not return a PDF.' }, { status: 502 });
        }
        const headers = new Headers({ 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' });
        const residual = response.headers.get('Gotenberg-Remediation-Residual');
        if (residual !== null) headers.set('X-Pdf-Residual', residual);
        return new Response(response.body, { headers });
    } catch (error) {
        if (error instanceof UploadError) return Response.json({ error: error.message }, { status: error.status });
        return Response.json({ error: 'The PDF/A service is unavailable or timed out.' }, { status: 502 });
    }
}
