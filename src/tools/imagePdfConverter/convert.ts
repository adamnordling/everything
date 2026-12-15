import type { WorkerEncodeRequest, WorkerEncodeResponse } from './engines/imageWorker';
import {
    buildPdfFromImageBlobs,
    getPdfPageCount,
    optimizeSvgText,
    renderPdfPagesToImages,
    traceImageDataToSvg
} from './engines/vectorPdfEngine';
import { sanitizeFilename, validateFileBasic, validateMagicBytes } from './security';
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
    if (file.type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
    if (file.type === 'image/svg+xml' || name.endsWith('.svg')) return 'svg';
    if (file.type === 'image/jxl' || name.endsWith('.jxl')) return 'jxl';
    return 'raster';
}

let worker: Worker | null = null;
let nextJobSeq = 1;
const pendingJobs = new Map<string, { resolve: (res: WorkerEncodeResponse) => void; reject: (err: Error) => void }>();

function startWorker(): Worker {
    const started = new Worker(new URL('./engines/imageWorker.ts', import.meta.url), { type: 'module' });
    started.addEventListener('message', (event: MessageEvent<WorkerEncodeResponse>) => {
        const res = event.data;
        const job = pendingJobs.get(res.jobId);
        if (!job) return;
        pendingJobs.delete(res.jobId);
        if (res.ok) job.resolve(res);
        else job.reject(new Error(res.error ?? 'Worker failed'));
    });
    // It crashed or could not be loaded: no job will be answered, and the next one needs a new worker
    started.addEventListener('error', () => {
        started.terminate();
        worker = null;
        for (const job of pendingJobs.values()) {
            job.reject(new Error('The image converter stopped. Check your connection and try again.'));
        }
        pendingJobs.clear();
    });
    return started;
}

/** Starts the worker ahead of the first job. Not done on import, as hovering the menu imports this too. */
export function warmUpWorker(): void {
    worker ??= startWorker();
}

export function runWorkerJob(
    req: Omit<WorkerEncodeRequest, 'jobId'>,
    transfer: Transferable[]
): Promise<WorkerEncodeResponse> {
    const jobId = `ip-${nextJobSeq++}`;
    return new Promise((resolve, reject) => {
        pendingJobs.set(jobId, { resolve, reject });
        worker ??= startWorker();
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

export async function decodeSourceToImageData(item: BatchItem, targetW?: number, targetH?: number): Promise<ImageData> {
    if (item.sourceKind === 'svg') {
        const svgText = await item.file.text();
        return await renderSvgToImageData(svgText, targetW, targetH);
    }

    if (item.sourceKind === 'jxl') {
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

export async function inspectIncomingFile(file: File): Promise<BatchItem> {
    validateFileBasic(file);
    await validateMagicBytes(file);

    const safeName = sanitizeFilename(file.name);
    const sourceKind = detectSourceKind(file);
    const id = `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    if (sourceKind === 'pdf') {
        const buf = await file.arrayBuffer();
        const pageCount = await getPdfPageCount(buf);
        return {
            id,
            file,
            name: safeName,
            sourceKind,
            originalSize: file.size,
            width: 0,
            height: 0,
            pageCount,
            previewUrl: '',
            customSettings: null,
            status: 'idle'
        };
    }

    if (sourceKind === 'jxl') {
        const buf = await file.arrayBuffer();
        const res = await runWorkerJob({ action: 'decode-jxl', rawFileBuffer: buf }, [buf]);
        const w = res.width ?? 0;
        const h = res.height ?? 0;
        validatePixelBounds(w, h);
        let previewUrl = '';
        if (res.decodedRgba && w > 0 && h > 0) {
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.putImageData(new ImageData(new Uint8ClampedArray(res.decodedRgba), w, h), 0, 0);
                const previewBlob = await new Promise<Blob | null>(resolve => {
                    canvas.toBlob(resolve, 'image/png');
                });
                if (previewBlob) previewUrl = URL.createObjectURL(previewBlob);
            }
        }
        return {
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
                reject(new Error(`Invalid SVG: ${safeName}`));
            };
            img.src = previewUrl;
        });
        validatePixelBounds(dims.w, dims.h);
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
            reject(new Error(`Unsupported or corrupted image: ${safeName}`));
        };
        img.src = previewUrl;
    });

    validatePixelBounds(dims.w, dims.h);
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

export async function convertItem(
    item: BatchItem,
    settings: MediaConversionSettings
): Promise<{ blob: Blob; filename: string; extraOutputs?: Array<{ name: string; blob: Blob }> }> {
    if (settings.resizeEnabled) {
        validatePixelBounds(settings.width || 1, settings.height || 1);
    }

    if (item.sourceKind === 'pdf') {
        const buf = await item.file.arrayBuffer();
        const pages = await renderPdfPagesToImages(buf, settings.pdfDpi, settings.pdfPageFormat, settings.quality);
        if (pages.length === 0) throw new Error('PDF contains no pages');

        const ext = settings.pdfPageFormat === 'jpeg' ? 'jpg' : settings.pdfPageFormat;
        if (pages.length === 1) {
            return {
                blob: (pages[0] as (typeof pages)[number]).blob,
                filename: replaceExt(item.name, ext)
            };
        }

        const { default: JSZip } = await import('jszip');
        const zip = new JSZip();
        const base = sanitizeFilename(item.name.replace(/\.pdf$/i, ''));
        const extras: Array<{ name: string; blob: Blob }> = [];
        pages.forEach(p => {
            const name = `${base}-page-${String(p.pageNum).padStart(2, '0')}.${ext}`;
            zip.file(name, p.blob);
            extras.push({ name, blob: p.blob });
        });
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        return {
            blob: zipBlob,
            filename: `${base}-pages.zip`,
            extraOutputs: extras
        };
    }

    if (item.sourceKind === 'svg' && settings.format === 'svg') {
        const raw = await item.file.text();
        const optimized = await optimizeSvgText(raw, settings.svgOptimizeMultipass);
        return {
            blob: new Blob([optimized], { type: 'image/svg+xml;charset=utf-8' }),
            filename: replaceExt(item.name, 'min.svg')
        };
    }

    if (settings.format === 'svg') {
        const imgData = await decodeSourceToImageData(item);
        const svgOut = await traceImageDataToSvg(imgData, settings);
        return {
            blob: new Blob([svgOut], { type: 'image/svg+xml;charset=utf-8' }),
            filename: replaceExt(item.name, 'svg')
        };
    }

    if (settings.format === 'pdf') {
        const imgData = await decodeSourceToImageData(
            item,
            settings.resizeEnabled ? settings.width : undefined,
            settings.resizeEnabled ? settings.height : undefined
        );
        const rgbaCopy = imgData.data.buffer.slice(
            imgData.data.byteOffset,
            imgData.data.byteOffset + imgData.data.byteLength
        );
        const pngSettings: MediaConversionSettings = {
            ...settings,
            format: 'png',
            resizeEnabled: settings.resizeEnabled && item.sourceKind !== 'svg',
            pngQuantize: false,
            pngOxipngLevel: 2
        };
        const workerRes = await runWorkerJob(
            {
                action: 'encode',
                rgbaBuffer: rgbaCopy,
                sourceWidth: imgData.width,
                sourceHeight: imgData.height,
                settings: pngSettings
            },
            [rgbaCopy]
        );
        if (!workerRes.outputBuffer) throw new Error('PNG intermediate encode failed');
        const pdfBytes = await buildPdfFromImageBlobs([
            {
                bytes: workerRes.outputBuffer,
                type: 'png',
                width: workerRes.width ?? imgData.width,
                height: workerRes.height ?? imgData.height
            }
        ]);
        return {
            blob: new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }),
            filename: replaceExt(item.name, 'pdf')
        };
    }

    const isSvgVector = item.sourceKind === 'svg';
    const svgTargetW = isSvgVector && settings.resizeEnabled && settings.width > 0 ? settings.width : undefined;
    const svgTargetH = isSvgVector && settings.resizeEnabled && settings.height > 0 ? settings.height : undefined;
    const imgData = await decodeSourceToImageData(item, svgTargetW, svgTargetH);

    const effectiveSettings: MediaConversionSettings = isSvgVector ? { ...settings, resizeEnabled: false } : settings;

    const rgbaCopy = imgData.data.buffer.slice(
        imgData.data.byteOffset,
        imgData.data.byteOffset + imgData.data.byteLength
    );
    const res = await runWorkerJob(
        {
            action: 'encode',
            rgbaBuffer: rgbaCopy,
            sourceWidth: imgData.width,
            sourceHeight: imgData.height,
            settings: effectiveSettings
        },
        [rgbaCopy]
    );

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
        svg: 'svg',
        pdf: 'pdf'
    };

    return {
        blob: new Blob([res.outputBuffer], { type: res.mimeType }),
        filename: replaceExt(item.name, extMap[settings.format])
    };
}
