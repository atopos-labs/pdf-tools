export class UploadError extends Error {
    constructor(message: string, public readonly status: number) {
        super(message);
    }
}

export async function readUpload(request: Request, extensions: readonly string[], limit: number) {
    const name = new URL(request.url).searchParams.get('name') ?? '';
    const extension = /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase();
    if (!extension || !extensions.includes(extension)) throw new UploadError('Unsupported file type.', 415);
    const sizeMessage = 'Choose a file under ' + Math.floor(limit / (1024 * 1024)) + ' MB.';
    if (Number(request.headers.get('content-length')) > limit) throw new UploadError(sizeMessage, 413);
    if (!request.body) throw new UploadError('Choose a file to upload.', 400);

    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > limit) {
                await reader.cancel();
                throw new UploadError(sizeMessage, 413);
            }
            chunks.push(value);
        }
    } finally {
        reader.releaseLock();
    }
    if (!size) throw new UploadError('Choose a non-empty file.', 400);
    return { bytes: Buffer.concat(chunks, size), extension };
}
