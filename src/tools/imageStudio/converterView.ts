import { initCompareView } from './compareView';
import { convertItem, inspectIncomingFile, makeThumb, parallelLimit, stopExtraWorkers } from './convert';
import { MAX_BATCH_FILES, MAX_BATCH_TOTAL_BYTES, sanitizeFilename } from './security';
import { renderSettingsForm } from './settingsForm';
import { type BatchItem, type MediaConversionSettings, createDefaultSettings } from './types';
import { cloneSettings, showErrorBanner, triggerDownload } from './viewHelpers';
import { formatBytes } from '../../core/bytes';
import { bindDropzone, bindFilePicker, escapeHtml } from '../../core/dom';
import { MAX_TOTAL_PIXELS } from '../../core/imageFile';
import { initStrip } from '../../core/scrollStrip';

export interface ConverterView {
    add: (files: FileList | File[]) => void;
    showError: (msg: string) => void;
}

type Converted = Awaited<ReturnType<typeof convertItem>>;

// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- lets callers name the element type
const byId = <T extends HTMLElement = HTMLElement>(id: string): T => {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Converter view is missing #${id}`);
    return el as T;
};

/** One workspace for any number of files; what only makes sense for several is hidden for one. */
export function initConverterView(): ConverterView {
    let batchItems: BatchItem[] = [];
    const batchGlobalSettings: MediaConversionSettings = createDefaultSettings();

    const dropzone = byId('ip-dropzone');
    const fileInput = byId<HTMLInputElement>('ip-file-input');
    const errorEl = byId('ip-error');
    const workspace = byId('ip-workspace');
    const nameEl = byId('ip-name');
    const progressText = byId('ip-progress-text');
    const progressTrack = byId('ip-progress-track');
    const progressBar = byId('ip-progress-bar');
    const queueEl = byId('ip-queue');
    const settingsTitle = byId('ip-settings-title');
    const ownNote = byId('ip-own-note');
    const resetBtn = byId('ip-reset-btn');
    const settingsMount = byId('ip-settings-mount');
    const downloadBtn = byId<HTMLButtonElement>('ip-download-btn');
    const zipBtn = byId<HTMLButtonElement>('ip-zip-btn');
    const removeBtn = byId('ip-remove-btn');
    const root = byId('ip-root');
    const card = byId('ip-preview-column');
    const previewEl = byId('ip-preview');
    initStrip(queueEl);

    /** A file id or 'all' once one is clicked. Until then the first file shows, and settings are for all. */
    let selected: string | null = null;
    /** The same, for as long as the mouse rests on a tile. */
    let hovered: string | null = null;
    /** The last file clicked, which stays in view while the settings are for all. */
    let lastFile: string | null = null;

    const several = (): boolean => batchItems.length > 1;
    const findItem = (id: string | null): BatchItem | undefined => batchItems.find(x => x.id === id);
    const viewedItem = (): BatchItem | undefined =>
        findItem(hovered) ?? findItem(selected) ?? findItem(lastFile) ?? batchItems[0];

    const compare = initCompareView(previewEl, () => viewedItem()?.width ?? 0);
    const stat = (name: string): HTMLElement => previewEl.querySelector(`[data-ip-stat="${name}"]`) as HTMLElement;

    /** What each file last became, and from which settings. */
    interface Encoded {
        key: string;
        result?: Converted;
        error?: string;
        ms: number;
        /** Only for results that can be shown as a picture. */
        url?: string;
    }
    const encoded = new Map<string, Encoded>();
    let encoding = false;
    let encodeTimer: number | undefined;
    let shownItem: string | null = null;

    /**
     * Shared settings give each file numbers of its own. With proportions kept, the width and height
     * are a box the picture is fitted inside, so nothing gets stretched.
     */
    function settingsFor(item: BatchItem): MediaConversionSettings {
        const own = cloneSettings(item.customSettings ?? batchGlobalSettings);
        if (!own.resizeEnabled || !own.keepAspect || !item.width || !item.height) return own;
        const scale = Math.min((own.width || item.width) / item.width, (own.height || item.height) / item.height);
        own.width = Math.max(1, Math.round(item.width * scale));
        own.height = Math.max(1, Math.round(item.height * scale));
        return own;
    }

    const keyOf = (item: BatchItem): string => JSON.stringify(settingsFor(item));

    const currentOf = (item: BatchItem): Encoded | undefined => {
        const entry = encoded.get(item.id);
        return entry?.key === keyOf(item) ? entry : undefined;
    };

    function forget(id: string): void {
        const url = encoded.get(id)?.url;
        if (url) URL.revokeObjectURL(url);
        encoded.delete(id);
    }

    function remember(item: BatchItem, entry: Encoded): void {
        forget(item.id);
        const blob = entry.result?.blob;
        if (blob?.type.startsWith('image/') && blob.type !== 'image/jxl') entry.url = URL.createObjectURL(blob);
        encoded.set(item.id, entry);
    }

    /** Encodes what is being looked at, one file at a time. */
    async function encodeNext(): Promise<void> {
        if (encoding) return;
        const item = viewedItem();
        if (!item || item.status !== 'idle' || currentOf(item)) return;
        encoding = true;
        const key = keyOf(item);
        const started = performance.now();
        let entry: Encoded;
        try {
            const result = await convertItem(item, settingsFor(item));
            entry = { key, result, ms: Math.round(performance.now() - started) };
        } catch (err) {
            entry = { key, error: err instanceof Error ? err.message : 'Encode error', ms: 0 };
        }
        encoding = false;
        if (batchItems.includes(item)) remember(item, entry);
        renderPreview();
    }

    function showStats(original: number, result: number | undefined, size: string, fallback: string): void {
        stat('orig').textContent = `${formatBytes(original)}${size}`;
        stat('new').textContent = result === undefined ? fallback : formatBytes(result);
        const diff = result === undefined ? 0 : Math.round(((original - result) / original) * 100);
        stat('saved').textContent = diff >= 0 ? `-${diff}%` : `+${-diff}%`;
        stat('saved').classList.toggle('is-hidden', result === undefined);
        stat('saved').classList.toggle('is-complete', diff >= 0);
    }

    function renderSingle(item: BatchItem): void {
        if (shownItem !== item.id) {
            shownItem = item.id;
            compare.fit();
        }
        const entry = currentOf(item);
        const blob = entry?.result?.blob;
        nameEl.textContent = item.name;
        const error = item.status === 'error' ? item.errorMsg : entry?.error;
        showStats(
            item.originalSize,
            blob?.size,
            item.width > 0 ? ` · ${item.width}×${item.height}` : '',
            error ?? 'Encoding...'
        );
        stat('time').textContent = entry?.result ? `${entry.ms} ms` : '';
        const settings = item.customSettings ?? batchGlobalSettings;
        compare.afterTag.textContent = settings.format.toUpperCase();

        if (item.previewUrl) {
            // Until there is a result, both sides show the original
            const afterSrc = entry?.url ?? item.previewUrl;
            if (compare.before.getAttribute('src') !== item.previewUrl) compare.before.src = item.previewUrl;
            if (compare.after.getAttribute('src') !== afterSrc) compare.after.src = afterSrc;
        } else {
            compare.before.removeAttribute('src');
            compare.after.removeAttribute('src');
        }
        let note = '';
        if (!item.previewUrl) note = 'This picture cannot be previewed.';
        else if (blob && !entry.url) note = 'Converted. This format cannot be shown here.';
        compare.note.textContent = note;
    }

    function renderPreview(): void {
        const item = viewedItem();
        if (!item) return;
        renderSingle(item);
        compare.note.classList.toggle('is-hidden', !compare.note.hasChildNodes());

        // Waits for a slider to stop moving before encoding
        window.clearTimeout(encodeTimer);
        encodeTimer = window.setTimeout(() => void encodeNext(), 220);
    }

    /** Draws the settings for what is selected, but only when that changes, so sliders keep their grip. */
    let formShown = '';
    function renderSettings(): void {
        // A lone file with settings of its own still edits those
        const target = findItem(selected) ?? (several() || !batchItems[0]?.customSettings ? undefined : batchItems[0]);
        const reference = target ?? batchItems.find(x => x.width > 0) ?? batchItems[0];
        if (!reference) return;
        const custom = batchItems.filter(x => x.customSettings).length;

        settingsTitle.textContent = target ? target.name : several() ? 'All files' : 'Settings';
        resetBtn.classList.toggle('is-hidden', target ? !target.customSettings : custom === 0);
        resetBtn.textContent = target ? 'Use the shared settings' : 'Apply to those too';
        let note = '';
        if (target && several()) note = 'Changes here are for this file only.';
        else if (!target && custom > 0) note = `${custom} with settings of their own.`;
        ownNote.textContent = note;

        let kind: BatchItem['sourceKind'] | 'mixed' = reference.sourceKind;
        if (!target && several()) kind = 'mixed';

        const signature = `${target?.id ?? 'all'} ${kind} ${target ? '' : reference.id}`;
        if (signature === formShown) return;
        formShown = signature;

        const settings = target ? (target.customSettings ?? settingsFor(target)) : batchGlobalSettings;
        // Until resizing is switched on, the size fields show the picture's own size
        if (!settings.resizeEnabled) {
            settings.width = reference.width;
            settings.height = reference.height;
        }
        const aspect = reference.height > 0 ? reference.width / reference.height : 1;
        renderSettingsForm(settingsMount, settings, kind, aspect, () => {
            if (target) target.customSettings = settings;
            // Results made with the old settings no longer match
            for (const x of target ? [target] : batchItems) {
                if (target || !x.customSettings) x.status = 'idle';
            }
            render();
        });
    }

    resetBtn.addEventListener('click', () => {
        const target = findItem(selected) ?? (several() ? undefined : batchItems[0]);
        for (const x of target ? [target] : batchItems) {
            if (!x.customSettings) continue;
            x.customSettings = null;
            x.status = 'idle';
        }
        formShown = '';
        render();
    });

    /** Sizes the workspace to what is left of the window, so that nothing needs page scrolling. */
    function fitToScreen(): void {
        if (!workspace.offsetParent) return;
        const top = Math.round(workspace.getBoundingClientRect().top + window.scrollY);
        workspace.style.setProperty('--ip-top', `${top}px`);
    }
    window.addEventListener('resize', fitToScreen);

    const statusOf = (item: BatchItem): string => {
        if (item.status === 'processing') return 'Converting...';
        if (item.status === 'error') return item.errorMsg ?? 'Error';
        if (item.status === 'done' && item.outputSize !== undefined) return `✓ ${formatBytes(item.outputSize)}`;
        return `${formatBytes(item.originalSize)}${item.customSettings ? ' · custom' : ''}`;
    };

    const tile = (id: string, picture: string, name: string, sub: string): string => `
        <button type="button" class="ip-batch-view" data-ip-view="${id}" aria-pressed="${String(id === (selected ?? 'all'))}">
            ${picture}
            <span class="ip-batch-info">
                <span class="ip-batch-name">${name}</span>
                <span class="ip-batch-sub font-mono">${sub}</span>
            </span>
        </button>`;

    /** The tiles as last drawn, so that only the ones that changed are drawn again. */
    const tiles = new Map<string, { html: string; node: Element }>();

    function renderStrip(): void {
        const allTile = `<div class="ip-batch-row ${(selected ?? 'all') === 'all' ? 'is-viewed' : ''}">
            ${tile('all', '<span class="ip-batch-thumb">ALL</span>', 'All files', `${batchItems.length} files`)}
        </div>`;
        const fileTiles = batchItems.map((x): [string, string] => {
            const picture = x.thumbUrl
                ? `<img class="ip-batch-thumb" src="${x.thumbUrl}" alt="" draggable="false" />`
                : `<span class="ip-batch-thumb">${x.previewUrl ? '' : 'IMG'}</span>`;
            const classes = [
                'ip-batch-row',
                x.id === selected ? 'is-viewed' : '',
                x.customSettings ? 'is-custom' : '',
                x.status === 'error' ? 'is-error' : ''
            ].join(' ');
            const name = escapeHtml(x.name);
            const html = `<div class="${classes}">
                ${tile(x.id, picture, name, escapeHtml(statusOf(x)))}
                <button type="button" class="icon-action-btn btn-delete" data-ip-del="${x.id}" aria-label="Remove ${name}">&times;</button>
            </div>`;
            return [x.id, html];
        });

        const scrolled = queueEl.scrollLeft;
        const wanted = new Map<string, string>([['all', allTile], ...fileTiles]);
        for (const [id, { node }] of tiles) {
            if (wanted.has(id)) continue;
            node.remove();
            tiles.delete(id);
        }
        for (const [id, html] of wanted) {
            const drawn = tiles.get(id);
            if (drawn?.html === html) continue;
            const holder = document.createElement('template');
            holder.innerHTML = html;
            const node = holder.content.firstElementChild as Element;
            // New files are only ever added at the end
            if (drawn) drawn.node.replaceWith(node);
            else queueEl.append(node);
            tiles.set(id, { html, node });
        }
        queueEl.scrollLeft = scrolled;
    }

    let makingThumbs = false;
    /** One at a time, so that many large files are not all decoded at once. A lone file has no strip to be in. */
    async function makeThumbs(): Promise<void> {
        if (makingThumbs) return;
        makingThumbs = true;
        const nextItem = (): BatchItem | undefined =>
            several() ? batchItems.find(x => x.previewUrl && !x.thumbUrl) : undefined;
        for (let item = nextItem(); item; item = nextItem()) {
            item.thumbUrl = await makeThumb(item);
            if (batchItems.includes(item)) renderStrip();
            else URL.revokeObjectURL(item.thumbUrl);
        }
        makingThumbs = false;
    }

    function render(): void {
        const any = batchItems.length > 0;
        // The big drop zone moves in above the preview, smaller, once there is something to show
        const home = any ? card : root;
        if (dropzone.parentElement !== home) home.prepend(dropzone);
        dropzone.classList.toggle('is-compact', any);
        workspace.classList.toggle('is-hidden', !any);
        workspace.classList.toggle('has-several', several());
        queueEl.classList.toggle('is-hidden', !several());
        progressTrack.classList.toggle('is-hidden', !several());
        zipBtn.classList.toggle('is-hidden', !several());
        removeBtn.classList.toggle('is-hidden', several());
        zipBtn.textContent = `Download all ${batchItems.length} (ZIP)`;
        downloadBtn.textContent = several() ? 'Download this one' : 'Download';

        renderStrip();
        void makeThumbs();
        renderSettings();
        renderPreview();
        fitToScreen();
    }

    function removeItem(id: string): void {
        const target = findItem(id);
        if (!target) return;
        if (target.previewUrl) URL.revokeObjectURL(target.previewUrl);
        if (target.thumbUrl) URL.revokeObjectURL(target.thumbUrl);
        forget(id);
        batchItems = batchItems.filter(x => x !== target);
        if (selected === id || !several()) selected = null;
        hovered = null;
        if (batchItems.length === 0) {
            formShown = '';
            batchGlobalSettings.width = 0;
            batchGlobalSettings.height = 0;
            showErrorBanner(errorEl, null);
            progressBar.style.width = '0%';
            progressText.textContent = '';
        }
        render();
    }

    removeBtn.addEventListener('click', () => {
        if (batchItems[0]) removeItem(batchItems[0].id);
    });

    queueEl.addEventListener('click', e => {
        const button = (e.target as Element).closest('button');
        const picked = button?.getAttribute('data-ip-view');
        const removed = button?.getAttribute('data-ip-del');
        if (removed) removeItem(removed);
        if (picked) {
            selected = picked;
            if (picked !== 'all') lastFile = picked;
            hovered = null;
            render();
        }
    });

    // Resting the mouse on a tile previews it without selecting it
    queueEl.addEventListener('pointerover', e => {
        if (e.pointerType !== 'mouse') return;
        const id = (e.target as Element).closest('[data-ip-view]')?.getAttribute('data-ip-view');
        if (!id || id === hovered) return;
        hovered = id;
        renderPreview();
    });
    queueEl.addEventListener('pointerleave', () => {
        if (!hovered) return;
        hovered = null;
        renderPreview();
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

        showErrorBanner(errorEl, warnings.length > 0 ? warnings.join(' · ') : null);
        render();
    }

    const countFinished = (): number => batchItems.filter(i => i.status === 'done' || i.status === 'error').length;

    /** Conversions under way, so that two buttons never start the same one twice. */
    const running = new Map<BatchItem, Promise<void>>();

    function convertOne(item: BatchItem): Promise<void> {
        const underWay = running.get(item);
        if (underWay) return underWay;
        // What the preview already encoded with these settings is not encoded again
        const ready = currentOf(item)?.result;
        const key = keyOf(item);
        const started = performance.now();
        item.status = 'processing';
        const job = (async (): Promise<void> => {
            try {
                const res = ready ?? (await convertItem(item, settingsFor(item)));
                // Not if the file was removed or its settings changed meanwhile
                if (batchItems.includes(item) && item.status === 'processing') {
                    item.outputBlob = res.blob;
                    item.outputFilename = res.filename;
                    item.outputSize = res.blob.size;
                    item.status = 'done';
                    if (!ready) remember(item, { key, result: res, ms: Math.round(performance.now() - started) });
                }
            } catch (err) {
                if (batchItems.includes(item) && item.status === 'processing') {
                    item.status = 'error';
                    item.errorMsg = err instanceof Error ? err.message : 'Failed';
                }
            }
        })().finally(() => {
            running.delete(item);
            render();
        });
        running.set(item, job);
        render();
        return job;
    }

    downloadBtn.addEventListener('click', () => {
        const item = viewedItem();
        if (!item) return;
        void (async (): Promise<void> => {
            downloadBtn.disabled = true;
            showErrorBanner(errorEl, null);
            if (item.status !== 'done') await convertOne(item);
            downloadBtn.disabled = false;
            if (item.status === 'done' && item.outputBlob && item.outputFilename) {
                triggerDownload(item.outputBlob, item.outputFilename);
            } else if (item.status === 'error') {
                showErrorBanner(errorEl, item.errorMsg ?? 'Failed');
            }
        })();
    });

    /** Whether `item` can start beside what is under way: together they may hold what one largest picture does. */
    function hasRoomFor(item: BatchItem): boolean {
        if (!running.size) return true;
        const files = [...running.keys(), item];
        let pixels = 0;
        for (const file of files) {
            const { format, resizeEnabled, width, height } = settingsFor(file);
            if (files.length > parallelLimit(format)) return false;
            pixels += Math.max(file.width * file.height, resizeEnabled ? width * height : 0);
        }
        return pixels <= MAX_TOTAL_PIXELS;
    }

    /** Converts what is not done yet, including files that are added or changed along the way. */
    async function convertAll(): Promise<void> {
        for (const item of batchItems) {
            if (item.status === 'error') item.status = 'idle';
        }
        while (batchItems.some(i => i.status === 'idle' || i.status === 'processing')) {
            for (const item of batchItems) {
                // One whose settings changed while it was converted waits for that to end, and then starts over
                if (item.status === 'idle' && !running.has(item) && hasRoomFor(item)) void convertOne(item);
            }
            progressText.textContent = `Converting ${countFinished() + 1} / ${batchItems.length}...`;
            await Promise.race(running.values());
            progressBar.style.width = `${Math.round((countFinished() / (batchItems.length || 1)) * 100)}%`;
        }
        stopExtraWorkers();
    }

    async function downloadZip(): Promise<void> {
        await convertAll();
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
            addUnique(item.outputFilename, item.outputBlob);
        }

        const failed = batchItems.filter(i => i.status === 'error').length;
        if (failed > 0) showErrorBanner(errorEl, `${failed} could not be converted, so the ZIP is without them.`);
        if (usedNames.size === 0) {
            progressText.textContent = '';
            return;
        }
        triggerDownload(await zip.generateAsync({ type: 'blob' }), 'converted-media.zip');
        progressText.textContent = `✓ ZIP with ${usedNames.size} files`;
    }

    zipBtn.addEventListener('click', () => {
        zipBtn.disabled = true;
        showErrorBanner(errorEl, null);
        void downloadZip().finally(() => {
            zipBtn.disabled = false;
        });
    });

    // A picture dragged from the page itself would otherwise be added again as a new file
    root.addEventListener('dragstart', e => {
        e.preventDefault();
    });
    bindDropzone(dropzone, files => void addBatchFiles(files), 'is-over', root);
    bindFilePicker(dropzone, fileInput);

    fileInput.addEventListener('change', () => {
        if (fileInput.files && fileInput.files.length > 0) void addBatchFiles(fileInput.files);
        fileInput.value = '';
    });

    return {
        add: files => void addBatchFiles(files),
        showError: (msg): void => {
            showErrorBanner(errorEl, msg);
        }
    };
}
