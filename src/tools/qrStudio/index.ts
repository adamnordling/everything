import { req } from '../../core/dom';
import { readDimensions } from '../faviconStudio/export';
import { validatePixelBounds } from '../mediaConverter/security';
import { encodeQr, type Ecc, type QrMatrix } from './qrCode';
import {
    EMPTY_FIELDS,
    buildPayload,
    buildQrSvg,
    contrastRatio,
    type EyeShape,
    type ModuleShape,
    type QrFields,
    type QrStyle,
    type QrType
} from './qrRender';
import './qr.css';
import template from './qrView.html?raw';

const STORAGE_KEY = 'everything_qr_v1';
const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const TYPES: QrType[] = ['text', 'wifi', 'contact', 'email', 'phone', 'location'];

interface Stored {
    type: QrType;
    ecc: Ecc;
    exportSize: number;
    style: QrStyle;
}

const DEFAULT_STORED: Stored = {
    type: 'text',
    ecc: 'M',
    exportSize: 1024,
    style: {
        fg: '#000000',
        bg: '#ffffff',
        transparent: false,
        moduleShape: 'square',
        eyeShape: 'square',
        margin: 4,
        logoSize: 20
    }
};

const hex = (v: unknown, fb: string): string => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fb);
const num = (v: unknown, fb: number, min: number, max: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fb;
const pick = <T extends string>(v: unknown, allowed: readonly T[], fb: T): T =>
    allowed.includes(v as T) ? (v as T) : fb;

/** Only appearance is persisted; typed content (Wi-Fi passwords, contacts) never touches storage. */
function loadStored(): Stored {
    const D = DEFAULT_STORED;
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const p: unknown = raw ? JSON.parse(raw) : null;
        if (typeof p !== 'object' || p === null || Array.isArray(p)) return structuredClone(D);
        const r = p as Record<string, unknown>;
        const s = (typeof r['style'] === 'object' && r['style'] !== null ? r['style'] : {}) as Record<string, unknown>;
        return {
            type: pick(r['type'], TYPES, D.type),
            ecc: pick(r['ecc'], ['L', 'M', 'Q', 'H'] as const, D.ecc),
            exportSize: Number(pick(String(r['exportSize']), ['256', '512', '1024', '2048'] as const, '1024')),
            style: {
                fg: hex(s['fg'], D.style.fg),
                bg: hex(s['bg'], D.style.bg),
                transparent: s['transparent'] === true,
                moduleShape: pick<ModuleShape>(s['moduleShape'], ['square', 'rounded', 'dots'], 'square'),
                eyeShape: pick<EyeShape>(s['eyeShape'], ['square', 'rounded', 'circle'], 'square'),
                margin: num(s['margin'], D.style.margin, 0, 8),
                logoSize: num(s['logoSize'], D.style.logoSize, 10, 26)
            }
        };
    } catch {
        return structuredClone(D);
    }
}

function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = (): void => {
            resolve(img);
        };
        img.onerror = (): void => {
            reject(new Error('This browser could not decode that image.'));
        };
        img.src = url;
    });
}

function download(blob: Blob, name: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}

let isInitialized = false;

export function initQrStudio(): void {
    const stage = document.getElementById('view-tool-qr');
    if (!stage || isInitialized) return;
    isInitialized = true;
    if (!stage.hasChildNodes()) stage.innerHTML = template;

    let { type, ecc, exportSize, style } = loadStored();
    let fields: QrFields = { ...EMPTY_FIELDS };
    let logoUrl: string | null = null;
    let current: { matrix: QrMatrix; ecc: Ecc; payload: string } | null = null;
    let renderTimer: number | undefined;

    const typeBtns = stage.querySelectorAll<HTMLButtonElement>('.qr-type');
    const forms = stage.querySelectorAll<HTMLElement>('[data-form]');
    const previewEl = req('#qr-preview', stage);
    const placeholderEl = req('#qr-placeholder', stage);
    const infoEl = req('#qr-info', stage);
    const warnEl = req('#qr-warnings', stage);
    const statusEl = req('#qr-status', stage);
    const logoErr = req('#qr-logo-error', stage);
    const dlPng = req<HTMLButtonElement>('#qr-dl-png', stage);
    const dlSvg = req<HTMLButtonElement>('#qr-dl-svg', stage);
    const copyBtn = req<HTMLButtonElement>('#qr-copy', stage);

    const sFg = req<HTMLInputElement>('#qr-s-fg', stage);
    const sBg = req<HTMLInputElement>('#qr-s-bg', stage);
    const sTransparent = req<HTMLInputElement>('#qr-s-transparent', stage);
    const sModule = req<HTMLSelectElement>('#qr-s-module', stage);
    const sEye = req<HTMLSelectElement>('#qr-s-eye', stage);
    const sEcc = req<HTMLSelectElement>('#qr-s-ecc', stage);
    const sMargin = req<HTMLInputElement>('#qr-s-margin', stage);
    const sLogoSize = req<HTMLInputElement>('#qr-s-logo-size', stage);
    const sExport = req<HTMLSelectElement>('#qr-export-size', stage);
    const logoInput = req<HTMLInputElement>('#qr-logo-input', stage);

    const persist = (): void => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ type, ecc, exportSize, style }));
        } catch {
            // Storage unavailable: appearance just won't persist.
        }
    };

    const syncControls = (): void => {
        typeBtns.forEach(b => b.classList.toggle('active', b.dataset['type'] === type));
        forms.forEach(f => {
            f.hidden = f.dataset['form'] !== type;
        });
        sFg.value = style.fg;
        sBg.value = style.bg;
        sBg.disabled = style.transparent;
        sTransparent.checked = style.transparent;
        sModule.value = style.moduleShape;
        sEye.value = style.eyeShape;
        sEcc.value = logoUrl ? 'H' : ecc;
        sEcc.disabled = logoUrl !== null;
        sMargin.value = String(style.margin);
        req('#qr-s-margin-val', stage).textContent = `${style.margin}`;
        sLogoSize.value = String(style.logoSize);
        req('#qr-s-logo-size-val', stage).textContent = `${style.logoSize}%`;
        sExport.value = String(exportSize);
        req('#qr-logo-size-row', stage).hidden = !logoUrl;
        req('#qr-logo-remove', stage).hidden = !logoUrl;
        req('#qr-wifi-pass-row', stage).hidden = fields.wifiSec === 'nopass';
        req('#qr-sms-row', stage).hidden = fields.phoneMode !== 'sms';
    };

    const warnings = (m: QrMatrix, effEcc: Ecc): string[] => {
        const out: string[] = [];
        if (!style.transparent) {
            if (contrastRatio(style.fg, style.bg) < 3)
                out.push('Low contrast between the colors: this code may not scan.');
            else if (contrastRatio(style.fg, '#ffffff') < contrastRatio(style.bg, '#ffffff')) {
                out.push('Light-on-dark (inverted) codes are not readable by some scanner apps.');
            }
        } else {
            out.push('Transparent background: place the code on a light, plain surface.');
        }
        if (style.margin < 4) out.push('A quiet zone under 4 modules can hurt scan reliability.');
        if (logoUrl) out.push(`A logo forces error correction to High (${effEcc}). Test-scan before printing.`);
        if (m.version > 25) out.push('Very dense code: print it large or shorten the content.');
        return out;
    };

    const render = (): void => {
        const { value, problem } = buildPayload(type, fields);
        current = null;
        warnEl.replaceChildren();
        statusEl.textContent = '';

        let error = problem;
        let matrix: QrMatrix | null = null;
        const effEcc: Ecc = logoUrl ? 'H' : ecc;
        if (!error) {
            try {
                matrix = encodeQr(value, effEcc);
            } catch (err) {
                error = err instanceof Error ? err.message : 'Could not encode this content.';
            }
        }

        const ready = !error && matrix !== null;
        dlPng.disabled = dlSvg.disabled = copyBtn.disabled = !ready;
        placeholderEl.textContent = error;
        if (!ready || !matrix) {
            previewEl.innerHTML = '';
            infoEl.textContent = '';
            return;
        }

        current = { matrix, ecc: effEcc, payload: value };
        previewEl.innerHTML = buildQrSvg(matrix, style, logoUrl, 320);
        infoEl.textContent = `Version ${matrix.version} · ${matrix.size}×${matrix.size} modules · ECC ${effEcc} · ${new TextEncoder().encode(value).length} bytes`;
        for (const w of warnings(matrix, effEcc)) {
            const li = document.createElement('li');
            li.textContent = w;
            warnEl.appendChild(li);
        }
    };

    const refresh = (): void => {
        syncControls();
        window.clearTimeout(renderTimer);
        renderTimer = window.setTimeout(() => {
            persist();
            render();
        }, 60);
    };

    // --- Content ---
    typeBtns.forEach(b => {
        b.addEventListener('click', () => {
            type = pick(b.dataset['type'], TYPES, 'text');
            refresh();
        });
    });
    stage.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('[data-field]').forEach(el => {
        el.addEventListener('input', () => {
            const key = el.dataset['field'] as keyof QrFields;
            const value = el instanceof HTMLInputElement && el.type === 'checkbox' ? el.checked : el.value;
            (fields as unknown as Record<string, string | boolean>)[key] = value;
            refresh();
        });
    });
    req<HTMLInputElement>('#qr-wifi-show', stage).addEventListener('change', e => {
        req<HTMLInputElement>('#qr-wifi-pass', stage).type = (e.target as HTMLInputElement).checked
            ? 'text'
            : 'password';
    });

    // --- Style ---
    sFg.addEventListener('input', () => {
        style.fg = sFg.value;
        refresh();
    });
    sBg.addEventListener('input', () => {
        style.bg = sBg.value;
        refresh();
    });
    sTransparent.addEventListener('change', () => {
        style.transparent = sTransparent.checked;
        refresh();
    });
    sModule.addEventListener('change', () => {
        style.moduleShape = pick<ModuleShape>(sModule.value, ['square', 'rounded', 'dots'], 'square');
        refresh();
    });
    sEye.addEventListener('change', () => {
        style.eyeShape = pick<EyeShape>(sEye.value, ['square', 'rounded', 'circle'], 'square');
        refresh();
    });
    sEcc.addEventListener('change', () => {
        ecc = pick(sEcc.value, ['L', 'M', 'Q', 'H'] as const, 'M');
        refresh();
    });
    sMargin.addEventListener('input', () => {
        style.margin = Number(sMargin.value);
        refresh();
    });
    sLogoSize.addEventListener('input', () => {
        style.logoSize = Number(sLogoSize.value);
        refresh();
    });
    sExport.addEventListener('change', () => {
        exportSize = Number(sExport.value);
        refresh();
    });

    // --- Logo ---
    const clearLogo = (): void => {
        logoUrl = null;
        req('#qr-logo-name', stage).textContent = '';
        logoErr.textContent = '';
        refresh();
    };
    req('#qr-logo-pick', stage).addEventListener('click', () => {
        logoInput.click();
    });
    req('#qr-logo-remove', stage).addEventListener('click', clearLogo);
    logoInput.addEventListener('change', () => {
        const file = logoInput.files?.[0];
        logoInput.value = '';
        if (!file) return;
        logoErr.textContent = '';
        void (async (): Promise<void> => {
            try {
                if (file.size === 0 || file.size > MAX_LOGO_BYTES) throw new Error('Logo must be under 2 MB.');
                const dims = readDimensions(new Uint8Array(await file.arrayBuffer()));
                if (!dims || dims.width === 0) throw new Error('Logo must be a PNG, JPG or WebP image.');
                validatePixelBounds(dims.width, dims.height);
                const objUrl = URL.createObjectURL(file);
                try {
                    const img = await loadImage(objUrl);
                    // Re-encode through a small canvas: normalizes the format and keeps the SVG light.
                    const side = 256;
                    const canvas = document.createElement('canvas');
                    canvas.width = canvas.height = side;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) throw new Error('Canvas is unavailable.');
                    const scale = Math.min(side / img.naturalWidth, side / img.naturalHeight);
                    const w = img.naturalWidth * scale;
                    const h = img.naturalHeight * scale;
                    ctx.imageSmoothingQuality = 'high';
                    ctx.drawImage(img, (side - w) / 2, (side - h) / 2, w, h);
                    logoUrl = canvas.toDataURL('image/png');
                } finally {
                    URL.revokeObjectURL(objUrl);
                }
                req('#qr-logo-name', stage).textContent = file.name;
                refresh();
            } catch (err) {
                logoErr.textContent = err instanceof Error ? err.message : 'Could not load that logo.';
            }
        })();
    });

    // --- Export ---
    const pngBlob = async (m: QrMatrix): Promise<Blob> => {
        const total = m.size + style.margin * 2;
        const px = total * Math.max(1, Math.round(exportSize / total)); // whole pixels per module keeps edges crisp
        const svg = buildQrSvg(m, style, logoUrl, px);
        const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
        try {
            const img = await loadImage(url);
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = px;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas is unavailable.');
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(img, 0, 0, px, px);
            return await new Promise<Blob>((resolve, reject) => {
                canvas.toBlob(b => {
                    if (b) resolve(b);
                    else reject(new Error('PNG export failed.'));
                }, 'image/png');
            });
        } finally {
            URL.revokeObjectURL(url);
        }
    };
    const guard = (fn: (c: NonNullable<typeof current>) => Promise<string>): void => {
        if (!current) return;
        statusEl.textContent = 'Working…';
        fn(current).then(
            msg => {
                statusEl.textContent = msg;
            },
            (err: unknown) => {
                statusEl.textContent = err instanceof Error ? err.message : 'Export failed.';
            }
        );
    };

    dlPng.addEventListener('click', () => {
        guard(async c => {
            const blob = await pngBlob(c.matrix);
            download(blob, `qr-${type}.png`);
            return `✓ qr-${type}.png (${(blob.size / 1024).toFixed(0)} KB)`;
        });
    });
    dlSvg.addEventListener('click', () => {
        guard(c => {
            const svg = buildQrSvg(c.matrix, style, logoUrl, 1024);
            download(new Blob([svg], { type: 'image/svg+xml' }), `qr-${type}.svg`);
            return Promise.resolve(`✓ qr-${type}.svg`);
        });
    });
    copyBtn.addEventListener('click', () => {
        guard(async c => {
            if (typeof ClipboardItem === 'undefined')
                throw new Error('Copying images is not supported in this browser.');
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': await pngBlob(c.matrix) })]);
            return '✓ Copied to clipboard';
        });
    });

    req('#qr-reset', stage).addEventListener('click', () => {
        ({ type, ecc, exportSize, style } = structuredClone(DEFAULT_STORED));
        fields = { ...EMPTY_FIELDS };
        logoUrl = null;
        logoErr.textContent = '';
        req('#qr-logo-name', stage).textContent = '';
        stage
            .querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('[data-field]')
            .forEach(el => {
                const key = el.dataset['field'] as keyof QrFields;
                if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = false;
                else el.value = String(EMPTY_FIELDS[key]);
            });
        refresh();
    });

    // Defaults for selects whose value comes from EMPTY_FIELDS.
    stage.querySelectorAll<HTMLSelectElement>('select[data-field]').forEach(el => {
        el.value = String(EMPTY_FIELDS[el.dataset['field'] as keyof QrFields]);
    });
    refresh();
}
