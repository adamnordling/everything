import type { WorkerEncodeRequest, WorkerEncodeResponse } from './engines/imageWorker';
import './media.css';
import {
    buildPdfFromImageBlobs,
    getPdfPageCount,
    optimizeSvgText,
    renderPdfPagesToImages,
    traceImageDataToSvg
} from './engines/vectorPdfEngine';
import template from './mediaView.html?raw';
import {
    MAX_BATCH_FILES,
    MAX_BATCH_TOTAL_BYTES,
    MAX_DIMENSION_PX,
    sanitizeFilename,
    sanitizeSvg,
    validateFileBasic,
    validateMagicBytes,
    validatePixelBounds
} from './security';
import {
    type BatchItem,
    type MediaConversionSettings,
    type OutputFormat,
    type SourceKind,
    createDefaultSettings
} from './types';

let isInitialized = false;

function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function escapeHtml(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
    const safeName = sanitizeFilename(filename);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 3000);
}

export function initMediaConverter(): void {
    const stage = document.getElementById('view-tool-media');
    if (!stage) return;
    if (isInitialized) return;
    isInitialized = true;

    if (!stage.hasChildNodes()) {
        stage.innerHTML = template;
    }

    const worker = new Worker(new URL('./engines/imageWorker.ts', import.meta.url), { type: 'module' });
    let nextJobSeq = 1;
    const pendingJobs = new Map<
        string,
        { resolve: (res: WorkerEncodeResponse) => void; reject: (err: Error) => void }
    >();

    worker.addEventListener('message', (event: MessageEvent<WorkerEncodeResponse>) => {
        const res = event.data;
        const job = pendingJobs.get(res.jobId);
        if (!job) return;
        pendingJobs.delete(res.jobId);
        if (res.ok) job.resolve(res);
        else job.reject(new Error(res.error ?? 'Worker failed'));
    });

    function runWorkerJob(
        req: Omit<WorkerEncodeRequest, 'jobId'>,
        transfer: Transferable[]
    ): Promise<WorkerEncodeResponse> {
        const jobId = `mc-${nextJobSeq++}`;
        return new Promise((resolve, reject) => {
            pendingJobs.set(jobId, { resolve, reject });
            worker.postMessage({ ...req, jobId }, transfer);
        });
    }

    let viewMode: 'single' | 'batch' = 'single';
    let singleItem: BatchItem | null = null;
    const singleSettings: MediaConversionSettings = createDefaultSettings();
    let singleLivePreview = true;
    let singleDebounceTimer: number | undefined;
    let singleLatestEncodeToken = 0;

    let batchItems: BatchItem[] = [];
    const batchGlobalSettings: MediaConversionSettings = createDefaultSettings();
    let editingOverrideItemId: string | null = null;
    let overrideDraft: MediaConversionSettings | null = null;

    const modeSingleBtn = document.getElementById('mc-mode-single');
    const modeBatchBtn = document.getElementById('mc-mode-batch');
    const singleView = document.getElementById('mc-single-view');
    const batchView = document.getElementById('mc-batch-view');

    const singleDropzone = document.getElementById('mc-single-dropzone');
    const singleFileInput = document.getElementById('mc-single-file-input') as HTMLInputElement | null;
    const singleBrowseBtn = document.getElementById('mc-single-browse-btn');
    const singlePasteBtn = document.getElementById('mc-single-paste-btn');
    const singleErrorEl = document.getElementById('mc-single-error');
    const singleStage = document.getElementById('mc-single-stage');

    const singleFilenameEl = document.getElementById('mc-single-filename');
    const statOrigEl = document.getElementById('mc-stat-orig');
    const statNewEl = document.getElementById('mc-stat-new');
    const statSavedEl = document.getElementById('mc-stat-saved');
    const statTimeEl = document.getElementById('mc-stat-time');
    const singleChangeBtn = document.getElementById('mc-single-change-btn');

    const compareBox = document.getElementById('mc-compare-box');
    const canvasWrap = document.getElementById('mc-compare-canvas-wrap');
    const imgBefore = document.getElementById('mc-img-before') as HTMLImageElement | null;
    const imgAfter = document.getElementById('mc-img-after') as HTMLImageElement | null;
    const afterWrap = document.getElementById('mc-compare-after-wrap');
    const compareHandle = document.getElementById('mc-compare-handle');
    const compareRange = document.getElementById('mc-compare-range') as HTMLInputElement | null;
    const afterCornerTag = document.getElementById('mc-after-corner-tag');
    const nonImagePreview = document.getElementById('mc-nonimage-preview');
    const zoomBtns = stage.querySelectorAll<HTMLButtonElement>('[data-zoom]');

    const autoPreviewCheck = document.getElementById('mc-auto-preview-check') as HTMLInputElement | null;
    const singleSettingsMount = document.getElementById('mc-single-settings-mount');
    const singleConvertBtn = document.getElementById('mc-single-convert-btn');
    const singleDownloadBtn = document.getElementById('mc-single-download-btn') as HTMLButtonElement | null;

    const batchDropzone = document.getElementById('mc-batch-dropzone');
    const batchFileInput = document.getElementById('mc-batch-file-input') as HTMLInputElement | null;
    const batchBrowseBtn = document.getElementById('mc-batch-browse-btn');
    const batchPasteBtn = document.getElementById('mc-batch-paste-btn');
    const batchErrorEl = document.getElementById('mc-batch-error');
    const batchWorkspace = document.getElementById('mc-batch-workspace');
    const batchCountEl = document.getElementById('mc-batch-count');
    const batchProgressText = document.getElementById('mc-batch-progress-text');
    const batchProgressBar = document.getElementById('mc-batch-progress-bar');
    const batchQueueEl = document.getElementById('mc-batch-queue');
    const batchGlobalMount = document.getElementById('mc-batch-global-mount');
    const batchConvertBtn = document.getElementById('mc-batch-convert-btn') as HTMLButtonElement | null;
    const batchZipBtn = document.getElementById('mc-batch-zip-btn') as HTMLButtonElement | null;
    const batchPdfBtn = document.getElementById('mc-batch-pdf-btn') as HTMLButtonElement | null;
    const batchClearBtn = document.getElementById('mc-batch-clear-btn');

    const overrideModal = document.getElementById('mc-override-modal');
    const overrideTitle = document.getElementById('mc-override-title');
    const overrideMount = document.getElementById('mc-override-mount');
    const overrideCloseBtn = document.getElementById('mc-override-close-btn');
    const overrideResetBtn = document.getElementById('mc-override-reset-btn');
    const overrideSaveBtn = document.getElementById('mc-override-save-btn');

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
                    blob: pages[0].blob,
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

    function renderSettingsForm(
        mountEl: HTMLElement,
        settings: MediaConversionSettings,
        sourceKind: SourceKind | 'mixed',
        aspectRatio: number,
        onMutate: () => void
    ): void {
        const isPdfSource = sourceKind === 'pdf';

        if (isPdfSource) {
            mountEl.innerHTML = `
                <div class="mc-setting-block">
                    <span class="mc-setting-title">PDF Extraction Settings</span>
                    <div class="mc-field-row">
                        <label>Page Output Format</label>
                        <select class="select-studio" data-mc-bind="pdfPageFormat">
                            <option value="png" ${settings.pdfPageFormat === 'png' ? 'selected' : ''}>PNG (Sharp Text)</option>
                            <option value="webp" ${settings.pdfPageFormat === 'webp' ? 'selected' : ''}>WebP</option>
                            <option value="jpeg" ${settings.pdfPageFormat === 'jpeg' ? 'selected' : ''}>JPEG</option>
                        </select>
                    </div>
                    <div class="mc-field-row">
                        <label>Render Resolution (DPI)</label>
                        <select class="select-studio" data-mc-bind="pdfDpi">
                            <option value="72" ${settings.pdfDpi === 72 ? 'selected' : ''}>72 DPI (Screen)</option>
                            <option value="150" ${settings.pdfDpi === 150 ? 'selected' : ''}>150 DPI (Balanced)</option>
                            <option value="300" ${settings.pdfDpi === 300 ? 'selected' : ''}>300 DPI (Print Sharp)</option>
                        </select>
                    </div>
                    <div class="mc-field-row">
                        <label>Quality (WebP/JPEG): <strong class="font-mono">${settings.quality}%</strong></label>
                    </div>
                    <div class="mc-range-row">
                        <input type="range" min="10" max="100" value="${settings.quality}" data-mc-bind="quality" />
                    </div>
                </div>
            `;
        } else {
            const fmt = settings.format;
            const showQualitySlider =
                fmt === 'jpeg' ||
                (fmt === 'webp' && !settings.webpLossless) ||
                fmt === 'avif' ||
                (fmt === 'jxl' && !settings.jxlLossless);

            const formatSpecificHtml =
                fmt === 'webp'
                    ? `
                    <div class="mc-setting-block">
                        <span class="mc-setting-title">WebP (libwebp)</span>
                        <label class="feature-toggle-label">
                            <input type="checkbox" class="task-check-custom" ${settings.webpLossless ? 'checked' : ''} data-mc-bind="webpLossless" />
                            <span>Lossless Mode (Bit-exact)</span>
                        </label>
                        <div class="mc-field-row">
                            <span>Effort (0 Fast – 6 Best): <strong class="font-mono">${settings.webpMethod}</strong></span>
                        </div>
                        <div class="mc-range-row">
                            <input type="range" min="0" max="6" value="${settings.webpMethod}" data-mc-bind="webpMethod" />
                        </div>
                        <div class="mc-field-row">
                            <span>Alpha Quality: <strong class="font-mono">${settings.webpAlphaQuality}%</strong></span>
                        </div>
                        <div class="mc-range-row">
                            <input type="range" min="0" max="100" value="${settings.webpAlphaQuality}" data-mc-bind="webpAlphaQuality" />
                        </div>
                        <label class="feature-toggle-label">
                            <input type="checkbox" class="task-check-custom" ${settings.webpSharpYuv ? 'checked' : ''} data-mc-bind="webpSharpYuv" />
                            <span>Sharp YUV (Crisp red edges &amp; UI text)</span>
                        </label>
                    </div>
                `
                    : fmt === 'avif'
                      ? `
                    <div class="mc-setting-block">
                        <span class="mc-setting-title">AVIF (libavif AV1)</span>
                        <div class="mc-field-row">
                            <span>Speed (0 Slowest/Best – 10 Fast): <strong class="font-mono">${settings.avifSpeed}</strong></span>
                        </div>
                        <div class="mc-range-row">
                            <input type="range" min="0" max="10" value="${settings.avifSpeed}" data-mc-bind="avifSpeed" />
                        </div>
                        <div class="mc-field-row">
                            <label>Chroma Subsampling</label>
                            <select class="select-studio" data-mc-bind="avifSubsample">
                                <option value="0" ${settings.avifSubsample === 0 ? 'selected' : ''}>4:2:0 (Smallest)</option>
                                <option value="1" ${settings.avifSubsample === 1 ? 'selected' : ''}>4:2:2 (Balanced)</option>
                                <option value="2" ${settings.avifSubsample === 2 ? 'selected' : ''}>4:4:4 (Max Color Sharpness)</option>
                            </select>
                        </div>
                        <div class="mc-field-row">
                            <span>Alpha Quality: <strong class="font-mono">${settings.avifAlphaQuality}%</strong></span>
                        </div>
                        <div class="mc-range-row">
                            <input type="range" min="1" max="100" value="${settings.avifAlphaQuality}" data-mc-bind="avifAlphaQuality" />
                        </div>
                        <label class="feature-toggle-label">
                            <input type="checkbox" class="task-check-custom" ${settings.avifSharpYuv ? 'checked' : ''} data-mc-bind="avifSharpYuv" />
                            <span>Sharp YUV</span>
                        </label>
                    </div>
                `
                      : fmt === 'jpeg'
                        ? `
                    <div class="mc-setting-block">
                        <span class="mc-setting-title">MozJPEG (Squoosh Pro)</span>
                        <label class="feature-toggle-label">
                            <input type="checkbox" class="task-check-custom" ${settings.jpegProgressive ? 'checked' : ''} data-mc-bind="jpegProgressive" />
                            <span>Progressive Scan</span>
                        </label>
                        <label class="feature-toggle-label">
                            <input type="checkbox" class="task-check-custom" ${settings.jpegTrellis ? 'checked' : ''} data-mc-bind="jpegTrellis" />
                            <span>Trellis Multipass + Opt Zero</span>
                        </label>
                        <label class="feature-toggle-label">
                            <input type="checkbox" class="task-check-custom" ${settings.jpegChromaSubsample ? 'checked' : ''} data-mc-bind="jpegChromaSubsample" />
                            <span>Chroma Subsampling 4:2:0 (Uncheck for 4:4:4)</span>
                        </label>
                        <div class="mc-field-row">
                            <span>Smoothing: <strong class="font-mono">${settings.jpegSmoothing}</strong></span>
                        </div>
                        <div class="mc-range-row">
                            <input type="range" min="0" max="100" value="${settings.jpegSmoothing}" data-mc-bind="jpegSmoothing" />
                        </div>
                        <div class="mc-field-row">
                            <span>Alpha Background Fill</span>
                            <input type="color" value="${settings.jpegBackground}" data-mc-bind="jpegBackground" />
                        </div>
                    </div>
                `
                        : fmt === 'png'
                          ? `
                    <div class="mc-setting-block">
                        <span class="mc-setting-title">PNG (OxiPNG + Quantization)</span>
                        <label class="feature-toggle-label">
                            <input type="checkbox" class="task-check-custom" ${settings.pngQuantize ? 'checked' : ''} data-mc-bind="pngQuantize" />
                            <span>Smart Palette Quantize (TinyPNG Mode · ~75% smaller)</span>
                        </label>
                        ${
                            settings.pngQuantize
                                ? `
                            <div class="mc-field-row">
                                <span>Max Palette Colors: <strong class="font-mono">${settings.pngColors}</strong></span>
                            </div>
                            <div class="mc-range-row">
                                <input type="range" min="4" max="256" value="${settings.pngColors}" data-mc-bind="pngColors" />
                            </div>
                        `
                                : ''
                        }
                        <div class="mc-field-row">
                            <span>OxiPNG Effort (1–6): <strong class="font-mono">${settings.pngOxipngLevel}</strong></span>
                        </div>
                        <div class="mc-range-row">
                            <input type="range" min="1" max="6" value="${settings.pngOxipngLevel}" data-mc-bind="pngOxipngLevel" />
                        </div>
                        <label class="feature-toggle-label">
                            <input type="checkbox" class="task-check-custom" ${settings.pngOptimizeAlpha ? 'checked' : ''} data-mc-bind="pngOptimizeAlpha" />
                            <span>Zero-out Invisible Alpha Pixels</span>
                        </label>
                    </div>
                `
                          : fmt === 'jxl'
                            ? `
                    <div class="mc-setting-block">
                        <span class="mc-setting-title">JPEG XL (libjxl)</span>
                        <label class="feature-toggle-label">
                            <input type="checkbox" class="task-check-custom" ${settings.jxlLossless ? 'checked' : ''} data-mc-bind="jxlLossless" />
                            <span>Lossless Modular Mode</span>
                        </label>
                        <div class="mc-field-row">
                            <span>Effort (1–9): <strong class="font-mono">${settings.jxlEffort}</strong></span>
                        </div>
                        <div class="mc-range-row">
                            <input type="range" min="1" max="9" value="${settings.jxlEffort}" data-mc-bind="jxlEffort" />
                        </div>
                    </div>
                `
                            : fmt === 'ico'
                              ? `
                    <div class="mc-setting-block">
                        <span class="mc-setting-title">Multi-Resolution .ICO Sizes</span>
                        <div class="mc-ico-sizes">
                            ${[16, 32, 48, 64, 128, 256]
                                .map(
                                    sz => `
                                <label class="feature-toggle-label">
                                    <input type="checkbox" class="task-check-custom" data-ico-size="${sz}" ${settings.icoSizes.includes(sz) ? 'checked' : ''} />
                                    <span>${sz}px</span>
                                </label>
                            `
                                )
                                .join('')}
                        </div>
                    </div>
                `
                              : fmt === 'svg'
                                ? `
                    <div class="mc-setting-block">
                        <span class="mc-setting-title">${sourceKind === 'svg' ? 'SVGO Vector Minifier' : 'Raster ➔ SVG Tracer'}</span>
                        ${
                            sourceKind !== 'svg'
                                ? `
                            <div class="mc-warn-note">
                                Best for flat logos, icons &amp; UI graphics. Detailed camera photos produce large polygon files.
                            </div>
                            <div class="mc-field-row">
                                <span>Palette Colors: <strong class="font-mono">${settings.svgTraceColors}</strong></span>
                            </div>
                            <div class="mc-range-row">
                                <input type="range" min="2" max="32" value="${settings.svgTraceColors}" data-mc-bind="svgTraceColors" />
                            </div>
                            <div class="mc-field-row">
                                <span>Curve Error Tolerance (Lower = Sharper): <strong class="font-mono">${settings.svgTraceDetail}</strong></span>
                            </div>
                            <div class="mc-range-row">
                                <input type="range" min="0.2" max="5" step="0.2" value="${settings.svgTraceDetail}" data-mc-bind="svgTraceDetail" />
                            </div>
                            <div class="mc-field-row">
                                <span>Pre-Blur: <strong class="font-mono">${settings.svgTraceBlur}</strong></span>
                            </div>
                            <div class="mc-range-row">
                                <input type="range" min="0" max="5" step="1" value="${settings.svgTraceBlur}" data-mc-bind="svgTraceBlur" />
                            </div>
                        `
                                : ''
                        }
                        <label class="feature-toggle-label">
                            <input type="checkbox" class="task-check-custom" ${settings.svgOptimizeMultipass ? 'checked' : ''} data-mc-bind="svgOptimizeMultipass" />
                            <span>Run Multipass SVGO Minification</span>
                        </label>
                    </div>
                `
                                : '';

            const showResizeBlock = fmt !== 'ico' && !(sourceKind === 'svg' && fmt === 'svg');

            mountEl.innerHTML = `
                <div class="mc-setting-block">
                    <span class="mc-setting-title">Output Format &amp; Quality</span>
                    <div class="mc-field-row">
                        <label>Format</label>
                        <select class="select-studio" data-mc-bind="format">
                            <option value="webp" ${fmt === 'webp' ? 'selected' : ''}>WebP (Modern Web)</option>
                            <option value="avif" ${fmt === 'avif' ? 'selected' : ''}>AVIF (Smallest File)</option>
                            <option value="jpeg" ${fmt === 'jpeg' ? 'selected' : ''}>MozJPEG (.jpg)</option>
                            <option value="png" ${fmt === 'png' ? 'selected' : ''}>PNG (OxiPNG / Quant)</option>
                            <option value="jxl" ${fmt === 'jxl' ? 'selected' : ''}>JPEG XL (.jxl)</option>
                            <option value="ico" ${fmt === 'ico' ? 'selected' : ''}>Windows Icon (.ico)</option>
                            <option value="svg" ${fmt === 'svg' ? 'selected' : ''}>Vector SVG (.svg)</option>
                            <option value="pdf" ${fmt === 'pdf' ? 'selected' : ''}>PDF Document (.pdf)</option>
                        </select>
                    </div>
                    ${
                        showQualitySlider
                            ? `
                        <div class="mc-field-row">
                            <span>Quality: <strong class="font-mono">${settings.quality}%</strong></span>
                        </div>
                        <div class="mc-range-row">
                            <input type="range" min="1" max="100" value="${settings.quality}" data-mc-bind="quality" />
                        </div>
                    `
                            : ''
                    }
                </div>

                ${
                    showResizeBlock
                        ? `
                    <div class="mc-setting-block">
                        <span class="mc-setting-title">Resize &amp; Resampling</span>
                        <label class="feature-toggle-label">
                            <input type="checkbox" class="task-check-custom" ${settings.resizeEnabled ? 'checked' : ''} data-mc-bind="resizeEnabled" />
                            <span>Resize Output Dimensions (Max ${MAX_DIMENSION_PX}px)</span>
                        </label>
                        ${
                            settings.resizeEnabled
                                ? `
                            <div class="mc-field-row">
                                <span>W × H (px)</span>
                                <div style="display:flex; align-items:center; gap:5px;">
                                    <input type="number" class="mc-num-input" min="1" max="${MAX_DIMENSION_PX}" value="${settings.width}" data-mc-dim="w" />
                                    <span>×</span>
                                    <input type="number" class="mc-num-input" min="1" max="${MAX_DIMENSION_PX}" value="${settings.height}" data-mc-dim="h" />
                                </div>
                            </div>
                            <label class="feature-toggle-label">
                                <input type="checkbox" class="task-check-custom" ${settings.keepAspect ? 'checked' : ''} data-mc-bind="keepAspect" />
                                <span>Lock Aspect Ratio</span>
                            </label>
                            <div class="mc-field-row">
                                <label>Algorithm</label>
                                <select class="select-studio" data-mc-bind="resizeMethod">
                                    <option value="lanczos3" ${settings.resizeMethod === 'lanczos3' ? 'selected' : ''}>Lanczos3 (Best Photo)</option>
                                    <option value="mitchell" ${settings.resizeMethod === 'mitchell' ? 'selected' : ''}>Mitchell (Smooth)</option>
                                    <option value="catrom" ${settings.resizeMethod === 'catrom' ? 'selected' : ''}>Catmull-Rom (Sharp)</option>
                                    <option value="triangle" ${settings.resizeMethod === 'triangle' ? 'selected' : ''}>Triangle (Fast)</option>
                                    <option value="hqx" ${settings.resizeMethod === 'hqx' ? 'selected' : ''}>HQX (Pixel Art)</option>
                                </select>
                            </div>
                        `
                                : ''
                        }
                    </div>
                `
                        : ''
                }

                ${formatSpecificHtml}
            `;
        }

        mountEl.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-mc-bind]').forEach(el => {
            const key = el.getAttribute('data-mc-bind') as keyof MediaConversionSettings | null;
            if (!key) return;

            const isRange = el instanceof HTMLInputElement && el.type === 'range';
            const eventName = isRange ? 'input' : 'change';

            el.addEventListener(eventName, () => {
                if (el instanceof HTMLInputElement && el.type === 'checkbox') {
                    (settings as unknown as Record<string, unknown>)[key] = el.checked;
                    renderSettingsForm(mountEl, settings, sourceKind, aspectRatio, onMutate);
                    onMutate();
                    return;
                }

                if (el instanceof HTMLInputElement && (el.type === 'range' || el.type === 'number')) {
                    const num = parseFloat(el.value);
                    (settings as unknown as Record<string, unknown>)[key] = Number.isFinite(num) ? num : 0;
                    const labelVal = el.closest('.mc-setting-block')?.querySelectorAll('strong.font-mono');
                    if (key === 'quality' && labelVal?.[0]) labelVal[0].textContent = `${num}%`;
                    else {
                        const prevRow = el.parentElement?.previousElementSibling;
                        const strong = prevRow?.querySelector('strong.font-mono');
                        if (strong) {
                            strong.textContent =
                                key === 'webpAlphaQuality' || key === 'avifAlphaQuality' ? `${num}%` : String(num);
                        }
                    }
                    onMutate();
                    return;
                }

                if (key === 'avifSubsample' || key === 'pdfDpi') {
                    (settings as unknown as Record<string, unknown>)[key] = parseInt(el.value, 10);
                } else {
                    (settings as unknown as Record<string, unknown>)[key] = el.value;
                }

                if (key === 'format' || key === 'resizeMethod') {
                    renderSettingsForm(mountEl, settings, sourceKind, aspectRatio, onMutate);
                }
                onMutate();
            });
        });

        const wInput = mountEl.querySelector<HTMLInputElement>('[data-mc-dim="w"]');
        const hInput = mountEl.querySelector<HTMLInputElement>('[data-mc-dim="h"]');
        wInput?.addEventListener('change', () => {
            const w = Math.max(1, Math.min(MAX_DIMENSION_PX, parseInt(wInput.value, 10) || 1));
            wInput.value = String(w);
            settings.width = w;
            if (settings.keepAspect && aspectRatio > 0) {
                const h = Math.max(1, Math.min(MAX_DIMENSION_PX, Math.round(w / aspectRatio)));
                settings.height = h;
                if (hInput) hInput.value = String(h);
            }
            onMutate();
        });
        hInput?.addEventListener('change', () => {
            const h = Math.max(1, Math.min(MAX_DIMENSION_PX, parseInt(hInput.value, 10) || 1));
            hInput.value = String(h);
            settings.height = h;
            if (settings.keepAspect && aspectRatio > 0) {
                const w = Math.max(1, Math.min(MAX_DIMENSION_PX, Math.round(h * aspectRatio)));
                settings.width = w;
                if (wInput) wInput.value = String(w);
            }
            onMutate();
        });

        mountEl.querySelectorAll<HTMLInputElement>('[data-ico-size]').forEach(cb => {
            cb.addEventListener('change', () => {
                const sz = parseInt(cb.getAttribute('data-ico-size') ?? '0', 10);
                if (!sz) return;
                if (cb.checked) {
                    if (!settings.icoSizes.includes(sz)) settings.icoSizes.push(sz);
                } else {
                    settings.icoSizes = settings.icoSizes.filter(x => x !== sz);
                }
                if (settings.icoSizes.length === 0) {
                    settings.icoSizes = [32];
                    cb.checked = true;
                }
                onMutate();
            });
        });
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
                    <span class="bl-muted-note font-mono">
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
        showErrorBanner(singleErrorEl, null);
        try {
            const item = await inspectIncomingFile(file);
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
                    <span class="bl-muted-note font-mono">Extracting pages at ${singleSettings.pdfDpi} DPI...</span>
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
        singleFileInput?.click();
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
                    statusHtml += `<span class="bl-muted-note font-mono">Encoding...</span>`;
                } else if (item.status === 'done' && item.outputSize !== undefined) {
                    const diff = Math.round(((item.originalSize - item.outputSize) / item.originalSize) * 100);
                    statusHtml += `<span class="pill-badge is-complete">${formatBytes(item.outputSize)} (${diff >= 0 ? `-${diff}%` : `+${Math.abs(diff)}%`})</span>`;
                } else if (item.status === 'error') {
                    statusHtml += `<span class="pill-badge" style="color:var(--accent-rose);">${escapeHtml(item.errorMsg ?? 'Error')}</span>`;
                }

                const thumbHtml = item.previewUrl
                    ? `<img class="mc-batch-thumb" src="${item.previewUrl}" alt="" />`
                    : `<div class="mc-batch-thumb">${item.sourceKind.toUpperCase()}</div>`;

                return `
                    <div class="mc-batch-row ${isCustom ? 'is-custom' : ''}" data-item-id="${item.id}">
                        ${thumbHtml}
                        <div class="mc-batch-info">
                            <span class="mc-batch-name font-mono">${escapeHtml(item.name)}</span>
                            <div class="mc-batch-sub font-mono">
                                <span>${formatBytes(item.originalSize)}</span>
                                ${item.width > 0 ? `<span>${item.width}×${item.height}</span>` : ''}
                                ${statusHtml}
                            </div>
                        </div>
                        <div class="mc-batch-row-actions">
                            <button type="button" class="btn-action-pill" data-mc-edit="${item.id}">
                                ${isCustom ? 'Edit Custom' : 'Customize'}
                            </button>
                            ${
                                item.status === 'done' && item.outputBlob
                                    ? `<button type="button" class="btn-action-pill highlight" data-mc-dl="${item.id}">Save</button>`
                                    : ''
                            }
                            <button type="button" class="icon-action-btn btn-delete" data-mc-del="${item.id}" title="Remove">&times;</button>
                        </div>
                    </div>
                `;
            })
            .join('');

        batchQueueEl.querySelectorAll<HTMLButtonElement>('[data-mc-edit]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-mc-edit');
                if (id) openOverrideModal(id);
            });
        });
        batchQueueEl.querySelectorAll<HTMLButtonElement>('[data-mc-dl]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-mc-dl');
                const found = batchItems.find(x => x.id === id);
                if (found?.outputBlob && found.outputFilename) {
                    triggerDownload(found.outputBlob, found.outputFilename);
                }
            });
        });
        batchQueueEl.querySelectorAll<HTMLButtonElement>('[data-mc-del]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-mc-del');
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
            renderSettingsForm(batchGlobalMount, batchGlobalSettings, 'mixed', 1, renderBatchQueue);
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
            if (batchProgressText) batchProgressText.textContent = 'Building combined PDF...';

            const pages: Array<{ bytes: ArrayBuffer; type: 'png' | 'jpeg'; width: number; height: number }> = [];
            for (const item of rasterItems) {
                const eff = cloneSettings(item.customSettings ?? batchGlobalSettings);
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
                        settings: { ...eff, format: 'png', resizeEnabled: false, pngQuantize: false, pngOxipngLevel: 2 }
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
            renderSettingsForm(batchGlobalMount, batchGlobalSettings, 'mixed', 1, renderBatchQueue);
        }
    });

    function wireDropzone(zone: HTMLElement | null, onFiles: (files: FileList) => void): void {
        if (!zone) return;
        zone.addEventListener('dragover', e => {
            e.preventDefault();
            zone.classList.add('is-dragover');
        });
        zone.addEventListener('dragleave', () => {
            zone.classList.remove('is-dragover');
        });
        zone.addEventListener('drop', e => {
            e.preventDefault();
            zone.classList.remove('is-dragover');
            if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
                onFiles(e.dataTransfer.files);
            }
        });
    }

    wireDropzone(singleDropzone, files => {
        if (files.length > 0) void loadSingleFile(files[0]);
    });
    wireDropzone(batchDropzone, files => {
        void addBatchFiles(files);
    });

    singleBrowseBtn?.addEventListener('click', () => {
        singleFileInput?.click();
    });
    singleFileInput?.addEventListener('change', () => {
        const f = singleFileInput.files?.[0];
        if (f) void loadSingleFile(f);
        singleFileInput.value = '';
    });

    batchBrowseBtn?.addEventListener('click', () => {
        batchFileInput?.click();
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
            if (viewMode === 'single') void loadSingleFile(extracted[0]);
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
        if (viewMode === 'single') void loadSingleFile(files[0]);
        else void addBatchFiles(files);
    });
}
