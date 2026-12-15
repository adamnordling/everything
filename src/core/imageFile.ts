/** Checks on image files before they are decoded, shared by the tools that open them. */

export const MAX_DIMENSION_PX = 8192;
export const MAX_TOTAL_PIXELS = 40_000_000; // 40 MP decompression-bomb cap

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

export function startsWithAscii(bytes: Uint8Array, offset: number, str: string): boolean {
    if (bytes.byteLength < offset + str.length) return false;
    for (let i = 0; i < str.length; i++) {
        if (bytes[offset + i] !== str.charCodeAt(i)) return false;
    }
    return true;
}

export type ImageSignature = 'png' | 'jpeg' | 'gif' | 'bmp' | 'ico' | 'webp' | 'avif' | 'svg';

/** The format that a file's first bytes (96 are enough) belong to, or null; 'avif' covers HEIF too. */
export function imageSignature(b: Uint8Array): ImageSignature | null {
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
    if (startsWithAscii(b, 0, 'GIF8')) return 'gif';
    if (b[0] === 0x42 && b[1] === 0x4d) return 'bmp';
    if (b[0] === 0x00 && b[1] === 0x00 && (b[2] === 0x01 || b[2] === 0x02) && b[3] === 0x00) return 'ico';
    if (startsWithAscii(b, 0, 'RIFF') && startsWithAscii(b, 8, 'WEBP')) return 'webp';
    if (startsWithAscii(b, 4, 'ftyp')) return 'avif';

    // SVG is text, which may open with a byte order mark, blank space, an XML header or a comment
    const text = new TextDecoder()
        .decode(b)
        .replace(/^\uFEFF/, '')
        .trimStart()
        .toLowerCase();
    return /^<(svg|\?xml|!--|!doctype svg)/.test(text) ? 'svg' : null;
}

/** Reads pixel dimensions straight from the file header, before any decoder allocates memory. */
export function readDimensions(b: Uint8Array): { width: number; height: number } | null {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const ascii = (o: number, t: string): boolean => Array.from(t).every((c, i) => b[o + i] === c.charCodeAt(0));

    if (b.length > 24 && b[0] === 0x89 && ascii(1, 'PNG')) return { width: v.getUint32(16), height: v.getUint32(20) };

    if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
        let i = 2;
        while (i + 9 < b.length) {
            if (b[i] !== 0xff) return null;
            const marker = b[i + 1] as number;
            if (marker === 0xff) {
                i++;
                continue;
            }
            if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
                return { width: v.getUint16(i + 7), height: v.getUint16(i + 5) };
            }
            i += 2 + v.getUint16(i + 2);
        }
        return null;
    }

    if (b.length > 30 && ascii(0, 'RIFF') && ascii(8, 'WEBP')) {
        if (ascii(12, 'VP8X')) {
            return {
                width: 1 + ((b[24] as number) | ((b[25] as number) << 8) | ((b[26] as number) << 16)),
                height: 1 + ((b[27] as number) | ((b[28] as number) << 8) | ((b[29] as number) << 16))
            };
        }
        if (ascii(12, 'VP8L')) {
            return {
                width: 1 + ((b[21] as number) | (((b[22] as number) & 0x3f) << 8)),
                height: 1 + (((b[22] as number) >> 6) | ((b[23] as number) << 2) | (((b[24] as number) & 0x0f) << 10))
            };
        }
        if (ascii(12, 'VP8 ')) return { width: v.getUint16(26, true) & 0x3fff, height: v.getUint16(28, true) & 0x3fff };
        return null;
    }

    if (b.length > 22 && b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) {
        const count = v.getUint16(4, true);
        let max = 0;
        for (let i = 0; i < Math.min(count, 64) && 6 + i * 16 + 2 <= b.length; i++) {
            max = Math.max(max, b[6 + i * 16] || 256, b[7 + i * 16] || 256);
        }
        return max ? { width: max, height: max } : null;
    }
    return null;
}

/** Drops what CSS would fetch from elsewhere; references within the file and embedded data stay. */
const stripExternalCss = (css: string): string =>
    css.replace(/@import[^;]*;?/gi, '').replace(/url\((?!\s*["']?\s*(?:#|data:))[^)]*\)/gi, 'none');

export function sanitizeSvg(rawSvg: string): string {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
    if (doc.querySelector('parsererror')) {
        throw new Error('Malformed SVG XML rejected');
    }

    const blockedTags = new Set(['script', 'foreignobject', 'iframe', 'object', 'embed', 'audio', 'video']);
    const allElements = Array.from(doc.querySelectorAll('*'));

    for (const el of allElements) {
        // The local name, so that a prefix (svg:script) does not hide the element
        const tag = el.localName.toLowerCase();
        if (blockedTags.has(tag)) {
            el.remove();
            continue;
        }
        if (tag === 'style') el.textContent = stripExternalCss(el.textContent);

        for (const attr of Array.from(el.attributes)) {
            const name = attr.name.toLowerCase();
            const val = attr.value.trim().toLowerCase();

            if (name.startsWith('on')) {
                el.removeAttribute(attr.name);
                continue;
            }

            const local = attr.localName.toLowerCase();
            if (local === 'href' || local === 'src') {
                const isSafeLocalRef =
                    val.startsWith('#') || val.startsWith('data:image/png') || val.startsWith('data:image/jpeg');
                if (!isSafeLocalRef) {
                    el.removeAttribute(attr.name);
                }
            } else if (name === 'style' || val.includes('url(')) {
                attr.value = stripExternalCss(attr.value);
            }
        }
    }

    return new XMLSerializer().serializeToString(doc.documentElement);
}
