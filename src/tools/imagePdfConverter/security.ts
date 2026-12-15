import { imageSignature, startsWithAscii } from '../../core/imageFile';

export const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB per file
export const MAX_BATCH_FILES = 40;
export const MAX_BATCH_TOTAL_BYTES = 200 * 1024 * 1024; // 200 MB total batch
export const MAX_PDF_PAGES = 50;

const ALLOWED_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'avif', 'jxl', 'svg', 'ico', 'gif', 'bmp', 'pdf']);

export function sanitizeFilename(rawName: string): string {
    let cleaned = rawName.split('/').pop() ?? rawName;
    cleaned = cleaned.split('\\').pop() ?? cleaned;
    cleaned = cleaned
        .normalize('NFC')
        .replace(/\.\./g, '')
        .replace(/[^\p{L}\p{M}\p{N}._-]/gu, '_');
    cleaned = cleaned.replace(/^\.+/, '');
    // Cut by character, as some letters take two places
    return cleaned.length > 0 ? Array.from(cleaned).slice(0, 140).join('') : 'converted-file';
}

export function validateFileBasic(file: File): void {
    if (file.size === 0) {
        throw new Error(`"${file.name}" is empty (0 bytes)`);
    }
    if (file.size > MAX_FILE_BYTES) {
        throw new Error(`"${file.name}" exceeds the 50 MB per-file safety limit`);
    }
    const ext = file.name.toLowerCase().split('.').pop() ?? '';
    const validMime =
        file.type.startsWith('image/') || file.type === 'application/pdf' || file.type === 'image/svg+xml';
    if (!validMime && !ALLOWED_EXTS.has(ext)) {
        throw new Error(`Unsupported file type: "${file.name}"`);
    }
}

export async function validateMagicBytes(file: File): Promise<void> {
    const headerBuf = await file.slice(0, 96).arrayBuffer();
    const b = new Uint8Array(headerBuf);
    if (b.byteLength < 4) {
        throw new Error(`"${file.name}" is too small to be a valid media file`);
    }

    const isJxl =
        (b[0] === 0xff && b[1] === 0x0a) ||
        (b[0] === 0x00 && b[1] === 0x00 && b[2] === 0x00 && b[3] === 0x0c && startsWithAscii(b, 4, 'JXL '));
    const isPdf = startsWithAscii(b, 0, '%PDF-');

    if (isJxl || isPdf || imageSignature(b)) return;

    throw new Error(`Security check failed: "${file.name}" header does not match an allowed image or PDF format`);
}
