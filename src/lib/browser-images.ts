import { encodeCanvas } from '@/lib/browser-pdf';

export const imageAccept = {
    'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'], 'image/tiff': ['.tif', '.tiff'],
};

export const imageTypes = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', tiff: 'image/tiff' } as const;
export type ImageFormat = keyof typeof imageTypes;

export async function encodeImage(canvas: HTMLCanvasElement, format: ImageFormat) {
    if (format !== 'tiff') return encodeCanvas(canvas, imageTypes[format], 0.92);
    const utif = (await import('utif')).default;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not encode the TIFF.');
    const rgba = new Uint8Array(context.getImageData(0, 0, canvas.width, canvas.height).data);
    return new Blob([utif.encodeImage(rgba, canvas.width, canvas.height)], { type: imageTypes.tiff });
}

export async function* pngFrames(file: File): AsyncGenerator<ArrayBuffer> {
    if (file.type === 'image/tiff' || /\.tiff?$/i.test(file.name)) {
        const data = await file.arrayBuffer();
        const utif = (await import('utif')).default;
        const frames = utif.decode(data).filter(ifd => {
            const kind = Array.isArray(ifd.t254) ? Number(ifd.t254[0]) : 0;
            return ifd.t256 && ifd.t257 && (kind & 1) === 0;
        });
        if (!frames.length) throw new Error('This TIFF has no decodable image pages.');
        for (const ifd of frames) {
            const width = Array.isArray(ifd.t256) ? Number(ifd.t256[0]) : 0;
            const height = Array.isArray(ifd.t257) ? Number(ifd.t257[0]) : 0;
            if (!width || !height || width * height > 40_000_000) throw new Error('A TIFF page exceeds the supported image size.');
            utif.decodeImage(data, ifd);
            const canvas = document.createElement('canvas');
            canvas.width = ifd.width;
            canvas.height = ifd.height;
            try {
                const context = canvas.getContext('2d');
                if (!context) throw new Error('Could not decode the TIFF.');
                context.putImageData(new ImageData(new Uint8ClampedArray(utif.toRGBA8(ifd)), ifd.width, ifd.height), 0, 0);
                yield await (await encodeCanvas(canvas, 'image/png')).arrayBuffer();
            } finally {
                canvas.width = canvas.height = 0;
            }
        }
        return;
    }

    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    try {
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Could not decode the image.');
        context.drawImage(bitmap, 0, 0);
        yield await (await encodeCanvas(canvas, 'image/png')).arrayBuffer();
    } finally {
        canvas.width = canvas.height = 0;
        bitmap.close();
    }
}
