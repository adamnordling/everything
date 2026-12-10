import { copyText, req, el, bindDropzone } from '../../core/dom';
import { readDimensions } from '../faviconGenerator/export';
import { validatePixelBounds } from '../imagePdfConverter/security';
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
import './colourPicker.css';
import template from './colourPickerView.html?raw';

const MAX_FILE_BYTES = 30 * 1024 * 1024;
/** Longest edge processed. Keeps memory and per-slider work bounded. */
const MAX_WORK_EDGE = 3000;
const HISTORY_MAX = 24;

interface EyeDropperCtor {
    new (): { open(): Promise<{ sRGBHex: string }> };
}

function ctxOf(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas is not available in this browser.');
    return ctx;
}

let isInitialized = false;

export function initColourPicker(): void {
    const stage = document.getElementById('view-tool-colour-picker');
    if (!stage || isInitialized) return;
    isInitialized = true;
    if (!stage.hasChildNodes()) stage.innerHTML = template;

    // --- elements ---
    const dropEl = req('#cp-drop', stage);
    const fileIn = req<HTMLInputElement>('#cp-file', stage);
    const errorEl = req('#cp-error', stage);
    const loaded = req('#cp-loaded', stage);
    const fileName = req('#cp-file-name', stage);
    const pickCanvas = req<HTMLCanvasElement>('#cp-pick-canvas', stage);
    const pickWrap = req('#cp-pick-wrap', stage);
    const loupe = req('#cp-loupe', stage);
    const loupeCanvas = req<HTMLCanvasElement>('#cp-loupe-canvas', stage);
    const loupeHex = req('#cp-loupe-hex', stage);
    const pickedSwatch = req('#cp-picked-swatch', stage);
    const pickedHex = req('#cp-picked-hex', stage);
    const pickedPos = req('#cp-picked-pos', stage);
    const values = req('#cp-values', stage);
    const contrastEl = req('#cp-contrast', stage);
    const paletteEl = req('#cp-palette', stage);
    const historyEl = req('#cp-history', stage);
    const eyeBtn = req('#cp-eyedropper', stage);

    // --- state ---
    let w = 0;
    let h = 0;
    let src: ImageData | null = null;
    let palette: Swatch[] = [];
    let history: Rgb[] = [];
    let picked: Rgb | null = null;
    let srcCanvas: HTMLCanvasElement | null = null;

    const pickCtx = ctxOf(pickCanvas);
    const loupeCtx = ctxOf(loupeCanvas);
    loupeCtx.imageSmoothingEnabled = false;

    const setError = (msg: string): void => {
        errorEl.textContent = msg;
    };

    // --- loading ---
    const reset = (): void => {
        src = null;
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
            fileName.textContent = `${file.name} · ${w} × ${h}${note}`;

            pickCanvas.width = w;
            pickCanvas.height = h;
            pickCtx.drawImage(c, 0, 0);
            palette = dominantColors(src.data, 8);
            history = [];
            picked = null;
            renderSwatches();
            renderPicked();
            dropEl.hidden = true;
            loaded.hidden = false;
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
    bindDropzone(dropEl, files => void load(files[0]), 'is-over', stage);
    document.addEventListener('paste', e => {
        if (stage.offsetParent === null) return;
        const f = Array.from(e.clipboardData?.files ?? []).find(x => x.type.startsWith('image/'));
        if (f) void load(f);
    });
    req('#cp-replace', stage).addEventListener('click', () => {
        fileIn.click();
    });
    req('#cp-clear', stage).addEventListener('click', reset);

    const toImage = (e: PointerEvent, canvas: HTMLCanvasElement): { x: number; y: number } => {
        const r = canvas.getBoundingClientRect();
        const k = w / r.width;
        return { x: Math.floor((e.clientX - r.left) * k), y: Math.floor((e.clientY - r.top) * k) };
    };

    // --- colour picker ---
    const toRgb = (x: number, y: number): Rgb | null => {
        if (!src || x < 0 || y < 0 || x >= w || y >= h) return null;
        const i = (y * w + x) * 4;
        return { r: src.data[i], g: src.data[i + 1], b: src.data[i + 2] };
    };

    const swatchButton = (rgb: Rgb, onClick: () => void): HTMLButtonElement => {
        const b = el('button', 'cp-sw');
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
                : [el('span', 'cp-hint', 'Colours you pick appear here.')])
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
                const row = el('div', 'cp-value');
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
                const card = el('div', 'cp-contrast-card');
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

    req('#cp-hist-clear', stage).addEventListener('click', () => {
        history = [];
        renderSwatches();
    });

    const exportFmt = req<HTMLSelectElement>('#cp-export-fmt', stage);
    const exportCopy = req('#cp-export-copy', stage);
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

    renderSwatches();
}
