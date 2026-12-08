// src/core/ambientBg.ts
function createPrng(seed: number): () => number {
    let s = seed >>> 0;
    return (): number => {
        s += 0x6d2b79f5;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function hexToRgba(hex: string, alpha: number): string {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function buildCrispGrainTile(): HTMLCanvasElement {
    const size = 96;
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const tCtx = tile.getContext('2d');
    if (!tCtx) return tile;

    const img = tCtx.createImageData(size, size);
    const data = img.data;
    const rand = createPrng(90210);

    for (let i = 0; i < data.length; i += 4) {
        const v = Math.floor(128 + (rand() - 0.5) * 145);
        const clamped = v < 0 ? 0 : v > 255 ? 255 : v;
        data[i] = clamped;
        data[i + 1] = clamped;
        data[i + 2] = clamped;
        data[i + 3] = 36;
    }

    tCtx.putImageData(img, 0, 0);
    return tile;
}

function drawSoftStroke(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rx: number,
    ry: number,
    rot: number,
    hex: string,
    alpha: number
): void {
    const maxR = Math.max(1, rx, ry);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(rx / maxR, ry / maxR);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, maxR);
    grad.addColorStop(0, hexToRgba(hex, alpha));
    grad.addColorStop(0.55, hexToRgba(hex, alpha * 0.52));
    grad.addColorStop(1, hexToRgba(hex, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, maxR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function buildPaintedBuffer(sessionSeed: number): HTMLCanvasElement {
    const pw = 420;
    const ph = 260;
    const paint = document.createElement('canvas');
    paint.width = pw;
    paint.height = ph;
    const pCtx = paint.getContext('2d', { alpha: false });
    if (!pCtx) return paint;

    const rand = createPrng(sessionSeed);

    pCtx.fillStyle = '#0e2144';
    pCtx.fillRect(0, 0, pw, ph);

    drawSoftStroke(pCtx, pw * 0.1, ph * 0.45, pw * 0.3, ph * 0.78, (rand() - 0.5) * 0.35, '#122e63', 0.85);

    const blues = ['#194691', '#265eb5', '#2f6bc4', '#133570'];
    for (let i = 0; i < 16; i++) {
        const col = blues[Math.floor(rand() * blues.length)];
        drawSoftStroke(
            pCtx,
            (0.08 + rand() * 0.9) * pw,
            rand() * ph,
            (0.14 + rand() * 0.24) * pw,
            (0.24 + rand() * 0.42) * ph,
            (rand() - 0.5) * Math.PI,
            col,
            0.44 + rand() * 0.3
        );
    }

    const darks = ['#070b16', '#0c1324'];
    for (let i = 0; i < 4; i++) {
        const col = darks[Math.floor(rand() * darks.length)];
        drawSoftStroke(
            pCtx,
            (0.2 + rand() * 0.7) * pw,
            rand() * ph,
            (0.12 + rand() * 0.16) * pw,
            (0.2 + rand() * 0.28) * ph,
            (rand() - 0.5) * Math.PI,
            col,
            0.28 + rand() * 0.14
        );
    }

    const accents = ['#7d5e3f', '#94714e', '#614830'];
    for (let i = 0; i < 5; i++) {
        const col = accents[Math.floor(rand() * accents.length)];
        drawSoftStroke(
            pCtx,
            (0.22 + rand() * 0.74) * pw,
            rand() * ph,
            (0.1 + rand() * 0.16) * pw,
            (0.18 + rand() * 0.3) * ph,
            (rand() - 0.5) * Math.PI,
            col,
            0.18 + rand() * 0.12
        );
    }

    const whiteZones = [0.22, 0.42, 0.64, 0.82];
    for (const zx of whiteZones) {
        drawSoftStroke(
            pCtx,
            (zx + (rand() - 0.5) * 0.1) * pw,
            (0.18 + rand() * 0.64) * ph,
            (0.08 + rand() * 0.07) * pw,
            (0.18 + rand() * 0.24) * ph,
            (rand() - 0.5) * 1.1,
            '#dce9f8',
            0.2 + rand() * 0.09
        );
    }

    return paint;
}

export function initAmbientBackground(): void {
    const existing = document.getElementById('ambient-bg-canvas');
    let bgCanvas: HTMLCanvasElement;

    if (existing instanceof HTMLCanvasElement) {
        bgCanvas = existing;
    } else {
        bgCanvas = document.createElement('canvas');
        bgCanvas.id = 'ambient-bg-canvas';
        bgCanvas.className = 'ambient-bg-canvas';
        bgCanvas.setAttribute('aria-hidden', 'true');
        document.body.prepend(bgCanvas);
    }

    const sessionSeed = Math.floor(Math.random() * 1_000_000) + 1;
    const cachedPaint = buildPaintedBuffer(sessionSeed);
    const cachedGrain = buildCrispGrainTile();

    const draw = (w: number, h: number): void => {
        // Desktop (>768px): 100% full native resolution, zero quality loss
        // Mobile (<=768px): Uses exact screen dimensions without redundant oversampling
        if (bgCanvas.width !== w || bgCanvas.height !== h) {
            bgCanvas.width = w;
            bgCanvas.height = h;
        }

        const ctx = bgCanvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        const scale = Math.max(w / cachedPaint.width, h / cachedPaint.height);
        const drawW = cachedPaint.width * scale;
        const drawH = cachedPaint.height * scale;
        const offsetX = (w - drawW) * 0.4;
        const offsetY = (h - drawH) * 0.5;
        ctx.drawImage(cachedPaint, offsetX, offsetY, drawW, drawH);

        const pattern = ctx.createPattern(cachedGrain, 'repeat');
        if (pattern) {
            ctx.save();
            ctx.globalCompositeOperation = 'overlay';
            ctx.fillStyle = pattern;
            ctx.fillRect(0, 0, w, h);
            ctx.restore();
        }
    };

    draw(Math.max(1, window.innerWidth), Math.max(1, window.innerHeight));

    let resizeTimer: number | undefined;
    window.addEventListener(
        'resize',
        () => {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => {
                window.requestAnimationFrame(() => {
                    draw(Math.max(1, window.innerWidth), Math.max(1, window.innerHeight));
                });
            }, 80);
        },
        { passive: true }
    );
}
