export interface MetaRow {
    label: string;
    value: string;
}

export interface MetaSection {
    title: string;
    rows: MetaRow[];
}

export interface ImageMeta {
    format: string;
    sections: MetaSection[];
    gps: { lat: number; lon: number } | null;
    privacy: string[];
}

const MAX_TEXT = 500;

/** Drops control characters and clips long strings so metadata can't flood the UI. */
function clean(s: string): string {
    const kept = Array.from(s)
        .filter(c => c.charCodeAt(0) >= 32 || c === '\n' || c === '\t')
        .join('')
        .trim();
    return kept.length > MAX_TEXT ? `${kept.slice(0, MAX_TEXT)}…` : kept;
}

const latin1 = (b: Uint8Array): string => Array.from(b, x => String.fromCharCode(x)).join('');
const utf8 = (b: Uint8Array): string => new TextDecoder().decode(b);
const ascii = (b: Uint8Array, o: number, t: string): boolean =>
    b.length >= o + t.length && Array.from(t).every((c, i) => b[o + i] === c.charCodeAt(0));
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

export function formatBytes(n: number): string {
    if (n < 1024) return `${n} B`;
    const units = ['KB', 'MB', 'GB'];
    let v = n / 1024;
    let i = 0;
    while (v >= 1024 && i < units.length - 1) {
        v /= 1024;
        i++;
    }
    return `${v.toFixed(v < 10 ? 2 : 1)} ${units[i]} (${n.toLocaleString('en-US')} bytes)`;
}

export function describeDimensions(w: number, h: number): MetaRow[] {
    const g = gcd(w, h) || 1;
    return [
        { label: 'Dimensions', value: `${w} × ${h} px` },
        { label: 'Aspect ratio', value: `${w / g}:${h / g} (${(w / h).toFixed(3)})` },
        { label: 'Megapixels', value: `${((w * h) / 1_000_000).toFixed(2)} MP` },
        { label: 'Orientation', value: w === h ? 'Square' : w > h ? 'Landscape' : 'Portrait' }
    ];
}

// ---------------------------------------------------------------------------
// EXIF / TIFF
// ---------------------------------------------------------------------------

interface ExifOut {
    camera: MetaRow[];
    exposure: MetaRow[];
    gps: MetaRow[];
    coords: { lat: number; lon: number } | null;
    privacy: string[];
}

const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8 };
const ORIENTATION: Record<number, string> = {
    1: 'Normal',
    2: 'Mirrored horizontally',
    3: 'Rotated 180°',
    4: 'Mirrored vertically',
    5: 'Mirrored + rotated 90° CCW',
    6: 'Rotated 90° CW',
    7: 'Mirrored + rotated 90° CW',
    8: 'Rotated 90° CCW'
};
const IFD0: Record<number, string> = {
    0x010e: 'Description',
    0x010f: 'Camera make',
    0x0110: 'Camera model',
    0x0131: 'Software',
    0x0132: 'Modified',
    0x013b: 'Artist',
    0x8298: 'Copyright'
};
const EXIF_CAMERA: Record<number, string> = {
    0x9003: 'Taken',
    0x9004: 'Digitized',
    0xa433: 'Lens make',
    0xa434: 'Lens model',
    0xa431: 'Body serial number',
    0xa435: 'Lens serial number'
};

type Val = string | number;

function parseExif(tiff: Uint8Array): ExifOut | null {
    const le = tiff[0] === 0x49 && tiff[1] === 0x49;
    if (!le && !(tiff[0] === 0x4d && tiff[1] === 0x4d)) return null;
    if (tiff.length < 8) return null;
    const dv = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
    if (dv.getUint16(2, le) !== 42) return null;

    const out: ExifOut = { camera: [], exposure: [], gps: [], coords: null, privacy: [] };

    const readValues = (entry: number): Val[] => {
        const type = dv.getUint16(entry + 2, le);
        const count = dv.getUint32(entry + 4, le);
        const unit = TYPE_SIZE[type];
        if (!unit || count === 0) return [];
        const size = unit * count;
        if (size > 65536) return [];
        const at = size <= 4 ? entry + 8 : dv.getUint32(entry + 8, le);
        if (at + size > tiff.length) return [];
        if (type === 2) return [clean(latin1(tiff.subarray(at, at + size)).split('\0')[0] as string)];
        const vals: Val[] = [];
        for (let i = 0; i < Math.min(count, 64); i++) {
            const o = at + i * unit;
            if (type === 1 || type === 7) vals.push(dv.getUint8(o));
            else if (type === 6) vals.push(dv.getInt8(o));
            else if (type === 3) vals.push(dv.getUint16(o, le));
            else if (type === 8) vals.push(dv.getInt16(o, le));
            else if (type === 4) vals.push(dv.getUint32(o, le));
            else if (type === 9) vals.push(dv.getInt32(o, le));
            else if (type === 5) {
                const d = dv.getUint32(o + 4, le);
                vals.push(d === 0 ? 0 : dv.getUint32(o, le) / d);
            } else {
                const d = dv.getInt32(o + 4, le);
                vals.push(d === 0 ? 0 : dv.getInt32(o, le) / d);
            }
        }
        return vals;
    };

    const walk = (offset: number, handler: (tag: number, v: Val[]) => void): number => {
        if (offset + 2 > tiff.length) return 0;
        const n = Math.min(dv.getUint16(offset, le), 256);
        for (let i = 0; i < n; i++) {
            const entry = offset + 2 + i * 12;
            if (entry + 12 > tiff.length) return 0;
            handler(dv.getUint16(entry, le), readValues(entry));
        }
        const next = offset + 2 + n * 12;
        return next + 4 <= tiff.length ? dv.getUint32(next, le) : 0;
    };

    const num = (v: Val[], i = 0): number => (typeof v[i] === 'number' ? v[i] : NaN);
    const str = (v: Val[]): string => String(v[0] ?? '');

    let exifPtr = 0;
    let gpsPtr = 0;
    const next0 = walk(dv.getUint32(4, le), (tag, v) => {
        if (tag === 0x8769) exifPtr = num(v);
        else if (tag === 0x8825) gpsPtr = num(v);
        else if (tag === 0x0112) out.camera.push({ label: 'Orientation', value: ORIENTATION[num(v)] ?? String(v[0]) });
        else if (tag === 0x011a || tag === 0x011b) {
            out.camera.push({
                label: tag === 0x011a ? 'X resolution' : 'Y resolution',
                value: String(Math.round(num(v) * 100) / 100)
            });
        } else if (IFD0[tag] && v.length) {
            out.camera.push({ label: IFD0[tag], value: str(v) });
            if (tag === 0x013b && str(v)) out.privacy.push(`Author name in metadata: "${str(v)}"`);
        }
    });
    if (next0) out.camera.push({ label: 'Embedded thumbnail', value: 'Present' });

    if (exifPtr) {
        walk(exifPtr, (tag, v) => {
            if (v.length === 0) return;
            const x = num(v);
            switch (tag) {
                case 0x829a:
                    out.exposure.push({
                        label: 'Exposure time',
                        value: x > 0 && x < 1 ? `1/${Math.round(1 / x)} s` : `${x} s`
                    });
                    break;
                case 0x829d:
                    out.exposure.push({ label: 'Aperture', value: `f/${x.toFixed(1)}` });
                    break;
                case 0x8827:
                    out.exposure.push({ label: 'ISO', value: String(x) });
                    break;
                case 0x9204:
                    out.exposure.push({ label: 'Exposure bias', value: `${x > 0 ? '+' : ''}${x.toFixed(2)} EV` });
                    break;
                case 0x920a:
                    out.exposure.push({ label: 'Focal length', value: `${x.toFixed(1)} mm` });
                    break;
                case 0xa405:
                    out.exposure.push({ label: 'Focal length (35 mm eq.)', value: `${x} mm` });
                    break;
                case 0x9209:
                    out.exposure.push({ label: 'Flash', value: (x & 1) === 1 ? 'Fired' : 'Did not fire' });
                    break;
                case 0xa001:
                    out.exposure.push({
                        label: 'Color space',
                        value: x === 1 ? 'sRGB' : x === 65535 ? 'Uncalibrated' : String(x)
                    });
                    break;
                case 0xa002:
                case 0xa003:
                    out.exposure.push({
                        label: tag === 0xa002 ? 'Pixel width (EXIF)' : 'Pixel height (EXIF)',
                        value: String(x)
                    });
                    break;
                default:
                    if (EXIF_CAMERA[tag]) {
                        out.camera.push({ label: EXIF_CAMERA[tag], value: str(v) });
                        if (tag === 0xa431 || tag === 0xa435)
                            out.privacy.push(`Device serial number in metadata (${str(v)})`);
                    }
            }
        });
    }

    if (gpsPtr) {
        let latRef = '';
        let lonRef = '';
        let lat: Val[] = [];
        let lon: Val[] = [];
        walk(gpsPtr, (tag, v) => {
            if (tag === 1) latRef = str(v);
            else if (tag === 3) lonRef = str(v);
            else if (tag === 2) lat = v;
            else if (tag === 4) lon = v;
            else if (tag === 6 && v.length) out.gps.push({ label: 'Altitude', value: `${num(v).toFixed(1)} m` });
            else if (tag === 0x1d && v.length) out.gps.push({ label: 'GPS date', value: str(v) });
        });
        const dms = (v: Val[]): number => num(v, 0) + num(v, 1) / 60 + num(v, 2) / 3600;
        const la = dms(lat) * (latRef === 'S' ? -1 : 1);
        const lo = dms(lon) * (lonRef === 'W' ? -1 : 1);
        if (
            Number.isFinite(la) &&
            Number.isFinite(lo) &&
            Math.abs(la) <= 90 &&
            Math.abs(lo) <= 180 &&
            lat.length === 3
        ) {
            out.coords = { lat: la, lon: lo };
            out.gps.unshift({ label: 'Coordinates', value: `${la.toFixed(6)}, ${lo.toFixed(6)}` });
            out.privacy.push(
                'GPS location embedded: anyone you share the original file with can see where it was taken.'
            );
        }
    }
    return out;
}

function exifSections(tiff: Uint8Array, into: ImageMeta): void {
    let exif: ExifOut | null;
    try {
        exif = parseExif(tiff);
    } catch {
        return;
    }
    if (!exif) return;
    if (exif.camera.length) into.sections.push({ title: 'Camera & authoring (EXIF)', rows: exif.camera });
    if (exif.exposure.length) into.sections.push({ title: 'Exposure (EXIF)', rows: exif.exposure });
    if (exif.gps.length) into.sections.push({ title: 'GPS', rows: exif.gps });
    if (exif.coords) into.gps = exif.coords;
    into.privacy.push(...exif.privacy);
}

// ---------------------------------------------------------------------------
// Formats
// ---------------------------------------------------------------------------

const PNG_COLOR: Record<number, string> = {
    0: 'Grayscale',
    2: 'RGB',
    3: 'Indexed (palette)',
    4: 'Grayscale + alpha',
    6: 'RGBA'
};

function readPng(b: Uint8Array, meta: ImageMeta): void {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const info: MetaRow[] = [];
    const text: MetaRow[] = [];
    const extra: MetaRow[] = [];
    let pos = 8;
    for (let guard = 0; pos + 12 <= b.length && guard < 10000; guard++) {
        const len = dv.getUint32(pos);
        const type = latin1(b.subarray(pos + 4, pos + 8));
        const data = b.subarray(pos + 8, Math.min(pos + 8 + len, b.length));
        if (type === 'IHDR' && data.length >= 13) {
            info.push(
                { label: 'Color type', value: PNG_COLOR[data[9] as number] ?? String(data[9]) },
                { label: 'Bit depth', value: `${data[8]}-bit` },
                { label: 'Interlace', value: data[12] === 1 ? 'Adam7 (interlaced)' : 'None' }
            );
        } else if (type === 'pHYs' && data.length >= 9 && data[8] === 1) {
            const d = new DataView(data.buffer, data.byteOffset, data.byteLength);
            info.push({
                label: 'Resolution',
                value: `${Math.round(d.getUint32(0) * 0.0254)} × ${Math.round(d.getUint32(4) * 0.0254)} DPI`
            });
        } else if (type === 'gAMA' && data.length >= 4) {
            extra.push({
                label: 'Gamma',
                value: (new DataView(data.buffer, data.byteOffset).getUint32(0) / 100000).toFixed(5)
            });
        } else if (type === 'sRGB') extra.push({ label: 'sRGB', value: 'Declared' });
        else if (type === 'iCCP')
            extra.push({ label: 'ICC profile', value: clean(latin1(data).split('\0')[0] as string) });
        else if (type === 'tIME' && data.length >= 7) {
            const d = new DataView(data.buffer, data.byteOffset);
            extra.push({
                label: 'Last modified (tIME)',
                value: `${d.getUint16(0)}-${String(data[2]).padStart(2, '0')}-${String(data[3]).padStart(2, '0')} ${String(data[4]).padStart(2, '0')}:${String(data[5]).padStart(2, '0')}`
            });
        } else if (type === 'acTL' && data.length >= 8) {
            const d = new DataView(data.buffer, data.byteOffset);
            info.push({ label: 'Animation (APNG)', value: `${d.getUint32(0)} frames, ${d.getUint32(4) || '∞'} loops` });
        } else if (type === 'tEXt') {
            const z = data.indexOf(0);
            if (z > 0)
                text.push({ label: clean(latin1(data.subarray(0, z))), value: clean(latin1(data.subarray(z + 1))) });
        } else if (type === 'iTXt') {
            const z = data.indexOf(0);
            if (z > 0) {
                const compressed = data[z + 1] === 1;
                let p = z + 3;
                p += data.subarray(p).indexOf(0) + 1;
                p += data.subarray(p).indexOf(0) + 1;
                text.push({
                    label: clean(latin1(data.subarray(0, z))),
                    value: compressed ? '(compressed)' : clean(utf8(data.subarray(p)))
                });
            }
        } else if (type === 'zTXt') {
            const z = data.indexOf(0);
            if (z > 0) text.push({ label: clean(latin1(data.subarray(0, z))), value: '(compressed)' });
        } else if (type === 'eXIf') exifSections(data, meta);
        if (type === 'IEND') break;
        pos += 12 + len;
    }
    if (info.length) meta.sections.push({ title: 'PNG', rows: info });
    if (extra.length) meta.sections.push({ title: 'Color & timestamps', rows: extra });
    if (text.length) meta.sections.push({ title: 'Text chunks', rows: text });
}

function readJpeg(b: Uint8Array, meta: ImageMeta): void {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const info: MetaRow[] = [];
    const extra: MetaRow[] = [];
    let pos = 2;
    for (let guard = 0; pos + 4 <= b.length && guard < 200; guard++) {
        if (b[pos] !== 0xff) break;
        const marker = b[pos + 1] as number;
        if (marker === 0xff) {
            pos++;
            continue;
        }
        if (marker === 0xda || marker === 0xd9) break;
        const len = dv.getUint16(pos + 2);
        const data = b.subarray(pos + 4, Math.min(pos + 2 + len, b.length));
        if (marker === 0xe0 && ascii(data, 0, 'JFIF') && data.length >= 12) {
            const d = new DataView(data.buffer, data.byteOffset);
            info.push({ label: 'JFIF version', value: `${data[5]}.${String(data[6]).padStart(2, '0')}` });
            if (data[7] === 1) info.push({ label: 'Density', value: `${d.getUint16(8)} × ${d.getUint16(10)} DPI` });
        } else if (marker === 0xe1 && ascii(data, 0, 'Exif\0\0')) exifSections(data.subarray(6), meta);
        else if (marker === 0xe1 && ascii(data, 0, 'http://ns.adobe.com/xap')) {
            extra.push({ label: 'XMP packet', value: `Present (${data.length.toLocaleString('en-US')} bytes)` });
        } else if (marker === 0xe2 && ascii(data, 0, 'ICC_PROFILE'))
            extra.push({ label: 'ICC color profile', value: 'Embedded' });
        else if (marker === 0xed && ascii(data, 0, 'Photoshop'))
            extra.push({ label: 'Photoshop / IPTC data', value: 'Present' });
        else if (marker === 0xfe) extra.push({ label: 'Comment', value: clean(latin1(data)) });
        else if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker) && data.length >= 6) {
            info.push(
                {
                    label: 'Encoding',
                    value:
                        marker === 0xc0 || marker === 0xc1
                            ? 'Baseline'
                            : marker === 0xc2
                              ? 'Progressive'
                              : `SOF${marker - 0xc0}`
                },
                { label: 'Bit depth', value: `${data[0]}-bit per channel` },
                {
                    label: 'Color components',
                    value: `${data[5]} (${data[5] === 1 ? 'grayscale' : data[5] === 3 ? 'YCbCr' : data[5] === 4 ? 'CMYK' : '?'})`
                }
            );
        }
        pos += 2 + len;
    }
    if (info.length) meta.sections.unshift({ title: 'JPEG', rows: info });
    if (extra.length) meta.sections.push({ title: 'Embedded data', rows: extra });
}

function readWebp(b: Uint8Array, meta: ImageMeta): void {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const info: MetaRow[] = [];
    const extra: MetaRow[] = [];
    let frames = 0;
    let pos = 12;
    for (let guard = 0; pos + 8 <= b.length && guard < 20000; guard++) {
        const type = latin1(b.subarray(pos, pos + 4));
        const len = dv.getUint32(pos + 4, true);
        const data = b.subarray(pos + 8, Math.min(pos + 8 + len, b.length));
        if (type === 'VP8 ') info.push({ label: 'Compression', value: 'Lossy (VP8)' });
        else if (type === 'VP8L') info.push({ label: 'Compression', value: 'Lossless (VP8L)' });
        else if (type === 'VP8X' && data.length >= 1) {
            info.push(
                { label: 'Alpha channel', value: (data[0] as number) & 0x10 ? 'Yes' : 'No' },
                { label: 'Animated', value: (data[0] as number) & 0x02 ? 'Yes' : 'No' }
            );
            if ((data[0] as number) & 0x20) extra.push({ label: 'ICC color profile', value: 'Embedded' });
        } else if (type === 'ANMF') frames++;
        else if (type === 'EXIF') exifSections(ascii(data, 0, 'Exif\0\0') ? data.subarray(6) : data, meta);
        else if (type === 'XMP ')
            extra.push({ label: 'XMP packet', value: `Present (${data.length.toLocaleString('en-US')} bytes)` });
        pos += 8 + len + (len % 2);
    }
    if (frames) info.push({ label: 'Frames', value: String(frames) });
    if (info.length) meta.sections.unshift({ title: 'WebP', rows: info });
    if (extra.length) meta.sections.push({ title: 'Embedded data', rows: extra });
}

function readGif(b: Uint8Array, meta: ImageMeta): void {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const info: MetaRow[] = [{ label: 'Version', value: latin1(b.subarray(0, 6)) }];
    const flags = b[10] as number;
    info.push({ label: 'Global color table', value: flags & 0x80 ? `${2 << (flags & 7)} colors` : 'None' });
    let pos = 13 + (flags & 0x80 ? 3 * (2 << (flags & 7)) : 0);
    let frames = 0;
    let loops: number | null = null;
    const comments: string[] = [];
    const skipSub = (p: number): number => {
        while (p < b.length && b[p] !== 0) p += (b[p] as number) + 1;
        return p + 1;
    };
    for (let guard = 0; pos < b.length && guard < 20000; guard++) {
        const t = b[pos];
        if (t === 0x3b) break;
        if (t === 0x21) {
            const label = b[pos + 1];
            if (label === 0xff && ascii(b, pos + 3, 'NETSCAPE') && b[pos + 14] === 1)
                loops = dv.getUint16(pos + 15, true);
            if (label === 0xfe) {
                let p = pos + 2;
                while (p < b.length && b[p] !== 0) {
                    comments.push(latin1(b.subarray(p + 1, p + 1 + (b[p] as number))));
                    p += (b[p] as number) + 1;
                }
            }
            pos = skipSub(pos + 2);
        } else if (t === 0x2c) {
            frames++;
            const f = b[pos + 9] as number;
            pos += 10 + (f & 0x80 ? 3 * (2 << (f & 7)) : 0) + 1;
            pos = skipSub(pos);
        } else break;
    }
    info.push({ label: 'Frames', value: String(frames) });
    if (frames > 1)
        info.push({
            label: 'Loop count',
            value: loops === null ? 'Play once' : loops === 0 ? 'Infinite' : String(loops)
        });
    if (comments.length) info.push({ label: 'Comment', value: clean(comments.join(' ')) });
    meta.sections.push({ title: 'GIF', rows: info });
}

function readBmp(b: Uint8Array, meta: ImageMeta): void {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    if (b.length < 54) return;
    const comp =
        ['None (BI_RGB)', 'RLE8', 'RLE4', 'Bitfields'][dv.getUint32(30, true)] ?? String(dv.getUint32(30, true));
    meta.sections.push({
        title: 'BMP',
        rows: [
            { label: 'Bits per pixel', value: String(dv.getUint16(28, true)) },
            { label: 'Compression', value: comp },
            {
                label: 'Resolution',
                value: `${Math.round(dv.getInt32(38, true) * 0.0254)} × ${Math.round(dv.getInt32(42, true) * 0.0254)} DPI`
            }
        ]
    });
}

function readIco(b: Uint8Array, meta: ImageMeta): void {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const count = Math.min(dv.getUint16(4, true), 64);
    const rows: MetaRow[] = [];
    for (let i = 0; i < count && 6 + i * 16 + 16 <= b.length; i++) {
        const o = 6 + i * 16;
        rows.push({
            label: `Image ${i + 1}`,
            value: `${b[o] || 256} × ${b[o + 1] || 256}, ${dv.getUint16(o + 6, true) || '?'}-bit, ${dv.getUint32(o + 8, true).toLocaleString('en-US')} bytes`
        });
    }
    meta.sections.push({ title: `ICO (${dv.getUint16(4, true)} images)`, rows });
}

export function readImageMeta(b: Uint8Array): ImageMeta | null {
    const meta: ImageMeta = { format: '', sections: [], gps: null, privacy: [] };
    try {
        if (b.length > 8 && b[0] === 0x89 && ascii(b, 1, 'PNG')) {
            meta.format = 'PNG';
            readPng(b, meta);
        } else if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
            meta.format = 'JPEG';
            readJpeg(b, meta);
        } else if (ascii(b, 0, 'GIF8') && b.length > 13) {
            meta.format = 'GIF';
            readGif(b, meta);
        } else if (ascii(b, 0, 'RIFF') && ascii(b, 8, 'WEBP')) {
            meta.format = 'WebP';
            readWebp(b, meta);
        } else if (b[0] === 0x42 && b[1] === 0x4d) {
            meta.format = 'BMP';
            readBmp(b, meta);
        } else if (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) {
            meta.format = 'ICO';
            readIco(b, meta);
        } else return null;
    } catch {
        // Truncated or malformed metadata: show what was read so far.
    }
    return meta;
}
