import { copyText, req } from '../../core/dom';
import { DEFAULT_DESIGN, ICONS, PRESETS, buildDesignSvg, type BgType, type DesignState, type IconId } from './builder';
import {
    buildManifest,
    buildSnippet,
    buildZip,
    disposeSource,
    loadSourceFromFile,
    loadSourceFromSvg,
    normalizePath,
    planFiles,
    renderIcon,
    sanitizeName,
    type FaviconSettings,
    type FaviconSource
} from './export';
import './favicon.css';
import template from './faviconView.html?raw';

const STORAGE_KEY = 'everything_favicon_v1';

type Tab = 'design' | 'upload';

interface StoredState {
    tab: Tab;
    colorsTouched: boolean;
    design: DesignState;
    settings: FaviconSettings;
}

const DEFAULT_SETTINGS: FaviconSettings = {
    folder: 'favicons',
    base: 'favicon',
    siteName: 'My Website',
    shortName: 'Site',
    theme: '#6366f1',
    background: '#6366f1',
    path: '/',
    padding: 0,
    maskable: true
};

function safeHex(val: unknown, fallback: string): string {
    return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback;
}

function safeNum(val: unknown, fallback: number, min: number, max: number): number {
    return typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : fallback;
}

function safeStr(val: unknown, fallback: string, max: number): string {
    return typeof val === 'string' ? val.slice(0, max) : fallback;
}

function loadState(): StoredState {
    const fresh: StoredState = {
        tab: 'design',
        colorsTouched: false,
        design: { ...DEFAULT_DESIGN },
        settings: { ...DEFAULT_SETTINGS }
    };
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return fresh;
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return fresh;
        const rec = parsed as Record<string, unknown>;
        const asRecord = (v: unknown): Record<string, unknown> =>
            typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
        const d = asRecord(rec['design']);
        const s = asRecord(rec['settings']);
        const D = DEFAULT_DESIGN;
        const S = DEFAULT_SETTINGS;

        const design: DesignState = {
            mode: d['mode'] === 'icon' ? 'icon' : 'text',
            text: safeStr(d['text'], D.text, 3),
            icon: typeof d['icon'] === 'string' && Object.hasOwn(ICONS, d['icon']) ? (d['icon'] as IconId) : D.icon,
            bgType: d['bgType'] === 'solid' || d['bgType'] === 'none' ? d['bgType'] : 'gradient',
            bg1: safeHex(d['bg1'], D.bg1),
            bg2: safeHex(d['bg2'], D.bg2),
            angle: safeNum(d['angle'], D.angle, 0, 360),
            fg: safeHex(d['fg'], D.fg),
            radius: safeNum(d['radius'], D.radius, 0, 50),
            glyphSize: safeNum(d['glyphSize'], D.glyphSize, 30, 90),
            weight: ['600', '700', '800', '900'].includes(String(d['weight']))
                ? (String(d['weight']) as DesignState['weight'])
                : D.weight,
            strokeWidth: safeNum(d['strokeWidth'], D.strokeWidth, 1.5, 3.5)
        };
        const settings: FaviconSettings = {
            folder: sanitizeName(safeStr(s['folder'], S.folder, 48), S.folder),
            base: sanitizeName(safeStr(s['base'], S.base, 48), S.base),
            siteName: safeStr(s['siteName'], S.siteName, 60),
            shortName: safeStr(s['shortName'], S.shortName, 16),
            theme: safeHex(s['theme'], S.theme),
            background: safeHex(s['background'], S.background),
            path: safeStr(s['path'], S.path, 80),
            padding: safeNum(s['padding'], S.padding, 0, 0.3),
            maskable: s['maskable'] !== false
        };
        return {
            tab: rec['tab'] === 'upload' ? 'upload' : 'design',
            colorsTouched: rec['colorsTouched'] === true,
            design,
            settings
        };
    } catch {
        return fresh;
    }
}

let isInitialized = false;

export function initFaviconStudio(): void {
    const stage = document.getElementById('view-tool-favicon');
    if (!stage || isInitialized) return;
    isInitialized = true;
    if (!stage.hasChildNodes()) stage.innerHTML = template;

    const state = loadState();
    let { tab, design, settings, colorsTouched } = state;
    let uploaded: FaviconSource | null = null;
    let designed: FaviconSource | null = null;
    let designToken = 0;
    let previewTimer: number | undefined;

    const tabBtns = stage.querySelectorAll<HTMLButtonElement>('.fav-tab');
    const paneUpload = req('#fav-pane-upload', stage);
    const paneDesign = req('#fav-pane-design', stage);
    const dropEl = req('#fav-drop', stage);
    const fileInput = req<HTMLInputElement>('#fav-file-input', stage);
    const sourceInfo = req('#fav-source-info', stage);
    const errorEl = req('#fav-error', stage);
    const modeBtns = stage.querySelectorAll<HTMLButtonElement>('[data-dmode]');
    const iconGrid = req('#fav-d-icons', stage);
    const presetRow = req('#fav-d-presets', stage);
    const previewGrid = req('#fav-preview-grid', stage);
    const filesEl = req('#fav-files', stage);
    const snippetEl = req('#fav-snippet', stage);
    const manifestEl = req('#fav-manifest', stage);
    const statusEl = req('#fav-status', stage);
    const downloadBtn = req<HTMLButtonElement>('#fav-download', stage);
    const tabImg = req<HTMLImageElement>('#fav-tab-img', stage);
    const tabName = req('#fav-tab-name', stage);

    const dText = req<HTMLInputElement>('#fav-d-text', stage);
    const dWeight = req<HTMLSelectElement>('#fav-d-weight', stage);
    const dBgType = req<HTMLSelectElement>('#fav-d-bgtype', stage);
    const dBg1 = req<HTMLInputElement>('#fav-d-bg1', stage);
    const dBg2 = req<HTMLInputElement>('#fav-d-bg2', stage);
    const dFg = req<HTMLInputElement>('#fav-d-fg', stage);
    const dAngle = req<HTMLInputElement>('#fav-d-angle', stage);
    const dRadius = req<HTMLInputElement>('#fav-d-radius', stage);
    const dSize = req<HTMLInputElement>('#fav-d-size', stage);
    const dStroke = req<HTMLInputElement>('#fav-d-stroke', stage);

    const sFolder = req<HTMLInputElement>('#fav-s-folder', stage);
    const sBase = req<HTMLInputElement>('#fav-s-base', stage);
    const sName = req<HTMLInputElement>('#fav-s-name', stage);
    const sShort = req<HTMLInputElement>('#fav-s-short', stage);
    const sTheme = req<HTMLInputElement>('#fav-s-theme', stage);
    const sBg = req<HTMLInputElement>('#fav-s-bg', stage);
    const sPath = req<HTMLInputElement>('#fav-s-path', stage);
    const sPad = req<HTMLInputElement>('#fav-s-pad', stage);
    const sMask = req<HTMLInputElement>('#fav-s-maskable', stage);

    const activeSource = (): FaviconSource | null => (tab === 'upload' ? uploaded : designed);
    const setText = (id: string, text: string): void => {
        req(`#${id}`, stage).textContent = text;
    };

    const persist = (): void => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ tab, colorsTouched, design, settings }));
        } catch {
            // Storage unavailable: settings just won't persist.
        }
    };

    iconGrid.innerHTML = (Object.keys(ICONS) as IconId[])
        .map(
            id =>
                `<button type="button" class="fav-icon-btn" data-icon="${id}" title="${ICONS[id].label}" aria-label="${ICONS[id].label}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[id].body}</svg></button>`
        )
        .join('');
    presetRow.innerHTML = PRESETS.map(
        (p, i) =>
            `<button type="button" class="fav-swatch" data-preset="${i}"><i style="background:linear-gradient(135deg,${p.bg1},${p.bg2})"></i>${p.label}</button>`
    ).join('');

    const syncDesignControls = (): void => {
        dText.value = design.text;
        dWeight.value = design.weight;
        dBgType.value = design.bgType;
        dBg1.value = design.bg1;
        dBg2.value = design.bg2;
        dFg.value = design.fg;
        dAngle.value = String(design.angle);
        dRadius.value = String(design.radius);
        dSize.value = String(design.glyphSize);
        dStroke.value = String(design.strokeWidth);
        setText('fav-d-angle-val', `${design.angle}°`);
        setText('fav-d-radius-val', `${design.radius}%`);
        setText('fav-d-size-val', `${design.glyphSize}%`);
        setText('fav-d-stroke-val', String(design.strokeWidth));

        const isText = design.mode === 'text';
        req('#fav-row-text', stage).hidden = !isText;
        req('#fav-text-note', stage).hidden = !isText;
        req('#fav-row-icon', stage).hidden = isText;
        req('#fav-row-stroke', stage).hidden = isText;
        req('#fav-row-angle', stage).hidden = design.bgType !== 'gradient';
        dBg2.hidden = design.bgType !== 'gradient';
        dBg1.hidden = design.bgType === 'none';
        modeBtns.forEach(b => b.classList.toggle('active', b.dataset['dmode'] === design.mode));
        iconGrid.querySelectorAll<HTMLElement>('[data-icon]').forEach(b => {
            b.classList.toggle('active', b.dataset['icon'] === design.icon);
        });
    };

    const syncSettingsControls = (): void => {
        sFolder.value = settings.folder;
        sBase.value = settings.base;
        sName.value = settings.siteName;
        sShort.value = settings.shortName;
        sTheme.value = settings.theme;
        sBg.value = settings.background;
        sPath.value = settings.path;
        sPad.value = String(Math.round(settings.padding * 100));
        sMask.checked = settings.maskable;
        setText('fav-s-pad-val', `${Math.round(settings.padding * 100)}%`);
    };

    /** Until the user picks colors themselves: white for uploads, the design's background for designs. */
    const autoColors = (): void => {
        if (colorsTouched) return;
        const color = tab === 'upload' ? '#ffffff' : design.bg1;
        settings.theme = color;
        settings.background = color;
        sTheme.value = color;
        sBg.value = color;
    };

    const syncTabs = (): void => {
        tabBtns.forEach(b => b.classList.toggle('active', b.dataset['tab'] === tab));
        paneUpload.hidden = tab !== 'upload';
        paneDesign.hidden = tab !== 'design';
    };

    const refreshOutput = (): void => {
        window.clearTimeout(previewTimer);
        previewTimer = window.setTimeout(() => {
            persist();
            const src = activeSource();
            const hasSvg = !!src && src.svgText !== null;
            const plan = planFiles(settings, hasSvg);

            filesEl.innerHTML = plan
                .map(i => `<li><b>${i.name.replace(/</g, '&lt;')}</b><em>${i.note.replace(/</g, '&lt;')}</em></li>`)
                .join('');
            snippetEl.textContent = buildSnippet(settings, hasSvg);
            manifestEl.textContent = buildManifest(settings);
            tabName.textContent = settings.siteName || 'My Website';
            downloadBtn.disabled = !src;

            previewGrid.replaceChildren();
            if (!src) {
                tabImg.removeAttribute('src');
                statusEl.textContent = 'Add an image or design one to preview.';
                return;
            }
            statusEl.textContent = '';
            for (const item of plan) {
                if (item.kind !== 'png' || !item.size || !item.variant) continue;
                const canvas = renderIcon(src, item.size, item.variant, settings);
                if (item.size <= 48) {
                    canvas.classList.add('is-pixel');
                    canvas.style.width = `${item.size * 2}px`;
                } else {
                    canvas.style.width = '96px';
                }
                const tile = document.createElement('div');
                tile.className = 'fav-tile';
                const art = document.createElement('div');
                art.className = 'fav-tile-art';
                art.appendChild(canvas);
                const label = document.createElement('span');
                label.textContent = item.name;
                label.title = item.name;
                tile.append(art, label);
                previewGrid.appendChild(tile);
            }
            tabImg.src = renderIcon(src, 32, 'plain', settings).toDataURL('image/png');
        }, 80);
    };

    const rebuildDesign = async (): Promise<void> => {
        const token = ++designToken;
        try {
            const next = await loadSourceFromSvg(buildDesignSvg(design), 'design.svg');
            if (token !== designToken) {
                disposeSource(next);
                return;
            }
            disposeSource(designed);
            designed = next;
            refreshOutput();
        } catch (err) {
            errorEl.textContent = err instanceof Error ? err.message : 'Could not build the design.';
        }
    };

    const onDesignChange = (): void => {
        autoColors();
        syncDesignControls();
        persist();
        void rebuildDesign();
    };

    const handleFile = async (file: File): Promise<void> => {
        errorEl.textContent = '';
        try {
            const next = await loadSourceFromFile(file);
            disposeSource(uploaded);
            uploaded = next;
            const kind = next.svgText !== null ? 'SVG' : 'raster';
            sourceInfo.textContent = `${next.name} · ${kind} · ${Math.round(next.width)}×${Math.round(next.height)}`;
            if (next.svgText === null && Math.min(next.width, next.height) < 512) {
                errorEl.textContent = 'Source is under 512px, so the 512×512 icon will be upscaled and look soft.';
            }
            if (next.svgText === null && Math.abs(next.width - next.height) > 1) {
                errorEl.textContent = 'Source is not square; it will be fitted inside the icon with empty space.';
            }
            tab = 'upload';
            autoColors();
            syncTabs();
            refreshOutput();
        } catch (err) {
            errorEl.textContent = err instanceof Error ? err.message : 'Could not load that file.';
        }
    };

    // --- Tabs & upload ---
    tabBtns.forEach(b => {
        b.addEventListener('click', () => {
            tab = b.dataset['tab'] === 'upload' ? 'upload' : 'design';
            errorEl.textContent = '';
            autoColors();
            syncTabs();
            refreshOutput();
        });
    });
    dropEl.addEventListener('click', () => {
        fileInput.click();
    });
    dropEl.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInput.click();
        }
    });
    fileInput.addEventListener('change', () => {
        const f = fileInput.files?.[0];
        if (f) void handleFile(f);
        fileInput.value = '';
    });
    dropEl.addEventListener('dragover', e => {
        e.preventDefault();
        dropEl.classList.add('is-over');
    });
    dropEl.addEventListener('dragleave', () => {
        dropEl.classList.remove('is-over');
    });
    dropEl.addEventListener('drop', e => {
        e.preventDefault();
        dropEl.classList.remove('is-over');
        const f = e.dataTransfer?.files[0];
        if (f) void handleFile(f);
    });

    // --- Design controls ---
    modeBtns.forEach(b => {
        b.addEventListener('click', () => {
            design.mode = b.dataset['dmode'] === 'icon' ? 'icon' : 'text';
            onDesignChange();
        });
    });
    iconGrid.addEventListener('click', e => {
        const id = (e.target as Element).closest<HTMLElement>('[data-icon]')?.dataset['icon'];
        if (id && Object.hasOwn(ICONS, id)) {
            design.icon = id as IconId;
            onDesignChange();
        }
    });
    presetRow.addEventListener('click', e => {
        const idx = (e.target as Element).closest<HTMLElement>('[data-preset]')?.dataset['preset'];
        const p = idx === undefined ? undefined : PRESETS[Number(idx)];
        if (!p) return;
        design = {
            ...design,
            bg1: p.bg1,
            bg2: p.bg2,
            fg: p.fg,
            bgType: design.bgType === 'none' ? 'gradient' : design.bgType
        };
        syncSettingsControls();
        onDesignChange();
    });
    dText.addEventListener('input', () => {
        design.text = dText.value;
        onDesignChange();
    });
    dWeight.addEventListener('change', () => {
        design.weight = dWeight.value as DesignState['weight'];
        onDesignChange();
    });
    dBgType.addEventListener('change', () => {
        design.bgType = dBgType.value as BgType;
        onDesignChange();
    });
    const bindColor = (el: HTMLInputElement, key: 'bg1' | 'bg2' | 'fg'): void => {
        el.addEventListener('input', () => {
            design[key] = el.value;
            onDesignChange();
        });
    };
    bindColor(dBg1, 'bg1');
    bindColor(dBg2, 'bg2');
    bindColor(dFg, 'fg');
    const bindRange = (el: HTMLInputElement, key: 'angle' | 'radius' | 'glyphSize' | 'strokeWidth'): void => {
        el.addEventListener('input', () => {
            design[key] = Number(el.value);
            onDesignChange();
        });
    };
    bindRange(dAngle, 'angle');
    bindRange(dRadius, 'radius');
    bindRange(dSize, 'glyphSize');
    bindRange(dStroke, 'strokeWidth');

    // --- Export settings ---
    const bindText = (el: HTMLInputElement, key: 'siteName' | 'shortName'): void => {
        el.addEventListener('input', () => {
            settings[key] = el.value;
            refreshOutput();
        });
    };
    bindText(sName, 'siteName');
    bindText(sShort, 'shortName');
    const bindName = (el: HTMLInputElement, key: 'folder' | 'base'): void => {
        el.addEventListener('input', () => {
            settings[key] = sanitizeName(el.value, DEFAULT_SETTINGS[key]);
            refreshOutput();
        });
        el.addEventListener('blur', () => {
            el.value = settings[key];
        });
    };
    bindName(sFolder, 'folder');
    bindName(sBase, 'base');
    sPath.addEventListener('input', () => {
        settings.path = sPath.value;
        refreshOutput();
    });
    sPath.addEventListener('blur', () => {
        settings.path = normalizePath(sPath.value);
        sPath.value = settings.path;
        refreshOutput();
    });
    const bindSetColor = (el: HTMLInputElement, key: 'theme' | 'background'): void => {
        el.addEventListener('input', () => {
            colorsTouched = true;
            settings[key] = el.value;
            refreshOutput();
        });
    };
    bindSetColor(sTheme, 'theme');
    bindSetColor(sBg, 'background');
    sPad.addEventListener('input', () => {
        settings.padding = Number(sPad.value) / 100;
        setText('fav-s-pad-val', `${sPad.value}%`);
        refreshOutput();
    });
    sMask.addEventListener('change', () => {
        settings.maskable = sMask.checked;
        refreshOutput();
    });

    req('#fav-copy-snippet', stage).addEventListener('click', e => {
        copyText(snippetEl.textContent ?? '', e.currentTarget as HTMLElement);
    });
    req('#fav-copy-manifest', stage).addEventListener('click', e => {
        copyText(manifestEl.textContent ?? '', e.currentTarget as HTMLElement);
    });
    req('#fav-reset', stage).addEventListener('click', () => {
        design = { ...DEFAULT_DESIGN };
        settings = { ...DEFAULT_SETTINGS };
        colorsTouched = false;
        tab = 'design';
        errorEl.textContent = '';
        syncTabs();
        syncSettingsControls();
        onDesignChange();
    });

    downloadBtn.addEventListener('click', () => {
        const src = activeSource();
        if (!src) return;
        downloadBtn.disabled = true;
        statusEl.textContent = 'Generating…';
        void buildZip(src, settings)
            .then(blob => {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${settings.folder}.zip`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.setTimeout(() => {
                    URL.revokeObjectURL(url);
                }, 1000);
                statusEl.textContent = `✓ ${settings.folder}.zip ready (${(blob.size / 1024).toFixed(0)} KB)`;
            })
            .catch((err: unknown) => {
                statusEl.textContent = err instanceof Error ? err.message : 'ZIP generation failed.';
            })
            .finally(() => {
                downloadBtn.disabled = false;
            });
    });

    syncTabs();
    syncSettingsControls();
    syncDesignControls();
    void rebuildDesign();
}
