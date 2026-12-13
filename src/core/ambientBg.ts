import { createPrng } from './prng';

interface AmbientPalette {
    base: string;
    anchor: string;
    strokes: string[];
    shadows: string[];
    accents: string[];
    wisp: string;
}

const COBALT: AmbientPalette = {
    base: '#0e2144',
    anchor: '#122e63',
    strokes: ['#194691', '#265eb5', '#2f6bc4', '#133570'],
    shadows: ['#070b16', '#0c1324'],
    // Sandstone. Earlier accents:
    // const reds = ['#ba3722', '#cf4c2d', '#a32b19']; // OLD COLOR
    // const accents = ['#0f5e73', '#19798a', '#134e6f']; // Petrol / Deep Teal (alpha 0.34 - 0.48)
    // const accents = ['#2b2f7a', '#3a3b8c', '#1c2459'];
    accents: ['#7d5e3f', '#94714e', '#614830'],
    wisp: '#dce9f8'
};

function buildCrispGrainTile(): HTMLCanvasElement {
    const size = 128; // 16k pixels instead of 65k (4x faster, identical visual grain)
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
        data[i + 3] = 40;
    }

    tCtx.putImageData(img, 0, 0);
    return tile;
}

function drawPainterlyStroke(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rx: number,
    ry: number,
    rot: number,
    color: string,
    alpha: number
): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function buildPaintedBuffer(sessionSeed: number, palette: AmbientPalette): HTMLCanvasElement {
    const pw = 420;
    const ph = 260;
    // Blurring is the slow part, and a blurred picture looks the same painted small: 16 times fewer pixels
    const shrink = 4;
    const sketch = document.createElement('canvas');
    sketch.width = pw / shrink;
    sketch.height = ph / shrink;
    const paint = document.createElement('canvas');
    paint.width = pw;
    paint.height = ph;
    const pCtx = sketch.getContext('2d');
    if (!pCtx) return paint;
    pCtx.scale(1 / shrink, 1 / shrink);

    const rand = createPrng(sessionSeed);

    // Core base
    pCtx.fillStyle = palette.base;
    pCtx.fillRect(0, 0, pw, ph);
    // Filter lengths ignore the scale above
    pCtx.filter = `blur(${20 / shrink}px)`;

    // Calm anchor along Sidebar
    drawPainterlyStroke(pCtx, pw * 0.1, ph * 0.45, pw * 0.22, ph * 0.65, (rand() - 0.5) * 0.35, palette.anchor, 0.85);

    // 1. Majority paint strokes (~68% core coverage)
    for (let i = 0; i < 16; i++) {
        const col = palette.strokes[Math.floor(rand() * palette.strokes.length)] as string;
        drawPainterlyStroke(
            pCtx,
            (0.08 + rand() * 0.9) * pw,
            rand() * ph,
            (0.09 + rand() * 0.22) * pw,
            (0.16 + rand() * 0.4) * ph,
            (rand() - 0.5) * Math.PI,
            col,
            0.42 + rand() * 0.32
        );
    }

    // 2. Subtle Light-Black Shadow Pockets (kept light so it never gets muddy)
    for (let i = 0; i < 4; i++) {
        const col = palette.shadows[Math.floor(rand() * palette.shadows.length)] as string;
        drawPainterlyStroke(
            pCtx,
            (0.2 + rand() * 0.7) * pw,
            rand() * ph,
            (0.08 + rand() * 0.15) * pw,
            (0.14 + rand() * 0.28) * ph,
            (rand() - 0.5) * Math.PI,
            col,
            0.25 + rand() * 0.15
        );
    }

    // 3. Lot of different colouring
    for (let i = 0; i < 5; i++) {
        const col = palette.accents[Math.floor(rand() * palette.accents.length)] as string; // Use alpha 0.18 + rand() * 0.12
        drawPainterlyStroke(
            pCtx,
            (0.22 + rand() * 0.74) * pw,
            rand() * ph,
            (0.06 + rand() * 0.14) * pw,
            (0.13 + rand() * 0.28) * ph,
            (rand() - 0.5) * Math.PI,
            col,
            0.38 + rand() * 0.18
        );
    }

    // 4. Luminous Misty-White Paint Wisps (spaced across zones so they look crisp on desktop & mobile without blinding text)
    const whiteZones = [0.22, 0.42, 0.64, 0.82];
    for (const zx of whiteZones) {
        drawPainterlyStroke(
            pCtx,
            (zx + (rand() - 0.5) * 0.1) * pw,
            (0.18 + rand() * 0.64) * ph,
            (0.045 + rand() * 0.065) * pw,
            (0.13 + rand() * 0.22) * ph,
            (rand() - 0.5) * 1.1,
            palette.wisp,
            0.22 + rand() * 0.1
        );
    }

    paint.getContext('2d')?.drawImage(sketch, 0, 0, pw, ph);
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
    let cachedPaint = buildPaintedBuffer(sessionSeed, COBALT);
    let cachedGrain = buildCrispGrainTile();

    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const throttleMs = isMobile ? 150 : 80;
    const smoothing: ImageSmoothingQuality = isMobile ? 'low' : 'high';

    let resizeTimer: number | undefined;
    let frameId: number | null = null;

    const draw = (): void => {
        frameId = null;

        const vv = window.visualViewport;
        const w = (isMobile && vv ? Math.max(1, vv.width) : Math.max(1, window.innerWidth)) | 0;
        const h = (isMobile && vv ? Math.max(1, vv.height) : Math.max(1, window.innerHeight)) | 0;

        if (bgCanvas.width !== w || bgCanvas.height !== h) {
            bgCanvas.width = w;
            bgCanvas.height = h;
        }

        const ctx = bgCanvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = smoothing;

        const scale = Math.max(w / cachedPaint.width, h / cachedPaint.height);
        const drawW = cachedPaint.width * scale;
        const drawH = cachedPaint.height * scale;
        const offsetX = ((w - drawW) * 0.4) | 0;
        const offsetY = ((h - drawH) * 0.5) | 0;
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

    draw();

    // Browsers may discard canvas pixels (backgrounded app, graphics reset), leaving the plain page colour.
    // The offscreen buffers can be lost with them, so everything is rebuilt from the same seed.
    const repaint = (): void => {
        cachedPaint = buildPaintedBuffer(sessionSeed, COBALT);
        cachedGrain = buildCrispGrainTile();
        draw();
    };
    bgCanvas.addEventListener('contextrestored', repaint);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') repaint();
    });

    window.addEventListener(
        'resize',
        () => {
            if (resizeTimer !== undefined) {
                window.clearTimeout(resizeTimer);
            }
            resizeTimer = window.setTimeout(() => {
                if (isMobile) {
                    if (frameId === null) {
                        frameId = window.requestAnimationFrame(draw);
                    }
                } else {
                    draw();
                }
            }, throttleMs);
        },
        { passive: true }
    );
}
