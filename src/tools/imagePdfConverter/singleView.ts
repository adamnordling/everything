import { convertItem, inspectIncomingFile } from './convert';
import { renderSettingsForm } from './settingsForm';
import { type BatchItem, type MediaConversionSettings, createDefaultSettings } from './types';
import { cloneSettings, showErrorBanner, triggerDownload } from './viewHelpers';
import { formatBytes } from '../../core/bytes';
import { bindDropzone, bindFilePicker, escapeHtml } from '../../core/dom';

export interface SingleView {
    load: (file: File) => void;
    showError: (msg: string) => void;
}

export function initSingleView(stage: HTMLElement): SingleView {
    let singleItem: BatchItem | null = null;
    const singleSettings: MediaConversionSettings = createDefaultSettings();
    let singleLivePreview = true;
    let singleDebounceTimer: number | undefined;
    let singleLatestEncodeToken = 0;
    let encodingItem: BatchItem | null = null;
    let singleLoadToken = 0;

    const singleDropzone = document.getElementById('ip-single-dropzone');
    const singleFileInput = document.getElementById('ip-single-file-input') as HTMLInputElement | null;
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
        const item = singleItem;
        if (!item) return;
        const token = ++singleLatestEncodeToken;

        if (statNewEl) statNewEl.textContent = 'Encoding...';
        if (statSavedEl) statSavedEl.classList.add('is-hidden');
        if (statTimeEl) statTimeEl.textContent = '';
        if (singleDownloadBtn) singleDownloadBtn.disabled = true;

        // One encode per file at a time; the newest request starts when this one ends
        if (encodingItem === item) return;
        encodingItem = item;

        const t0 = performance.now();
        try {
            const result = await convertItem(item, cloneSettings(singleSettings));
            if (token !== singleLatestEncodeToken) return;

            if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
            const isPreviewableImage = result.blob.type.startsWith('image/') && result.blob.type !== 'image/jxl';

            const outUrl = URL.createObjectURL(result.blob);
            item.outputBlob = result.blob;
            item.outputUrl = outUrl;
            item.outputFilename = result.filename;
            item.outputSize = result.blob.size;
            item.status = 'done';

            const elapsedMs = Math.round(performance.now() - t0);
            const diffPct = Math.round(((item.originalSize - result.blob.size) / item.originalSize) * 100);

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

            if (isPreviewableImage && item.sourceKind !== 'pdf') {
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
        } finally {
            if (encodingItem === item) {
                encodingItem = null;
                if (token !== singleLatestEncodeToken) void runSingleEncode();
            }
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

    if (singleDropzone) {
        const view = document.getElementById('ip-single-view') ?? singleDropzone;
        bindDropzone(singleDropzone, files => void loadSingleFile(files[0] as File), 'is-over', view);
        if (singleFileInput) bindFilePicker(singleDropzone, singleFileInput);
    }

    singleFileInput?.addEventListener('change', () => {
        const f = singleFileInput.files?.[0];
        if (f) void loadSingleFile(f);
        singleFileInput.value = '';
    });

    return {
        load: file => void loadSingleFile(file),
        showError: (msg): void => {
            showErrorBanner(singleErrorEl, msg);
        }
    };
}
