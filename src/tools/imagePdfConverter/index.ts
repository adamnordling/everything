import type { WorkerEncodeRequest, WorkerEncodeResponse } from './engines/imageWorker';
import './imagePdfConverter.css';
import {
    buildPdfFromImageBlobs,
    getPdfPageCount,
    optimizeSvgText,
    renderPdfPagesToImages,
    traceImageDataToSvg
} from './engines/vectorPdfEngine';
import template from './imagePdfConverterView.html?raw';
import {
    MAX_BATCH_FILES,
    MAX_BATCH_TOTAL_BYTES,
    sanitizeFilename,
    validateFileBasic,
    validateMagicBytes
} from './security';
import { renderSettingsForm } from './settingsForm';
import {
    type BatchItem,
    type MediaConversionSettings,
    type OutputFormat,
    type SourceKind,
    createDefaultSettings
} from './types';
import { escapeHtml, bindDropzone, bindFilePicker, downloadBlob } from '../../core/dom';
import { sanitizeSvg, validatePixelBounds } from '../../core/imageFile';

function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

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

function cloneSettings(s: MediaConversionSettings): MediaConversionSettings {
    return {
        ...s,
        icoSizes: [...s.icoSizes]
    };
}

function triggerDownload(blob: Blob, filename: string): void {
    downloadBlob(blob, sanitizeFilename(filename));
}

export function initImagePdfConverter(stage: HTMLElement): void {
    stage.innerHTML = template;

    let worker: Worker | null = null;
    let nextJobSeq = 1;
    const pendingJobs = new Map<
        string,
        { resolve: (res: WorkerEncodeResponse) => void; reject: (err: Error) => void }
    >();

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
    worker = startWorker();

    function runWorkerJob(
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

    let viewMode: 'single' | 'batch' = 'single';
    let singleItem: BatchItem | null = null;
    const singleSettings: MediaConversionSettings = createDefaultSettings();
    let singleLivePreview = true;
    let singleDebounceTimer: number | undefined;
    let singleLatestEncodeToken = 0;
    let singleLoadToken = 0;

    let batchItems: BatchItem[] = [];
    const batchGlobalSettings: MediaConversionSettings = createDefaultSettings();
    let editingOverrideItemId: string | null = null;
    let overrideDraft: MediaConversionSettings | null = null;

    const modeSingleBtn = document.getElementById('ip-mode-single');
    const modeBatchBtn = document.getElementById('ip-mode-batch');
    const singleView = document.getElementById('ip-single-view');
    const batchView = document.getElementById('ip-batch-view');

    const singleDropzone = document.getElementById('ip-single-dropzone');
    const singleFileInput = document.getElementById('ip-single-file-input') as HTMLInputElement | null;
    const singlePasteBtn = document.getElementById('ip-single-paste-btn');
    const singleErrorEl = document.getElementById('ip-single-error');
    const singleStage = document.getElementById('ip-single-stage');

    const singleFilenameEl = document.getElementById('ip-single-filename');
    const statOrigEl = document.getElementById('ip-stat-orig');
    const statNewEl = document.getElementById('ip-stat-new');
    const statSavedEl = document.getElementById('ip-stat-saved');
    const statTimeEl = document.getElementById('ip-stat-time');
    const singleChangeBtn = document.getElementById('ip-single-change-btn');

    const compareBox = document.getElementById('ip-compare-box');
    const canvasWrap = document.getElementById('ip-compare-canvas-wrap');
    const imgBefore = document.getElementById('ip-img-before') as HTMLImageElement | null;
    const imgAfter = document.getElementById('ip-img-after') as HTMLImageElement | null;
    const afterWrap = document.getElementById('ip-compare-after-wrap');
    const compareHandle = document.getElementById('ip-compare-handle');
    const compareRange = document.getElementById('ip-compare-range') as HTMLInputElement | null;
    const afterCornerTag = document.getElementById('ip-after-corner-tag');
    const nonImagePreview = document.getElementById('ip-nonimage-preview');
    const zoomBtns = stage.querySelectorAll<HTMLButtonElement>('[data-zoom]');

    const autoPreviewCheck = document.getElementById('ip-auto-preview-check') as HTMLInputElement | null;
    const singleSettingsMount = document.getElementById('ip-single-settings-mount');
    const singleConvertBtn = document.getElementById('ip-single-convert-btn');
    const singleDownloadBtn = document.getElementById('ip-single-download-btn') as HTMLButtonElement | null;

    const batchDropzone = document.getElementById('ip-batch-dropzone');
    const batchFileInput = document.getElementById('ip-batch-file-input') as HTMLInputElement | null;
    const batchPasteBtn = document.getElementById('ip-batch-paste-btn');
    const batchErrorEl = document.getElementById('ip-batch-error');
    const batchWorkspace = document.getElementById('ip-batch-workspace');
    const batchCountEl = document.getElementById('ip-batch-count');
    const batchProgressText = document.getElementById('ip-batch-progress-text');
    const batchProgressBar = document.getElementById('ip-batch-progress-bar');
    const batchQueueEl = document.getElementById('ip-batch-queue');
    const batchGlobalMount = document.getElementById('ip-batch-global-mount');
    const batchConvertBtn = document.getElementById('ip-batch-convert-btn') as HTMLButtonElement | null;
    const batchZipBtn = document.getElementById('ip-batch-zip-btn') as HTMLButtonElement | null;
    const batchPdfBtn = document.getElementById('ip-batch-pdf-btn') as HTMLButtonElement | null;
    const batchClearBtn = document.getElementById('ip-batch-clear-btn');

    const overrideModal = document.getElementById('ip-override-modal');
    const overrideTitle = document.getElementById('ip-override-title');
    const overrideMount = document.getElementById('ip-override-mount');
    const overrideCloseBtn = document.getElementById('ip-override-close-btn');
    const overrideResetBtn = document.getElementById('ip-override-reset-btn');
    const overrideSaveBtn = document.getElementById('ip-override-save-btn');

    function showErrorBanner(el: HTMLElement | null, msg: string | null): void {
        if (!el) return;
        if (!msg) {
            el.textContent = '';
            el.classList.add('is-hidden');
        } else {
            el.textContent = msg;
            el.classList.remove('is-hidden');
        }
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

    async function decodeSourceToImageData(item: BatchItem, targetW?: number, targetH?: number): Promise<ImageData> {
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

    async function inspectIncomingFile(file: File): Promise<BatchItem> {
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

    async function convertItem(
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

        const effectiveSettings: MediaConversionSettings = isSvgVector
            ? { ...settings, resizeEnabled: false }
            : settings;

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

    function setSplitPercent(pct: number): void {
        const clamped = Math.max(0, Math.min(100, pct));
        if (afterWrap) afterWrap.style.clipPath = `inset(0 0 0 ${clamped}%)`;
        if (compareHandle) compareHandle.style.left = `${clamped}%`;
        if (compareRange) compareRange.value = String(Math.round(clamped));
    }

    function applyZoom(zoomVal: string): void {
        zoomBtns.forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-zoom') === zoomVal);
        });
        if (!canvasWrap || !imgBefore || !imgAfter) return;
        if (zoomVal === 'fit') {
            canvasWrap.classList.remove('is-zoomed', 'is-pixelated');
            imgBefore.style.width = '';
            imgAfter.style.width = '';
        } else {
            const factor = parseFloat(zoomVal) || 1;
            const baseW = singleItem && singleItem.width > 0 ? singleItem.width : imgBefore.naturalWidth || 512;
            const scaledW = `${Math.round(baseW * factor)}px`;
            canvasWrap.classList.add('is-zoomed');
            canvasWrap.classList.toggle('is-pixelated', factor >= 2);
            imgBefore.style.width = scaledW;
            imgAfter.style.width = scaledW;
        }
    }

    async function runSingleEncode(): Promise<void> {
        if (!singleItem) return;
        const token = ++singleLatestEncodeToken;

        if (statNewEl) statNewEl.textContent = 'Encoding...';
        if (statSavedEl) statSavedEl.classList.add('is-hidden');
        if (statTimeEl) statTimeEl.textContent = '';
        if (singleDownloadBtn) singleDownloadBtn.disabled = true;

        const t0 = performance.now();
        try {
            const result = await convertItem(singleItem, cloneSettings(singleSettings));
            if (token !== singleLatestEncodeToken) return;

            if (singleItem.outputUrl) URL.revokeObjectURL(singleItem.outputUrl);
            const isPreviewableImage = result.blob.type.startsWith('image/') && result.blob.type !== 'image/jxl';

            const outUrl = URL.createObjectURL(result.blob);
            singleItem.outputBlob = result.blob;
            singleItem.outputUrl = outUrl;
            singleItem.outputFilename = result.filename;
            singleItem.outputSize = result.blob.size;
            singleItem.status = 'done';

            const elapsedMs = Math.round(performance.now() - t0);
            const diffPct = Math.round(((singleItem.originalSize - result.blob.size) / singleItem.originalSize) * 100);

            if (statNewEl) {
                statNewEl.textContent = `${formatBytes(result.blob.size)} (${result.filename.split('.').pop()?.toUpperCase() ?? ''})`;
            }
            if (statSavedEl) {
                statSavedEl.textContent = diffPct >= 0 ? `-${diffPct}%` : `+${Math.abs(diffPct)}%`;
                statSavedEl.classList.remove('is-hidden');
                statSavedEl.classList.toggle('is-complete', diffPct >= 0);
            }
            if (statTimeEl) statTimeEl.textContent = `${elapsedMs} ms`;
            if (singleDownloadBtn) singleDownloadBtn.disabled = false;
            if (afterCornerTag) afterCornerTag.textContent = singleSettings.format.toUpperCase();

            if (isPreviewableImage && singleItem.sourceKind !== 'pdf') {
                nonImagePreview?.classList.add('is-hidden');
                if (imgAfter) imgAfter.src = outUrl;
            } else if (nonImagePreview) {
                nonImagePreview.innerHTML = `
                    <span class="pill-badge is-complete">✓ Conversion Ready</span>
                    <strong class="font-mono">${escapeHtml(result.filename)}</strong>
                    <span class="muted-note font-mono">
                        ${formatBytes(result.blob.size)} · Ready to download
                        ${result.extraOutputs ? ` (${result.extraOutputs.length} pages in ZIP)` : ''}
                    </span>
                `;
                nonImagePreview.classList.remove('is-hidden');
            }
        } catch (err) {
            if (token !== singleLatestEncodeToken) return;
            if (statNewEl) statNewEl.textContent = err instanceof Error ? err.message : 'Encode error';
        }
    }

    function scheduleSingleEncode(): void {
        if (!singleLivePreview || !singleItem) return;
        window.clearTimeout(singleDebounceTimer);
        singleDebounceTimer = window.setTimeout(() => {
            void runSingleEncode();
        }, 220);
    }

    async function loadSingleFile(file: File): Promise<void> {
        const token = ++singleLoadToken;
        showErrorBanner(singleErrorEl, null);
        try {
            const item = await inspectIncomingFile(file);
            // Another file was chosen while this one was being read
            if (token !== singleLoadToken) {
                if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
                return;
            }
            if (singleItem) {
                if (singleItem.previewUrl) URL.revokeObjectURL(singleItem.previewUrl);
                if (singleItem.outputUrl) URL.revokeObjectURL(singleItem.outputUrl);
            }
            singleItem = item;

            if (item.sourceKind === 'pdf') {
                singleSettings.format = 'png';
            } else {
                singleSettings.width = item.width || 512;
                singleSettings.height = item.height || 512;
            }

            singleDropzone?.classList.add('is-hidden');
            singleStage?.classList.remove('is-hidden');

            if (singleFilenameEl) singleFilenameEl.textContent = item.name;
            if (statOrigEl) {
                const dimStr =
                    item.sourceKind === 'pdf' ? `${item.pageCount ?? 1} pages` : `${item.width}×${item.height}`;
                statOrigEl.textContent = `${formatBytes(item.originalSize)} · ${dimStr}`;
            }

            if (item.previewUrl && imgBefore && imgAfter) {
                imgBefore.src = item.previewUrl;
                imgAfter.src = item.previewUrl;
                nonImagePreview?.classList.add('is-hidden');
            } else if (nonImagePreview) {
                nonImagePreview.innerHTML = `
                    <span class="pill-badge">PDF DOCUMENT (${item.pageCount ?? 1} pages)</span>
                    <strong class="font-mono">${escapeHtml(item.name)}</strong>
                    <span class="muted-note font-mono">Extracting pages at ${singleSettings.pdfDpi} DPI...</span>
                `;
                nonImagePreview.classList.remove('is-hidden');
            }

            applyZoom('fit');
            setSplitPercent(50);

            const aspect = item.width > 0 && item.height > 0 ? item.width / item.height : 1;
            if (singleSettingsMount) {
                renderSettingsForm(singleSettingsMount, singleSettings, item.sourceKind, aspect, scheduleSingleEncode);
            }
            void runSingleEncode();
        } catch (err) {
            if (token !== singleLoadToken) return;
            showErrorBanner(singleErrorEl, err instanceof Error ? err.message : 'File rejected');
        }
    }

    let draggingSplit = false;
    compareHandle?.addEventListener('pointerdown', (e: PointerEvent) => {
        e.preventDefault();
        draggingSplit = true;
        compareHandle.setPointerCapture(e.pointerId);
    });
    window.addEventListener('pointermove', (e: PointerEvent) => {
        if (!draggingSplit || !compareBox) return;
        const rect = compareBox.getBoundingClientRect();
        const pct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        setSplitPercent(pct);
    });
    window.addEventListener('pointerup', () => {
        draggingSplit = false;
    });
    compareRange?.addEventListener('input', () => {
        setSplitPercent(parseFloat(compareRange.value));
    });

    zoomBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            applyZoom(btn.getAttribute('data-zoom') ?? 'fit');
        });
    });

    autoPreviewCheck?.addEventListener('change', () => {
        singleLivePreview = autoPreviewCheck.checked;
    });
    singleConvertBtn?.addEventListener('click', () => {
        void runSingleEncode();
    });
    singleDownloadBtn?.addEventListener('click', () => {
        if (singleItem?.outputBlob && singleItem.outputFilename) {
            triggerDownload(singleItem.outputBlob, singleItem.outputFilename);
        }
    });
    singleChangeBtn?.addEventListener('click', () => {
        window.clearTimeout(singleDebounceTimer);
        // Makes an encode that is still running discard its result
        singleLatestEncodeToken++;
        singleLoadToken++;
        if (singleItem?.previewUrl) URL.revokeObjectURL(singleItem.previewUrl);
        if (singleItem?.outputUrl) URL.revokeObjectURL(singleItem.outputUrl);
        singleItem = null;
        showErrorBanner(singleErrorEl, null);
        singleStage?.classList.add('is-hidden');
        singleDropzone?.classList.remove('is-hidden');
    });

    function renderBatchQueue(): void {
        if (!batchQueueEl || !batchWorkspace || !batchCountEl) return;
        batchWorkspace.classList.toggle('is-hidden', batchItems.length === 0);
        batchCountEl.textContent = `${batchItems.length} ${batchItems.length === 1 ? 'File' : 'Files'}`;

        const doneItems = batchItems.filter(i => i.status === 'done' && i.outputBlob);
        if (batchZipBtn) batchZipBtn.disabled = doneItems.length === 0;
        if (batchPdfBtn) {
            const rasterCount = batchItems.filter(i => i.sourceKind !== 'pdf').length;
            batchPdfBtn.disabled = rasterCount === 0;
        }

        batchQueueEl.innerHTML = batchItems
            .map(item => {
                const eff = item.customSettings ?? batchGlobalSettings;
                const isCustom = item.customSettings !== null;
                const fmtBadge =
                    item.sourceKind === 'pdf'
                        ? `PDF -> ${eff.pdfPageFormat.toUpperCase()} (${eff.pdfDpi} DPI)`
                        : `${eff.format.toUpperCase()} ${eff.quality}%${eff.resizeEnabled ? ` · ${eff.width}×${eff.height}` : ''}`;

                let statusHtml = `<span class="pill-badge">${isCustom ? 'Custom: ' : ''}${fmtBadge}</span>`;
                if (item.status === 'processing') {
                    statusHtml += `<span class="muted-note font-mono">Encoding...</span>`;
                } else if (item.status === 'done' && item.outputSize !== undefined) {
                    const diff = Math.round(((item.originalSize - item.outputSize) / item.originalSize) * 100);
                    statusHtml += `<span class="pill-badge is-complete">${formatBytes(item.outputSize)} (${diff >= 0 ? `-${diff}%` : `+${Math.abs(diff)}%`})</span>`;
                } else if (item.status === 'error') {
                    statusHtml += `<span class="pill-badge" style="color:var(--accent-rose);">${escapeHtml(item.errorMsg ?? 'Error')}</span>`;
                }

                const thumbHtml = item.previewUrl
                    ? `<img class="ip-batch-thumb" src="${item.previewUrl}" alt="" />`
                    : `<div class="ip-batch-thumb">${item.sourceKind.toUpperCase()}</div>`;

                return `
                    <div class="ip-batch-row ${isCustom ? 'is-custom' : ''}" data-item-id="${item.id}">
                        ${thumbHtml}
                        <div class="ip-batch-info">
                            <span class="ip-batch-name font-mono">${escapeHtml(item.name)}</span>
                            <div class="ip-batch-sub font-mono">
                                <span>${formatBytes(item.originalSize)}</span>
                                ${item.width > 0 ? `<span>${item.width}×${item.height}</span>` : ''}
                                ${statusHtml}
                            </div>
                        </div>
                        <div class="ip-batch-row-actions">
                            <button type="button" class="btn-action-pill" data-ip-edit="${item.id}">
                                ${isCustom ? 'Edit Custom' : 'Customize'}
                            </button>
                            ${
                                item.status === 'done' && item.outputBlob
                                    ? `<button type="button" class="btn-action-pill highlight" data-ip-dl="${item.id}">Save</button>`
                                    : ''
                            }
                            <button type="button" class="icon-action-btn btn-delete" data-ip-del="${item.id}" title="Remove">&times;</button>
                        </div>
                    </div>
                `;
            })
            .join('');

        batchQueueEl.querySelectorAll<HTMLButtonElement>('[data-ip-edit]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-ip-edit');
                if (id) openOverrideModal(id);
            });
        });
        batchQueueEl.querySelectorAll<HTMLButtonElement>('[data-ip-dl]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-ip-dl');
                const found = batchItems.find(x => x.id === id);
                if (found?.outputBlob && found.outputFilename) {
                    triggerDownload(found.outputBlob, found.outputFilename);
                }
            });
        });
        batchQueueEl.querySelectorAll<HTMLButtonElement>('[data-ip-del]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-ip-del');
                const target = batchItems.find(x => x.id === id);
                if (target) {
                    if (target.previewUrl) URL.revokeObjectURL(target.previewUrl);
                    if (target.outputUrl) URL.revokeObjectURL(target.outputUrl);
                }
                batchItems = batchItems.filter(x => x.id !== id);
                renderBatchQueue();
            });
        });
    }

    /** Results made with the old shared settings no longer match what the rows say. */
    function onGlobalSettingsChange(): void {
        batchItems.forEach(item => {
            if (item.customSettings === null && item.status !== 'processing') item.status = 'idle';
        });
        renderBatchQueue();
    }

    function openOverrideModal(itemId: string): void {
        const item = batchItems.find(x => x.id === itemId);
        if (!item || !overrideModal || !overrideMount) return;

        editingOverrideItemId = itemId;
        overrideDraft = cloneSettings(item.customSettings ?? batchGlobalSettings);
        if (!overrideDraft.resizeEnabled && item.width > 0) {
            overrideDraft.width = item.width;
            overrideDraft.height = item.height;
        }
        if (overrideTitle) overrideTitle.textContent = `Custom Settings: ${item.name}`;

        const aspect = item.width > 0 && item.height > 0 ? item.width / item.height : 1;
        renderSettingsForm(overrideMount, overrideDraft, item.sourceKind, aspect, () => {
            // Draft updated directly
        });
        overrideModal.style.display = 'flex';
    }

    function closeOverrideModal(): void {
        if (overrideModal) overrideModal.style.display = 'none';
        editingOverrideItemId = null;
        overrideDraft = null;
    }

    overrideCloseBtn?.addEventListener('click', closeOverrideModal);
    overrideResetBtn?.addEventListener('click', () => {
        if (!editingOverrideItemId) return;
        const item = batchItems.find(x => x.id === editingOverrideItemId);
        if (item) {
            item.customSettings = null;
            item.status = 'idle';
        }
        closeOverrideModal();
        renderBatchQueue();
    });
    overrideSaveBtn?.addEventListener('click', () => {
        if (!editingOverrideItemId || !overrideDraft) return;
        const item = batchItems.find(x => x.id === editingOverrideItemId);
        if (item) {
            item.customSettings = cloneSettings(overrideDraft);
            item.status = 'idle';
        }
        closeOverrideModal();
        renderBatchQueue();
    });

    async function addBatchFiles(files: FileList | File[]): Promise<void> {
        const list = Array.from(files);
        const warnings: string[] = [];
        let runningTotalBytes = batchItems.reduce((sum, i) => sum + i.originalSize, 0);

        for (const f of list) {
            if (batchItems.length >= MAX_BATCH_FILES) {
                warnings.push(`Batch limit reached (${MAX_BATCH_FILES} files max)`);
                break;
            }
            if (runningTotalBytes + f.size > MAX_BATCH_TOTAL_BYTES) {
                warnings.push(`"${f.name}" skipped: batch memory limit (200 MB total) reached`);
                continue;
            }
            try {
                const item = await inspectIncomingFile(f);
                batchItems.push(item);
                runningTotalBytes += f.size;
            } catch (err) {
                warnings.push(err instanceof Error ? err.message : `Skipped "${f.name}"`);
            }
        }

        showErrorBanner(batchErrorEl, warnings.length > 0 ? warnings.join(' · ') : null);

        if (batchGlobalMount && !batchGlobalMount.hasChildNodes()) {
            renderSettingsForm(batchGlobalMount, batchGlobalSettings, 'mixed', 1, onGlobalSettingsChange);
        }
        renderBatchQueue();
    }

    if (batchConvertBtn) {
        const convertBtn = batchConvertBtn;
        convertBtn.addEventListener('click', () => {
            void (async (): Promise<void> => {
                if (batchItems.length === 0) return;
                convertBtn.disabled = true;

                let doneCount = 0;
                for (const item of batchItems) {
                    item.status = 'processing';
                    if (batchProgressText) {
                        batchProgressText.textContent = `Converting ${doneCount + 1} / ${batchItems.length}...`;
                    }
                    renderBatchQueue();

                    try {
                        const effective = cloneSettings(item.customSettings ?? batchGlobalSettings);
                        const res = await convertItem(item, effective);
                        if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
                        item.outputBlob = res.blob;
                        item.outputFilename = res.filename;
                        item.outputSize = res.blob.size;
                        item.extraOutputs = res.extraOutputs;
                        item.status = 'done';
                    } catch (err) {
                        item.status = 'error';
                        item.errorMsg = err instanceof Error ? err.message : 'Failed';
                    }

                    doneCount += 1;
                    if (batchProgressBar) {
                        batchProgressBar.style.width = `${Math.round((doneCount / batchItems.length) * 100)}%`;
                    }
                    renderBatchQueue();
                }

                if (batchProgressText) batchProgressText.textContent = `✓ Converted ${doneCount} files`;
                convertBtn.disabled = false;
            })();
        });
    }

    batchZipBtn?.addEventListener('click', () => {
        void (async (): Promise<void> => {
            const { default: JSZip } = await import('jszip');
            const zip = new JSZip();
            const usedNames = new Set<string>();

            const addUnique = (rawName: string, blob: Blob): void => {
                const name = sanitizeFilename(rawName);
                let candidate = name;
                let n = 2;
                while (usedNames.has(candidate)) {
                    const dot = name.lastIndexOf('.');
                    candidate = dot > 0 ? `${name.slice(0, dot)}-${n}${name.slice(dot)}` : `${name}-${n}`;
                    n += 1;
                }
                usedNames.add(candidate);
                zip.file(candidate, blob);
            };

            for (const item of batchItems) {
                if (item.status !== 'done' || !item.outputBlob || !item.outputFilename) continue;
                if (item.extraOutputs && item.extraOutputs.length > 0) {
                    item.extraOutputs.forEach(ex => {
                        addUnique(ex.name, ex.blob);
                    });
                } else {
                    addUnique(item.outputFilename, item.outputBlob);
                }
            }

            const zipBlob = await zip.generateAsync({ type: 'blob' });
            triggerDownload(zipBlob, 'converted-media.zip');
        })();
    });

    batchPdfBtn?.addEventListener('click', () => {
        void (async (): Promise<void> => {
            const rasterItems = batchItems.filter(i => i.sourceKind !== 'pdf');
            if (rasterItems.length === 0) return;
            showErrorBanner(batchErrorEl, null);
            if (batchProgressText) batchProgressText.textContent = 'Building combined PDF...';

            try {
                const pages: Array<{ bytes: ArrayBuffer; type: 'png' | 'jpeg'; width: number; height: number }> = [];
                for (const item of rasterItems) {
                    const eff = cloneSettings(item.customSettings ?? batchGlobalSettings);
                    if (eff.resizeEnabled) validatePixelBounds(eff.width || 1, eff.height || 1);
                    const imgData = await decodeSourceToImageData(
                        item,
                        eff.resizeEnabled ? eff.width : undefined,
                        eff.resizeEnabled ? eff.height : undefined
                    );
                    const rgbaCopy = imgData.data.buffer.slice(
                        imgData.data.byteOffset,
                        imgData.data.byteOffset + imgData.data.byteLength
                    );
                    const workerRes = await runWorkerJob(
                        {
                            action: 'encode',
                            rgbaBuffer: rgbaCopy,
                            sourceWidth: imgData.width,
                            sourceHeight: imgData.height,
                            settings: {
                                ...eff,
                                format: 'png',
                                // An SVG was already drawn at its new size
                                resizeEnabled: eff.resizeEnabled && item.sourceKind !== 'svg',
                                pngQuantize: false,
                                pngOxipngLevel: 2
                            }
                        },
                        [rgbaCopy]
                    );
                    if (workerRes.outputBuffer) {
                        pages.push({
                            bytes: workerRes.outputBuffer,
                            type: 'png',
                            width: workerRes.width ?? imgData.width,
                            height: workerRes.height ?? imgData.height
                        });
                    }
                }

                const pdfBytes = await buildPdfFromImageBlobs(pages);
                triggerDownload(new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }), 'merged-images.pdf');
                if (batchProgressText) batchProgressText.textContent = '✓ Merged PDF downloaded';
            } catch (err) {
                showErrorBanner(batchErrorEl, err instanceof Error ? err.message : 'Could not build the PDF');
                if (batchProgressText) batchProgressText.textContent = 'Ready';
            }
        })();
    });

    batchClearBtn?.addEventListener('click', () => {
        batchItems.forEach(item => {
            if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
            if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
        });
        batchItems = [];
        showErrorBanner(batchErrorEl, null);
        if (batchProgressBar) batchProgressBar.style.width = '0%';
        if (batchProgressText) batchProgressText.textContent = 'Ready';
        renderBatchQueue();
    });

    modeSingleBtn?.addEventListener('click', () => {
        viewMode = 'single';
        modeSingleBtn.classList.add('active');
        modeBatchBtn?.classList.remove('active');
        singleView?.classList.remove('is-hidden');
        batchView?.classList.add('is-hidden');
    });

    modeBatchBtn?.addEventListener('click', () => {
        viewMode = 'batch';
        modeBatchBtn.classList.add('active');
        modeSingleBtn?.classList.remove('active');
        batchView?.classList.remove('is-hidden');
        singleView?.classList.add('is-hidden');
        if (batchGlobalMount && !batchGlobalMount.hasChildNodes()) {
            renderSettingsForm(batchGlobalMount, batchGlobalSettings, 'mixed', 1, onGlobalSettingsChange);
        }
    });

    if (singleDropzone) {
        const view = document.getElementById('ip-single-view') ?? singleDropzone;
        bindDropzone(singleDropzone, files => void loadSingleFile(files[0] as File), 'is-over', view);
        if (singleFileInput) bindFilePicker(singleDropzone, singleFileInput);
    }
    if (batchDropzone) {
        bindDropzone(batchDropzone, files => void addBatchFiles(files));
        if (batchFileInput) bindFilePicker(batchDropzone, batchFileInput);
    }

    singleFileInput?.addEventListener('change', () => {
        const f = singleFileInput.files?.[0];
        if (f) void loadSingleFile(f);
        singleFileInput.value = '';
    });

    batchFileInput?.addEventListener('change', () => {
        if (batchFileInput.files && batchFileInput.files.length > 0) {
            void addBatchFiles(batchFileInput.files);
        }
        batchFileInput.value = '';
    });

    async function handleClipboardPasteButton(): Promise<void> {
        try {
            const clipItems = await navigator.clipboard.read();
            const extracted: File[] = [];
            for (const item of clipItems) {
                const imgType = item.types.find(t => t.startsWith('image/'));
                if (imgType) {
                    const blob = await item.getType(imgType);
                    const ext = imgType.split('/')[1]?.split('+')[0] ?? 'png';
                    extracted.push(new File([blob], `pasted-${Date.now()}.${ext}`, { type: imgType }));
                }
            }
            if (extracted.length === 0) return;
            if (viewMode === 'single') void loadSingleFile(extracted[0] as File);
            else void addBatchFiles(extracted);
        } catch {
            showErrorBanner(
                viewMode === 'single' ? singleErrorEl : batchErrorEl,
                'Clipboard read permission blocked — click inside the page and press Ctrl+V instead.'
            );
        }
    }

    singlePasteBtn?.addEventListener('click', () => {
        void handleClipboardPasteButton();
    });
    batchPasteBtn?.addEventListener('click', () => {
        void handleClipboardPasteButton();
    });

    window.addEventListener('paste', (e: ClipboardEvent) => {
        if (stage.style.display === 'none') return;
        const files = e.clipboardData?.files;
        if (!files || files.length === 0) return;
        e.preventDefault();
        if (viewMode === 'single') void loadSingleFile(files[0] as File);
        else void addBatchFiles(files);
    });
}
