import { getCanvasFontCss } from './fonts';
import type { OgIconPreset, OgLoadedAssets, OpenGraphMakerState } from './types';
import { createPrng } from '../../core/prng';

interface RichToken {
    text: string;
    accent: boolean;
}

interface RenderOptions {
    scale: number;
    showGuides: boolean;
}

let cachedGrainPatternCanvas: HTMLCanvasElement | null = null;
function getGrainTile(): HTMLCanvasElement {
    if (cachedGrainPatternCanvas) return cachedGrainPatternCanvas;
    const size = 128;
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const tCtx = tile.getContext('2d');
    if (tCtx) {
        const img = tCtx.createImageData(size, size);
        const rand = createPrng(424242);
        for (let i = 0; i < img.data.length; i += 4) {
            const v = Math.max(0, Math.min(255, Math.floor(128 + (rand() - 0.5) * 165)));
            img.data[i] = v;
            img.data[i + 1] = v;
            img.data[i + 2] = v;
            img.data[i + 3] = 255;
        }
        tCtx.putImageData(img, 0, 0);
    }
    cachedGrainPatternCanvas = tile;
    return tile;
}

/** One background colour three times over means a flat backdrop, as in the site's own two themes. */
function isFlatBackdrop(state: OpenGraphMakerState): boolean {
    return state.bgColor1 === state.bgColor2 && state.bgColor2 === state.bgColor3;
}

/** The grain is mixed into the colour itself: an overlay blend leaves near-black with almost none. */
function drawFlatGrain(ctx: CanvasRenderingContext2D, state: OpenGraphMakerState): void {
    const { width: w, height: h, bgColor1, grainAmount } = state;
    ctx.fillStyle = bgColor1;
    ctx.fillRect(0, 0, w, h);
    if (grainAmount <= 0) return;

    const size = 128;
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const tCtx = tile.getContext('2d');
    if (!tCtx) return;

    const base = [1, 3, 5].map(i => parseInt(bgColor1.slice(i, i + 2), 16));
    const img = tCtx.createImageData(size, size);
    const rand = createPrng(90210);
    // The default amount of 16 strays about as far as the grain behind the site
    const spread = grainAmount * 1.2;
    for (let i = 0; i < img.data.length; i += 4) {
        const d = (rand() - 0.5) * spread;
        img.data[i] = Math.round((base[0] ?? 0) + d);
        img.data[i + 1] = Math.round((base[1] ?? 0) + d);
        img.data[i + 2] = Math.round((base[2] ?? 0) + d);
        img.data[i + 3] = 255;
    }
    tCtx.putImageData(img, 0, 0);

    const pattern = ctx.createPattern(tile, 'repeat');
    if (!pattern) return;
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w, h);
}

function hexToRgba(hex: string, alpha: number): string {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return `rgba(255,255,255,${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${Number.isFinite(r) ? r : 255}, ${Number.isFinite(g) ? g : 255}, ${Number.isFinite(b) ? b : 255}, ${alpha})`;
}

function isLightHex(hex: string): boolean {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return luma > 155;
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

function drawCoverImage(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    x: number,
    y: number,
    w: number,
    h: number
): void {
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawPainterlyBackdrop(ctx: CanvasRenderingContext2D, state: OpenGraphMakerState): void {
    const { width: w, height: h, bgColor1, bgColor2, bgColor3 } = state;
    ctx.fillStyle = bgColor1;
    ctx.fillRect(0, 0, w, h);

    const drawBrush = (x: number, y: number, rx: number, ry: number, rot: number, col: string, alpha: number): void => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(rx, ry));
        g.addColorStop(0, hexToRgba(col, alpha));
        g.addColorStop(0.6, hexToRgba(col, alpha * 0.55));
        g.addColorStop(1, hexToRgba(col, 0));
        ctx.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(rx, ry), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    };

    const rand = createPrng(7741);
    for (let i = 0; i < 8; i++) {
        drawBrush(
            (0.1 + rand() * 0.8) * w,
            rand() * h,
            (0.22 + rand() * 0.25) * w,
            (0.32 + rand() * 0.35) * h,
            (rand() - 0.5) * 1.6,
            bgColor2,
            0.52 + rand() * 0.24
        );
    }
    for (let i = 0; i < 4; i++) {
        drawBrush(
            (0.2 + rand() * 0.72) * w,
            rand() * h,
            (0.16 + rand() * 0.18) * w,
            (0.25 + rand() * 0.3) * h,
            (rand() - 0.5) * 1.6,
            bgColor3,
            0.26 + rand() * 0.16
        );
    }
    drawBrush(w * 0.35, h * 0.32, w * 0.2, h * 0.28, -0.4, '#dce9f8', 0.18);
    drawBrush(w * 0.74, h * 0.58, w * 0.18, h * 0.25, 0.5, '#dce9f8', 0.14);
}

function drawLinearBackdrop(ctx: CanvasRenderingContext2D, state: OpenGraphMakerState): void {
    const { width: w, height: h, bgColor1, bgColor2, bgColor3, bgAngle } = state;
    const rad = (bgAngle * Math.PI) / 180;
    const cx = w / 2;
    const cy = h / 2;
    const len = Math.hypot(w, h) / 2;
    const grad = ctx.createLinearGradient(
        cx - Math.cos(rad) * len,
        cy - Math.sin(rad) * len,
        cx + Math.cos(rad) * len,
        cy + Math.sin(rad) * len
    );
    grad.addColorStop(0, bgColor1);
    grad.addColorStop(0.55, bgColor2);
    grad.addColorStop(1, bgColor3);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
}

function drawBackground(
    ctx: CanvasRenderingContext2D,
    state: OpenGraphMakerState,
    bgImg: HTMLImageElement | null
): void {
    const { width: w, height: h, bgKind, bgColor1, bgColor2, bgColor3 } = state;

    if (isFlatBackdrop(state)) {
        drawFlatGrain(ctx, state);
    } else if (bgKind === 'solid') {
        ctx.fillStyle = bgColor1;
        ctx.fillRect(0, 0, w, h);
    } else if (bgKind === 'linear') {
        drawLinearBackdrop(ctx, state);
    } else if (bgKind === 'mesh') {
        ctx.fillStyle = bgColor1;
        ctx.fillRect(0, 0, w, h);

        const drawOrb = (ox: number, oy: number, r: number, col: string, alpha: number): void => {
            const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
            g.addColorStop(0, hexToRgba(col, alpha));
            g.addColorStop(1, hexToRgba(col, 0));
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
        };
        drawOrb(w * 0.18, h * 0.2, Math.max(w, h) * 0.65, bgColor2, 0.85);
        drawOrb(w * 0.84, h * 0.78, Math.max(w, h) * 0.6, bgColor3, 0.65);
        drawOrb(w * 0.72, h * 0.18, Math.max(w, h) * 0.42, state.accentColor, 0.26);
    } else {
        drawPainterlyBackdrop(ctx, state);
    }

    const opacity = Number.isFinite(state.bgImageOpacity) ? state.bgImageOpacity : 50;
    if (bgImg && opacity > 0) {
        const iw = bgImg.naturalWidth || bgImg.width || 1;
        const ih = bgImg.naturalHeight || bgImg.height || 1;
        const rawScale = Number.isFinite(state.bgImageScale) ? state.bgImageScale : 100;
        const zoom = Math.max(0.5, Math.min(1.5, rawScale / 100));
        const rawPosY = Number.isFinite(state.bgImagePosY) ? state.bgImagePosY : 0;
        const yShift = (rawPosY / 100) * h;
        const fit = state.bgImageFit;

        let dw: number;
        let dh: number;

        if (fit === 'fill') {
            dw = w * zoom;
            dh = h * zoom;
        } else if (fit === 'contain') {
            const s = Math.min(w / iw, h / ih) * zoom;
            dw = iw * s;
            dh = ih * s;
        } else if (fit === 'inset') {
            const pad = Math.round(w * 0.055);
            const s = Math.min((w - pad * 2) / iw, (h - pad * 2) / ih) * zoom;
            dw = iw * s;
            dh = ih * s;
        } else {
            const bleed = state.bgImageBlur > 0 ? 40 : 0;
            const s = Math.max((w + bleed) / iw, (h + bleed) / ih) * zoom;
            dw = iw * s;
            dh = ih * s;
        }

        const dx = (w - dw) / 2;
        const dy = (h - dh) / 2 + yShift;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, opacity / 100));
        if (state.bgImageBlur > 0) {
            ctx.filter = `blur(${state.bgImageBlur}px)`;
        }

        if (fit === 'inset') {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
            ctx.shadowBlur = 28;
            ctx.shadowOffsetY = 10;
            roundRectPath(ctx, dx, dy, dw, dh, 14);
            ctx.fillStyle = bgColor1;
            ctx.fill();
            ctx.shadowColor = 'transparent';
            roundRectPath(ctx, dx, dy, dw, dh, 14);
            ctx.clip();
            ctx.drawImage(bgImg, dx, dy, dw, dh);
        } else {
            ctx.drawImage(bgImg, dx, dy, dw, dh);
        }
        ctx.restore();

        if (fit === 'inset') {
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, opacity / 100));
            roundRectPath(ctx, dx, dy, dw, dh, 14);
            ctx.strokeStyle = hexToRgba(state.borderColor, 0.28);
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.restore();
        }

        const dim = Number.isFinite(state.bgImageDim) ? state.bgImageDim : 30;
        if (dim > 0) {
            ctx.fillStyle = `rgba(6, 10, 22, ${dim / 100})`;
            ctx.fillRect(0, 0, w, h);
        }
    }
}

function drawPatternAndGrain(ctx: CanvasRenderingContext2D, state: OpenGraphMakerState): void {
    const { width: w, height: h, pattern, patternOpacity, grainAmount, borderColor, bgColor1 } = state;
    const rawAlpha = Math.max(0, Math.min(1, patternOpacity / 100));
    const lightBg = isLightHex(bgColor1);
    const alpha = lightBg ? Math.min(0.65, rawAlpha * 1.65) : rawAlpha;

    if (pattern !== 'none' && alpha > 0) {
        ctx.save();
        if (pattern === 'dots') {
            ctx.fillStyle = hexToRgba(borderColor, alpha);
            const step = 30;
            const dotR = lightBg ? 1.85 : 1.65;
            for (let x = step / 2; x < w; x += step) {
                for (let y = step / 2; y < h; y += step) {
                    ctx.beginPath();
                    ctx.arc(x, y, dotR, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        } else if (pattern === 'grid') {
            ctx.strokeStyle = hexToRgba(borderColor, alpha * 0.72);
            ctx.lineWidth = 1;
            const step = 48;
            ctx.beginPath();
            for (let x = 0; x <= w; x += step) {
                ctx.moveTo(x, 0);
                ctx.lineTo(x, h);
            }
            for (let y = 0; y <= h; y += step) {
                ctx.moveTo(0, y);
                ctx.lineTo(w, y);
            }
            ctx.stroke();
        } else if (pattern === 'stripes') {
            ctx.strokeStyle = hexToRgba(borderColor, alpha * 0.55);
            ctx.lineWidth = 1.5;
            const step = 28;
            ctx.beginPath();
            for (let x = -h; x < w + h; x += step) {
                ctx.moveTo(x, 0);
                ctx.lineTo(x + h, h);
            }
            ctx.stroke();
        } else if (pattern === 'spotlight') {
            const g = ctx.createRadialGradient(w * 0.5, h * 0.35, 10, w * 0.5, h * 0.45, Math.max(w, h) * 0.62);
            g.addColorStop(0, hexToRgba('#ffffff', alpha * 0.8));
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
        } else {
            ctx.strokeStyle = hexToRgba(borderColor, alpha * 0.58);
            ctx.lineWidth = 1.5;
            for (let r = 110; r < Math.max(w, h); r += 110) {
                ctx.beginPath();
                ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    // A flat backdrop already carries its grain
    if (grainAmount > 0 && !isFlatBackdrop(state)) {
        const tile = getGrainTile();
        const pat = ctx.createPattern(tile, 'repeat');
        if (pat) {
            ctx.save();
            ctx.globalAlpha = Math.min(0.45, grainAmount / 100);
            ctx.globalCompositeOperation = 'overlay';
            ctx.fillStyle = pat;
            ctx.fillRect(0, 0, w, h);
            ctx.restore();
        }
    }
}

function drawPresetIcon(
    ctx: CanvasRenderingContext2D,
    preset: OgIconPreset,
    logoImg: HTMLImageElement | null,
    x: number,
    y: number,
    size: number,
    color: string,
    accent: string
): void {
    if (preset === 'none') return;
    if (preset === 'custom' && logoImg) {
        ctx.save();
        roundRectPath(ctx, x, y, size, size, size * 0.2);
        ctx.clip();
        drawCoverImage(ctx, logoImg, x, y, size, size);
        ctx.restore();
        return;
    }

    const s = size / 24;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = color;
    ctx.fillStyle = accent;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (preset === 'everything' || preset === 'custom') {
        ctx.beginPath();
        ctx.moveTo(12, 2.5);
        ctx.lineTo(2.5, 7.2);
        ctx.lineTo(12, 12);
        ctx.lineTo(21.5, 7.2);
        ctx.closePath();
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fill();
        ctx.restore();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(2.5, 12);
        ctx.lineTo(12, 16.8);
        ctx.lineTo(21.5, 12);
        ctx.moveTo(2.5, 16.8);
        ctx.lineTo(12, 21.5);
        ctx.lineTo(21.5, 16.8);
        ctx.stroke();
    } else if (preset === 'terminal') {
        ctx.beginPath();
        ctx.moveTo(4, 17);
        ctx.lineTo(10, 11);
        ctx.lineTo(4, 5);
        ctx.moveTo(12, 19);
        ctx.lineTo(20, 19);
        ctx.stroke();
    } else if (preset === 'shield') {
        ctx.beginPath();
        ctx.moveTo(12, 22);
        ctx.quadraticCurveTo(20, 18, 20, 11);
        ctx.lineTo(20, 5);
        ctx.lineTo(12, 2);
        ctx.lineTo(4, 5);
        ctx.lineTo(4, 11);
        ctx.quadraticCurveTo(4, 18, 12, 22);
        ctx.closePath();
        ctx.stroke();
    } else if (preset === 'code') {
        ctx.beginPath();
        ctx.moveTo(16, 18);
        ctx.lineTo(22, 12);
        ctx.lineTo(16, 6);
        ctx.moveTo(8, 6);
        ctx.lineTo(2, 12);
        ctx.lineTo(8, 18);
        ctx.stroke();
    } else if (preset === 'sparkles') {
        ctx.beginPath();
        ctx.moveTo(12, 2);
        ctx.lineTo(14.5, 9.5);
        ctx.lineTo(22, 12);
        ctx.lineTo(14.5, 14.5);
        ctx.lineTo(12, 22);
        ctx.lineTo(9.5, 14.5);
        ctx.lineTo(2, 12);
        ctx.lineTo(9.5, 9.5);
        ctx.closePath();
        ctx.stroke();
    } else {
        ctx.beginPath();
        ctx.arc(12, 12, 9.5, 0, Math.PI * 2);
        ctx.moveTo(2.5, 12);
        ctx.lineTo(21.5, 12);
        ctx.ellipse(12, 12, 4, 9.5, 0, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();
}

function tokenizeRichLine(raw: string): RichToken[] {
    const out: RichToken[] = [];
    const parts = raw.split(/(\*[^*]+\*)/g);
    for (const part of parts) {
        if (!part) continue;
        const isAccent = part.startsWith('*') && part.endsWith('*') && part.length > 2;
        const clean = isAccent ? part.slice(1, -1) : part;
        const words = clean.split(/(\s+)/);
        for (const w of words) {
            if (w) out.push({ text: w, accent: isAccent });
        }
    }
    return out;
}

function wrapRichText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): RichToken[][] {
    const paragraphs = text.split('\n');
    const lines: RichToken[][] = [];

    for (const para of paragraphs) {
        const tokens = tokenizeRichLine(para);
        if (tokens.length === 0) {
            lines.push([]);
            continue;
        }
        let current: RichToken[] = [];
        let curW = 0;

        for (const tok of tokens) {
            const tw = ctx.measureText(tok.text).width;
            const isSpace = /^\s+$/.test(tok.text);
            if (current.length === 0 && isSpace) continue;

            if (curW + tw > maxWidth && current.length > 0 && !isSpace) {
                lines.push(current);
                current = [tok];
                curW = tw;
            } else {
                current.push(tok);
                curW += tw;
            }
        }
        if (current.length > 0) lines.push(current);
    }
    return lines;
}

function wrapPlainText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const paragraphs = text.split('\n');
    const out: string[] = [];
    for (const p of paragraphs) {
        const trimmed = p.trim();
        if (!trimmed) {
            out.push('');
            continue;
        }
        const words = trimmed.split(/\s+/);
        let line = '';
        for (const w of words) {
            if (!w) continue;
            const test = line ? `${line} ${w}` : w;
            if (ctx.measureText(test).width > maxWidth && line) {
                out.push(line);
                line = w;
            } else {
                line = test;
            }
        }
        if (line) out.push(line);
    }
    while (out.length > 0 && out[out.length - 1] === '') {
        out.pop();
    }
    return out;
}

function computeSubtitleLines(
    ctx: CanvasRenderingContext2D,
    state: OpenGraphMakerState,
    availableWidth: number
): string[] {
    if (!state.subtitle.trim()) return [];
    const effectiveW = Math.max(140, Math.round(availableWidth * (state.subtitleWidthPct / 100)));
    const allLines = wrapPlainText(ctx, state.subtitle, effectiveW);
    if (state.subtitleMaxLines > 0 && allLines.length > state.subtitleMaxLines) {
        const sliced = allLines.slice(0, state.subtitleMaxLines);
        const lastIdx = sliced.length - 1;
        if (lastIdx >= 0 && sliced[lastIdx]) {
            let last = sliced[lastIdx];
            while (last.length > 1 && ctx.measureText(`${last}…`).width > effectiveW) {
                last = last.slice(0, -1).trimEnd();
            }
            sliced[lastIdx] = `${last}…`;
        }
        return sliced;
    }
    return allLines;
}

function resolveSubtitleAlign(state: OpenGraphMakerState, fallback: 'left' | 'center'): 'left' | 'center' | 'right' {
    return state.subtitleAlign === 'auto' ? fallback : state.subtitleAlign;
}

function drawSubtitleLines(
    ctx: CanvasRenderingContext2D,
    lines: string[],
    boxX: number,
    boxW: number,
    startY: number,
    lineHeightPx: number,
    align: 'left' | 'center' | 'right',
    color: string
): number {
    if (lines.length === 0) return startY;
    ctx.save();
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';
    ctx.textAlign = align;
    const anchorX = align === 'center' ? boxX + boxW / 2 : align === 'right' ? boxX + boxW : boxX;
    let y = startY;
    for (const sl of lines) {
        if (sl) ctx.fillText(sl, anchorX, y);
        y += lineHeightPx;
    }
    ctx.restore();
    return y;
}

function drawRichLines(
    ctx: CanvasRenderingContext2D,
    lines: RichToken[][],
    x: number,
    startY: number,
    lineHeightPx: number,
    align: 'left' | 'center' | 'right',
    textColor: string,
    accentColor: string,
    shadow: boolean
): number {
    ctx.save();
    ctx.textBaseline = 'top';
    if (shadow) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 4;
    }

    let y = startY;
    for (const line of lines) {
        const totalW = line.reduce((sum, t) => sum + ctx.measureText(t.text).width, 0);
        let cx = align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x;
        for (const tok of line) {
            ctx.fillStyle = tok.accent ? accentColor : textColor;
            ctx.fillText(tok.text, cx, y);
            cx += ctx.measureText(tok.text).width;
        }
        y += lineHeightPx;
    }
    ctx.restore();
    return y;
}

function drawGlassBox(
    ctx: CanvasRenderingContext2D,
    state: OpenGraphMakerState,
    x: number,
    y: number,
    w: number,
    h: number,
    withCorners = false
): void {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, state.glassRadius);
    ctx.fillStyle = hexToRgba(state.cardColor, state.glassOpacity / 100);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(state.borderColor, 0.24);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (withCorners) {
        ctx.strokeStyle = hexToRgba(state.accentColor, 0.78);
        ctx.lineWidth = 2.5;
        const len = 18;
        ctx.beginPath();
        ctx.moveTo(x + 14, y + 14 + len);
        ctx.lineTo(x + 14, y + 14);
        ctx.lineTo(x + 14 + len, y + 14);
        ctx.moveTo(x + w - 14 - len, y + h - 14);
        ctx.lineTo(x + w - 14, y + h - 14);
        ctx.lineTo(x + w - 14, y + h - 14 - len);
        ctx.stroke();
    }
    ctx.restore();
}

function drawEyebrowPill(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    centered: boolean,
    state: OpenGraphMakerState,
    fontSize: number
): number {
    if (!text.trim()) return 0;
    ctx.save();
    ctx.font = getCanvasFontCss(state.bodyFontId, 700, fontSize);
    const padX = Math.round(fontSize * 0.9);
    const pillH = Math.round(fontSize * 1.95);
    const dotSize = Math.round(fontSize * 0.42);
    const textW = ctx.measureText(text.trim()).width;
    const pillW = textW + padX * 2 + dotSize + 8;
    const drawX = centered ? x - pillW / 2 : x;

    roundRectPath(ctx, drawX, y, pillW, pillH, pillH / 2);
    ctx.fillStyle = hexToRgba(state.accentColor, 0.16);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(state.accentColor, 0.45);
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.fillStyle = state.accentColor;
    ctx.beginPath();
    ctx.arc(drawX + padX + dotSize / 2, y + pillH / 2, dotSize / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.fillStyle = state.accentColor;
    ctx.fillText(text.trim(), drawX + padX + dotSize + 8, y + pillH / 2 + 0.5);
    ctx.restore();
    return pillH;
}

function drawTagChips(
    ctx: CanvasRenderingContext2D,
    tagsCsv: string,
    x: number,
    y: number,
    maxW: number,
    centered: boolean,
    state: OpenGraphMakerState,
    fontSize: number
): void {
    const tags = tagsCsv
        .split(',')
        .map(t => t.trim())
        .filter(Boolean)
        .slice(0, 4);
    if (tags.length === 0) return;

    ctx.save();
    ctx.font = getCanvasFontCss(state.bodyFontId, 600, fontSize);
    const padX = 12;
    const chipH = Math.round(fontSize * 1.85);
    const gap = 8;
    const widths = tags.map(t => ctx.measureText(t).width + padX * 2);
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (tags.length - 1);

    let cx = centered ? x - Math.min(totalW, maxW) / 2 : x;
    for (let i = 0; i < tags.length; i++) {
        const w = widths[i] as number;
        if (cx + w > (centered ? x + maxW / 2 : x + maxW)) break;
        roundRectPath(ctx, cx, y, w, chipH, 7);
        ctx.fillStyle = hexToRgba(state.borderColor, 0.1);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(state.borderColor, 0.25);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.textBaseline = 'middle';
        ctx.fillStyle = state.mutedColor;
        ctx.fillText(tags[i] as string, cx + padX, y + chipH / 2 + 0.5);
        cx += w + gap;
    }
    ctx.restore();
}

function drawPortraitFrame(
    ctx: CanvasRenderingContext2D,
    state: OpenGraphMakerState,
    portraitImg: HTMLImageElement | null,
    cx: number,
    cy: number,
    boxSize: number
): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((state.portraitTiltDeg * Math.PI) / 180);

    const half = boxSize / 2;
    const r =
        state.portraitShape === 'circle' ? half : state.portraitShape === 'rounded' ? Math.round(boxSize * 0.1) : 4;

    ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    roundRectPath(ctx, -half, -half, boxSize, boxSize, r);
    ctx.fillStyle = hexToRgba(state.cardColor, 0.9);
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.save();
    roundRectPath(ctx, -half, -half, boxSize, boxSize, r);
    ctx.clip();

    if (portraitImg) {
        drawCoverImage(ctx, portraitImg, -half, -half, boxSize, boxSize);
    } else {
        const g = ctx.createLinearGradient(-half, -half, half, half);
        g.addColorStop(0, hexToRgba(state.bgColor2, 0.95));
        g.addColorStop(1, hexToRgba(state.bgColor3, 0.85));
        ctx.fillStyle = g;
        ctx.fillRect(-half, -half, boxSize, boxSize);

        ctx.fillStyle = hexToRgba('#ffffff', 0.24);
        ctx.beginPath();
        ctx.arc(0, -boxSize * 0.12, boxSize * 0.17, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0, boxSize * 0.34, boxSize * 0.29, boxSize * 0.22, 0, Math.PI, 0, false);
        ctx.fill();

        ctx.font = getCanvasFontCss(state.bodyFontId, 700, Math.max(12, Math.round(boxSize * 0.068)));
        ctx.fillStyle = hexToRgba('#ffffff', 0.78);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Upload Portrait', 0, boxSize * 0.36);
    }
    ctx.restore();

    if (state.portraitBorder) {
        roundRectPath(ctx, -half, -half, boxSize, boxSize, r);
        ctx.strokeStyle = hexToRgba(state.borderColor, 0.78);
        ctx.lineWidth = Math.max(3, Math.round(boxSize * 0.02));
        ctx.stroke();
    }
    ctx.restore();
}

function drawSafeGuideOverlay(ctx: CanvasRenderingContext2D, state: OpenGraphMakerState): void {
    const { width: w, height: h, safeGuide } = state;
    if (safeGuide === 'none') return;

    ctx.save();
    if (safeGuide === 'linkedin' || safeGuide === 'square' || safeGuide === 'universal') {
        const cropW =
            safeGuide === 'square'
                ? Math.min(w, h)
                : safeGuide === 'linkedin'
                  ? Math.round(w * 0.78)
                  : Math.round(w * (1 - (state.safeInsetPct * 2) / 100));
        const cropH =
            safeGuide === 'square'
                ? Math.min(w, h)
                : safeGuide === 'linkedin'
                  ? Math.round(h * 0.84)
                  : Math.round(h * (1 - (state.safeInsetPct * 2) / 100));
        const gx = Math.round((w - cropW) / 2);
        const gy = Math.round((h - cropH) / 2);

        ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
        ctx.fillRect(0, 0, gx, h);
        ctx.fillRect(gx + cropW, 0, w - (gx + cropW), h);
        ctx.fillRect(gx, 0, cropW, gy);
        ctx.fillRect(gx, gy + cropH, cropW, h - (gy + cropH));

        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(gx, gy, cropW, cropH);

        const label =
            safeGuide === 'linkedin'
                ? 'LINKEDIN FEATURED / MOBILE SAFE ZONE'
                : safeGuide === 'square'
                  ? '1:1 COMPACT THUMBNAIL SAFE ZONE'
                  : `SAFE ZONE (${100 - state.safeInsetPct * 2}% CENTER)`;

        ctx.setLineDash([]);
        ctx.font = '700 12px ui-monospace, monospace';
        const lw = ctx.measureText(label).width + 16;
        ctx.fillStyle = 'rgba(8, 13, 25, 0.88)';
        roundRectPath(ctx, gx + 8, gy + 8, lw, 22, 4);
        ctx.fill();
        ctx.fillStyle = '#34d399';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, gx + 16, gy + 19);
    } else {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(w / 3, 0);
        ctx.lineTo(w / 3, h);
        ctx.moveTo((w * 2) / 3, 0);
        ctx.lineTo((w * 2) / 3, h);
        ctx.moveTo(0, h / 3);
        ctx.lineTo(w, h / 3);
        ctx.moveTo(0, (h * 2) / 3);
        ctx.lineTo(w, (h * 2) / 3);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
        ctx.beginPath();
        ctx.moveTo(w / 2 - 14, h / 2);
        ctx.lineTo(w / 2 + 14, h / 2);
        ctx.moveTo(w / 2, h / 2 - 14);
        ctx.lineTo(w / 2, h / 2 + 14);
        ctx.stroke();
    }
    ctx.restore();
}

export function renderOgCanvas(
    ctx: CanvasRenderingContext2D,
    state: OpenGraphMakerState,
    assets: OgLoadedAssets,
    options: RenderOptions
): void {
    const { width: w, height: h, template } = state;
    ctx.save();
    ctx.scale(options.scale, options.scale);

    drawBackground(ctx, state, assets.bgImg);
    drawPatternAndGrain(ctx, state);

    const insetX = Math.round((w * state.safeInsetPct) / 100);
    const insetY = Math.round((h * Math.max(8, state.safeInsetPct * 0.72)) / 100);
    const safeX = insetX;
    const safeY = insetY;
    const safeW = w - insetX * 2;
    const safeH = h - insetY * 2;
    const centerX = w / 2;
    const sc = state.contentScale / 100;

    const titlePx = Math.round(state.titleSize * sc);
    const bodyPx = Math.round(state.bodySize * sc);
    const eyebrowPx = Math.max(12, Math.round(14 * sc));
    const subLineH = Math.round(bodyPx * state.subtitleLineHeight);
    const subGap = Math.round(state.subtitleGap * sc);
    const subFont = getCanvasFontCss(state.bodyFontId, state.subtitleWeight, bodyPx);
    const centeredText = state.alignMode === 'center-safe';

    const drawFooterBar = (fx: number, fy: number, fw: number, isCentered: boolean): void => {
        const iconSz = Math.round(state.iconSize * sc);
        const brandTxt = [state.brandName.trim(), state.domain.trim()].filter(Boolean).join(' · ');
        ctx.save();
        ctx.font = getCanvasFontCss(state.bodyFontId, 700, Math.max(13, Math.round(16 * sc)));
        const txtW = ctx.measureText(brandTxt).width;
        const metaTxt = state.metaTag.trim();
        const hasIcon = state.iconPreset !== 'none';

        if (isCentered) {
            const totalW = (hasIcon ? iconSz + 10 : 0) + txtW;
            let sx = fx + fw / 2 - totalW / 2;
            if (hasIcon) {
                drawPresetIcon(
                    ctx,
                    state.iconPreset,
                    assets.logoImg,
                    sx,
                    fy - iconSz / 2,
                    iconSz,
                    state.textColor,
                    state.accentColor
                );
                sx += iconSz + 10;
            }
            ctx.textBaseline = 'middle';
            ctx.fillStyle = state.textColor;
            ctx.fillText(brandTxt, sx, fy);
        } else {
            let sx = fx;
            if (hasIcon) {
                drawPresetIcon(
                    ctx,
                    state.iconPreset,
                    assets.logoImg,
                    sx,
                    fy - iconSz / 2,
                    iconSz,
                    state.textColor,
                    state.accentColor
                );
                sx += iconSz + 12;
            }
            ctx.textBaseline = 'middle';
            ctx.fillStyle = state.textColor;
            ctx.fillText(brandTxt, sx, fy);

            if (metaTxt) {
                ctx.textAlign = 'right';
                ctx.fillStyle = state.mutedColor;
                ctx.fillText(metaTxt, fx + fw, fy);
            }
        }
        ctx.restore();
    };

    if (template === 'portrait-card') {
        const cardPad = 24;
        const boxX = safeX;
        const boxY = safeY;
        const boxW = safeW;
        const boxH = safeH;

        if (state.glassEnabled) {
            drawGlassBox(ctx, state, boxX, boxY, boxW, boxH, true);
        }

        const innerX = boxX + (state.glassEnabled ? cardPad + 8 : 0);
        const innerY = boxY + (state.glassEnabled ? cardPad : 0);
        const innerW = boxW - (state.glassEnabled ? (cardPad + 8) * 2 : 0);
        const innerH = boxH - (state.glassEnabled ? cardPad * 2 : 0);

        const photoSize = Math.round(Math.min(innerH * 0.88, innerW * 0.36) * (state.portraitSizePct / 80));
        const photoCx = innerX + innerW - photoSize / 2 - 6;
        const photoCy = innerY + innerH / 2;
        const textMaxW = Math.max(220, innerW - photoSize - 34);

        let curY = innerY + 6;
        const ebH = drawEyebrowPill(ctx, state.eyebrow, innerX, curY, false, state, eyebrowPx);
        if (ebH > 0) curY += ebH + 18;

        ctx.font = getCanvasFontCss(state.titleFontId, state.titleWeight, titlePx);
        const hLines = wrapRichText(ctx, state.headline, textMaxW);
        const lineH = Math.round(titlePx * state.titleLineHeight);
        curY = drawRichLines(
            ctx,
            hLines,
            innerX,
            curY,
            lineH,
            'left',
            state.textColor,
            state.accentColor,
            state.textShadow
        );

        ctx.font = subFont;
        const subLines = computeSubtitleLines(ctx, state, textMaxW);
        if (subLines.length > 0) {
            curY += subGap;
            const subAlign = resolveSubtitleAlign(state, 'left');
            drawSubtitleLines(ctx, subLines, innerX, textMaxW, curY, subLineH, subAlign, state.mutedColor);
        }

        if (state.tagsCsv.trim()) {
            drawTagChips(
                ctx,
                state.tagsCsv,
                innerX,
                innerY + innerH - 72,
                textMaxW,
                false,
                state,
                Math.max(12, eyebrowPx - 1)
            );
        }

        drawFooterBar(innerX, innerY + innerH - 18, textMaxW, false);
        drawPortraitFrame(ctx, state, assets.portraitImg, photoCx, photoCy, photoSize);
    } else if (template === 'terminal-dev') {
        const winX = safeX;
        const winY = safeY;
        const winW = safeW;
        const winH = safeH;

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 32;
        ctx.shadowOffsetY = 14;
        roundRectPath(ctx, winX, winY, winW, winH, state.glassRadius);
        ctx.fillStyle = hexToRgba(state.cardColor, Math.max(0.75, state.glassOpacity / 100));
        ctx.fill();
        ctx.restore();

        ctx.save();
        roundRectPath(ctx, winX, winY, winW, winH, state.glassRadius);
        ctx.strokeStyle = hexToRgba(state.borderColor, 0.28);
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const barH = 44;
        ctx.fillStyle = hexToRgba(state.borderColor, 0.07);
        ctx.beginPath();
        ctx.moveTo(winX + state.glassRadius, winY);
        ctx.lineTo(winX + winW - state.glassRadius, winY);
        ctx.quadraticCurveTo(winX + winW, winY, winX + winW, winY + state.glassRadius);
        ctx.lineTo(winX + winW, winY + barH);
        ctx.lineTo(winX, winY + barH);
        ctx.lineTo(winX, winY + state.glassRadius);
        ctx.quadraticCurveTo(winX, winY, winX + state.glassRadius, winY);
        ctx.fill();

        const dots = ['#fb7185', '#fbbf24', '#34d399'];
        dots.forEach((col, i) => {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(winX + 24 + i * 20, winY + barH / 2, 6, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.font = getCanvasFontCss(state.bodyFontId, 600, 14);
        ctx.fillStyle = state.mutedColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(state.domain || 'zsh — workstation', winX + winW / 2, winY + barH / 2);
        ctx.restore();

        const innerX = winX + 36;
        const innerW = winW - 72;
        let curY = winY + barH + 30;

        ctx.save();
        ctx.font = getCanvasFontCss(state.bodyFontId, 700, Math.max(14, eyebrowPx));
        ctx.fillStyle = state.accentColor;
        ctx.textBaseline = 'top';
        ctx.fillText(`$ ${state.eyebrow || 'npx create-app'}`, innerX, curY);
        curY += 34;
        ctx.restore();

        ctx.font = getCanvasFontCss(state.titleFontId, state.titleWeight, titlePx);
        const hLines = wrapRichText(ctx, state.headline, innerW);
        curY = drawRichLines(
            ctx,
            hLines,
            innerX,
            curY,
            Math.round(titlePx * state.titleLineHeight),
            'left',
            state.textColor,
            state.accentColor,
            state.textShadow
        );

        ctx.font = subFont;
        const subLines = computeSubtitleLines(ctx, state, innerW);
        if (subLines.length > 0) {
            curY += subGap;
            const subAlign = resolveSubtitleAlign(state, 'left');
            drawSubtitleLines(ctx, subLines, innerX, innerW, curY, subLineH, subAlign, state.mutedColor);
        }

        drawTagChips(ctx, state.tagsCsv, innerX, winY + winH - 86, innerW, false, state, Math.max(12, eyebrowPx - 1));
        drawFooterBar(innerX, winY + winH - 28, innerW, false);
    } else if (template === 'split-mockup') {
        const leftW = Math.round(safeW * 0.56);
        const rightW = safeW - leftW - 28;
        const rightX = safeX + leftW + 28;

        let curY = safeY + 12;
        const ebH = drawEyebrowPill(ctx, state.eyebrow, safeX, curY, false, state, eyebrowPx);
        if (ebH > 0) curY += ebH + 18;

        ctx.font = getCanvasFontCss(state.titleFontId, state.titleWeight, titlePx);
        const hLines = wrapRichText(ctx, state.headline, leftW);
        curY = drawRichLines(
            ctx,
            hLines,
            safeX,
            curY,
            Math.round(titlePx * state.titleLineHeight),
            'left',
            state.textColor,
            state.accentColor,
            state.textShadow
        );

        ctx.font = subFont;
        const subLines = computeSubtitleLines(ctx, state, leftW);
        if (subLines.length > 0) {
            curY += subGap;
            const subAlign = resolveSubtitleAlign(state, 'left');
            drawSubtitleLines(ctx, subLines, safeX, leftW, curY, subLineH, subAlign, state.mutedColor);
        }

        drawFooterBar(safeX, safeY + safeH - 20, leftW, false);

        ctx.save();
        ctx.translate(rightX + rightW / 2, safeY + safeH / 2);
        ctx.rotate((state.portraitTiltDeg * Math.PI) / 180);
        const mw = rightW;
        const mh = Math.round(safeH * 0.86);
        drawGlassBox(ctx, state, -mw / 2, -mh / 2, mw, mh, true);

        if (assets.portraitImg) {
            ctx.save();
            roundRectPath(ctx, -mw / 2 + 10, -mh / 2 + 10, mw - 20, mh - 20, Math.max(6, state.glassRadius - 6));
            ctx.clip();
            drawCoverImage(ctx, assets.portraitImg, -mw / 2 + 10, -mh / 2 + 10, mw - 20, mh - 20);
            ctx.restore();
        } else {
            ctx.fillStyle = hexToRgba(state.accentColor, 0.25);
            roundRectPath(ctx, -mw / 2 + 22, -mh / 2 + 26, mw * 0.45, 16, 4);
            ctx.fill();

            ctx.fillStyle = hexToRgba(state.borderColor, 0.14);
            roundRectPath(ctx, -mw / 2 + 22, -mh / 2 + 58, mw - 44, 68, 8);
            ctx.fill();
            roundRectPath(ctx, -mw / 2 + 22, -mh / 2 + 140, (mw - 56) / 2, 76, 8);
            ctx.fill();
            roundRectPath(ctx, -mw / 2 + 34 + (mw - 56) / 2, -mh / 2 + 140, (mw - 56) / 2, 76, 8);
            ctx.fill();

            drawTagChips(ctx, state.tagsCsv, -mw / 2 + 22, mh / 2 - 52, mw - 44, false, state, 12);
        }
        ctx.restore();
    } else if (template === 'bento-swiss') {
        const gap = 16;
        const topH = Math.round(safeH * 0.66);
        const botH = safeH - topH - gap;

        drawGlassBox(ctx, state, safeX, safeY, safeW, topH, true);
        const pad = 28;
        let curY = safeY + pad;
        const ebH = drawEyebrowPill(ctx, state.eyebrow, safeX + pad, curY, false, state, eyebrowPx);
        if (ebH > 0) curY += ebH + 14;

        ctx.font = getCanvasFontCss(state.titleFontId, state.titleWeight, titlePx);
        const hLines = wrapRichText(ctx, state.headline, safeW - pad * 2);
        drawRichLines(
            ctx,
            hLines,
            safeX + pad,
            curY,
            Math.round(titlePx * state.titleLineHeight),
            'left',
            state.textColor,
            state.accentColor,
            state.textShadow
        );

        const col1W = Math.round(safeW * 0.62);
        const col2W = safeW - col1W - gap;
        drawGlassBox(ctx, state, safeX, safeY + topH + gap, col1W, botH, false);
        drawGlassBox(ctx, state, safeX + col1W + gap, safeY + topH + gap, col2W, botH, false);

        const bentoBoxW = col1W - 36;
        ctx.font = subFont;
        const subLines = computeSubtitleLines(ctx, state, bentoBoxW);
        if (subLines.length > 0) {
            const subAlign = resolveSubtitleAlign(state, 'left');
            const totalSubH = subLines.length * subLineH;
            const sy = safeY + topH + gap + Math.max(10, Math.round((botH - totalSubH) / 2));
            drawSubtitleLines(ctx, subLines, safeX + 18, bentoBoxW, sy, subLineH, subAlign, state.mutedColor);
        }

        drawFooterBar(safeX + col1W + gap + 20, safeY + topH + gap + botH / 2, col2W - 40, true);
    } else {
        const showBox = state.glassEnabled && (template === 'painterly-glass' || template === 'release-notes');
        const boxPad = showBox ? 32 : 0;

        if (showBox) {
            drawGlassBox(ctx, state, safeX, safeY, safeW, safeH, template === 'painterly-glass');
        }

        const innerX = safeX + boxPad;
        const innerW = safeW - boxPad * 2;
        const alignKind: 'center' | 'left' =
            template === 'editorial-blog' && state.alignMode !== 'center-safe'
                ? 'left'
                : centeredText || template === 'center-hero' || template === 'painterly-glass'
                  ? 'center'
                  : 'left';
        const anchorX = alignKind === 'center' ? centerX : innerX;

        ctx.font = getCanvasFontCss(state.titleFontId, state.titleWeight, titlePx);
        const hLines = wrapRichText(ctx, state.headline, innerW);
        const lineH = Math.round(titlePx * state.titleLineHeight);

        ctx.font = subFont;
        const subLines = computeSubtitleLines(ctx, state, innerW);

        const ebH = state.eyebrow.trim() ? Math.round(eyebrowPx * 1.95) + 18 : 0;
        const subBlockH = subLines.length > 0 ? subGap + subLines.length * subLineH : 0;
        const tagsH =
            state.tagsCsv.trim() &&
            (template === 'release-notes' || template === 'center-hero' || template === 'painterly-glass')
                ? 42
                : 0;
        const totalBlockH = ebH + hLines.length * lineH + subBlockH + tagsH;

        const footerReserve = 52;
        const availH = safeH - boxPad * 2 - footerReserve;
        let curY = safeY + boxPad + Math.max(0, Math.round((availH - totalBlockH) / 2));

        if (state.eyebrow.trim()) {
            const drawnEbH = drawEyebrowPill(
                ctx,
                state.eyebrow,
                anchorX,
                curY,
                alignKind === 'center',
                state,
                eyebrowPx
            );
            curY += drawnEbH + 18;
        }

        ctx.font = getCanvasFontCss(state.titleFontId, state.titleWeight, titlePx);
        curY = drawRichLines(
            ctx,
            hLines,
            anchorX,
            curY,
            lineH,
            alignKind,
            state.textColor,
            state.accentColor,
            state.textShadow
        );

        if (subLines.length > 0) {
            curY += subGap;
            ctx.font = subFont;
            const subAlign = resolveSubtitleAlign(state, alignKind);
            curY = drawSubtitleLines(ctx, subLines, innerX, innerW, curY, subLineH, subAlign, state.mutedColor);
        }

        if (
            state.tagsCsv.trim() &&
            (template === 'release-notes' || template === 'center-hero' || template === 'painterly-glass')
        ) {
            drawTagChips(
                ctx,
                state.tagsCsv,
                anchorX,
                curY + 12,
                innerW,
                alignKind === 'center',
                state,
                Math.max(12, eyebrowPx - 1)
            );
        }

        drawFooterBar(innerX, safeY + safeH - boxPad - 18, innerW, alignKind === 'center');
    }

    if (options.showGuides) {
        drawSafeGuideOverlay(ctx, state);
    }

    ctx.restore();
}
