import { copyText } from '../../core/dom';
import { ensureFontLoaded, getAllFonts } from './fonts';
import {
    OG_STARTER_PRESETS,
    buildOgMetaTagsHtml,
    canvasToBlob,
    getExportExtension,
    loadHtmlImage,
    renderSocialFeedPreview
} from './ogMaker';
import './ogMaker.css';
import template from './ogMakerView.html?raw';
import { OG_PALETTES, OG_SIZE_PRESETS, OG_TEMPLATES } from './palettes';
import { renderOgCanvas } from './renderer';
import {
    type OgAlignMode,
    type OgBgImageFit,
    type OgBgKind,
    type OgExportFormat,
    type OgIconPreset,
    type OgLoadedAssets,
    type OgMakerState,
    type OgPatternKind,
    type OgPortraitShape,
    type OgSafeGuide,
    type OgSizePresetId,
    type OgSocialPreviewPlatform,
    type OgSubtitleAlign,
    createDefaultOgState
} from './types';

const STORAGE_KEY = 'everything_ogmaker_v1';
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_UPLOAD_PIXELS = 40_000_000;
const MAX_STORED_DIM_PX = 2400;

let isInitialized = false;

function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function safeHex(val: unknown, fallback: string): string {
    return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback;
}

function safeNum(val: unknown, fallback: number, min: number, max: number): number {
    return typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : fallback;
}

const VALID_BG_KINDS = new Set<string>(['painterly', 'mesh', 'linear', 'solid']);
const VALID_BG_FITS = new Set<string>(['cover', 'contain', 'inset', 'fill']);

function loadState(): OgMakerState {
    const fallback = createDefaultOgState();
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return fallback;
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            return fallback;
        }
        const rec = parsed as Record<string, unknown>;
        const merged = { ...fallback, ...(parsed as Partial<OgMakerState>) };

        const rawKind = rec['bgKind'];
        if (rawKind === 'image' || typeof rawKind !== 'string' || !VALID_BG_KINDS.has(rawKind)) {
            merged.bgKind = 'painterly';
        }
        const rawFit = rec['bgImageFit'];
        if (typeof rawFit !== 'string' || !VALID_BG_FITS.has(rawFit)) {
            merged.bgImageFit = fallback.bgImageFit;
        }

        merged.bgImageOpacity = safeNum(merged.bgImageOpacity, fallback.bgImageOpacity, 0, 100);
        merged.bgImageScale = safeNum(merged.bgImageScale, fallback.bgImageScale, 50, 150);
        merged.bgImagePosY = safeNum(merged.bgImagePosY, fallback.bgImagePosY, -50, 50);
        merged.bgImageBlur = safeNum(merged.bgImageBlur, fallback.bgImageBlur, 0, 24);
        merged.bgImageDim = safeNum(merged.bgImageDim, fallback.bgImageDim, 0, 85);
        merged.patternOpacity = safeNum(merged.patternOpacity, fallback.patternOpacity, 0, 45);
        merged.grainAmount = safeNum(merged.grainAmount, fallback.grainAmount, 0, 40);

        merged.bgColor1 = safeHex(merged.bgColor1, fallback.bgColor1);
        merged.bgColor2 = safeHex(merged.bgColor2, fallback.bgColor2);
        merged.bgColor3 = safeHex(merged.bgColor3, fallback.bgColor3);
        merged.textColor = safeHex(merged.textColor, fallback.textColor);
        merged.mutedColor = safeHex(merged.mutedColor, fallback.mutedColor);
        merged.accentColor = safeHex(merged.accentColor, fallback.accentColor);
        merged.cardColor = safeHex(merged.cardColor, fallback.cardColor);
        merged.borderColor = safeHex(merged.borderColor, fallback.borderColor);
        return merged;
    } catch {
        return fallback;
    }
}

function startsWithAscii(bytes: Uint8Array, offset: number, str: string): boolean {
    if (bytes.byteLength < offset + str.length) return false;
    for (let i = 0; i < str.length; i++) {
        if (bytes[offset + i] !== str.charCodeAt(i)) return false;
    }
    return true;
}

function sanitizeSvgMarkup(rawSvg: string): string {
    const doc = new DOMParser().parseFromString(rawSvg, 'image/svg+xml');
    if (doc.querySelector('parsererror')) {
        throw new Error('Malformed SVG rejected.');
    }
    const blocked = new Set(['script', 'foreignobject', 'iframe', 'object', 'embed', 'audio', 'video']);
    for (const el of Array.from(doc.querySelectorAll('*'))) {
        if (blocked.has(el.tagName.toLowerCase())) {
            el.remove();
            continue;
        }
        for (const attr of Array.from(el.attributes)) {
            const name = attr.name.toLowerCase();
            const val = attr.value.trim().toLowerCase();
            if (name.startsWith('on')) {
                el.removeAttribute(attr.name);
            } else if (
                (name === 'href' || name === 'xlink:href' || name === 'src') &&
                !val.startsWith('#') &&
                !val.startsWith('data:image/png') &&
                !val.startsWith('data:image/jpeg')
            ) {
                el.removeAttribute(attr.name);
            }
        }
    }
    return new XMLSerializer().serializeToString(doc.documentElement);
}

async function validateAndNormalizeUpload(file: File): Promise<string> {
    if (file.size === 0) throw new Error('Uploaded file is empty.');
    if (file.size > MAX_UPLOAD_BYTES) {
        throw new Error(`"${file.name}" exceeds the 15 MB upload safety limit.`);
    }

    const headBuf = await file.slice(0, 96).arrayBuffer();
    const b = new Uint8Array(headBuf);
    const isPng = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    const isJpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    const isGif = startsWithAscii(b, 0, 'GIF8');
    const isBmp = b[0] === 0x42 && b[1] === 0x4d;
    const isIco = b[0] === 0x00 && b[1] === 0x00 && (b[2] === 0x01 || b[2] === 0x02) && b[3] === 0x00;
    const isWebp = startsWithAscii(b, 0, 'RIFF') && startsWithAscii(b, 8, 'WEBP');
    const isAvif = startsWithAscii(b, 4, 'ftyp');

    const headText = new TextDecoder()
        .decode(b)
        .replace(/^\uFEFF/, '')
        .trimStart()
        .toLowerCase();
    const isSvg = headText.startsWith('<svg') || headText.startsWith('<?xml') || headText.startsWith('<!--');

    if (!isPng && !isJpeg && !isGif && !isBmp && !isIco && !isWebp && !isAvif && !isSvg) {
        throw new Error(`"${file.name}" is not a recognized safe image format.`);
    }

    let objectUrl: string;
    if (isSvg) {
        const cleanSvg = sanitizeSvgMarkup(await file.text());
        objectUrl = URL.createObjectURL(new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' }));
    } else {
        objectUrl = URL.createObjectURL(file);
    }

    try {
        const img = await loadHtmlImage(objectUrl);
        if (!img) throw new Error(`Unable to decode "${file.name}".`);
        const w = img.naturalWidth || 512;
        const h = img.naturalHeight || 512;
        if (w * h > MAX_UPLOAD_PIXELS) {
            throw new Error(`Image is ${((w * h) / 1_000_000).toFixed(1)} MP — exceeds 40 MP browser memory cap.`);
        }

        const scale = Math.min(1, MAX_STORED_DIM_PX / Math.max(w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('2D canvas unavailable.');
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // WebP keeps large screenshots compact enough for localStorage while preserving alpha
        const webpUrl = canvas.toDataURL('image/webp', 0.92);
        return webpUrl.startsWith('data:image/webp') ? webpUrl : canvas.toDataURL('image/png');
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}

export function initOgMaker(): void {
    const stage = document.getElementById('view-tool-ogmaker');
    if (!stage) return;
    if (isInitialized) return;
    isInitialized = true;

    if (!stage.hasChildNodes()) {
        stage.innerHTML = template;
    }

    let state: OgMakerState = loadState();
    let activePlatform: OgSocialPreviewPlatform = 'linkedin';
    let feedPreviewUrl = '';
    let renderToken = 0;
    let feedTimer: number | undefined;

    const assets: OgLoadedAssets = { logoImg: null, portraitImg: null, bgImg: null };
    const loadedSrcCache = { logo: '', portrait: '', bg: '' };

    const persist = (): void => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {
            try {
                const lean: OgMakerState = {
                    ...state,
                    customLogoDataUrl: state.customLogoDataUrl.length > 400_000 ? '' : state.customLogoDataUrl,
                    portraitDataUrl: state.portraitDataUrl.length > 400_000 ? '' : state.portraitDataUrl,
                    bgImageDataUrl: state.bgImageDataUrl.length > 400_000 ? '' : state.bgImageDataUrl
                };
                localStorage.setItem(STORAGE_KEY, JSON.stringify(lean));
            } catch {
                // Storage safe
            }
        }
    };

    const starterWrap = document.getElementById('og-starter-presets');
    const resetBtn = document.getElementById('og-reset-btn');
    const uploadErrorEl = document.getElementById('og-upload-error');
    const sizeSelect = document.getElementById('og-size-preset') as HTMLSelectElement | null;
    const customDimsWrap = document.getElementById('og-custom-dims');
    const customW = document.getElementById('og-custom-w') as HTMLInputElement | null;
    const customH = document.getElementById('og-custom-h') as HTMLInputElement | null;
    const safeGuideSelect = document.getElementById('og-safe-guide') as HTMLSelectElement | null;
    const dimBadge = document.getElementById('og-dim-badge');
    const previewCanvas = document.getElementById('og-preview-canvas') as HTMLCanvasElement | null;

    const exportFmtSelect = document.getElementById('og-export-format') as HTMLSelectElement | null;
    const qualityWrap = document.getElementById('og-quality-wrap');
    const qualityLabel = document.getElementById('og-quality-label');
    const qualityRange = document.getElementById('og-export-quality') as HTMLInputElement | null;
    const retinaCheck = document.getElementById('og-retina-check') as HTMLInputElement | null;
    const exportStatusEl = document.getElementById('og-export-status');
    const copyImgBtn = document.getElementById('og-copy-img-btn');
    const downloadBtn = document.getElementById('og-download-btn');

    const lowerTabBtns = stage.querySelectorAll<HTMLButtonElement>('[data-og-lower]');
    const lowerFeedsPane = document.getElementById('og-lower-feeds');
    const lowerHtmlPane = document.getElementById('og-lower-html');
    const platformBtns = stage.querySelectorAll<HTMLButtonElement>('[data-og-plat]');
    const feedPreviewMount = document.getElementById('og-feed-preview-mount');
    const metaCodeOut = document.getElementById('og-meta-code-out') as HTMLTextAreaElement | null;
    const copyHtmlBtn = document.getElementById('og-copy-html-btn');
    const metaHealthBadge = document.getElementById('og-meta-health-badge');

    const inspectorTabBtns = stage.querySelectorAll<HTMLButtonElement>('[data-og-tab]');
    const tabPanes: Record<string, HTMLElement | null> = {
        content: document.getElementById('og-tab-content'),
        layout: document.getElementById('og-tab-layout'),
        style: document.getElementById('og-tab-style'),
        seo: document.getElementById('og-tab-seo')
    };

    const templateGrid = document.getElementById('og-template-grid');
    const eyebrowInput = document.getElementById('og-eyebrow') as HTMLInputElement | null;
    const headlineInput = document.getElementById('og-headline') as HTMLTextAreaElement | null;
    const subtitleInput = document.getElementById('og-subtitle') as HTMLTextAreaElement | null;
    const subMaxLinesSelect = document.getElementById('og-sub-maxlines') as HTMLSelectElement | null;
    const subAlignSelect = document.getElementById('og-sub-align') as HTMLSelectElement | null;
    const subWidthRange = document.getElementById('og-sub-width') as HTMLInputElement | null;
    const subWidthValEl = document.getElementById('og-sub-width-val');
    const subLhRange = document.getElementById('og-sub-lh') as HTMLInputElement | null;
    const subLhValEl = document.getElementById('og-sub-lh-val');
    const subGapRange = document.getElementById('og-sub-gap') as HTMLInputElement | null;
    const subGapValEl = document.getElementById('og-sub-gap-val');
    const subWeightSelect = document.getElementById('og-sub-weight') as HTMLSelectElement | null;
    const brandInput = document.getElementById('og-brand') as HTMLInputElement | null;
    const domainInput = document.getElementById('og-domain') as HTMLInputElement | null;
    const metaTagInput = document.getElementById('og-metatag') as HTMLInputElement | null;
    const tagsInput = document.getElementById('og-tags') as HTMLInputElement | null;

    const alignSelect = document.getElementById('og-align') as HTMLSelectElement | null;
    const safeInsetRange = document.getElementById('og-safe-inset') as HTMLInputElement | null;
    const insetValEl = document.getElementById('og-inset-val');
    const contentScaleRange = document.getElementById('og-content-scale') as HTMLInputElement | null;
    const scaleValEl = document.getElementById('og-scale-val');
    const glassCheck = document.getElementById('og-glass-enabled') as HTMLInputElement | null;
    const glassOpRange = document.getElementById('og-glass-op') as HTMLInputElement | null;
    const glassOpValEl = document.getElementById('og-glass-op-val');
    const glassRadRange = document.getElementById('og-glass-rad') as HTMLInputElement | null;
    const glassRadValEl = document.getElementById('og-glass-rad-val');

    const iconPresetSelect = document.getElementById('og-icon-preset') as HTMLSelectElement | null;
    const iconSizeRange = document.getElementById('og-icon-size') as HTMLInputElement | null;
    const iconSzValEl = document.getElementById('og-icon-sz-val');
    const logoUploadBtn = document.getElementById('og-logo-upload-btn');
    const logoClearBtn = document.getElementById('og-logo-clear-btn');
    const logoFileInput = document.getElementById('og-logo-file') as HTMLInputElement | null;

    const portraitUploadBtn = document.getElementById('og-portrait-upload-btn');
    const portraitClearBtn = document.getElementById('og-portrait-clear-btn');
    const portraitFileInput = document.getElementById('og-portrait-file') as HTMLInputElement | null;
    const portraitShapeSelect = document.getElementById('og-portrait-shape') as HTMLSelectElement | null;
    const portraitSizeRange = document.getElementById('og-portrait-size') as HTMLInputElement | null;
    const portraitSzValEl = document.getElementById('og-portrait-sz-val');
    const portraitTiltRange = document.getElementById('og-portrait-tilt') as HTMLInputElement | null;
    const portraitTiltValEl = document.getElementById('og-portrait-tilt-val');
    const portraitBorderCheck = document.getElementById('og-portrait-border') as HTMLInputElement | null;

    const paletteGrid = document.getElementById('og-palette-grid');
    const colBg1 = document.getElementById('og-col-bg1') as HTMLInputElement | null;
    const colBg2 = document.getElementById('og-col-bg2') as HTMLInputElement | null;
    const colBg3 = document.getElementById('og-col-bg3') as HTMLInputElement | null;
    const colText = document.getElementById('og-col-text') as HTMLInputElement | null;
    const colMuted = document.getElementById('og-col-muted') as HTMLInputElement | null;
    const colAccent = document.getElementById('og-col-accent') as HTMLInputElement | null;
    const colCard = document.getElementById('og-col-card') as HTMLInputElement | null;
    const colBorder = document.getElementById('og-col-border') as HTMLInputElement | null;

    const bgKindSelect = document.getElementById('og-bg-kind') as HTMLSelectElement | null;
    const patternSelect = document.getElementById('og-pattern') as HTMLSelectElement | null;
    const bgAngleWrap = document.getElementById('og-bg-angle-wrap');
    const bgAngleRange = document.getElementById('og-bg-angle') as HTMLInputElement | null;
    const bgAngleValEl = document.getElementById('og-bg-angle-val');
    const bgStatusEl = document.getElementById('og-bg-status');
    const bgUploadBtn = document.getElementById('og-bg-upload-btn');
    const bgClearBtn = document.getElementById('og-bg-clear-btn');
    const bgFileInput = document.getElementById('og-bg-file') as HTMLInputElement | null;
    const bgFitSelect = document.getElementById('og-bg-fit') as HTMLSelectElement | null;
    const bgOpacityRange = document.getElementById('og-bg-opacity') as HTMLInputElement | null;
    const bgOpValEl = document.getElementById('og-bg-op-val');
    const bgScaleRange = document.getElementById('og-bg-scale') as HTMLInputElement | null;
    const bgScaleValEl = document.getElementById('og-bg-scale-val');
    const bgPosYRange = document.getElementById('og-bg-posy') as HTMLInputElement | null;
    const bgPosYValEl = document.getElementById('og-bg-posy-val');
    const bgBlurRange = document.getElementById('og-bg-blur') as HTMLInputElement | null;
    const bgBlurValEl = document.getElementById('og-bg-blur-val');
    const bgDimRange = document.getElementById('og-bg-dim') as HTMLInputElement | null;
    const bgDimValEl = document.getElementById('og-bg-dim-val');
    const patternOpRange = document.getElementById('og-pattern-op') as HTMLInputElement | null;
    const patOpValEl = document.getElementById('og-pat-op-val');
    const grainRange = document.getElementById('og-grain') as HTMLInputElement | null;
    const grainValEl = document.getElementById('og-grain-val');

    const titleFontSelect = document.getElementById('og-title-font') as HTMLSelectElement | null;
    const bodyFontSelect = document.getElementById('og-body-font') as HTMLSelectElement | null;
    const titleSizeRange = document.getElementById('og-title-size') as HTMLInputElement | null;
    const titleSzValEl = document.getElementById('og-title-sz-val');
    const bodySizeRange = document.getElementById('og-body-size') as HTMLInputElement | null;
    const bodySzValEl = document.getElementById('og-body-sz-val');
    const titleLhRange = document.getElementById('og-title-lh') as HTMLInputElement | null;
    const titleLhValEl = document.getElementById('og-title-lh-val');
    const titleWeightSelect = document.getElementById('og-title-weight') as HTMLSelectElement | null;
    const textShadowCheck = document.getElementById('og-text-shadow') as HTMLInputElement | null;

    const syncSeoBtn = document.getElementById('og-sync-seo-btn');
    const seoSiteName = document.getElementById('og-seo-sitename') as HTMLInputElement | null;
    const seoTitle = document.getElementById('og-seo-title') as HTMLInputElement | null;
    const seoDesc = document.getElementById('og-seo-desc') as HTMLTextAreaElement | null;
    const seoUrl = document.getElementById('og-seo-url') as HTMLInputElement | null;
    const seoImgUrl = document.getElementById('og-seo-imgurl') as HTMLInputElement | null;
    const seoAlt = document.getElementById('og-seo-alt') as HTMLInputElement | null;
    const seoType = document.getElementById('og-seo-type') as HTMLSelectElement | null;
    const seoTwCard = document.getElementById('og-seo-twcard') as HTMLSelectElement | null;
    const seoLocale = document.getElementById('og-seo-locale') as HTMLInputElement | null;
    const seoTwHandle = document.getElementById('og-seo-twhandle') as HTMLInputElement | null;

    function showUploadError(msg: string | null): void {
        if (!uploadErrorEl) return;
        uploadErrorEl.textContent = msg ?? '';
        uploadErrorEl.classList.toggle('is-hidden', !msg);
    }

    async function syncAssets(): Promise<void> {
        const jobs: Promise<void>[] = [];
        if (loadedSrcCache.logo !== state.customLogoDataUrl) {
            loadedSrcCache.logo = state.customLogoDataUrl;
            jobs.push(
                loadHtmlImage(state.customLogoDataUrl).then(img => {
                    assets.logoImg = img;
                })
            );
        }
        if (loadedSrcCache.portrait !== state.portraitDataUrl) {
            loadedSrcCache.portrait = state.portraitDataUrl;
            jobs.push(
                loadHtmlImage(state.portraitDataUrl).then(img => {
                    assets.portraitImg = img;
                })
            );
        }
        if (loadedSrcCache.bg !== state.bgImageDataUrl) {
            loadedSrcCache.bg = state.bgImageDataUrl;
            jobs.push(
                loadHtmlImage(state.bgImageDataUrl).then(img => {
                    assets.bgImg = img;
                    if (bgStatusEl) {
                        bgStatusEl.textContent = img ? `✓ ${img.naturalWidth}×${img.naturalHeight}` : 'None';
                    }
                })
            );
        }
        if (jobs.length > 0) await Promise.all(jobs);
    }

    function updateMetaPreview(): void {
        if (metaCodeOut) metaCodeOut.value = buildOgMetaTagsHtml(state);
        if (metaHealthBadge) {
            const tLen = state.ogTitle.trim().length;
            const dLen = state.ogDescription.trim().length;
            const ok = tLen > 0 && tLen <= 65 && dLen <= 165;
            metaHealthBadge.textContent = ok
                ? `Optimal (${tLen}c title · ${dLen}c desc)`
                : `Long (${tLen}c title · ${dLen}c desc)`;
            metaHealthBadge.classList.toggle('is-complete', ok);
        }
        if (feedPreviewMount) {
            feedPreviewMount.innerHTML = renderSocialFeedPreview(activePlatform, state, feedPreviewUrl);
        }
    }

    function scheduleFeedBlobUpdate(): void {
        window.clearTimeout(feedTimer);
        feedTimer = window.setTimeout(() => {
            void (async (): Promise<void> => {
                const off = document.createElement('canvas');
                const previewScale = 0.5;
                off.width = Math.max(1, Math.round(state.width * previewScale));
                off.height = Math.max(1, Math.round(state.height * previewScale));
                const oCtx = off.getContext('2d');
                if (!oCtx) return;
                renderOgCanvas(oCtx, state, assets, { scale: previewScale, showGuides: false });
                const blob = await canvasToBlob(off, 'image/jpeg', 86);
                if (!blob) return;
                if (feedPreviewUrl) URL.revokeObjectURL(feedPreviewUrl);
                feedPreviewUrl = URL.createObjectURL(blob);
                updateMetaPreview();
            })();
        }, 180);
    }

    async function redrawCanvas(): Promise<void> {
        const token = ++renderToken;
        await Promise.all([
            syncAssets(),
            ensureFontLoaded(state.titleFontId, state.titleWeight, state.headline || 'AaBbGg'),
            ensureFontLoaded(state.bodyFontId, 600, `${state.subtitle}${state.brandName}`)
        ]);
        if (token !== renderToken || !previewCanvas) return;

        if (previewCanvas.width !== state.width || previewCanvas.height !== state.height) {
            previewCanvas.width = state.width;
            previewCanvas.height = state.height;
        }

        const ctx = previewCanvas.getContext('2d');
        if (!ctx) return;

        renderOgCanvas(ctx, state, assets, {
            scale: 1,
            showGuides: state.safeGuide !== 'none'
        });

        scheduleFeedBlobUpdate();
    }

    function populateFontSelects(): void {
        const fonts = getAllFonts();
        const optsHtml = fonts
            .map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.label)} · ${f.category}</option>`)
            .join('');
        if (titleFontSelect) {
            titleFontSelect.innerHTML = optsHtml;
            titleFontSelect.value = state.titleFontId;
        }
        if (bodyFontSelect) {
            bodyFontSelect.innerHTML = optsHtml;
            bodyFontSelect.value = state.bodyFontId;
        }
    }

    function renderTemplateButtons(): void {
        if (!templateGrid) return;
        templateGrid.innerHTML = OG_TEMPLATES.map(
            t => `
                <button
                    type="button"
                    class="og-tpl-btn ${t.id === state.template ? 'active' : ''}"
                    data-og-tpl="${t.id}"
                    title="${escapeHtml(t.description)}"
                >
                    <div class="og-tpl-top">
                        <span class="og-tpl-name">${escapeHtml(t.name)}</span>
                        <span class="og-tpl-tag">${escapeHtml(t.tag)}</span>
                    </div>
                </button>
            `
        ).join('');

        templateGrid.querySelectorAll<HTMLButtonElement>('[data-og-tpl]').forEach(btn => {
            btn.addEventListener('click', () => {
                const tpl = btn.getAttribute('data-og-tpl') as OgMakerState['template'] | null;
                if (!tpl) return;
                state.template = tpl;
                persist();
                renderTemplateButtons();
                void redrawCanvas();
            });
        });
    }

    function renderPaletteButtons(): void {
        if (!paletteGrid) return;
        paletteGrid.innerHTML = OG_PALETTES.map(
            p => `
                <button
                    type="button"
                    class="og-pal-btn ${p.id === state.paletteId ? 'active' : ''}"
                    data-og-pal="${p.id}"
                >
                    <span class="og-pal-dots">
                        <span style="background:${p.bgColor1}"></span>
                        <span style="background:${p.bgColor2}"></span>
                        <span style="background:${p.bgColor3}"></span>
                        <span style="background:${p.accentColor}"></span>
                    </span>
                    <span>${escapeHtml(p.label)}</span>
                </button>
            `
        ).join('');

        paletteGrid.querySelectorAll<HTMLButtonElement>('[data-og-pal]').forEach(btn => {
            btn.addEventListener('click', () => {
                const pid = btn.getAttribute('data-og-pal');
                const pal = OG_PALETTES.find(x => x.id === pid);
                if (!pal) return;
                state.paletteId = pal.id;
                state.bgColor1 = pal.bgColor1;
                state.bgColor2 = pal.bgColor2;
                state.bgColor3 = pal.bgColor3;
                state.textColor = pal.textColor;
                state.mutedColor = pal.mutedColor;
                state.accentColor = pal.accentColor;
                state.cardColor = pal.cardColor;
                state.borderColor = pal.borderColor;
                persist();
                syncInputsFromState();
                void redrawCanvas();
            });
        });
    }

    function syncInputsFromState(): void {
        if (sizeSelect) sizeSelect.value = state.sizePreset;
        customDimsWrap?.classList.toggle('is-hidden', state.sizePreset !== 'custom');
        if (customW) customW.value = String(state.width);
        if (customH) customH.value = String(state.height);
        if (safeGuideSelect) safeGuideSelect.value = state.safeGuide;
        if (dimBadge) dimBadge.textContent = `${state.width * state.exportScale} × ${state.height * state.exportScale}`;

        if (exportFmtSelect) exportFmtSelect.value = state.exportFormat;
        qualityWrap?.classList.toggle('is-hidden', state.exportFormat === 'image/png');
        if (qualityRange) qualityRange.value = String(state.exportQuality);
        if (qualityLabel) qualityLabel.textContent = `${state.exportQuality}%`;
        if (retinaCheck) retinaCheck.checked = state.exportScale === 2;
        if (downloadBtn) downloadBtn.textContent = `Download og-image.${getExportExtension(state.exportFormat)}`;

        if (eyebrowInput) eyebrowInput.value = state.eyebrow;
        if (headlineInput) headlineInput.value = state.headline;
        if (subtitleInput) subtitleInput.value = state.subtitle;
        if (subMaxLinesSelect) subMaxLinesSelect.value = String(state.subtitleMaxLines);
        if (subAlignSelect) subAlignSelect.value = state.subtitleAlign;
        if (subWidthRange) subWidthRange.value = String(state.subtitleWidthPct);
        if (subWidthValEl) subWidthValEl.textContent = `${state.subtitleWidthPct}%`;
        if (subLhRange) subLhRange.value = String(state.subtitleLineHeight);
        if (subLhValEl) subLhValEl.textContent = state.subtitleLineHeight.toFixed(2);
        if (subGapRange) subGapRange.value = String(state.subtitleGap);
        if (subGapValEl) subGapValEl.textContent = `${state.subtitleGap}px`;
        if (subWeightSelect) subWeightSelect.value = String(state.subtitleWeight);
        if (brandInput) brandInput.value = state.brandName;
        if (domainInput) domainInput.value = state.domain;
        if (metaTagInput) metaTagInput.value = state.metaTag;
        if (tagsInput) tagsInput.value = state.tagsCsv;

        if (alignSelect) alignSelect.value = state.alignMode;
        if (safeInsetRange) safeInsetRange.value = String(state.safeInsetPct);
        if (insetValEl) insetValEl.textContent = `${state.safeInsetPct}%`;
        if (contentScaleRange) contentScaleRange.value = String(state.contentScale);
        if (scaleValEl) scaleValEl.textContent = `${state.contentScale}%`;
        if (glassCheck) glassCheck.checked = state.glassEnabled;
        if (glassOpRange) glassOpRange.value = String(state.glassOpacity);
        if (glassOpValEl) glassOpValEl.textContent = `${state.glassOpacity}%`;
        if (glassRadRange) glassRadRange.value = String(state.glassRadius);
        if (glassRadValEl) glassRadValEl.textContent = `${state.glassRadius}px`;

        if (iconPresetSelect) iconPresetSelect.value = state.iconPreset;
        if (iconSizeRange) iconSizeRange.value = String(state.iconSize);
        if (iconSzValEl) iconSzValEl.textContent = `${state.iconSize}px`;

        if (portraitShapeSelect) portraitShapeSelect.value = state.portraitShape;
        if (portraitSizeRange) portraitSizeRange.value = String(state.portraitSizePct);
        if (portraitSzValEl) portraitSzValEl.textContent = `${state.portraitSizePct}%`;
        if (portraitTiltRange) portraitTiltRange.value = String(state.portraitTiltDeg);
        if (portraitTiltValEl) portraitTiltValEl.textContent = `${state.portraitTiltDeg}°`;
        if (portraitBorderCheck) portraitBorderCheck.checked = state.portraitBorder;

        if (colBg1) colBg1.value = state.bgColor1;
        if (colBg2) colBg2.value = state.bgColor2;
        if (colBg3) colBg3.value = state.bgColor3;
        if (colText) colText.value = state.textColor;
        if (colMuted) colMuted.value = state.mutedColor;
        if (colAccent) colAccent.value = state.accentColor;
        if (colCard) colCard.value = state.cardColor;
        if (colBorder) colBorder.value = state.borderColor;

        if (bgKindSelect) bgKindSelect.value = state.bgKind;
        if (patternSelect) patternSelect.value = state.pattern;
        bgAngleWrap?.classList.toggle('is-hidden', state.bgKind !== 'linear');
        if (bgAngleRange) bgAngleRange.value = String(state.bgAngle);
        if (bgAngleValEl) bgAngleValEl.textContent = `${state.bgAngle}°`;

        if (bgStatusEl && !state.bgImageDataUrl) bgStatusEl.textContent = 'None';
        if (bgFitSelect) bgFitSelect.value = state.bgImageFit;
        if (bgOpacityRange) bgOpacityRange.value = String(state.bgImageOpacity);
        if (bgOpValEl) bgOpValEl.textContent = `${state.bgImageOpacity}%`;
        if (bgScaleRange) bgScaleRange.value = String(state.bgImageScale);
        if (bgScaleValEl) bgScaleValEl.textContent = `${state.bgImageScale}%`;
        if (bgPosYRange) bgPosYRange.value = String(state.bgImagePosY);
        if (bgPosYValEl) bgPosYValEl.textContent = `${state.bgImagePosY}%`;
        if (bgBlurRange) bgBlurRange.value = String(state.bgImageBlur);
        if (bgBlurValEl) bgBlurValEl.textContent = `${state.bgImageBlur}px`;
        if (bgDimRange) bgDimRange.value = String(state.bgImageDim);
        if (bgDimValEl) bgDimValEl.textContent = `${state.bgImageDim}%`;
        if (patternOpRange) patternOpRange.value = String(state.patternOpacity);
        if (patOpValEl) patOpValEl.textContent = `${state.patternOpacity}%`;
        if (grainRange) grainRange.value = String(state.grainAmount);
        if (grainValEl) grainValEl.textContent = `${state.grainAmount}%`;

        if (titleFontSelect) titleFontSelect.value = state.titleFontId;
        if (bodyFontSelect) bodyFontSelect.value = state.bodyFontId;
        if (titleSizeRange) titleSizeRange.value = String(state.titleSize);
        if (titleSzValEl) titleSzValEl.textContent = `${state.titleSize}px`;
        if (bodySizeRange) bodySizeRange.value = String(state.bodySize);
        if (bodySzValEl) bodySzValEl.textContent = `${state.bodySize}px`;
        if (titleLhRange) titleLhRange.value = String(state.titleLineHeight);
        if (titleLhValEl) titleLhValEl.textContent = state.titleLineHeight.toFixed(2);
        if (titleWeightSelect) titleWeightSelect.value = String(state.titleWeight);
        if (textShadowCheck) textShadowCheck.checked = state.textShadow;

        if (seoSiteName) seoSiteName.value = state.ogSiteName;
        if (seoTitle) seoTitle.value = state.ogTitle;
        if (seoDesc) seoDesc.value = state.ogDescription;
        if (seoUrl) seoUrl.value = state.ogUrl;
        if (seoImgUrl) seoImgUrl.value = state.ogImageUrl;
        if (seoAlt) seoAlt.value = state.ogImageAlt;
        if (seoType) seoType.value = state.ogType;
        if (seoTwCard) seoTwCard.value = state.twitterCard;
        if (seoLocale) seoLocale.value = state.ogLocale;
        if (seoTwHandle) seoTwHandle.value = state.twitterHandle;

        renderTemplateButtons();
        renderPaletteButtons();
        updateMetaPreview();
    }

    function commitAndRender(metaOnly = false): void {
        persist();
        updateMetaPreview();
        if (!metaOnly) void redrawCanvas();
    }

    function handleSecureUpload(file: File, onReady: (safeDataUrl: string) => void): void {
        showUploadError(null);
        void validateAndNormalizeUpload(file)
            .then(dataUrl => {
                onReady(dataUrl);
            })
            .catch((err: unknown) => {
                showUploadError(err instanceof Error ? err.message : 'Upload rejected.');
            });
    }

    async function renderExportBlob(): Promise<Blob | null> {
        await Promise.all([
            syncAssets(),
            ensureFontLoaded(state.titleFontId, state.titleWeight, state.headline || 'AaBbGg'),
            ensureFontLoaded(state.bodyFontId, 600, `${state.subtitle}${state.brandName}`)
        ]);
        const outCanvas = document.createElement('canvas');
        outCanvas.width = state.width * state.exportScale;
        outCanvas.height = state.height * state.exportScale;
        const oCtx = outCanvas.getContext('2d');
        if (!oCtx) return null;

        renderOgCanvas(oCtx, state, assets, { scale: state.exportScale, showGuides: false });
        return await canvasToBlob(outCanvas, state.exportFormat, state.exportQuality);
    }

    if (sizeSelect) {
        sizeSelect.innerHTML = OG_SIZE_PRESETS.map(p => `<option value="${p.id}">${escapeHtml(p.label)}</option>`).join(
            ''
        );
    }
    if (starterWrap) {
        starterWrap.innerHTML = OG_STARTER_PRESETS.map(
            s =>
                `<button type="button" class="preset-chip-btn" data-og-starter="${s.id}">${escapeHtml(s.label)}</button>`
        ).join('');
        starterWrap.querySelectorAll<HTMLButtonElement>('[data-og-starter]').forEach(btn => {
            btn.addEventListener('click', () => {
                const sid = btn.getAttribute('data-og-starter');
                const found = OG_STARTER_PRESETS.find(x => x.id === sid);
                if (!found) return;
                state = { ...state, ...found.patch };
                persist();
                syncInputsFromState();
                void redrawCanvas();
            });
        });
    }

    resetBtn?.addEventListener('click', () => {
        state = createDefaultOgState();
        showUploadError(null);
        persist();
        syncInputsFromState();
        void redrawCanvas();
    });

    inspectorTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-og-tab');
            if (!target) return;
            inspectorTabBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
            });
            Object.entries(tabPanes).forEach(([k, el]) => {
                el?.classList.toggle('is-hidden', k !== target);
            });
        });
    });

    lowerTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-og-lower');
            lowerTabBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
            });
            lowerFeedsPane?.classList.toggle('is-hidden', target !== 'feeds');
            lowerHtmlPane?.classList.toggle('is-hidden', target !== 'html');
        });
    });

    platformBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const plat = btn.getAttribute('data-og-plat') as OgSocialPreviewPlatform | null;
            if (!plat) return;
            activePlatform = plat;
            platformBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
            });
            updateMetaPreview();
        });
    });

    sizeSelect?.addEventListener('change', () => {
        const id = sizeSelect.value as OgSizePresetId;
        state.sizePreset = id;
        const preset = OG_SIZE_PRESETS.find(p => p.id === id);
        if (preset && id !== 'custom') {
            state.width = preset.width;
            state.height = preset.height;
        }
        syncInputsFromState();
        commitAndRender();
    });

    customW?.addEventListener('change', () => {
        state.width = Math.max(300, Math.min(2400, parseInt(customW.value, 10) || 1200));
        syncInputsFromState();
        commitAndRender();
    });

    customH?.addEventListener('change', () => {
        state.height = Math.max(300, Math.min(2400, parseInt(customH.value, 10) || 630));
        syncInputsFromState();
        commitAndRender();
    });

    safeGuideSelect?.addEventListener('change', () => {
        state.safeGuide = safeGuideSelect.value as OgSafeGuide;
        commitAndRender();
    });

    exportFmtSelect?.addEventListener('change', () => {
        state.exportFormat = exportFmtSelect.value as OgExportFormat;
        syncInputsFromState();
        commitAndRender(true);
    });

    qualityRange?.addEventListener('input', () => {
        state.exportQuality = parseInt(qualityRange.value, 10) || 90;
        if (qualityLabel) qualityLabel.textContent = `${state.exportQuality}%`;
        persist();
    });

    retinaCheck?.addEventListener('change', () => {
        state.exportScale = retinaCheck.checked ? 2 : 1;
        syncInputsFromState();
        commitAndRender(true);
    });

    // Tab 1: Copy
    eyebrowInput?.addEventListener('input', () => {
        state.eyebrow = eyebrowInput.value;
        commitAndRender();
    });
    headlineInput?.addEventListener('input', () => {
        state.headline = headlineInput.value;
        commitAndRender();
    });
    subtitleInput?.addEventListener('input', () => {
        state.subtitle = subtitleInput.value;
        commitAndRender();
    });

    subMaxLinesSelect?.addEventListener('change', () => {
        state.subtitleMaxLines = parseInt(subMaxLinesSelect.value, 10) || 0;
        commitAndRender();
    });
    subAlignSelect?.addEventListener('change', () => {
        state.subtitleAlign = subAlignSelect.value as OgSubtitleAlign;
        commitAndRender();
    });
    subWidthRange?.addEventListener('input', () => {
        state.subtitleWidthPct = parseInt(subWidthRange.value, 10) || 92;
        if (subWidthValEl) subWidthValEl.textContent = `${state.subtitleWidthPct}%`;
        commitAndRender();
    });
    subLhRange?.addEventListener('input', () => {
        state.subtitleLineHeight = parseFloat(subLhRange.value) || 1.38;
        if (subLhValEl) subLhValEl.textContent = state.subtitleLineHeight.toFixed(2);
        commitAndRender();
    });
    subGapRange?.addEventListener('input', () => {
        state.subtitleGap = parseInt(subGapRange.value, 10) || 14;
        if (subGapValEl) subGapValEl.textContent = `${state.subtitleGap}px`;
        commitAndRender();
    });
    subWeightSelect?.addEventListener('change', () => {
        state.subtitleWeight = parseInt(subWeightSelect.value, 10) || 500;
        commitAndRender();
    });
    brandInput?.addEventListener('input', () => {
        state.brandName = brandInput.value;
        commitAndRender();
    });
    domainInput?.addEventListener('input', () => {
        state.domain = domainInput.value;
        commitAndRender();
    });
    metaTagInput?.addEventListener('input', () => {
        state.metaTag = metaTagInput.value;
        commitAndRender();
    });
    tagsInput?.addEventListener('input', () => {
        state.tagsCsv = tagsInput.value;
        commitAndRender();
    });

    // Tab 2: Layout & Assets
    alignSelect?.addEventListener('change', () => {
        state.alignMode = alignSelect.value as OgAlignMode;
        commitAndRender();
    });
    safeInsetRange?.addEventListener('input', () => {
        state.safeInsetPct = parseInt(safeInsetRange.value, 10) || 12;
        if (insetValEl) insetValEl.textContent = `${state.safeInsetPct}%`;
        commitAndRender();
    });
    contentScaleRange?.addEventListener('input', () => {
        state.contentScale = parseInt(contentScaleRange.value, 10) || 100;
        if (scaleValEl) scaleValEl.textContent = `${state.contentScale}%`;
        commitAndRender();
    });
    glassCheck?.addEventListener('change', () => {
        state.glassEnabled = glassCheck.checked;
        commitAndRender();
    });
    glassOpRange?.addEventListener('input', () => {
        state.glassOpacity = parseInt(glassOpRange.value, 10) || 36;
        if (glassOpValEl) glassOpValEl.textContent = `${state.glassOpacity}%`;
        commitAndRender();
    });
    glassRadRange?.addEventListener('input', () => {
        state.glassRadius = parseInt(glassRadRange.value, 10) || 20;
        if (glassRadValEl) glassRadValEl.textContent = `${state.glassRadius}px`;
        commitAndRender();
    });

    iconPresetSelect?.addEventListener('change', () => {
        state.iconPreset = iconPresetSelect.value as OgIconPreset;
        commitAndRender();
    });
    iconSizeRange?.addEventListener('input', () => {
        state.iconSize = parseInt(iconSizeRange.value, 10) || 42;
        if (iconSzValEl) iconSzValEl.textContent = `${state.iconSize}px`;
        commitAndRender();
    });

    logoUploadBtn?.addEventListener('click', () => logoFileInput?.click());
    logoFileInput?.addEventListener('change', () => {
        const file = logoFileInput.files?.[0];
        if (!file) return;
        handleSecureUpload(file, dataUrl => {
            state.customLogoDataUrl = dataUrl;
            state.iconPreset = 'custom';
            if (iconPresetSelect) iconPresetSelect.value = 'custom';
            commitAndRender();
        });
        logoFileInput.value = '';
    });
    logoClearBtn?.addEventListener('click', () => {
        state.customLogoDataUrl = '';
        if (state.iconPreset === 'custom') state.iconPreset = 'everything';
        syncInputsFromState();
        commitAndRender();
    });

    portraitUploadBtn?.addEventListener('click', () => portraitFileInput?.click());
    portraitFileInput?.addEventListener('change', () => {
        const file = portraitFileInput.files?.[0];
        if (!file) return;
        handleSecureUpload(file, dataUrl => {
            state.portraitDataUrl = dataUrl;
            commitAndRender();
        });
        portraitFileInput.value = '';
    });
    portraitClearBtn?.addEventListener('click', () => {
        state.portraitDataUrl = '';
        commitAndRender();
    });
    portraitShapeSelect?.addEventListener('change', () => {
        state.portraitShape = portraitShapeSelect.value as OgPortraitShape;
        commitAndRender();
    });
    portraitSizeRange?.addEventListener('input', () => {
        state.portraitSizePct = parseInt(portraitSizeRange.value, 10) || 76;
        if (portraitSzValEl) portraitSzValEl.textContent = `${state.portraitSizePct}%`;
        commitAndRender();
    });
    portraitTiltRange?.addEventListener('input', () => {
        state.portraitTiltDeg = parseInt(portraitTiltRange.value, 10) || 0;
        if (portraitTiltValEl) portraitTiltValEl.textContent = `${state.portraitTiltDeg}°`;
        commitAndRender();
    });
    portraitBorderCheck?.addEventListener('change', () => {
        state.portraitBorder = portraitBorderCheck.checked;
        commitAndRender();
    });

    // Tab 3: Colors, Backdrop & Always-Visible Background Image
    const wireColor = (input: HTMLInputElement | null, key: keyof OgMakerState): void => {
        input?.addEventListener('input', () => {
            (state as unknown as Record<string, unknown>)[key] = input.value;
            commitAndRender();
        });
    };
    wireColor(colBg1, 'bgColor1');
    wireColor(colBg2, 'bgColor2');
    wireColor(colBg3, 'bgColor3');
    wireColor(colText, 'textColor');
    wireColor(colMuted, 'mutedColor');
    wireColor(colAccent, 'accentColor');
    wireColor(colCard, 'cardColor');
    wireColor(colBorder, 'borderColor');

    bgKindSelect?.addEventListener('change', () => {
        state.bgKind = bgKindSelect.value as OgBgKind;
        bgAngleWrap?.classList.toggle('is-hidden', state.bgKind !== 'linear');
        commitAndRender();
    });
    bgAngleRange?.addEventListener('input', () => {
        state.bgAngle = parseInt(bgAngleRange.value, 10) || 135;
        if (bgAngleValEl) bgAngleValEl.textContent = `${state.bgAngle}°`;
        commitAndRender();
    });
    patternSelect?.addEventListener('change', () => {
        state.pattern = patternSelect.value as OgPatternKind;
        commitAndRender();
    });

    bgUploadBtn?.addEventListener('click', () => bgFileInput?.click());
    bgFileInput?.addEventListener('change', () => {
        const file = bgFileInput.files?.[0];
        if (!file) return;
        handleSecureUpload(file, dataUrl => {
            state.bgImageDataUrl = dataUrl;
            if (state.bgImageOpacity <= 0) {
                state.bgImageOpacity = 50;
            }
            syncInputsFromState();
            commitAndRender();
        });
        bgFileInput.value = '';
    });
    bgClearBtn?.addEventListener('click', () => {
        state.bgImageDataUrl = '';
        if (bgStatusEl) bgStatusEl.textContent = 'None';
        syncInputsFromState();
        commitAndRender();
    });
    bgFitSelect?.addEventListener('change', () => {
        state.bgImageFit = bgFitSelect.value as OgBgImageFit;
        commitAndRender();
    });
    bgOpacityRange?.addEventListener('input', () => {
        const val = parseInt(bgOpacityRange.value, 10);
        state.bgImageOpacity = Number.isFinite(val) ? val : 50;
        if (bgOpValEl) bgOpValEl.textContent = `${state.bgImageOpacity}%`;
        commitAndRender();
    });
    bgScaleRange?.addEventListener('input', () => {
        const val = parseInt(bgScaleRange.value, 10);
        state.bgImageScale = Number.isFinite(val) ? val : 100;
        if (bgScaleValEl) bgScaleValEl.textContent = `${state.bgImageScale}%`;
        commitAndRender();
    });
    bgPosYRange?.addEventListener('input', () => {
        const val = parseInt(bgPosYRange.value, 10);
        state.bgImagePosY = Number.isFinite(val) ? val : 0;
        if (bgPosYValEl) bgPosYValEl.textContent = `${state.bgImagePosY}%`;
        commitAndRender();
    });
    bgBlurRange?.addEventListener('input', () => {
        const val = parseInt(bgBlurRange.value, 10);
        state.bgImageBlur = Number.isFinite(val) ? val : 0;
        if (bgBlurValEl) bgBlurValEl.textContent = `${state.bgImageBlur}px`;
        commitAndRender();
    });
    bgDimRange?.addEventListener('input', () => {
        const val = parseInt(bgDimRange.value, 10);
        state.bgImageDim = Number.isFinite(val) ? val : 0;
        if (bgDimValEl) bgDimValEl.textContent = `${state.bgImageDim}%`;
        commitAndRender();
    });
    patternOpRange?.addEventListener('input', () => {
        const val = parseInt(patternOpRange.value, 10);
        state.patternOpacity = Number.isFinite(val) ? val : 0;
        if (patOpValEl) patOpValEl.textContent = `${state.patternOpacity}%`;
        commitAndRender();
    });
    grainRange?.addEventListener('input', () => {
        const val = parseInt(grainRange.value, 10);
        state.grainAmount = Number.isFinite(val) ? val : 0;
        if (grainValEl) grainValEl.textContent = `${state.grainAmount}%`;
        commitAndRender();
    });

    titleFontSelect?.addEventListener('change', () => {
        state.titleFontId = titleFontSelect.value;
        commitAndRender();
    });
    bodyFontSelect?.addEventListener('change', () => {
        state.bodyFontId = bodyFontSelect.value;
        commitAndRender();
    });
    titleSizeRange?.addEventListener('input', () => {
        state.titleSize = parseInt(titleSizeRange.value, 10) || 62;
        if (titleSzValEl) titleSzValEl.textContent = `${state.titleSize}px`;
        commitAndRender();
    });
    bodySizeRange?.addEventListener('input', () => {
        state.bodySize = parseInt(bodySizeRange.value, 10) || 23;
        if (bodySzValEl) bodySzValEl.textContent = `${state.bodySize}px`;
        commitAndRender();
    });
    titleLhRange?.addEventListener('input', () => {
        state.titleLineHeight = parseFloat(titleLhRange.value) || 1.08;
        if (titleLhValEl) titleLhValEl.textContent = state.titleLineHeight.toFixed(2);
        commitAndRender();
    });
    titleWeightSelect?.addEventListener('change', () => {
        state.titleWeight = parseInt(titleWeightSelect.value, 10) || 800;
        commitAndRender();
    });
    textShadowCheck?.addEventListener('change', () => {
        state.textShadow = textShadowCheck.checked;
        commitAndRender();
    });

    // Tab 4: SEO Meta
    syncSeoBtn?.addEventListener('click', () => {
        const cleanTitle = state.headline.replace(/\*/g, '').replace(/\n+/g, ' ').trim();
        state.ogSiteName = state.brandName.trim() || state.ogSiteName;
        state.ogTitle = cleanTitle || state.ogTitle;
        state.ogDescription = state.subtitle.trim() || state.ogDescription;
        if (state.domain.trim()) {
            const rawDom = state.domain.trim();
            state.ogUrl = /^https?:\/\//i.test(rawDom) ? rawDom : `https://${rawDom}/`;
        }
        syncInputsFromState();
        commitAndRender(true);
    });

    seoSiteName?.addEventListener('input', () => {
        state.ogSiteName = seoSiteName.value;
        commitAndRender(true);
    });
    seoTitle?.addEventListener('input', () => {
        state.ogTitle = seoTitle.value;
        commitAndRender(true);
    });
    seoDesc?.addEventListener('input', () => {
        state.ogDescription = seoDesc.value;
        commitAndRender(true);
    });
    seoUrl?.addEventListener('input', () => {
        state.ogUrl = seoUrl.value;
        commitAndRender(true);
    });
    seoImgUrl?.addEventListener('input', () => {
        state.ogImageUrl = seoImgUrl.value;
        commitAndRender(true);
    });
    seoAlt?.addEventListener('input', () => {
        state.ogImageAlt = seoAlt.value;
        commitAndRender(true);
    });
    seoType?.addEventListener('change', () => {
        state.ogType = seoType.value as OgMakerState['ogType'];
        commitAndRender(true);
    });
    seoTwCard?.addEventListener('change', () => {
        state.twitterCard = seoTwCard.value as OgMakerState['twitterCard'];
        commitAndRender(true);
    });
    seoLocale?.addEventListener('input', () => {
        state.ogLocale = seoLocale.value;
        commitAndRender(true);
    });
    seoTwHandle?.addEventListener('input', () => {
        state.twitterHandle = seoTwHandle.value;
        commitAndRender(true);
    });

    downloadBtn?.addEventListener('click', () => {
        void (async (): Promise<void> => {
            const blob = await renderExportBlob();
            if (!blob) return;
            const ext = getExportExtension(state.exportFormat);
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `og-image.${ext}`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 2500);
            if (exportStatusEl) exportStatusEl.textContent = `${(blob.size / 1024).toFixed(1)} KB exported`;
        })();
    });

    copyImgBtn?.addEventListener('click', () => {
        void (async (): Promise<void> => {
            try {
                const savedFmt = state.exportFormat;
                state.exportFormat = 'image/png';
                const pngBlob = await renderExportBlob();
                state.exportFormat = savedFmt;

                if (!pngBlob || typeof ClipboardItem === 'undefined') {
                    if (exportStatusEl) exportStatusEl.textContent = 'Clipboard image API unavailable';
                    return;
                }
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
                const orig = copyImgBtn.textContent;
                copyImgBtn.textContent = '✓ Copied PNG!';
                window.setTimeout(() => {
                    copyImgBtn.textContent = orig;
                }, 1400);
            } catch {
                if (exportStatusEl) exportStatusEl.textContent = 'Clipboard write blocked — use Download';
            }
        })();
    });

    copyHtmlBtn?.addEventListener('click', () => {
        if (metaCodeOut) copyText(metaCodeOut.value, copyHtmlBtn);
    });

    populateFontSelects();
    syncInputsFromState();
    void redrawCanvas();
}
