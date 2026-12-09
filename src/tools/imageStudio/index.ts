import { copyText, req } from '../../core/dom';
import { readDimensions } from '../faviconStudio/export';
import { validatePixelBounds } from '../mediaConverter/security';
import {
    contrast,
    dominantColors,
    parseHex,
    toCmyk,
    toHex,
    toHsl,
    toHsv,
    toOklch,
    type Rgb,
    type Swatch
} from './color';
import { cutout, guessBackground, type CutoutOptions } from './cutout';
import './image.css';
import template from './imageView.html?raw';

const MAX_FILE_BYTES = 30 * 1024 * 1024;
/** Longest edge processed. Keeps memory and per-slider work bounded. */
const MAX_WORK_EDGE = 3000;
const HISTORY_MAX = 24;

type Tab = 'cut' | 'pick';
type BrushMode = 'off' | 'erase' | 'restore';

interface EyeDropperCtor {
    new (): { open(): Promise<{ sRGBHex: string }> };
}

function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className?: string,
    text?: string
): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function ctxOf(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas is not available in this browser.');
    return ctx;
}

function debounce(fn: () => void, ms: number): () => void {
    let t: number | undefined;
    return (): void => {
        window.clearTimeout(t);
        t = window.setTimeout(fn, ms);
    };
}

let isInitialized = false;

export function initImageStudio(): void {
    const stage = document.getElementById('view-tool-image');
    if (!stage || isInitialized) return;
    isInitialized = true;
    if (!stage.hasChildNodes()) stage.innerHTML = template;

    // --- elements ---
    const dropEl = req('#im-drop', stage);
    const fileIn = req<HTMLInputElement>('#im-file', stage);
    const errorEl = req('#im-error', stage);
    const loaded = req('#im-loaded', stage);
    const fileName = req('#im-file-name', stage);
    const tabs = stage.querySelectorAll<HTMLButtonElement>('#im-tabs button');
    const panes = stage.querySelectorAll<HTMLElement>('.im-work');
    const cutCanvas = req<HTMLCanvasElement>('#im-cut-canvas', stage);
    const cutWrap = req('#im-cut-wrap', stage);
    const ring = req('#im-brush-ring', stage);
    const cutInfo = req('#im-cut-info', stage);
    const cutHint = req('#im-cut-hint', stage);
    const bgSwatch = req('#im-bg-swatch', stage);
    const bgHex = req('#im-bg-hex', stage);
    const tolIn = req<HTMLInputElement>('#im-tol', stage);
    const softIn = req<HTMLInputElement>('#im-soft', stage);
    const edgeIn = req<HTMLInputElement>('#im-edge', stage);
    const contigIn = req<HTMLInputElement>('#im-contig', stage);
    const defringeIn = req<HTMLInputElement>('#im-defringe', stage);
    const brushIn = req<HTMLInputElement>('#im-brush', stage);
    const brushModes = stage.querySelectorAll<HTMLButtonElement>('#im-brush-mode button');
    const fillSel = req<HTMLSelectElement>('#im-fill', stage);
    const fillColor = req<HTMLInputElement>('#im-fill-color', stage);
    const formatSel = req<HTMLSelectElement>('#im-format', stage);
    const trimIn = req<HTMLInputElement>('#im-trim', stage);
    const exportNote = req('#im-export-note', stage);
    const pickCanvas = req<HTMLCanvasElement>('#im-pick-canvas', stage);
    const pickWrap = req('#im-pick-wrap', stage);
    const loupe = req('#im-loupe', stage);
    const loupeCanvas = req<HTMLCanvasElement>('#im-loupe-canvas', stage);
    const loupeHex = req('#im-loupe-hex', stage);
    const pickedSwatch = req('#im-picked-swatch', stage);
    const pickedHex = req('#im-picked-hex', stage);
    const pickedPos = req('#im-picked-pos', stage);
    const values = req('#im-values', stage);
    const contrastEl = req('#im-contrast', stage);
    const paletteEl = req('#im-palette', stage);
    const historyEl = req('#im-history', stage);
    const eyeBtn = req('#im-eyedropper', stage);

    // --- state ---
    let tab: Tab = 'cut';
    let w = 0;
    let h = 0;
    let src: ImageData | null = null;
    let out: ImageData | null = null;
    let manual = new Uint8Array(0);
    let alpha = new Uint8Array(0);
    let adjusted = new Uint8ClampedArray(0);
    let bg: Rgb = { r: 255, g: 255, b: 255 };
    let brush: BrushMode = 'off';
    let pickingBg = false;
    let baseName = 'image';
    let palette: Swatch[] = [];
    let history: Rgb[] = [];
    let picked: Rgb | null = null;
    let srcCanvas: HTMLCanvasElement | null = null;

    const cutCtx = ctxOf(cutCanvas);
    const pickCtx = ctxOf(pickCanvas);
    const loupeCtx = ctxOf(loupeCanvas);
    loupeCtx.imageSmoothingEnabled = false;

    const setError = (msg: string): void => {
        errorEl.textContent = msg;
    };

    // --- compositing ---
    const compose = (x0: number, y0: number, x1: number, y1: number): void => {
        if (!src || !out) return;
        const s = src.data;
        const d = out.data;
        for (let y = y0; y < y1; y++) {
            for (let x = x0; x < x1; x++) {
                const i = y * w + x;
                const k = i * 4;
                const m = manual[i];
                if (m === 1) {
                    d[k + 3] = 0;
                } else if (m === 2) {
                    d[k] = s[k];
                    d[k + 1] = s[k + 1];
                    d[k + 2] = s[k + 2];
                    d[k + 3] = 255;
                } else {
                    d[k] = adjusted[k];
                    d[k + 1] = adjusted[k + 1];
                    d[k + 2] = adjusted[k + 2];
                    d[k + 3] = alpha[i];
                }
            }
        }
    };

    const paint = (x0 = 0, y0 = 0, x1 = w, y1 = h): void => {
        if (!out) return;
        compose(x0, y0, x1, y1);
        cutCtx.putImageData(out, 0, 0, x0, y0, x1 - x0, y1 - y0);
    };

    const options = (): CutoutOptions => ({
        bg,
        tolerance: Number(tolIn.value),
        softness: Number(softIn.value),
        contiguous: contigIn.checked,
        edge: Number(edgeIn.value),
        defringe: defringeIn.checked
    });

    const recompute = (): void => {
        if (!src) return;
        const r = cutout(src.data, w, h, options());
        alpha = r.alpha;
        adjusted = r.rgba;
        paint();
        let kept = 0;
        for (let i = 0; i < alpha.length; i++) if (alpha[i] > 8) kept++;
        cutInfo.textContent = `${w} × ${h} PX · ${Math.round((kept / alpha.length) * 100)}% KEPT`;
    };
    const recomputeSoon = debounce(recompute, 60);

    const syncLabels = (): void => {
        req('#im-tol-v', stage).textContent = tolIn.value;
        req('#im-soft-v', stage).textContent = softIn.value;
        req('#im-edge-v', stage).textContent = Number(edgeIn.value) > 0 ? `+${edgeIn.value}` : edgeIn.value;
        req('#im-brush-v', stage).textContent = `${brushIn.value} px`;
        const hex = toHex(bg);
        bgSwatch.style.background = hex;
        bgHex.textContent = hex;
    };

    // --- loading ---
    const reset = (): void => {
        src = null;
        out = null;
        srcCanvas = null;
        picked = null;
        history = [];
        palette = [];
        loaded.hidden = true;
        dropEl.hidden = false;
        setError('');
    };

    const load = async (file: File): Promise<void> => {
        setError('');
        try {
            if (file.size > MAX_FILE_BYTES) throw new Error('Image is too large (max 30 MB).');
            const head = new Uint8Array(await file.slice(0, 64 * 1024).arrayBuffer());
            const dims = readDimensions(head);
            if (!dims) throw new Error('Unsupported or unreadable image. Use PNG, JPG or WebP.');
            validatePixelBounds(dims.width, dims.height);
            const bmp = await createImageBitmap(file);
            const scale = Math.min(1, MAX_WORK_EDGE / Math.max(bmp.width, bmp.height));
            w = Math.max(1, Math.round(bmp.width * scale));
            h = Math.max(1, Math.round(bmp.height * scale));
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const cx = ctxOf(c);
            cx.drawImage(bmp, 0, 0, w, h);
            const note = scale < 1 ? ` (scaled down from ${bmp.width} × ${bmp.height})` : '';
            bmp.close();
            srcCanvas = c;
            src = cx.getImageData(0, 0, w, h);
            out = new ImageData(new Uint8ClampedArray(src.data), w, h);
            manual = new Uint8Array(w * h);
            alpha = new Uint8Array(w * h);
            adjusted = new Uint8ClampedArray(src.data);
            baseName =
                file.name
                    .replace(/\.[^.]+$/, '')
                    .replace(/[^\w.-]+/g, '_')
                    .slice(0, 60) || 'image';
            fileName.textContent = `${file.name} · ${w} × ${h}${note}`;

            cutCanvas.width = w;
            cutCanvas.height = h;
            pickCanvas.width = w;
            pickCanvas.height = h;
            pickCtx.drawImage(c, 0, 0);
            bg = guessBackground(src.data, w, h);
            palette = dominantColors(src.data, 8);
            history = [];
            picked = null;
            renderSwatches();
            renderPicked();
            syncLabels();
            dropEl.hidden = true;
            loaded.hidden = false;
            recompute();
        } catch (err) {
            reset();
            setError(err instanceof Error ? err.message : 'Could not open this image.');
        }
    };

    dropEl.addEventListener('click', () => {
        fileIn.click();
    });
    dropEl.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileIn.click();
        }
    });
    fileIn.addEventListener('change', () => {
        const f = fileIn.files?.[0];
        fileIn.value = '';
        if (f) void load(f);
    });
    stage.addEventListener('dragover', e => {
        e.preventDefault();
        dropEl.classList.add('is-over');
    });
    stage.addEventListener('dragleave', e => {
        if (e.target === stage || e.target === dropEl) dropEl.classList.remove('is-over');
    });
    stage.addEventListener('drop', e => {
        e.preventDefault();
        dropEl.classList.remove('is-over');
        const f = e.dataTransfer?.files[0];
        if (f) void load(f);
    });
    document.addEventListener('paste', e => {
        if (stage.offsetParent === null) return;
        const f = Array.from(e.clipboardData?.files ?? []).find(x => x.type.startsWith('image/'));
        if (f) void load(f);
    });
    req('#im-replace', stage).addEventListener('click', () => {
        fileIn.click();
    });
    req('#im-clear', stage).addEventListener('click', reset);

    // --- tabs ---
    const showTab = (t: Tab): void => {
        tab = t;
        tabs.forEach(b => b.classList.toggle('active', b.dataset['tab'] === t));
        panes.forEach(p => {
            p.hidden = p.dataset['pane'] !== t;
        });
    };
    tabs.forEach(b => {
        b.addEventListener('click', () => {
            showTab(b.dataset['tab'] === 'pick' ? 'pick' : 'cut');
        });
    });

    // --- cutout controls ---
    [tolIn, softIn, edgeIn, contigIn, defringeIn].forEach(i => {
        i.addEventListener('input', () => {
            syncLabels();
            recomputeSoon();
        });
    });
    tolIn.value = '28';
    softIn.value = '30';
    edgeIn.value = '0';
    brushIn.value = '40';
    contigIn.checked = true;
    defringeIn.checked = true;
    fillColor.disabled = true;
    brushIn.addEventListener('input', syncLabels);

    req('#im-bg-auto', stage).addEventListener('click', () => {
        if (!src) return;
        bg = guessBackground(src.data, w, h);
        syncLabels();
        recompute();
    });
    const pickBgBtn = req('#im-bg-pick', stage);
    pickBgBtn.addEventListener('click', () => {
        pickingBg = !pickingBg;
        pickBgBtn.classList.toggle('highlight', pickingBg);
        cutHint.textContent = pickingBg
            ? 'Click the background colour on the image.'
            : 'Works best on photos with a plain or evenly coloured background. Use the brush to fix leftovers.';
    });

    brushModes.forEach(b => {
        b.addEventListener('click', () => {
            brush = b.dataset['mode'] === 'erase' ? 'erase' : b.dataset['mode'] === 'restore' ? 'restore' : 'off';
            brushModes.forEach(x => x.classList.toggle('active', x === b));
            cutWrap.classList.toggle('is-brush', brush !== 'off');
            ring.hidden = true;
        });
    });
    req('#im-brush-clear', stage).addEventListener('click', () => {
        manual.fill(0);
        paint();
    });

    const compare = req('#im-compare', stage);
    const showOriginal = (on: boolean): void => {
        if (!src) return;
        if (on) cutCtx.putImageData(src, 0, 0);
        else paint();
    };
    compare.addEventListener('pointerdown', () => {
        showOriginal(true);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => {
        compare.addEventListener(ev, () => {
            showOriginal(false);
        });
    });

    // --- brush & background picking on the cutout canvas ---
    const toImage = (e: PointerEvent, canvas: HTMLCanvasElement): { x: number; y: number; k: number } => {
        const r = canvas.getBoundingClientRect();
        const k = w / r.width;
        return { x: Math.floor((e.clientX - r.left) * k), y: Math.floor((e.clientY - r.top) * k), k };
    };
    let lastPt: { x: number; y: number } | null = null;

    const stamp = (cx: number, cy: number, radius: number): void => {
        const x0 = Math.max(0, Math.floor(cx - radius));
        const x1 = Math.min(w, Math.ceil(cx + radius) + 1);
        const y0 = Math.max(0, Math.floor(cy - radius));
        const y1 = Math.min(h, Math.ceil(cy + radius) + 1);
        const v = brush === 'erase' ? 1 : 2;
        const r2 = radius * radius;
        for (let y = y0; y < y1; y++) {
            for (let x = x0; x < x1; x++) {
                if ((x - cx) ** 2 + (y - cy) ** 2 <= r2) manual[y * w + x] = v;
            }
        }
        paint(x0, y0, x1, y1);
    };

    const stroke = (e: PointerEvent): void => {
        const { x, y, k } = toImage(e, cutCanvas);
        const radius = (Number(brushIn.value) / 2) * k;
        const from = lastPt ?? { x, y };
        const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / Math.max(1, radius / 3)));
        for (let s = 1; s <= steps; s++)
            stamp(from.x + ((x - from.x) * s) / steps, from.y + ((y - from.y) * s) / steps, radius);
        lastPt = { x, y };
    };

    const moveRing = (e: PointerEvent): void => {
        const r = cutWrap.getBoundingClientRect();
        const size = Number(brushIn.value);
        ring.hidden = brush === 'off';
        ring.style.width = `${size}px`;
        ring.style.height = `${size}px`;
        ring.style.left = `${e.clientX - r.left}px`;
        ring.style.top = `${e.clientY - r.top}px`;
    };

    cutCanvas.addEventListener('pointerdown', e => {
        if (!src) return;
        if (pickingBg) {
            const { x, y } = toImage(e, cutCanvas);
            const i = (Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4;
            bg = { r: src.data[i], g: src.data[i + 1], b: src.data[i + 2] };
            pickingBg = false;
            pickBgBtn.classList.remove('highlight');
            cutHint.textContent = 'Background colour set.';
            syncLabels();
            recompute();
            return;
        }
        if (brush === 'off') return;
        cutCanvas.setPointerCapture(e.pointerId);
        lastPt = null;
        stroke(e);
    });
    cutCanvas.addEventListener('pointermove', e => {
        moveRing(e);
        if (lastPt) stroke(e);
    });
    const endStroke = (): void => {
        lastPt = null;
    };
    cutCanvas.addEventListener('pointerup', endStroke);
    cutCanvas.addEventListener('pointercancel', endStroke);
    cutCanvas.addEventListener('pointerleave', () => {
        ring.hidden = true;
    });

    // --- export ---
    fillSel.addEventListener('change', () => {
        fillColor.disabled = fillSel.value !== 'color';
    });
    formatSel.addEventListener('change', () => {
        exportNote.textContent =
            formatSel.value === 'jpeg' ? 'JPG has no transparency, so the fill colour (white if none) is used.' : '';
    });

    const buildExport = (): HTMLCanvasElement | null => {
        if (!out) return null;
        compose(0, 0, w, h);
        let x0 = 0;
        let y0 = 0;
        let x1 = w;
        let y1 = h;
        if (trimIn.checked) {
            x0 = w;
            y0 = h;
            x1 = 0;
            y1 = 0;
            const d = out.data;
            for (let y = 0; y < h; y++) {
                for (let x = 0; x < w; x++) {
                    if (d[(y * w + x) * 4 + 3] > 8) {
                        if (x < x0) x0 = x;
                        if (x >= x1) x1 = x + 1;
                        if (y < y0) y0 = y;
                        if (y >= y1) y1 = y + 1;
                    }
                }
            }
            if (x1 <= x0 || y1 <= y0) return null;
        }
        const tmp = document.createElement('canvas');
        tmp.width = w;
        tmp.height = h;
        ctxOf(tmp).putImageData(out, 0, 0);
        const c = document.createElement('canvas');
        c.width = x1 - x0;
        c.height = y1 - y0;
        const cx = ctxOf(c);
        const flat = fillSel.value === 'color' || formatSel.value === 'jpeg';
        if (flat) {
            cx.fillStyle = fillSel.value === 'color' ? fillColor.value : '#ffffff';
            cx.fillRect(0, 0, c.width, c.height);
        }
        cx.drawImage(tmp, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
        return c;
    };

    const toBlob = (c: HTMLCanvasElement, type: string): Promise<Blob | null> =>
        new Promise(resolve => {
            c.toBlob(resolve, type, 0.92);
        });

    req('#im-download', stage).addEventListener('click', () => {
        const c = buildExport();
        if (!c) {
            exportNote.textContent = 'Nothing left to export: the whole image was removed.';
            return;
        }
        const fmt = formatSel.value === 'jpeg' ? 'jpeg' : formatSel.value === 'webp' ? 'webp' : 'png';
        void toBlob(c, `image/${fmt}`).then(blob => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${baseName}-cutout.${fmt === 'jpeg' ? 'jpg' : fmt}`;
            a.click();
            window.setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 2000);
        });
    });
    const copyImg = req('#im-copy-img', stage);
    copyImg.addEventListener('click', () => {
        const c = buildExport();
        if (!c) return;
        void toBlob(c, 'image/png').then(async blob => {
            if (!blob) return;
            try {
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                exportNote.textContent = 'Copied to clipboard.';
            } catch {
                exportNote.textContent = 'Your browser blocked copying images. Use Download instead.';
            }
        });
    });

    // --- colour picker ---
    const toRgb = (x: number, y: number): Rgb | null => {
        if (!src || x < 0 || y < 0 || x >= w || y >= h) return null;
        const i = (y * w + x) * 4;
        return { r: src.data[i], g: src.data[i + 1], b: src.data[i + 2] };
    };

    const swatchButton = (rgb: Rgb, onClick: () => void): HTMLButtonElement => {
        const b = el('button', 'im-sw');
        b.type = 'button';
        b.style.background = toHex(rgb);
        b.title = toHex(rgb);
        b.setAttribute('aria-label', `Colour ${toHex(rgb)}`);
        b.addEventListener('click', onClick);
        return b;
    };

    const renderSwatches = (): void => {
        paletteEl.replaceChildren(
            ...palette.map(p => {
                const b = swatchButton(p.rgb, () => {
                    setPicked(p.rgb);
                });
                b.title = `${toHex(p.rgb)} · ${(p.share * 100).toFixed(1)}%`;
                return b;
            })
        );
        historyEl.replaceChildren(
            ...(history.length
                ? history.map(c =>
                      swatchButton(c, () => {
                          setPicked(c, false);
                      })
                  )
                : [el('span', 'im-hint', 'Colours you pick appear here.')])
        );
    };

    function renderPicked(): void {
        if (!picked) {
            pickedSwatch.style.background = 'transparent';
            pickedHex.textContent = '#------';
            values.replaceChildren();
            contrastEl.replaceChildren();
            return;
        }
        const c = picked;
        const hex = toHex(c);
        pickedSwatch.style.background = hex;
        pickedHex.textContent = hex;
        const [hh, ss, ll] = toHsl(c);
        const [hv, sv, vv] = toHsv(c);
        const [cc, mm, yy, kk] = toCmyk(c);
        const [ol, oc, oh] = toOklch(c);
        const rows: [string, string][] = [
            ['HEX', hex],
            ['RGB', `rgb(${c.r}, ${c.g}, ${c.b})`],
            ['HSL', `hsl(${hh}, ${ss}%, ${ll}%)`],
            ['HSV', `hsv(${hv}, ${sv}%, ${vv}%)`],
            ['CMYK', `cmyk(${cc}%, ${mm}%, ${yy}%, ${kk}%)`],
            ['OKLCH', `oklch(${ol}% ${oc} ${oh})`]
        ];
        values.replaceChildren(
            ...rows.map(([k, v]) => {
                const row = el('div', 'im-value');
                const dd = el('dd', 'font-mono', v);
                dd.title = 'Click to copy';
                dd.addEventListener('click', () => {
                    copyText(v);
                });
                row.append(el('dt', '', k), dd);
                return row;
            })
        );
        contrastEl.replaceChildren(
            ...(
                [
                    ['White text', { r: 255, g: 255, b: 255 }],
                    ['Black text', { r: 0, g: 0, b: 0 }]
                ] as [string, Rgb][]
            ).map(([label, fg]) => {
                const ratio = contrast(c, fg);
                const card = el('div', 'im-contrast-card');
                card.style.background = hex;
                card.style.color = toHex(fg);
                const grade = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA large' : 'Fail';
                card.append(el('strong', '', 'Aa'), el('span', '', `${label} · ${ratio.toFixed(2)}:1 · ${grade}`));
                return card;
            })
        );
    }

    function setPicked(c: Rgb, addToHistory = true, pos?: string): void {
        picked = c;
        pickedPos.textContent = pos ?? '';
        if (addToHistory && !history.some(x => toHex(x) === toHex(c))) {
            history = [c, ...history].slice(0, HISTORY_MAX);
            renderSwatches();
        }
        renderPicked();
    }

    const drawLoupe = (x: number, y: number): void => {
        if (!srcCanvas) return;
        const cells = 11;
        const cell = loupeCanvas.width / cells;
        loupeCtx.fillStyle = '#0b1020';
        loupeCtx.fillRect(0, 0, loupeCanvas.width, loupeCanvas.height);
        loupeCtx.drawImage(srcCanvas, x - 5, y - 5, cells, cells, 0, 0, loupeCanvas.width, loupeCanvas.height);
        loupeCtx.strokeStyle = '#ffffff';
        loupeCtx.lineWidth = 2;
        loupeCtx.strokeRect(5 * cell + 1, 5 * cell + 1, cell - 2, cell - 2);
        loupeCtx.strokeStyle = '#000000';
        loupeCtx.lineWidth = 1;
        loupeCtx.strokeRect(5 * cell, 5 * cell, cell, cell);
    };

    const hover = (e: PointerEvent): void => {
        const { x, y } = toImage(e, pickCanvas);
        const c = toRgb(x, y);
        if (!c) {
            loupe.hidden = true;
            return;
        }
        drawLoupe(x, y);
        loupeHex.textContent = toHex(c);
        const r = pickWrap.getBoundingClientRect();
        const lx = e.clientX - r.left;
        const ly = e.clientY - r.top;
        const touch = e.pointerType !== 'mouse';
        const size = 132;
        const left = Math.min(Math.max(4, lx + (touch ? -size / 2 : 20)), Math.max(4, r.width - size - 4));
        const top = Math.max(4, ly + (touch ? -size - 40 : 20));
        loupe.style.left = `${left}px`;
        loupe.style.top = `${Math.min(top, Math.max(4, r.height - size - 30))}px`;
        loupe.hidden = false;
    };

    pickCanvas.addEventListener('pointermove', hover);
    pickCanvas.addEventListener('pointerdown', hover);
    pickCanvas.addEventListener('pointerleave', () => {
        loupe.hidden = true;
    });
    pickCanvas.addEventListener('pointerup', e => {
        const { x, y } = toImage(e, pickCanvas);
        const c = toRgb(x, y);
        if (c) setPicked(c, true, `x ${x}, y ${y}`);
        if (e.pointerType !== 'mouse') loupe.hidden = true;
    });

    const EyeDropper = (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper;
    if (EyeDropper) {
        eyeBtn.hidden = false;
        eyeBtn.addEventListener('click', () => {
            new EyeDropper()
                .open()
                .then(r => {
                    const c = parseHex(r.sRGBHex);
                    if (c) setPicked(c, true, 'from screen');
                })
                .catch(() => undefined);
        });
    }

    req('#im-hist-clear', stage).addEventListener('click', () => {
        history = [];
        renderSwatches();
    });

    const exportFmt = req<HTMLSelectElement>('#im-export-fmt', stage);
    const exportCopy = req('#im-export-copy', stage);
    exportCopy.addEventListener('click', () => {
        const list = history.length ? history : palette.map(p => p.rgb);
        const hexes = list.map(toHex);
        let text: string;
        if (exportFmt.value === 'css')
            text = `:root {\n${hexes.map((x, i) => `    --color-${i + 1}: ${x};`).join('\n')}\n}`;
        else if (exportFmt.value === 'scss') text = hexes.map((x, i) => `$color-${i + 1}: ${x};`).join('\n');
        else if (exportFmt.value === 'json') text = JSON.stringify(hexes, null, 2);
        else text = hexes.join('\n');
        copyText(text, exportCopy);
    });

    syncLabels();
    showTab(tab);
    renderSwatches();
}
