export const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB per file
export const MAX_BATCH_FILES = 40;
export const MAX_BATCH_TOTAL_BYTES = 200 * 1024 * 1024; // 200 MB total batch
export const MAX_DIMENSION_PX = 8192;
export const MAX_TOTAL_PIXELS = 40_000_000; // 40 MP decompression-bomb cap
export const MAX_PDF_PAGES = 50;

const ALLOWED_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'avif', 'jxl', 'svg', 'ico', 'gif', 'bmp', 'pdf']);

export function sanitizeFilename(rawName: string): string {
    let cleaned = rawName.split('/').pop() ?? rawName;
    cleaned = cleaned.split('\\').pop() ?? cleaned;
    cleaned = cleaned.replace(/\.\./g, '').replace(/[^a-zA-Z0-9._-]/g, '_');
    cleaned = cleaned.replace(/^\.+/, '');
    return cleaned.length > 0 ? cleaned.slice(0, 140) : 'converted-file';
}

export function validatePixelBounds(width: number, height: number): void {
    if (width <= 0 || height <= 0) {
        throw new Error('Image has invalid zero dimensions');
    }
    if (width > MAX_DIMENSION_PX || height > MAX_DIMENSION_PX) {
        throw new Error(`Dimension ${width}×${height} exceeds ${MAX_DIMENSION_PX}px safety limit`);
    }
    if (width * height > MAX_TOTAL_PIXELS) {
        throw new Error(
            `Image is ${((width * height) / 1_000_000).toFixed(1)} MP — exceeds 40 MP browser memory limit`
        );
    }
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

export function startsWithAscii(bytes: Uint8Array, offset: number, str: string): boolean {
    if (bytes.byteLength < offset + str.length) return false;
    for (let i = 0; i < str.length; i++) {
        if (bytes[offset + i] !== str.charCodeAt(i)) return false;
    }
    return true;
}

export async function validateMagicBytes(file: File): Promise<void> {
    const headerBuf = await file.slice(0, 96).arrayBuffer();
    const b = new Uint8Array(headerBuf);
    if (b.byteLength < 4) {
        throw new Error(`"${file.name}" is too small to be a valid media file`);
    }

    const isPng = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    const isJpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    const isGif = startsWithAscii(b, 0, 'GIF8');
    const isBmp = b[0] === 0x42 && b[1] === 0x4d;
    const isIco = b[0] === 0x00 && b[1] === 0x00 && (b[2] === 0x01 || b[2] === 0x02) && b[3] === 0x00;
    const isWebp = startsWithAscii(b, 0, 'RIFF') && startsWithAscii(b, 8, 'WEBP');
    const isAvifOrHeif = startsWithAscii(b, 4, 'ftyp');
    const isJxl =
        (b[0] === 0xff && b[1] === 0x0a) ||
        (b[0] === 0x00 && b[1] === 0x00 && b[2] === 0x00 && b[3] === 0x0c && startsWithAscii(b, 4, 'JXL '));
    const isPdf = startsWithAscii(b, 0, '%PDF-');

    if (isPng || isJpeg || isGif || isBmp || isIco || isWebp || isAvifOrHeif || isJxl || isPdf) {
        return;
    }

    // SVG text signature check (allowing UTF-8 BOM, whitespace, XML header, or comments)
    const headText = new TextDecoder()
        .decode(b)
        .replace(/^\uFEFF/, '')
        .trimStart()
        .toLowerCase();
    if (headText.startsWith('<svg') || headText.startsWith('<?xml') || headText.startsWith('<!--')) {
        return;
    }

    throw new Error(`Security check failed: "${file.name}" header does not match an allowed image or PDF format`);
}

export function sanitizeSvg(rawSvg: string): string {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
    if (doc.querySelector('parsererror')) {
        throw new Error('Malformed SVG XML rejected');
    }

    const blockedTags = new Set(['script', 'foreignobject', 'iframe', 'object', 'embed', 'audio', 'video']);
    const allElements = Array.from(doc.querySelectorAll('*'));

    for (const el of allElements) {
        if (blockedTags.has(el.tagName.toLowerCase())) {
            el.remove();
            continue;
        }

        for (const attr of Array.from(el.attributes)) {
            const name = attr.name.toLowerCase();
            const val = attr.value.trim().toLowerCase();

            if (name.startsWith('on')) {
                el.removeAttribute(attr.name);
                continue;
            }

            if (name === 'href' || name === 'xlink:href' || name === 'src') {
                const isSafeLocalRef =
                    val.startsWith('#') || val.startsWith('data:image/png') || val.startsWith('data:image/jpeg');
                if (!isSafeLocalRef) {
                    el.removeAttribute(attr.name);
                }
            }
        }
    }

    return new XMLSerializer().serializeToString(doc.documentElement);
}
