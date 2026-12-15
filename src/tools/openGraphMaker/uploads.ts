import { loadHtmlImage } from './openGraphTags';
import { imageSignature, sanitizeSvg } from '../../core/imageFile';

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_UPLOAD_PIXELS = 40_000_000;
const MAX_STORED_DIM_PX = 2400;

export async function validateAndNormalizeUpload(file: File): Promise<string> {
    if (file.size === 0) throw new Error('Uploaded file is empty.');
    if (file.size > MAX_UPLOAD_BYTES) {
        throw new Error(`"${file.name}" exceeds the 15 MB upload safety limit.`);
    }

    const headBuf = await file.slice(0, 96).arrayBuffer();
    const signature = imageSignature(new Uint8Array(headBuf));
    if (!signature) {
        throw new Error(`"${file.name}" is not a recognized safe image format.`);
    }

    let objectUrl: string;
    if (signature === 'svg') {
        const cleanSvg = sanitizeSvg(await file.text());
        objectUrl = URL.createObjectURL(new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' }));
    } else {
        objectUrl = URL.createObjectURL(file);
    }

    try {
        const img = await loadHtmlImage(objectUrl);
        if (!img) throw new Error(`Unable to decode "${file.name}".`);
        const w = img.naturalWidth || 512;
        const h = img.naturalHeight || 512;
        if (w * h > MAX_UPLOAD_PIXELS) {
            throw new Error(`Image is ${((w * h) / 1_000_000).toFixed(1)} MP — exceeds 40 MP browser memory cap.`);
        }

        const scale = Math.min(1, MAX_STORED_DIM_PX / Math.max(w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('2D canvas unavailable.');
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // WebP keeps large screenshots compact enough for localStorage while preserving alpha
        const webpUrl = canvas.toDataURL('image/webp', 0.92);
        return webpUrl.startsWith('data:image/webp') ? webpUrl : canvas.toDataURL('image/png');
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}
