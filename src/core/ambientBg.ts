function createPrng(seed: number): () => number {
    let s = seed >>> 0;
    return (): number => {
        s += 0x6d2b79f5;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function buildCrispGrainTile(): HTMLCanvasElement {
    const size = 256;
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
        data[i + 3] = 42;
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

function buildPaintedBuffer(sessionSeed: number): HTMLCanvasElement {
    const pw = 420;
    const ph = 260;
    const paint = document.createElement('canvas');
    paint.width = pw;
    paint.height = ph;
    const pCtx = paint.getContext('2d');
    if (!pCtx) return paint;

    const rand = createPrng(sessionSeed);

    pCtx.fillStyle = '#0e1d3b';
    pCtx.fillRect(0, 0, pw, ph);
    pCtx.filter = 'blur(20px)';

    const palette = [
        { color: '#1b478f', weight: 0.28 },
        { color: '#2b5ea8', weight: 0.22 },
        { color: '#091326', weight: 0.18 },
        { color: '#b83520', weight: 0.16 },
        { color: '#cf4c2d', weight: 0.08 },
        { color: '#c4d5eb', weight: 0.08 }
    ];

    const pickColor = (): string => {
        const r = rand();
        let acc = 0;
        for (const item of palette) {
            acc += item.weight;
            if (r <= acc) return item.color;
        }
        return palette[0].color;
    };

    drawPainterlyStroke(pCtx, pw * 0.1, ph * 0.45, pw * 0.22, ph * 0.65, (rand() - 0.5) * 0.4, '#122c5e', 0.85);

    for (let i = 0; i < 30; i++) {
        const x = (0.12 + rand() * 0.92) * pw;
        const y = rand() * ph;
        const rx = (0.07 + rand() * 0.22) * pw;
        const ry = (0.14 + rand() * 0.42) * ph;
        const rot = (rand() - 0.5) * Math.PI;
        drawPainterlyStroke(pCtx, x, y, rx, ry, rot, pickColor(), 0.45 + rand() * 0.42);
    }

    for (let i = 0; i < 6; i++) {
        const isRed = i % 2 === 0;
        drawPainterlyStroke(
            pCtx,
            (0.2 + rand() * 0.78) * pw,
            rand() * ph,
            (0.05 + rand() * 0.12) * pw,
            (0.12 + rand() * 0.26) * ph,
            (rand() - 0.5) * 1.4,
            isRed ? '#c23922' : '#dce8f7',
            isRed ? 0.52 : 0.26
        );
    }

    pCtx.filter = 'none';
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

    const draw = (): void => {
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        if (bgCanvas.width !== w || bgCanvas.height !== h) {
            bgCanvas.width = w;
            bgCanvas.height = h;
        }

        const ctx = bgCanvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(cachedPaint, 0, 0, w, h);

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

    let resizeTimer: number | undefined;
    window.addEventListener('resize', () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(draw, 80);
    });
}
