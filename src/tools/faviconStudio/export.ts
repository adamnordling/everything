import { encodeIcoBinary } from '../mediaConverter/engines/icoEncoder';
import { sanitizeSvg, validatePixelBounds } from '../mediaConverter/security';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_SVG_BYTES = 1024 * 1024;
const MAX_SVG_ELEMENTS = 5000;
const RASTER_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'ico']);

export interface FaviconSource {
    /** Original SVG markup when the source is vector; null for raster images. */
    svgText: string | null;
    img: HTMLImageElement;
    width: number;
    height: number;
    name: string;
    url: string;
}

export interface FaviconSettings {
    folder: string;
    base: string;
    siteName: string;
    shortName: string;
    theme: string;
    background: string;
    path: string;
    /** Extra padding around the artwork, 0–0.3 of the icon size. */
    padding: number;
    maskable: boolean;
}

export type Variant = 'plain' | 'apple' | 'maskable';

export interface PlanItem {
    name: string;
    note: string;
    kind: 'ico' | 'svg' | 'png' | 'manifest' | 'snippet';
    size?: number;
    variant?: Variant;
}

export function sanitizeName(value: string, fallback: string): string {
    const cleaned = value
        .trim()
        .replace(/[^a-zA-Z0-9._-]+/g, '-')
        .replace(/^[-.]+|[-.]+$/g, '');
    return cleaned || fallback;
}

/** Keeps the manifest/snippet URL prefix to safe path characters and a trailing slash. */
export function normalizePath(value: string): string {
    const v = value.trim();
    if (!v || !/^[\w./-]+$/.test(v)) return '/';
    return v.endsWith('/') ? v : `${v}/`;
}

function escapeAttr(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = (): void => {
            resolve(img);
        };
        img.onerror = (): void => {
            reject(new Error('This browser could not decode that image.'));
        };
        img.src = url;
    });
}

/**
 * Extra hardening on top of sanitizeSvg: SMIL can rewrite attributes (e.g. href to javascript:) at runtime,
 * and CSS can pull in remote resources. Favicons need neither.
 */
function hardenSvg(text: string): string {
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    if (doc.querySelector('parsererror')) throw new Error('That is not a valid SVG file.');
    doc.querySelectorAll('set, animate, animateMotion, animateTransform, discard').forEach(el => {
        el.remove();
    });
    const scrub = (css: string): string =>
        css.replace(/@import[^;]*;?/gi, '').replace(/url\(\s*(['"]?)(?!#|data:image\/(png|jpeg))[^)]*\)/gi, 'none');
    doc.querySelectorAll('style').forEach(el => {
        el.textContent = scrub(el.textContent ?? '');
    });
    doc.querySelectorAll('[style]').forEach(el => {
        el.setAttribute('style', scrub(el.getAttribute('style') ?? ''));
    });
    return new XMLSerializer().serializeToString(doc.documentElement);
}

/** Gives the SVG explicit pixel dimensions so canvas rasterization is consistent across browsers. */
function normalizeSvg(text: string): { text: string; width: number; height: number } {
    // Entity declarations enable expansion bombs; favicons never need them.
    if (/<!(DOCTYPE|ENTITY)/i.test(text))
        throw new Error('SVGs with DOCTYPE or ENTITY declarations are not supported.');
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    const root = doc.documentElement;
    if (root.localName !== 'svg' || doc.querySelector('parsererror')) throw new Error('That is not a valid SVG file.');
    if (doc.getElementsByTagName('*').length > MAX_SVG_ELEMENTS) throw new Error('SVG is too complex for a favicon.');

    const viewBox = root
        .getAttribute('viewBox')
        ?.trim()
        .split(/[\s,]+/)
        .map(Number);
    const isPx = (v: string | null): boolean => !!v && /^[\d.]+(px)?$/.test(v.trim());
    let width = isPx(root.getAttribute('width')) ? parseFloat(root.getAttribute('width') ?? '') : 0;
    let height = isPx(root.getAttribute('height')) ? parseFloat(root.getAttribute('height') ?? '') : 0;
    if ((!width || !height) && viewBox?.length === 4 && viewBox[2] > 0 && viewBox[3] > 0) {
        width = viewBox[2];
        height = viewBox[3];
    }
    if (!width || !height) {
        width = height = 512;
    }
    root.setAttribute('width', String(width));
    root.setAttribute('height', String(height));
    if (!root.getAttribute('viewBox')) root.setAttribute('viewBox', `0 0 ${width} ${height}`);
    return { text: new XMLSerializer().serializeToString(root), width, height };
}

export async function loadSourceFromSvg(text: string, name: string): Promise<FaviconSource> {
    // Strip scripts, event handlers and external refs: this exact markup is also shipped as favicon.svg.
    const safe = hardenSvg(sanitizeSvg(text));
    const norm = normalizeSvg(safe);
    const url = URL.createObjectURL(new Blob([norm.text], { type: 'image/svg+xml' }));
    try {
        const img = await loadImage(url);
        return { svgText: safe, img, width: norm.width, height: norm.height, name, url };
    } catch (err) {
        URL.revokeObjectURL(url);
        throw err;
    }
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
            const marker = b[i + 1];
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
                width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)),
                height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16))
            };
        }
        if (ascii(12, 'VP8L')) {
            return {
                width: 1 + (b[21] | ((b[22] & 0x3f) << 8)),
                height: 1 + ((b[22] >> 6) | (b[23] << 2) | ((b[24] & 0x0f) << 10))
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

export async function loadSourceFromFile(file: File): Promise<FaviconSource> {
    if (file.size === 0) throw new Error('File is empty.');
    if (file.size > MAX_UPLOAD_BYTES) throw new Error('File is too large (max 10 MB).');
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (ext === 'svg' || file.type === 'image/svg+xml') {
        if (file.size > MAX_SVG_BYTES) throw new Error('SVG is too large (max 1 MB).');
        return loadSourceFromSvg(await file.text(), file.name);
    }
    if (!RASTER_EXTS.has(ext)) throw new Error('Unsupported file. Use SVG, PNG, JPG, WebP or ICO.');

    // Header check first: rejects decompression bombs and files whose content doesn't match their extension.
    const dims = readDimensions(new Uint8Array(await file.arrayBuffer()));
    if (!dims) throw new Error('Not a valid PNG, JPG, WebP or ICO image.');
    validatePixelBounds(dims.width, dims.height);

    const url = URL.createObjectURL(file);
    try {
        const img = await loadImage(url);
        return { svgText: null, img, width: img.naturalWidth, height: img.naturalHeight, name: file.name, url };
    } catch (err) {
        URL.revokeObjectURL(url);
        throw err;
    }
}

export function disposeSource(src: FaviconSource | null): void {
    if (src) URL.revokeObjectURL(src.url);
}

/** Halves big raster sources step by step so small icons stay crisp instead of aliased. */
function stepDown(src: FaviconSource, target: number): CanvasImageSource {
    if (src.svgText !== null) return src.img;
    let cur: CanvasImageSource = src.img;
    let w = src.width;
    let h = src.height;
    while (w / 2 >= target && h / 2 >= target) {
        const c = document.createElement('canvas');
        c.width = w = Math.floor(w / 2);
        c.height = h = Math.floor(h / 2);
        const cx = c.getContext('2d');
        if (!cx) break;
        cx.imageSmoothingQuality = 'high';
        cx.drawImage(cur, 0, 0, w, h);
        cur = c;
    }
    return cur;
}

export function renderIcon(
    src: FaviconSource,
    size: number,
    variant: Variant,
    s: Pick<FaviconSettings, 'padding' | 'background'>
): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    // Apple/maskable icons are opaque; maskable also needs a larger safe zone.
    const pad =
        variant === 'maskable'
            ? Math.max(s.padding, 0.16)
            : variant === 'apple'
              ? Math.max(s.padding, 0.06)
              : s.padding;
    if (variant !== 'plain') {
        ctx.fillStyle = s.background;
        ctx.fillRect(0, 0, size, size);
    }
    const inner = size * (1 - 2 * pad);
    const scale = Math.min(inner / src.width, inner / src.height);
    const dw = src.width * scale;
    const dh = src.height * scale;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(stepDown(src, Math.ceil(Math.max(dw, dh))), (size - dw) / 2, (size - dh) / 2, dw, dh);
    return canvas;
}

export function planFiles(s: FaviconSettings, hasSvg: boolean): PlanItem[] {
    const b = s.base;
    const plan: PlanItem[] = [{ name: `${b}.ico`, note: '16 · 32 · 48 px', kind: 'ico' }];
    if (hasSvg) plan.push({ name: `${b}.svg`, note: 'Vector, scales to any size', kind: 'svg' });
    for (const n of [16, 32, 48]) {
        plan.push({
            name: `${b}-${n}x${n}.png`,
            note: `${n}×${n} browser tab`,
            kind: 'png',
            size: n,
            variant: 'plain'
        });
    }
    plan.push({
        name: 'apple-touch-icon.png',
        note: '180×180 iOS home screen',
        kind: 'png',
        size: 180,
        variant: 'apple'
    });
    for (const n of [192, 512]) {
        plan.push({
            name: `android-chrome-${n}x${n}.png`,
            note: `${n}×${n} Android / PWA`,
            kind: 'png',
            size: n,
            variant: 'plain'
        });
    }
    if (s.maskable) {
        for (const n of [192, 512]) {
            plan.push({
                name: `maskable-${n}x${n}.png`,
                note: `${n}×${n} maskable`,
                kind: 'png',
                size: n,
                variant: 'maskable'
            });
        }
    }
    plan.push({ name: 'manifest.webmanifest', note: 'Web app manifest', kind: 'manifest' });
    plan.push({ name: 'head-snippet.html', note: 'Paste into <head>', kind: 'snippet' });
    return plan;
}

export function buildManifest(s: FaviconSettings): string {
    const p = normalizePath(s.path);
    const icons: Record<string, string>[] = [192, 512].map(n => ({
        src: `${p}android-chrome-${n}x${n}.png`,
        sizes: `${n}x${n}`,
        type: 'image/png'
    }));
    if (s.maskable) {
        for (const n of [192, 512]) {
            icons.push({
                src: `${p}maskable-${n}x${n}.png`,
                sizes: `${n}x${n}`,
                type: 'image/png',
                purpose: 'maskable'
            });
        }
    }
    return JSON.stringify(
        {
            name: s.siteName,
            short_name: s.shortName,
            icons,
            theme_color: s.theme,
            background_color: s.background,
            display: 'standalone'
        },
        null,
        2
    );
}

export function buildSnippet(s: FaviconSettings, hasSvg: boolean): string {
    const p = normalizePath(s.path);
    const b = s.base;
    const lines = [`<link rel="icon" href="${p}${b}.ico" sizes="any">`];
    if (hasSvg) lines.push(`<link rel="icon" href="${p}${b}.svg" type="image/svg+xml">`);
    lines.push(
        `<link rel="icon" type="image/png" sizes="32x32" href="${p}${b}-32x32.png">`,
        `<link rel="icon" type="image/png" sizes="16x16" href="${p}${b}-16x16.png">`,
        `<link rel="apple-touch-icon" sizes="180x180" href="${p}apple-touch-icon.png">`,
        `<link rel="manifest" href="${p}manifest.webmanifest">`,
        `<meta name="theme-color" content="${escapeAttr(s.theme)}">`
    );
    return lines.join('\n');
}

function canvasToBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
    return new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
            if (!blob) {
                reject(new Error('Canvas export failed.'));
                return;
            }
            void blob.arrayBuffer().then(buf => {
                resolve(new Uint8Array(buf));
            });
        }, 'image/png');
    });
}

export async function buildZip(src: FaviconSource, s: FaviconSettings): Promise<Blob> {
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    const root = zip.folder(s.folder) ?? zip;
    const hasSvg = src.svgText !== null;

    for (const item of planFiles(s, hasSvg)) {
        if (item.kind === 'ico') {
            const frames = await Promise.all(
                [16, 32, 48].map(async size => ({
                    size,
                    pngBytes: await canvasToBytes(renderIcon(src, size, 'plain', s))
                }))
            );
            root.file(item.name, encodeIcoBinary(frames));
        } else if (item.kind === 'svg') {
            root.file(item.name, src.svgText ?? '');
        } else if (item.kind === 'png' && item.size && item.variant) {
            root.file(item.name, await canvasToBytes(renderIcon(src, item.size, item.variant, s)));
        } else if (item.kind === 'manifest') {
            root.file(item.name, buildManifest(s));
        } else if (item.kind === 'snippet') {
            root.file(item.name, `${buildSnippet(s, hasSvg)}\n`);
        }
    }
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}
