/**
 * Procedural logic puzzles in the formats recruitment tests use. Every item is generated, so none can be memorised,
 * and none is copied from a test vendor.
 */

export type ItemType = 'matrix' | 'sequence' | 'rotation' | 'series';

export const ITEM_TYPES: { id: ItemType; label: string }[] = [
    { id: 'matrix', label: 'Matrices' },
    { id: 'sequence', label: 'Figure series' },
    { id: 'rotation', label: 'Rotation' },
    { id: 'series', label: 'Number series' }
];

export const MAX_LEVEL = 5;

export interface Item {
    type: ItemType;
    level: number;
    question: string;
    /** HTML above the options: the grid or the series. Built only from generated values. */
    body: string;
    /** HTML of each answer option. */
    options: string[];
    answer: number;
    why: string;
}

const int = (min: number, max: number): number => min + Math.floor(Math.random() * (max - min + 1));
const pick = <T>(list: readonly T[]): T => list[int(0, list.length - 1)] as T;
const chance = (p: number): boolean => Math.random() < p;

function shuffle<T>(list: readonly T[]): T[] {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = int(0, i);
        [out[i], out[j]] = [out[j] as T, out[i] as T];
    }
    return out;
}

/** The answer plus distinct wrong options, shuffled. `wrong` is asked again until there are enough. */
function choices(answer: string, wrong: () => string, count = 6): { options: string[]; answer: number } {
    const set = new Set([answer]);
    for (let i = 0; set.size < count && i < 400; i++) set.add(wrong());
    const options = shuffle([...set]);
    return { options, answer: options.indexOf(answer) };
}

// ---- matrices -------------------------------------------------------------------------------------

const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'pentagon'] as const;
const FILLS = ['none', 'half', 'solid'] as const;

interface Figure {
    shape: (typeof SHAPES)[number] | 'arrow';
    fill: (typeof FILLS)[number];
    count: number;
    angle: number;
}

function shapePath(shape: Figure['shape'], r: number): string {
    switch (shape) {
        case 'circle':
            return `<circle r="${r}"/>`;
        case 'square':
            return `<rect x="${-r * 0.85}" y="${-r * 0.85}" width="${r * 1.7}" height="${r * 1.7}"/>`;
        case 'triangle':
            return `<polygon points="0,${-r} ${r},${r * 0.75} ${-r},${r * 0.75}"/>`;
        case 'diamond':
            return `<polygon points="0,${-r} ${r},0 0,${r} ${-r},0"/>`;
        case 'pentagon':
            return `<polygon points="0,${-r} ${r},${-r * 0.3} ${r * 0.62},${r * 0.85} ${-r * 0.62},${r * 0.85} ${-r},${-r * 0.3}"/>`;
        case 'arrow':
            return `<polygon points="0,${-r} ${r * 0.7},${-r * 0.1} ${r * 0.25},${-r * 0.1} ${r * 0.25},${r} ${-r * 0.25},${r} ${-r * 0.25},${-r * 0.1} ${-r * 0.7},${-r * 0.1}"/>`;
    }
}

const SPOTS: [number, number][][] = [
    [[50, 50]],
    [
        [30, 50],
        [70, 50]
    ],
    [
        [50, 28],
        [28, 70],
        [72, 70]
    ],
    [
        [30, 30],
        [70, 30],
        [30, 70],
        [70, 70]
    ],
    [
        [27, 27],
        [73, 27],
        [50, 50],
        [27, 73],
        [73, 73]
    ]
];

const svg = (inner: string, label: string): string =>
    `<svg class="lg-fig" viewBox="0 0 100 100" role="img" aria-label="${label}">${inner}</svg>`;

export function drawFigure(f: Figure): string {
    const r = f.count === 1 ? 26 : f.count < 4 ? 17 : 13;
    const opacity = f.fill === 'none' ? 0 : f.fill === 'half' ? 0.4 : 1;
    const inner = (SPOTS[f.count - 1] as [number, number][])
        .map(
            ([x, y]) =>
                `<g transform="translate(${x} ${y}) rotate(${f.angle})" fill="currentColor" fill-opacity="${opacity}" stroke="currentColor" stroke-width="3">${shapePath(f.shape, r)}</g>`
        )
        .join('');
    const turned = f.angle ? `, turned ${f.angle} degrees` : '';
    return svg(inner, `${f.count} ${f.fill === 'none' ? 'outlined' : f.fill} ${f.shape}${turned}`);
}

/** A 3×3 grid with the last cell missing. */
export const grid = (cells: string[]): string =>
    `<div class="lg-matrix">${cells
        .slice(0, 8)
        .map(c => `<div class="lg-cell">${c}</div>`)
        .join('')}<div class="lg-cell lg-missing">?</div></div>`;

/** Each value once per row and column: the "distribution of three" rule. */
function latin<T>(values: readonly T[]): T[] {
    const [a, b, c] = shuffle(values).slice(0, 3) as [T, T, T];
    const shift = chance(0.5) ? [a, b, c, b, c, a, c, a, b] : [a, b, c, c, a, b, b, c, a];
    return shift;
}

function figureMatrix(level: number): Item {
    const rules: string[] = [];
    const base: Figure = { shape: pick(SHAPES), fill: pick(FILLS), count: 1, angle: 0 };
    const cells: Figure[] = Array.from({ length: 9 }, () => ({ ...base }));
    const each = (apply: (cell: Figure, row: number, col: number, i: number) => void): void => {
        cells.forEach((cell, i) => {
            apply(cell, Math.floor(i / 3), i % 3, i);
        });
    };

    const rotating = level === 4;
    const varies = shuffle(['shape', 'fill', 'count'] as const).slice(0, rotating ? 0 : level);

    if (rotating) {
        const step = pick([45, 90, -45, -90, 135]);
        const starts = shuffle([0, 45, 90, 180, 270]);
        const fills = latin(FILLS);
        const counts = latin([1, 2, 3]);
        each((c, row, col, i) => {
            c.shape = 'arrow';
            c.angle = ((starts[row] as number) + step * col + 720) % 360;
            c.fill = fills[i] as Figure['fill'];
            c.count = counts[i] as number;
        });
        rules.push(
            `the arrows turn ${Math.abs(step)}° ${step > 0 ? 'clockwise' : 'anticlockwise'} along each row`,
            'each fill appears once per row',
            'each number of arrows appears once per row'
        );
    }
    if (varies.includes('shape')) {
        const shapes = latin(SHAPES);
        each((c, _row, _col, i) => {
            c.shape = shapes[i] as Figure['shape'];
        });
        rules.push('each shape appears once per row and column');
    }
    if (varies.includes('fill')) {
        const fills = latin(FILLS);
        each((c, _row, _col, i) => {
            c.fill = fills[i] as Figure['fill'];
        });
        rules.push('each fill appears once per row and column');
    }
    if (varies.includes('count')) {
        const down = chance(0.5);
        const starts = shuffle([1, 2, 3]);
        each((c, row, col) => {
            c.count = (starts[row] as number) + (down ? 2 - col : col);
        });
        rules.push(`the number of figures ${down ? 'falls' : 'rises'} by one along each row`);
    }

    const solution = cells[8] as Figure;
    const wrong = (): string => {
        const f = { ...solution };
        // One or two properties off, so every distractor looks plausible
        for (let i = int(1, 2); i > 0; i--) {
            const what = pick(rotating ? ['angle', 'angle', 'fill', 'count'] : ['shape', 'fill', 'count']);
            if (what === 'shape') f.shape = pick(SHAPES);
            else if (what === 'fill') f.fill = pick(FILLS);
            else if (what === 'count') f.count = int(1, 5);
            else f.angle = (f.angle + pick([45, 90, 135, 180, 225, 270])) % 360;
        }
        return drawFigure(f);
    };

    return {
        type: 'matrix',
        level,
        question: 'Which figure completes the grid?',
        body: grid(cells.map(drawFigure)),
        ...choices(drawFigure(solution), wrong),
        why: `Rules: ${rules.join('; ')}.`
    };
}

const SEGMENTS = [
    'M20 20H80',
    'M80 20V80',
    'M20 80H80',
    'M20 20V80',
    'M50 20V80',
    'M20 50H80',
    'M20 20L80 80',
    'M80 20L20 80'
];

export const drawLines = (mask: number): string => {
    const paths = SEGMENTS.filter((_, i) => mask & (1 << i));
    return svg(
        `<path d="${paths.join('')}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`,
        `${paths.length} lines, pattern ${mask}`
    );
};

const LINE_OPS: { apply: (a: number, b: number) => number; why: string; level: number }[] = [
    { apply: (a, b) => a | b, why: 'the third cell holds every line from the first two', level: 3 },
    { apply: (a, b) => a & b, why: 'the third cell keeps only the lines the first two share', level: 4 },
    {
        apply: (a, b) => a ^ b,
        why: 'the third cell keeps the lines found in exactly one of the first two; shared lines cancel',
        level: 5
    },
    {
        apply: (a, b) => a & ~b,
        why: 'the third cell is the first with the second cell’s lines removed',
        level: 5
    }
];

const randomMask = (): number => {
    const picked = shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, int(3, 4));
    return picked.reduce((m, i) => m | (1 << i), 0);
};

function lineMatrix(level: number): Item {
    const op = pick(LINE_OPS.filter(o => (level >= 5 ? o.level >= 4 : o.level <= level)));
    let rows: [number, number, number][] = [];
    for (let attempt = 0; attempt < 500; attempt++) {
        rows = Array.from({ length: 3 }, () => {
            const a = randomMask();
            const b = randomMask();
            return [a, b, op.apply(a, b)];
        });
        const visible = rows.every(([, , c]) => c !== 0);
        // The two complete rows must rule out every other operation, or the answer is ambiguous
        const unique = LINE_OPS.every(o => o === op || rows.slice(0, 2).some(([a, b, c]) => o.apply(a, b) !== c));
        if (visible && unique) break;
    }
    const cells = rows.flat();
    const solution = cells[8] as number;
    const wrong = (): string => {
        const [a, b] = rows[2] as [number, number, number];
        const near = pick([a | b, a & b, a ^ b, solution ^ (1 << int(0, 7)), solution ^ (1 << int(0, 7))]);
        return drawLines(near || 1);
    };

    return {
        type: 'matrix',
        level,
        question: 'Which figure completes the grid?',
        body: grid(cells.map(drawLines)),
        ...choices(drawLines(solution), wrong),
        why: `In each row, ${op.why}.`
    };
}

// ---- positions, counting and nesting --------------------------------------------------------------

/** The eight places around the edge of a cell, clockwise from the top left. */
const RING: [number, number][] = [
    [22, 22],
    [50, 22],
    [78, 22],
    [78, 50],
    [78, 78],
    [50, 78],
    [22, 78],
    [22, 50]
];

const ring = (n: number): number => ((n % 8) + 8) % 8;

/** A solid dot, and optionally a larger hollow one, so both stay visible when they meet. */
export function drawDots(solid: number, hollow?: number): string {
    const at = (spot: number, r: number, filled: boolean): string => {
        const [x, y] = RING[spot] as [number, number];
        return `<circle cx="${x}" cy="${y}" r="${r}" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="3"/>`;
    };
    return svg(
        `<rect x="6" y="6" width="88" height="88" fill="none" stroke="currentColor" stroke-opacity="0.25"/>${at(solid, 8, true)}${hollow === undefined ? '' : at(hollow, 13, false)}`,
        hollow === undefined ? `dot at position ${solid + 1}` : `dots at positions ${solid + 1} and ${hollow + 1}`
    );
}

const figureItem = (level: number, cells: string[], wrong: () => string, why: string): Item => ({
    type: 'matrix',
    level,
    question: 'Which figure completes the grid?',
    body: grid(cells),
    ...choices(cells[8] as string, wrong),
    why
});

function movingMatrix(level: number): Item {
    const step = pick(level >= 4 ? [3, -3, 2, -2] : [1, 2, -1, -2]);
    const starts = shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 3);
    const cells = starts.flatMap(start => [0, 1, 2].map(col => drawDots(ring(start + step * col))));
    const way = step > 0 ? 'clockwise' : 'anticlockwise';
    return figureItem(
        level,
        cells,
        () => drawDots(int(0, 7)),
        `Along each row the dot moves ${Math.abs(step)} step${Math.abs(step) > 1 ? 's' : ''} ${way} around the edge.`
    );
}

/** The third cell holds as many figures as the first two together, or what is left after taking one from the other. */
function countMatrix(level: number): Item {
    const minus = chance(0.5);
    const shapes = shuffle(SHAPES).slice(0, 3);
    let rows: [number, number, number][];
    do {
        rows = Array.from({ length: 3 }, () => {
            if (minus) {
                const a = int(2, 5);
                const b = int(1, a - 1);
                return [a, b, a - b];
            }
            const a = int(1, 4);
            const b = int(1, 5 - a);
            return [a, b, a + b];
        });
        // Without this the finished rows could also be read as counting up or down by one
    } while (rows.slice(0, 2).every(([a, b, c]) => Math.abs(c - b) === Math.abs(b - a)));
    const figure = (shape: Figure['shape'], count: number): string =>
        drawFigure({ shape, fill: 'solid', count, angle: 0 });
    const cells = rows.flatMap((row, i) => row.map(n => figure(shapes[i] as Figure['shape'], n)));
    return figureItem(
        level,
        cells,
        () => figure(pick(shapes), int(1, 5)),
        `In each row the third cell is the first ${minus ? 'minus' : 'plus'} the second.`
    );
}

export function drawNested(outer: Figure['shape'], inner: Figure['shape'], fill: Figure['fill']): string {
    const opacity = fill === 'none' ? 0 : fill === 'half' ? 0.4 : 1;
    return svg(
        `<g transform="translate(50 52)" fill="none" stroke="currentColor" stroke-width="3">${shapePath(outer, 40)}<g fill="currentColor" fill-opacity="${opacity}">${shapePath(inner, 15)}</g></g>`,
        `${fill === 'none' ? 'outlined' : fill} ${inner} inside a ${outer}`
    );
}

/** Outer shape, inner shape and inner fill each follow their own "one of each" rule. */
function nestedMatrix(level: number): Item {
    const outer = latin(SHAPES);
    const inner = latin(SHAPES);
    const fills = level >= 5 ? latin(FILLS) : Array.from({ length: 9 }, () => 'solid' as const);
    const cells = outer.map((shape, i) => drawNested(shape, inner[i] as Figure['shape'], fills[i] as Figure['fill']));
    return figureItem(
        level,
        cells,
        () =>
            drawNested(
                chance(0.6) ? (outer[8] as Figure['shape']) : pick(outer),
                chance(0.6) ? (inner[8] as Figure['shape']) : pick(inner),
                level >= 5 ? pick(FILLS) : 'solid'
            ),
        `The outer shape${level >= 5 ? ', the inner shape and the fill each' : ' and the inner shape each'} appear once per row and column, independently of each other.`
    );
}

const matrix = (level: number): Item => {
    const makers = [(): Item => figureMatrix(Math.min(level, 4))];
    if (level >= 2)
        makers.push(
            (): Item => movingMatrix(level),
            (): Item => countMatrix(level)
        );
    if (level >= 3)
        makers.push(
            (): Item => lineMatrix(level),
            (): Item => nestedMatrix(level)
        );
    if (level >= 5)
        makers.push(
            (): Item => lineMatrix(level),
            (): Item => lineMatrix(level)
        );
    return pick(makers)();
};

// ---- number series --------------------------------------------------------------------------------

function series(level: number): Item {
    let terms: number[];
    let why: string;
    const build = (length: number, next: (i: number, prev: number[]) => number): number[] => {
        const out: number[] = [];
        for (let i = 0; i < length; i++) out.push(next(i, out));
        return out;
    };
    const kind = int(0, 1);

    if (level === 1) {
        const start = int(2, 30);
        const step = int(2, 12) * (kind ? -1 : 1);
        terms = build(6, i => start + step * i);
        why = `${step > 0 ? 'Add' : 'Subtract'} ${Math.abs(step)} each time.`;
    } else if (level === 2) {
        if (kind) {
            const start = int(2, 6);
            const factor = int(2, 4);
            terms = build(6, i => start * factor ** i);
            why = `Multiply by ${factor} each time.`;
        } else {
            const start = int(2, 20);
            const up = int(6, 14);
            const down = int(2, 5);
            terms = build(7, (i, p) => (i === 0 ? start : (p[i - 1] as number) + (i % 2 ? up : -down)));
            why = `Alternately add ${up} and subtract ${down}.`;
        }
    } else if (level === 3) {
        if (kind) {
            const start = int(1, 15);
            const first = int(2, 6);
            const grow = int(1, 4);
            terms = build(6, (i, p) => (i === 0 ? start : (p[i - 1] as number) + first + grow * (i - 1)));
            why = `The difference starts at ${first} and grows by ${grow} each step.`;
        } else {
            const offset = int(-3, 6);
            const start = int(1, 4);
            terms = build(6, i => (start + i) ** 2 + offset);
            why = `Square numbers from ${start}² upwards, ${offset < 0 ? 'minus' : 'plus'} ${Math.abs(offset)}.`;
        }
    } else if (level === 4) {
        if (kind) {
            const a = int(2, 20);
            const b = int(30, 60);
            const da = int(3, 9);
            const db = int(2, 8);
            terms = build(8, i => (i % 2 ? b - db * ((i - 1) / 2) : a + da * (i / 2)));
            why = `Two series take turns: one starts at ${a} and adds ${da}, the other starts at ${b} and subtracts ${db}.`;
        } else {
            const start = int(2, 5);
            const factor = int(2, 3);
            const add = pick([-3, -2, -1, 1, 2, 3, 5]);
            terms = build(6, (i, p) => (i === 0 ? start : (p[i - 1] as number) * factor + add));
            why = `Multiply by ${factor}, then ${add > 0 ? 'add' : 'subtract'} ${Math.abs(add)}.`;
        }
    } else if (kind) {
        const a = int(1, 6);
        const b = int(2, 9);
        const add = int(-2, 3);
        terms = build(7, (i, p) => (i === 0 ? a : i === 1 ? b : (p[i - 1] as number) + (p[i - 2] as number) + add));
        why = `Each number is the two before it added together${add ? `, ${add > 0 ? 'plus' : 'minus'} ${Math.abs(add)}` : ''}.`;
    } else {
        const start = int(2, 5);
        terms = build(7, (i, p) => {
            if (i === 0) return start;
            const prev = p[i - 1] as number;
            // ×2, +3, ×3, +4, ×4, …
            return i % 2 ? prev * ((i + 3) / 2) : prev + i / 2 + 2;
        });
        why = 'The operations take turns and grow: ×2, +3, ×3, +4, ×4, +5.';
    }

    const answer = terms[terms.length - 1] as number;
    const shown = terms.slice(0, -1);
    const lastGap = Math.abs(answer - (shown[shown.length - 1] as number)) || 2;
    const wrong = (): string =>
        String(answer + pick([-1, 1]) * pick([1, 2, int(1, 6), 10, lastGap, Math.ceil(lastGap / 2)]));

    return {
        type: 'series',
        level,
        question: 'Which number comes next?',
        body: `<div class="lg-series">${shown.map(n => `<span>${n}</span>`).join('')}<span class="lg-missing">?</span></div>`,
        ...choices(String(answer), wrong),
        why: `${why} Next: ${answer}.`
    };
}

// ---- figure series --------------------------------------------------------------------------------

export const figureRow = (cells: string[]): string =>
    `<div class="lg-row">${cells.map(c => `<div class="lg-cell">${c}</div>`).join('')}<div class="lg-cell lg-missing">?</div></div>`;

function sequence(level: number): Item {
    let frame: (i: number) => string;
    let wrong: () => string;
    let why: string;
    const way = (step: number): string => (step > 0 ? 'clockwise' : 'anticlockwise');

    if (level === 2 || level === 3) {
        const step = pick([45, 90, 135, -45, -90, -135]);
        const start = pick([0, 45, 90, 180, 270]);
        const fills = shuffle(FILLS);
        const fill = pick(FILLS);
        const arrow = (angle: number, f: Figure['fill']): string =>
            drawFigure({ shape: 'arrow', fill: f, count: 1, angle: ((angle % 360) + 360) % 360 });
        const fillAt = (i: number): Figure['fill'] => (level === 3 ? (fills[i % 3] as Figure['fill']) : fill);
        frame = (i): string => arrow(start + step * i, fillAt(i));
        wrong = (): string => arrow(int(0, 7) * 45, level === 3 ? pick(FILLS) : fill);
        why = `The arrow turns ${Math.abs(step)}° ${way(step)} each time${level === 3 ? ', and the three fills repeat in the same order' : ''}.`;
    } else if (level === 5) {
        const a = pick([1, 2, 3]);
        const b = pick([1, 2, 3]);
        const solid = int(0, 7);
        const hollow = int(0, 7);
        frame = (i): string => drawDots(ring(solid + a * i), ring(hollow - b * i));
        wrong = (): string => drawDots(int(0, 7), int(0, 7));
        why = `The solid dot moves ${a} clockwise and the hollow one ${b} anticlockwise each time.`;
    } else {
        const growing = level === 4;
        const step = pick([1, -1, 2, -2]);
        const way4 = chance(0.5) ? 1 : -1;
        const start = int(0, 7);
        // 0, 1, 3, 6, 10: each move is one step longer than the last
        frame = (i): string => drawDots(ring(start + (growing ? (way4 * i * (i + 1)) / 2 : step * i)));
        wrong = (): string => drawDots(int(0, 7));
        why = growing
            ? `The dot moves ${way(way4)}, one step further every time: 1, 2, 3, 4, 5.`
            : `The dot moves ${Math.abs(step)} step${Math.abs(step) > 1 ? 's' : ''} ${way(step)} each time.`;
    }

    return {
        type: 'sequence',
        level,
        question: 'Which figure comes next?',
        body: figureRow([0, 1, 2, 3, 4].map(frame)),
        ...choices(frame(5), wrong),
        why
    };
}

// ---- rotation -------------------------------------------------------------------------------------

/** Shapes that no turning can make into their own mirror image, as cells of a small grid. */
const BLOCKS: [number, number][][] = [
    [
        [0, 0],
        [0, 1],
        [0, 2],
        [1, 2]
    ],
    [
        [1, 0],
        [2, 0],
        [0, 1],
        [1, 1],
        [1, 2]
    ],
    [
        [1, 0],
        [1, 1],
        [0, 2],
        [1, 2],
        [0, 3]
    ],
    [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
        [0, 2]
    ],
    [
        [0, 0],
        [0, 1],
        [1, 1],
        [0, 2],
        [0, 3]
    ]
];

export function drawBlock(shape: number, angle: number, mirrored: boolean): string {
    const cells = BLOCKS[shape] as [number, number][];
    const size = 17;
    const width = Math.max(...cells.map(c => c[0])) + 1;
    const height = Math.max(...cells.map(c => c[1])) + 1;
    const rects = cells
        .map(
            ([x, y]) =>
                `<rect x="${(x - width / 2) * size}" y="${(y - height / 2) * size}" width="${size}" height="${size}"/>`
        )
        .join('');
    return svg(
        `<g transform="translate(50 50) rotate(${angle}) scale(${mirrored ? -1 : 1} 1)" fill="currentColor">${rects}</g>`,
        `block shape turned ${angle} degrees`
    );
}

function rotation(level: number): Item {
    const shape = int(0, BLOCKS.length - 1);
    // Right angles first; the in-between ones are much harder to turn in your head
    const angles = level >= 3 ? [0, 45, 90, 135, 180, 225, 270, 315] : [0, 90, 180, 270];
    const flipped = chance(0.5);
    const same = shuffle(angles)
        .slice(0, level >= 3 ? 5 : 4)
        .map(a => drawBlock(shape, a, flipped));
    const odd = drawBlock(shape, pick(angles), !flipped);
    const options = shuffle([...same, odd]);
    return {
        type: 'rotation',
        level,
        question: 'One shape is mirrored, the others are only turned. Which one is mirrored?',
        body: '',
        options,
        answer: options.indexOf(odd),
        why: 'All the others are the same shape turned; no amount of turning gives the mirrored one.'
    };
}

const GENERATORS: Record<ItemType, (level: number) => Item> = { matrix, sequence, rotation, series };

export const makeItem = (type: ItemType, level: number): Item =>
    GENERATORS[type](Math.min(MAX_LEVEL, Math.max(1, level)));
