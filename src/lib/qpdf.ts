import type { QpdfRunError, QpdfRunner } from 'qpdf-run';

type Operation =
    | { kind: 'protect' | 'unlock'; password: string }
    | { kind: 'compress'; optimizeImages?: boolean }
    | { kind: 'repair' | 'sanitize' };

export async function processPdf(file: File, operation: Operation): Promise<Blob> {
    if ('password' in operation && operation.password.includes('\0')) {
        throw new Error('Passwords cannot contain null characters.');
    }
    if (operation.kind === 'protect' && new TextEncoder().encode(operation.password).length > 127) {
        throw new Error('Use a password of up to 127 UTF-8 bytes.');
    }

    let runner: QpdfRunner | undefined;
    try {
        const { createQpdfRunner } = await import('qpdf-run');
        const input = await file.arrayBuffer();
        const assetBase = new URL('/qpdf/', window.location.origin);
        runner = await createQpdfRunner({
            workerUrl: new URL('worker.js', assetBase),
            qpdfJsUrl: new URL('qpdf.js', assetBase),
            wasmUrl: new URL('qpdf.wasm', assetBase),
            timeoutMs: 120_000,
        });

        let args: string[];
        switch (operation.kind) {
            case 'protect': {
                const ownerPassword = Array.from(crypto.getRandomValues(new Uint8Array(32)),
                    value => value.toString(16).padStart(2, '0')).join('');
                args = ['--encrypt', `--user-password=${operation.password}`, `--owner-password=${ownerPassword}`, '--bits=256', '--'];
                break;
            }
            case 'unlock':
                args = [`--password=${operation.password}`, '--decrypt'];
                break;
            case 'compress':
                args = ['--object-streams=generate', '--recompress-flate', '--compression-level=9'];
                if (operation.optimizeImages) args.push('--optimize-images');
                break;
            case 'repair':
                args = [];
                break;
            case 'sanitize':
                args = ['--remove-info', '--remove-metadata', '--object-streams=generate'];
                break;
        }

        const output = await runner.runOne({ input, args: [...args, 'input.pdf', 'output.pdf'] });
        if (!output.byteLength) throw new Error('The PDF could not be processed.');
        if (operation.kind === 'compress' && output.byteLength >= file.size) return file;
        return new Blob([new Uint8Array(output)], { type: 'application/pdf' });
    } catch (error) {
        const qpdfError = error as Partial<QpdfRunError>;
        if (qpdfError.stderr?.some(line => /invalid password/i.test(line))) {
            throw new Error(operation.kind === 'unlock'
                ? 'Incorrect password. Please try again.'
                : 'This PDF is password-protected. Unlock it first.');
        }
        if (qpdfError.code === 'QPDF_TIMEOUT') throw new Error('Processing took too long. Try a smaller PDF.');
        if (qpdfError.code === 'QPDF_INIT_FAILED') throw new Error('The PDF engine failed to start. Reload this page and try again.');
        if (qpdfError.name === 'QpdfRunError') {
            throw new Error(operation.kind === 'unlock'
                ? 'Could not unlock this PDF. Check the password and try again.'
                : 'The PDF could not be processed. Check that it opens in a PDF viewer.');
        }
        throw error;
    } finally {
        await runner?.destroy();
    }
}
