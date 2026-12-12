/**
 * Procedural logic puzzles in the formats recruitment tests use. Every item is generated, so none can be memorised,
 * and none is copied from a test vendor.
 */

export type ItemType = 'matrix' | 'series' | 'deduction' | 'data';

export const ITEM_TYPES: { id: ItemType; label: string }[] = [
    { id: 'matrix', label: 'Matrices' },
    { id: 'series', label: 'Number series' },
    { id: 'deduction', label: 'Deduction' },
    { id: 'data', label: 'Data' }
];

export const MAX_LEVEL = 5;

export interface Item {
    type: ItemType;
    level: number;
    question: string;
    /** HTML above the options: the grid, the premises or the table. Built only from generated values. */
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

function drawFigure(f: Figure): string {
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
const grid = (cells: string[]): string =>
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

const drawLines = (mask: number): string => {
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

const matrix = (level: number): Item =>
    level >= 3 && chance(level >= 5 ? 0.8 : 0.45) ? lineMatrix(level) : figureMatrix(Math.min(level, 4));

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

// ---- deduction ------------------------------------------------------------------------------------

/** Made-up words, so real-world knowledge cannot help or mislead. */
const WORDS = ['blorks', 'quims', 'dratos', 'fenns', 'zargs', 'mivs', 'plonts', 'snarls', 'vexels', 'crindles'];

type Quantifier = 'all' | 'no' | 'some' | 'not';

interface Statement {
    q: Quantifier;
    x: number;
    y: number;
}

const say = ({ q, x, y }: Statement, words: string[]): string => {
    const a = words[x] as string;
    const b = words[y] as string;
    if (q === 'all') return `All ${a} are ${b}.`;
    if (q === 'no') return `No ${a} are ${b}.`;
    return q === 'some' ? `Some ${a} are ${b}.` : `Some ${a} are not ${b}.`;
};

/** A world is the set of kinds of thing that exist; bit i of a kind says it belongs to term i. */
function holds({ q, x, y }: Statement, world: number[]): boolean {
    const is = (kind: number, term: number): boolean => Boolean(kind & (1 << term));
    if (q === 'all') return world.every(k => !is(k, x) || is(k, y));
    if (q === 'no') return world.every(k => !is(k, x) || !is(k, y));
    return world.some(k => is(k, x) && is(k, y) === (q === 'some'));
}

const VERDICTS = ['True', 'False', 'Cannot say'];

/** Checks the conclusion against every possible world, so the key is exact. Null when the premises contradict. */
function verdict(premises: Statement[], conclusion: Statement, terms: number): number | null {
    const kinds = 1 << terms;
    let yes = false;
    let no = false;
    for (let mask = 1; mask < 2 ** kinds; mask++) {
        const world: number[] = [];
        for (let k = 0; k < kinds; k++) if (Math.floor(mask / 2 ** k) % 2) world.push(k);
        // Every named group has at least one member, as in everyday reasoning
        let populated = true;
        for (let t = 0; t < terms; t++) populated &&= world.some(k => k & (1 << t));
        if (!populated || !premises.every(p => holds(p, world))) continue;
        if (holds(conclusion, world)) yes = true;
        else no = true;
        if (yes && no) return 2;
    }
    if (!yes && !no) return null;
    return yes ? 0 : 1;
}

function deduction(level: number): Item {
    const terms = level >= 4 ? 4 : 3;
    const words = shuffle(WORDS).slice(0, terms);
    const quantifiers: Quantifier[] = level === 1 ? ['all', 'no'] : ['all', 'no', 'some', 'not'];
    const target = int(0, 2);
    const statement = (x: number, y: number): Statement => {
        const q = pick(quantifiers);
        // Higher levels also turn statements around, which is where intuition fails
        return level >= 3 && chance(0.5) ? { q, x: y, y: x } : { q, x, y };
    };

    let premises: Statement[] = [];
    let conclusion: Statement = { q: 'all', x: 0, y: terms - 1 };
    let answer: number | null = null;
    for (let attempt = 0; attempt < 120 && answer !== target; attempt++) {
        premises = Array.from({ length: terms - 1 }, (_, i) => statement(i, i + 1));
        const ends = level >= 3 && chance(0.5) ? [terms - 1, 0] : [0, terms - 1];
        conclusion = { q: pick(quantifiers), x: ends[0] as number, y: ends[1] as number };
        answer = verdict(premises, conclusion, terms);
    }
    // All "all" statements are always consistent, so this cannot contradict
    if (answer === null) {
        premises = Array.from({ length: terms - 1 }, (_, i) => ({ q: 'all', x: i, y: i + 1 }));
        conclusion = { q: 'all', x: 0, y: terms - 1 };
        answer = 0;
    }

    const why = [
        'It follows in every possible case that fits the statements.',
        'No possible case that fits the statements allows it.',
        'Some cases that fit the statements make it true, and others make it false.'
    ][answer] as string;

    return {
        type: 'deduction',
        level,
        question: 'Take the statements as fact. Is the conclusion true?',
        body: `<div class="lg-logic">${premises.map(p => `<p>${say(p, words)}</p>`).join('')}<p class="lg-conclusion">${say(conclusion, words)}</p></div>`,
        options: VERDICTS,
        answer,
        why
    };
}

// ---- data -----------------------------------------------------------------------------------------

const ROWS = [
    ['Support', 'Sales', 'Development', 'Operations'],
    ['Malmö', 'Umeå', 'Örebro', 'Lund'],
    ['Licences', 'Hardware', 'Training', 'Hosting']
];
const COLUMNS = ['2023', '2024', '2025'];

function data(level: number): Item {
    const names = shuffle(pick(ROWS)).slice(0, 3);
    // Multiples of 20 keep most percentages clean enough to do by hand
    const values = names.map(() => COLUMNS.map(() => int(6, 45) * 20));
    const row = int(0, 2);
    const col = int(0, 1);
    const at = (r: number, c: number): number => (values[r] as number[])[c] as number;
    const colSum = (c: number): number => names.reduce((s, _, r) => s + at(r, c), 0);
    const name = names[row] as string;
    const year = COLUMNS[col] as string;
    const later = COLUMNS[col + 1] as string;

    let question: string;
    let result: number;
    let traps: number[];
    let unit = '';
    let why: string;

    if (level <= 1) {
        question = `What was the total for ${year}?`;
        result = colSum(col);
        traps = [colSum(col + 1), result - at(row, col), result + 100, result - 100, result + 20];
        why = `Add the ${year} column: ${names.map((_, r) => at(r, col)).join(' + ')} = ${result}.`;
    } else if (level === 2) {
        const other = (row + 1) % 3;
        question = `In ${year}, what is ${name} plus ${names[other] as string} minus ${names[(row + 2) % 3] as string}?`;
        result = at(row, col) + at(other, col) - at((row + 2) % 3, col);
        traps = [-result, at(row, col) + at(other, col), result + 40, result - 40, result + 100];
        why = `${at(row, col)} + ${at(other, col)} − ${at((row + 2) % 3, col)} = ${result}.`;
    } else if (level === 3) {
        const from = at(row, col);
        const to = at(row, col + 1);
        unit = '%';
        question = `By how many percent did ${name} change from ${year} to ${later}?`;
        result = ((to - from) / from) * 100;
        traps = [((to - from) / to) * 100, -result, (to / from) * 100, result + 10, result - 10];
        why = `(${to} − ${from}) / ${from} = ${result.toFixed(1)}%. Divide by the old value, not the new one.`;
    } else if (level === 4) {
        unit = '%';
        question = `What share of the ${later} total did ${name} make up?`;
        result = (at(row, col + 1) / colSum(col + 1)) * 100;
        traps = [
            (at(row, col) / colSum(col)) * 100,
            (at(row, col + 1) / (colSum(col + 1) - at(row, col + 1))) * 100,
            result + 5,
            result - 5,
            result * 1.2
        ];
        why = `${at(row, col + 1)} / ${colSum(col + 1)} = ${result.toFixed(1)}%.`;
    } else {
        const from = colSum(col);
        const to = colSum(col + 1);
        const own = at(row, col + 1);
        question = `The overall total keeps changing at the same percentage rate, and ${name} keeps its ${later} share. What is ${name} the year after ${later}?`;
        result = own * (to / from);
        traps = [own + (to - from), own * (from / to), own + (own - at(row, col)), result * 1.1, result * 0.9];
        why = `The total changes by the factor ${to} / ${from}. A kept share changes by the same factor: ${own} × ${(to / from).toFixed(3)} = ${result.toFixed(0)}.`;
    }

    const format = (n: number): string => `${unit ? n.toFixed(1) : Math.round(n)}${unit}`;
    const wrong = (): string =>
        format(chance(0.7) ? pick(traps) : result + pick([-1, 1]) * int(2, 12) * (unit ? 1 : 10));
    const table = `<table class="lg-table"><thead><tr><th></th>${COLUMNS.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${names
        .map((n, r) => `<tr><th>${n}</th>${COLUMNS.map((_, c) => `<td>${at(r, c)}</td>`).join('')}</tr>`)
        .join('')}</tbody></table>`;

    return { type: 'data', level, question, body: table, ...choices(format(result), wrong, 5), why };
}

const GENERATORS: Record<ItemType, (level: number) => Item> = { matrix, series, deduction, data };

export const makeItem = (type: ItemType, level: number): Item =>
    GENERATORS[type](Math.min(MAX_LEVEL, Math.max(1, level)));
