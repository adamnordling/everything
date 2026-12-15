import { convertItem, decodeSourceToImageData, inspectIncomingFile, runWorkerJob } from './convert';
import { buildPdfFromImageBlobs } from './engines/vectorPdfEngine';
import { MAX_BATCH_FILES, MAX_BATCH_TOTAL_BYTES, sanitizeFilename } from './security';
import { renderSettingsForm } from './settingsForm';
import { type BatchItem, type MediaConversionSettings, createDefaultSettings } from './types';
import { cloneSettings, showErrorBanner, triggerDownload } from './viewHelpers';
import { formatBytes } from '../../core/bytes';
import { bindDropzone, bindFilePicker, escapeHtml } from '../../core/dom';
import { validatePixelBounds } from '../../core/imageFile';

export interface BatchView {
    add: (files: FileList | File[]) => void;
    showError: (msg: string) => void;
    /** Fills in the shared settings form, the first time it is needed. */
    showGlobalSettings: () => void;
}

export function initBatchView(): BatchView {
    let batchItems: BatchItem[] = [];
    const batchGlobalSettings: MediaConversionSettings = createDefaultSettings();
    let editingOverrideItemId: string | null = null;
    let overrideDraft: MediaConversionSettings | null = null;

    const batchDropzone = document.getElementById('ip-batch-dropzone');
    const batchFileInput = document.getElementById('ip-batch-file-input') as HTMLInputElement | null;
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

    /** Results made with the old shared settings, or being made with them, no longer match what the rows say. */
    function onGlobalSettingsChange(): void {
        batchItems.forEach(item => {
            if (item.customSettings === null) item.status = 'idle';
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

    function showGlobalSettings(): void {
        if (batchGlobalMount && !batchGlobalMount.hasChildNodes()) {
            renderSettingsForm(batchGlobalMount, batchGlobalSettings, 'mixed', 1, onGlobalSettingsChange);
        }
    }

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

        showGlobalSettings();
        renderBatchQueue();
    }

    /** False once the file was removed or its settings changed while it was being converted. */
    const isStillConverting = (item: BatchItem): boolean => batchItems.includes(item) && item.status === 'processing';

    const countFinished = (): number => batchItems.filter(i => i.status === 'done' || i.status === 'error').length;

    /** Converts what is not done yet, including files that are added or changed along the way. */
    async function convertBatch(): Promise<void> {
        for (const item of batchItems) {
            if (item.status === 'error') item.status = 'idle';
        }

        const nextItem = (): BatchItem | undefined => batchItems.find(i => i.status === 'idle');
        for (let item = nextItem(); item; item = nextItem()) {
            item.status = 'processing';
            if (batchProgressText) {
                batchProgressText.textContent = `Converting ${countFinished() + 1} / ${batchItems.length}...`;
            }
            renderBatchQueue();

            try {
                const effective = cloneSettings(item.customSettings ?? batchGlobalSettings);
                const res = await convertItem(item, effective);
                if (isStillConverting(item)) {
                    if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
                    item.outputBlob = res.blob;
                    item.outputFilename = res.filename;
                    item.outputSize = res.blob.size;
                    item.extraOutputs = res.extraOutputs;
                    item.status = 'done';
                }
            } catch (err) {
                if (isStillConverting(item)) {
                    item.status = 'error';
                    item.errorMsg = err instanceof Error ? err.message : 'Failed';
                }
            }

            if (batchProgressBar && batchItems.length > 0) {
                batchProgressBar.style.width = `${Math.round((countFinished() / batchItems.length) * 100)}%`;
            }
            renderBatchQueue();
        }

        // An emptied list already says "Ready"
        if (batchProgressText && batchItems.length > 0) {
            batchProgressText.textContent = `✓ Converted ${countFinished()} files`;
        }
    }

    if (batchConvertBtn) {
        const convertBtn = batchConvertBtn;
        convertBtn.addEventListener('click', () => {
            if (batchItems.length === 0) return;
            convertBtn.disabled = true;
            void convertBatch().finally(() => {
                convertBtn.disabled = false;
            });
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

    if (batchDropzone) {
        bindDropzone(batchDropzone, files => void addBatchFiles(files));
        if (batchFileInput) bindFilePicker(batchDropzone, batchFileInput);
    }

    batchFileInput?.addEventListener('change', () => {
        if (batchFileInput.files && batchFileInput.files.length > 0) {
            void addBatchFiles(batchFileInput.files);
        }
        batchFileInput.value = '';
    });

    return {
        add: files => void addBatchFiles(files),
        showError: (msg): void => {
            showErrorBanner(batchErrorEl, msg);
        },
        showGlobalSettings
    };
}
