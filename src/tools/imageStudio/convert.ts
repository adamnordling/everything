import type { WorkerEncodeRequest, WorkerEncodeResponse } from './engines/imageWorker';
import { optimizeSvgText } from './engines/vectorEngine';
import { sanitizeFilename, unsupportedMessage, validateFileBasic, validateMagicBytes } from './security';
import type { BatchItem, MediaConversionSettings, OutputFormat, SourceKind } from './types';
import { sanitizeSvg, validatePixelBounds } from '../../core/imageFile';

function replaceExt(filename: string, newExt: string): string {
    const clean = sanitizeFilename(filename);
    const dot = clean.lastIndexOf('.');
    const base = dot > 0 ? clean.slice(0, dot) : clean;
    return `${base}.${newExt}`;
}

function detectSourceKind(file: File): SourceKind {
    const name = file.name.toLowerCase();
    if (file.type === 'image/svg+xml' || name.endsWith('.svg')) return 'svg';
    if (file.type === 'image/jxl' || name.endsWith('.jxl')) return 'jxl';
    return 'raster';
}

/** One core is left for the page, and more than a few pictures at once would take too much memory. */
const MAX_WORKERS = Math.max(1, Math.min(3, navigator.hardwareConcurrency - 1));
/** The other encoders can use every core for one picture, so several at once would only get in each other's way. */
const ONE_CORE_FORMATS = new Set<OutputFormat>(['jpeg', 'webp', 'svg']);

/** How many pictures are worth converting to this format at the same time. */
export const parallelLimit = (format: OutputFormat): number => (ONE_CORE_FORMATS.has(format) ? MAX_WORKERS : 1);

interface ImageWorker {
    worker: Worker;
    jobs: Map<string, { resolve: (res: WorkerEncodeResponse) => void; reject: (err: Error) => void }>;
}

const workers: ImageWorker[] = [];
let nextJobSeq = 1;

function startWorker(): ImageWorker {
    const worker = new Worker(new URL('./engines/imageWorker.ts', import.meta.url), { type: 'module' });
    const started: ImageWorker = { worker, jobs: new Map() };
    worker.addEventListener('message', (event: MessageEvent<WorkerEncodeResponse>) => {
        const res = event.data;
        const job = started.jobs.get(res.jobId);
        if (!job) return;
        started.jobs.delete(res.jobId);
        if (res.ok) job.resolve(res);
        else job.reject(new Error(res.error ?? 'Worker failed'));
    });
    // It crashed or could not be loaded: no job will be answered, and the next one needs a new worker
    worker.addEventListener('error', () => {
        worker.terminate();
        const at = workers.indexOf(started);
        if (at >= 0) workers.splice(at, 1);
        for (const job of started.jobs.values()) {
            job.reject(new Error('The image converter stopped. Check your connection and try again.'));
        }
        started.jobs.clear();
    });
    workers.push(started);
    return started;
}

/** The least busy of the first `limit` workers, or a new one while they are all busy and there is room. */
function pickWorker(limit: number): ImageWorker {
    const [best] = workers.slice(0, limit).sort((a, b) => a.jobs.size - b.jobs.size);
    return best && (!best.jobs.size || workers.length >= limit) ? best : startWorker();
}

/** Starts the worker ahead of the first job. Not done on import, as hovering the menu imports this too. */
export function warmUpWorker(): void {
    if (!workers.length) startWorker();
}

/** Gives back the memory of the extra workers after a batch; the first one stays for the preview. */
export function stopExtraWorkers(): void {
    for (const extra of workers.splice(1)) {
        if (extra.jobs.size) workers.push(extra);
        else extra.worker.terminate();
    }
}

export function runWorkerJob(
    req: Omit<WorkerEncodeRequest, 'jobId'>,
    transfer: Transferable[]
): Promise<WorkerEncodeResponse> {
    const jobId = `ip-${nextJobSeq++}`;
    return new Promise((resolve, reject) => {
        const { worker, jobs } = pickWorker(req.settings ? parallelLimit(req.settings.format) : 1);
        jobs.set(jobId, { resolve, reject });
        worker.postMessage({ ...req, jobId }, transfer);
    });
}

async function renderSvgToImageData(svgText: string, targetW?: number, targetH?: number): Promise<ImageData> {
    const safeSvg = sanitizeSvg(svgText);
    const blob = new Blob([safeSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = (): void => {
                resolve(el);
            };
            el.onerror = (): void => {
                reject(new Error('Failed to parse SVG'));
            };
            el.src = url;
        });

        const natW = img.naturalWidth > 0 ? img.naturalWidth : 512;
        const natH = img.naturalHeight > 0 ? img.naturalHeight : 512;
        const w = targetW && targetW > 0 ? targetW : natW;
        const h = targetH && targetH > 0 ? targetH : natH;
        validatePixelBounds(w, h);

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable');
        ctx.drawImage(img, 0, 0, w, h);
        return ctx.getImageData(0, 0, w, h);
    } finally {
        URL.revokeObjectURL(url);
    }
}

/** A JPEG XL file's pixels from when it was added, so its first conversion need not decode it again. */
const decodedJxl = new WeakMap<BatchItem, ImageData>();

export async function decodeSourceToImageData(item: BatchItem, targetW?: number, targetH?: number): Promise<ImageData> {
    if (item.sourceKind === 'svg') {
        const svgText = await item.file.text();
        return await renderSvgToImageData(svgText, targetW, targetH);
    }

    if (item.sourceKind === 'jxl') {
        const kept = decodedJxl.get(item);
        if (kept) {
            decodedJxl.delete(item);
            return kept;
        }
        const buf = await item.file.arrayBuffer();
        const res = await runWorkerJob({ action: 'decode-jxl', rawFileBuffer: buf }, [buf]);
        if (!res.decodedRgba || !res.width || !res.height) {
            throw new Error('Failed to decode JXL image');
        }
        validatePixelBounds(res.width, res.height);
        return new ImageData(new Uint8ClampedArray(res.decodedRgba), res.width, res.height);
    }

    const bitmap = await createImageBitmap(item.file);
    try {
        validatePixelBounds(bitmap.width, bitmap.height);
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable');
        ctx.drawImage(bitmap, 0, 0);
        return ctx.getImageData(0, 0, canvas.width, canvas.height);
    } finally {
        bitmap.close();
    }
}

/** Checks the size; a picture that is too large is rejected, and its preview freed. */
function keepOrRevoke(previewUrl: string, dims: { w: number; h: number }): void {
    try {
        validatePixelBounds(dims.w, dims.h);
    } catch (err) {
        URL.revokeObjectURL(previewUrl);
        throw err;
    }
}

export async function inspectIncomingFile(file: File): Promise<BatchItem> {
    validateFileBasic(file);
    await validateMagicBytes(file);

    const safeName = sanitizeFilename(file.name);
    const sourceKind = detectSourceKind(file);
    const id = `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    if (sourceKind === 'jxl') {
        const buf = await file.arrayBuffer();
        const res = await runWorkerJob({ action: 'decode-jxl', rawFileBuffer: buf }, [buf]);
        const w = res.width ?? 0;
        const h = res.height ?? 0;
        validatePixelBounds(w, h);
        let previewUrl = '';
        const pixels =
            res.decodedRgba && w > 0 && h > 0 ? new ImageData(new Uint8ClampedArray(res.decodedRgba), w, h) : null;
        if (pixels) {
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.putImageData(pixels, 0, 0);
                const previewBlob = await new Promise<Blob | null>(resolve => {
                    canvas.toBlob(resolve, 'image/png');
                });
                if (previewBlob) previewUrl = URL.createObjectURL(previewBlob);
            }
        }
        const item: BatchItem = {
            id,
            file,
            name: safeName,
            sourceKind,
            originalSize: file.size,
            width: w,
            height: h,
            previewUrl,
            customSettings: null,
            status: 'idle'
        };
        if (pixels) decodedJxl.set(item, pixels);
        return item;
    }

    if (sourceKind === 'svg') {
        const rawSvg = await file.text();
        const safeSvg = sanitizeSvg(rawSvg);
        const cleanBlob = new Blob([safeSvg], { type: 'image/svg+xml;charset=utf-8' });
        const previewUrl = URL.createObjectURL(cleanBlob);
        const dims = await new Promise<{ w: number; h: number }>((resolve, reject) => {
            const img = new Image();
            img.onload = (): void => {
                resolve({ w: img.naturalWidth || 512, h: img.naturalHeight || 512 });
            };
            img.onerror = (): void => {
                URL.revokeObjectURL(previewUrl);
                reject(new Error(unsupportedMessage(safeName)));
            };
            img.src = previewUrl;
        });
        keepOrRevoke(previewUrl, dims);
        return {
            id,
            file,
            name: safeName,
            sourceKind,
            originalSize: file.size,
            width: dims.w,
            height: dims.h,
            previewUrl,
            customSettings: null,
            status: 'idle'
        };
    }

    const previewUrl = URL.createObjectURL(file);
    const dims = await new Promise<{ w: number; h: number }>((resolve, reject) => {
        const img = new Image();
        img.onload = (): void => {
            resolve({ w: img.naturalWidth || 512, h: img.naturalHeight || 512 });
        };
        img.onerror = (): void => {
            URL.revokeObjectURL(previewUrl);
            reject(new Error(unsupportedMessage(safeName)));
        };
        img.src = previewUrl;
    });

    keepOrRevoke(previewUrl, dims);
    return {
        id,
        file,
        name: safeName,
        sourceKind,
        originalSize: file.size,
        width: dims.w,
        height: dims.h,
        previewUrl,
        customSettings: null,
        status: 'idle'
    };
}

const THUMB_PX = 128;

/** A small copy for the file strip, where redrawing forty full-size photos is slow. */
export async function makeThumb(item: BatchItem): Promise<string> {
    try {
        const img = new Image();
        img.src = item.previewUrl;
        await img.decode();
        const scale = Math.min(1, THUMB_PX / Math.min(item.width, item.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(item.width * scale));
        canvas.height = Math.max(1, Math.round(item.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return item.previewUrl;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise<Blob | null>(resolve => {
            canvas.toBlob(resolve);
        });
        return blob ? URL.createObjectURL(blob) : item.previewUrl;
    } catch {
        // Some browsers cannot redraw some SVGs, and then the original does
        return item.previewUrl;
    }
}

/** The worker reads the pixels itself, so a large photo does not freeze the page. */
async function encodeBitmapInWorker(file: File, settings: MediaConversionSettings): Promise<WorkerEncodeResponse> {
    const bitmap = await createImageBitmap(file);
    try {
        validatePixelBounds(bitmap.width, bitmap.height);
    } catch (err) {
        bitmap.close();
        throw err;
    }
    return await runWorkerJob({ action: 'encode', bitmap, settings }, [bitmap]);
}

async function encodePixelsInWorker(item: BatchItem, settings: MediaConversionSettings): Promise<WorkerEncodeResponse> {
    const isSvgVector = item.sourceKind === 'svg';
    const svgTargetW = isSvgVector && settings.resizeEnabled && settings.width > 0 ? settings.width : undefined;
    const svgTargetH = isSvgVector && settings.resizeEnabled && settings.height > 0 ? settings.height : undefined;
    const imgData = await decodeSourceToImageData(item, svgTargetW, svgTargetH);

    const effectiveSettings: MediaConversionSettings = isSvgVector ? { ...settings, resizeEnabled: false } : settings;

    // Handed over rather than copied: the pixels are not used here again
    const rgbaBuffer = imgData.data.buffer;
    return await runWorkerJob(
        {
            action: 'encode',
            rgbaBuffer,
            sourceWidth: imgData.width,
            sourceHeight: imgData.height,
            settings: effectiveSettings
        },
        [rgbaBuffer]
    );
}

export async function convertItem(
    item: BatchItem,
    settings: MediaConversionSettings
): Promise<{ blob: Blob; filename: string }> {
    if (settings.resizeEnabled) {
        validatePixelBounds(settings.width || 1, settings.height || 1);
    }

    if (item.sourceKind === 'svg' && settings.format === 'svg') {
        const raw = await item.file.text();
        const optimized = await optimizeSvgText(raw, settings.svgOptimizeMultipass);
        return {
            blob: new Blob([optimized], { type: 'image/svg+xml;charset=utf-8' }),
            filename: replaceExt(item.name, 'min.svg')
        };
    }

    const res =
        item.sourceKind === 'raster' && typeof OffscreenCanvas !== 'undefined'
            ? await encodeBitmapInWorker(item.file, settings)
            : await encodePixelsInWorker(item, settings);

    if (!res.outputBuffer || !res.mimeType) {
        throw new Error('Encoding returned empty buffer');
    }

    const extMap: Record<OutputFormat, string> = {
        webp: 'webp',
        avif: 'avif',
        jpeg: 'jpg',
        png: 'png',
        jxl: 'jxl',
        ico: 'ico',
        svg: 'svg'
    };

    return {
        blob: new Blob([res.outputBuffer], { type: res.mimeType }),
        filename: replaceExt(item.name, extMap[settings.format])
    };
}
