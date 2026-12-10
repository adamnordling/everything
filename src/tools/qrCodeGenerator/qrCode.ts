// Compact QR Code Model 2 encoder (versions 1-40, numeric / alphanumeric / byte, mask auto-selection).
// Structure follows the ISO/IEC 18004 algorithm; no dependencies.

export type Ecc = 'L' | 'M' | 'Q' | 'H';

export interface QrMatrix {
    version: number;
    size: number;
    modules: boolean[][];
    /** Data codewords available at this version/ECC, for capacity display. */
    capacityBytes: number;
}

const ECC_ORDINAL: Record<Ecc, number> = { L: 0, M: 1, Q: 2, H: 3 };
const ECC_FORMAT_BITS: Record<Ecc, number> = { L: 1, M: 0, Q: 3, H: 2 };

// Index 0 is padding. Rows: L, M, Q, H.
const ECC_CODEWORDS_PER_BLOCK: number[][] = [
    [
        -1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30,
        30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30
    ],
    [
        -1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28,
        28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28
    ],
    [
        -1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30,
        30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30
    ],
    [
        -1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30,
        30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30
    ]
];
const NUM_ERROR_CORRECTION_BLOCKS: number[][] = [
    [
        -1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18,
        19, 19, 20, 21, 22, 24, 25
    ],
    [
        -1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29,
        31, 33, 35, 37, 38, 40, 43, 45, 47, 49
    ],
    [
        -1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40,
        43, 45, 48, 51, 53, 56, 59, 62, 65, 68
    ],
    [
        -1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45,
        48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81
    ]
];

const ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
const MODE_NUMERIC = 1;
const MODE_ALNUM = 2;
const MODE_BYTE = 4;

function getBit(x: number, i: number): boolean {
    return ((x >>> i) & 1) !== 0;
}

function rawDataModules(ver: number): number {
    let result = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
        const numAlign = Math.floor(ver / 7) + 2;
        result -= (25 * numAlign - 10) * numAlign - 55;
        if (ver >= 7) result -= 36;
    }
    return result;
}

function dataCodewords(ver: number, ecc: Ecc): number {
    const o = ECC_ORDINAL[ecc];
    return (
        Math.floor(rawDataModules(ver) / 8) -
        ((ECC_CODEWORDS_PER_BLOCK[o] as number[])[ver] as number) *
            ((NUM_ERROR_CORRECTION_BLOCKS[o] as number[])[ver] as number)
    );
}

function charCountBits(mode: number, ver: number): number {
    const tier = ver <= 9 ? 0 : ver <= 26 ? 1 : 2;
    const table = mode === MODE_NUMERIC ? [10, 12, 14] : mode === MODE_ALNUM ? [9, 11, 13] : [8, 16, 16];
    return table[tier] as number;
}

function appendBits(buf: number[], val: number, len: number): void {
    for (let i = len - 1; i >= 0; i--) buf.push((val >>> i) & 1);
}

function gfMultiply(x: number, y: number): number {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
        z = (z << 1) ^ ((z >>> 7) * 0x11d);
        z ^= ((y >>> i) & 1) * x;
    }
    return z;
}

function rsDivisor(degree: number): number[] {
    const result: number[] = new Array<number>(degree).fill(0);
    result[degree - 1] = 1;
    let root = 1;
    for (let i = 0; i < degree; i++) {
        for (let j = 0; j < result.length; j++) {
            result[j] = gfMultiply(result[j] as number, root);
            if (j + 1 < result.length) (result[j] as number) ^= result[j + 1] as number;
        }
        root = gfMultiply(root, 0x02);
    }
    return result;
}

function rsRemainder(data: number[], divisor: number[]): number[] {
    const result: number[] = divisor.map(() => 0);
    for (const b of data) {
        const factor = b ^ (result.shift() ?? 0);
        result.push(0);
        divisor.forEach((coef, i) => {
            (result[i] as number) ^= gfMultiply(coef, factor);
        });
    }
    return result;
}

function makeDataCodewords(text: string, ecc: Ecc): { version: number; data: number[] } {
    let mode = MODE_BYTE;
    const body: number[] = [];
    let count: number;
    if (/^[0-9]+$/.test(text)) {
        mode = MODE_NUMERIC;
        count = text.length;
        for (let i = 0; i < text.length; i += 3) {
            const chunk = text.slice(i, i + 3);
            appendBits(body, parseInt(chunk, 10), chunk.length * 3 + 1);
        }
    } else if (Array.from(text).every(c => ALNUM.includes(c))) {
        mode = MODE_ALNUM;
        count = text.length;
        for (let i = 0; i < text.length; i += 2) {
            if (i + 1 < text.length)
                appendBits(body, ALNUM.indexOf(text[i] as string) * 45 + ALNUM.indexOf(text[i + 1] as string), 11);
            else appendBits(body, ALNUM.indexOf(text[i] as string), 6);
        }
    } else {
        const bytes = new TextEncoder().encode(text);
        count = bytes.length;
        bytes.forEach(b => {
            appendBits(body, b, 8);
        });
    }

    let version = 1;
    for (; ; version++) {
        const capBits = dataCodewords(version, ecc) * 8;
        const ccBits = charCountBits(mode, version);
        if (count < 1 << ccBits && 4 + ccBits + body.length <= capBits) break;
        if (version >= 40) {
            throw new Error('Too much data for a QR code. Shorten the content or lower the error correction.');
        }
    }

    const capBits = dataCodewords(version, ecc) * 8;
    const bits: number[] = [];
    appendBits(bits, mode, 4);
    appendBits(bits, count, charCountBits(mode, version));
    bits.push(...body);
    appendBits(bits, 0, Math.min(4, capBits - bits.length));
    appendBits(bits, 0, (8 - (bits.length % 8)) % 8);
    for (let pad = 0xec; bits.length < capBits; pad ^= 0xec ^ 0x11) appendBits(bits, pad, 8);

    const data: number[] = new Array<number>(bits.length / 8).fill(0);
    bits.forEach((b, i) => {
        (data[i >>> 3] as number) |= b << (7 - (i & 7));
    });
    return { version, data };
}

function addEccAndInterleave(data: number[], version: number, ecc: Ecc): number[] {
    const o = ECC_ORDINAL[ecc];
    const numBlocks = (NUM_ERROR_CORRECTION_BLOCKS[o] as number[])[version] as number;
    const blockEccLen = (ECC_CODEWORDS_PER_BLOCK[o] as number[])[version] as number;
    const rawCodewords = Math.floor(rawDataModules(version) / 8);
    const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
    const shortBlockLen = Math.floor(rawCodewords / numBlocks);

    const blocks: number[][] = [];
    const divisor = rsDivisor(blockEccLen);
    for (let i = 0, k = 0; i < numBlocks; i++) {
        const dat = data.slice(k, k + shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1));
        k += dat.length;
        const eccBytes = rsRemainder(dat, divisor);
        if (i < numShortBlocks) dat.push(0);
        blocks.push(dat.concat(eccBytes));
    }

    const result: number[] = [];
    for (let i = 0; i < (blocks[0] as number[]).length; i++) {
        blocks.forEach((block, j) => {
            if (i !== shortBlockLen - blockEccLen || j >= numShortBlocks) result.push(block[i] as number);
        });
    }
    return result;
}

function alignmentPositions(version: number, size: number): number[] {
    if (version === 1) return [];
    const numAlign = Math.floor(version / 7) + 2;
    const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (numAlign * 2 - 2)) * 2;
    const result = [6];
    for (let pos = size - 7; result.length < numAlign; pos -= step) result.splice(1, 0, pos);
    return result;
}

function penaltyScore(modules: boolean[][], size: number): number {
    let result = 0;
    const countPatterns = (h: number[]): number => {
        const n = h[1] as number;
        const core = n > 0 && h[2] === n && h[3] === n * 3 && h[4] === n && h[5] === n;
        return (
            (core && (h[0] as number) >= n * 4 && (h[6] as number) >= n ? 1 : 0) +
            (core && (h[6] as number) >= n * 4 && (h[0] as number) >= n ? 1 : 0)
        );
    };
    const addHistory = (run: number, h: number[]): void => {
        if (h[0] === 0) run += size;
        h.pop();
        h.unshift(run);
    };

    for (const horizontal of [true, false]) {
        for (let a = 0; a < size; a++) {
            let runColor = false;
            let runLen = 0;
            const history = [0, 0, 0, 0, 0, 0, 0];
            for (let b = 0; b < size; b++) {
                const cell = (horizontal ? (modules[a] as boolean[])[b] : (modules[b] as boolean[])[a]) as boolean;
                if (cell === runColor) {
                    runLen++;
                    if (runLen === 5) result += 3;
                    else if (runLen > 5) result++;
                } else {
                    addHistory(runLen, history);
                    if (!runColor) result += countPatterns(history) * 40;
                    runColor = cell;
                    runLen = 1;
                }
            }
            if (runColor) {
                addHistory(runLen, history);
                runLen = 0;
            }
            runLen += size;
            addHistory(runLen, history);
            result += countPatterns(history) * 40;
        }
    }

    for (let y = 0; y < size - 1; y++) {
        for (let x = 0; x < size - 1; x++) {
            const c = (modules[y] as boolean[])[x];
            if (
                c === (modules[y] as boolean[])[x + 1] &&
                c === (modules[y + 1] as boolean[])[x] &&
                c === (modules[y + 1] as boolean[])[x + 1]
            )
                result += 3;
        }
    }

    let dark = 0;
    for (const row of modules) for (const c of row) if (c) dark++;
    const total = size * size;
    result += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
    return result;
}

export function encodeQr(text: string, ecc: Ecc): QrMatrix {
    const { version, data } = makeDataCodewords(text, ecc);
    const size = version * 4 + 17;
    const modules: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
    const isFunction: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));

    const setFn = (x: number, y: number, dark: boolean): void => {
        (modules[y] as boolean[])[x] = dark;
        (isFunction[y] as boolean[])[x] = true;
    };

    const drawFormatBits = (mask: number): void => {
        const fmt = (ECC_FORMAT_BITS[ecc] << 3) | mask;
        let rem = fmt;
        for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        const bits = ((fmt << 10) | rem) ^ 0x5412;
        for (let i = 0; i <= 5; i++) setFn(8, i, getBit(bits, i));
        setFn(8, 7, getBit(bits, 6));
        setFn(8, 8, getBit(bits, 7));
        setFn(7, 8, getBit(bits, 8));
        for (let i = 9; i < 15; i++) setFn(14 - i, 8, getBit(bits, i));
        for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, getBit(bits, i));
        for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, getBit(bits, i));
        setFn(8, size - 8, true);
    };

    const drawFinder = (cx: number, cy: number): void => {
        for (let dy = -4; dy <= 4; dy++) {
            for (let dx = -4; dx <= 4; dx++) {
                const dist = Math.max(Math.abs(dx), Math.abs(dy));
                const x = cx + dx;
                const y = cy + dy;
                if (x >= 0 && x < size && y >= 0 && y < size) setFn(x, y, dist !== 2 && dist !== 4);
            }
        }
    };

    const drawAlignment = (cx: number, cy: number): void => {
        for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
    };

    for (let i = 0; i < size; i++) {
        setFn(6, i, i % 2 === 0);
        setFn(i, 6, i % 2 === 0);
    }
    drawFinder(3, 3);
    drawFinder(size - 4, 3);
    drawFinder(3, size - 4);
    const align = alignmentPositions(version, size);
    const n = align.length;
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
            drawAlignment(align[i] as number, align[j] as number);
        }
    }
    drawFormatBits(0);
    if (version >= 7) {
        let rem = version;
        for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
        const bits = (version << 12) | rem;
        for (let i = 0; i < 18; i++) {
            const a = size - 11 + (i % 3);
            const b = Math.floor(i / 3);
            setFn(a, b, getBit(bits, i));
            setFn(b, a, getBit(bits, i));
        }
    }

    const codewords = addEccAndInterleave(data, version, ecc);
    for (let i = 0, right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let vert = 0; vert < size; vert++) {
            for (let j = 0; j < 2; j++) {
                const x = right - j;
                const upward = ((right + 1) & 2) === 0;
                const y = upward ? size - 1 - vert : vert;
                if (!(isFunction[y] as boolean[])[x] && i < codewords.length * 8) {
                    (modules[y] as boolean[])[x] = getBit(codewords[i >>> 3] as number, 7 - (i & 7));
                    i++;
                }
            }
        }
    }

    const applyMask = (mask: number): void => {
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                let invert: boolean;
                switch (mask) {
                    case 0:
                        invert = (x + y) % 2 === 0;
                        break;
                    case 1:
                        invert = y % 2 === 0;
                        break;
                    case 2:
                        invert = x % 3 === 0;
                        break;
                    case 3:
                        invert = (x + y) % 3 === 0;
                        break;
                    case 4:
                        invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
                        break;
                    case 5:
                        invert = ((x * y) % 2) + ((x * y) % 3) === 0;
                        break;
                    case 6:
                        invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
                        break;
                    default:
                        invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
                }
                if (invert && !(isFunction[y] as boolean[])[x])
                    (modules[y] as boolean[])[x] = !(modules[y] as boolean[])[x];
            }
        }
    };

    let bestMask = 0;
    let minPenalty = Infinity;
    for (let m = 0; m < 8; m++) {
        applyMask(m);
        drawFormatBits(m);
        const penalty = penaltyScore(modules, size);
        if (penalty < minPenalty) {
            minPenalty = penalty;
            bestMask = m;
        }
        applyMask(m);
    }
    applyMask(bestMask);
    drawFormatBits(bestMask);

    return { version, size, modules, capacityBytes: dataCodewords(version, ecc) };
}
