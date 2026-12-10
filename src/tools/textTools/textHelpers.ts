/** Pure text helpers: statistics, case conversion, cleanup, lorem ipsum and line diff. */

const wordSeg = new Intl.Segmenter(undefined, { granularity: 'word' });
const graphemeSeg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const sentenceSeg = new Intl.Segmenter(undefined, { granularity: 'sentence' });

const STOP = new Set(
    "the and for are but not you all any can had her was one our out has have this that with from they will would there their what about which when your said them been were more some than then into only also just like over such very most other these those because could should while where after before being here does its it's i'm don't".split(
        ' '
    )
);

export interface TextStats {
    words: number;
    chars: number;
    charsNoSpaces: number;
    bytes: number;
    sentences: number;
    paragraphs: number;
    lines: number;
    unique: number;
    avgWord: number;
    longest: string;
    readMin: number;
    speakMin: number;
    keywords: { word: string; count: number }[];
}

export const wordsOf = (text: string): string[] =>
    Array.from(wordSeg.segment(text))
        .filter(s => s.isWordLike)
        .map(s => s.segment);

export function textStats(text: string): TextStats {
    const words = wordsOf(text);
    const lower = words.map(w => w.toLowerCase());
    const freq = new Map<string, number>();
    for (const w of lower) if (w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w)) freq.set(w, (freq.get(w) ?? 0) + 1);
    const letters = words.reduce((n, w) => n + w.length, 0);
    return {
        words: words.length,
        chars: Array.from(graphemeSeg.segment(text)).length,
        charsNoSpaces: Array.from(graphemeSeg.segment(text.replace(/\s/gu, ''))).length,
        bytes: new TextEncoder().encode(text).length,
        sentences: Array.from(sentenceSeg.segment(text)).filter(s => /[\p{L}\p{N}]/u.test(s.segment)).length,
        paragraphs: text.split(/\n\s*\n/).filter(p => p.trim() !== '').length,
        lines: text === '' ? 0 : text.split(/\r\n|\r|\n/).length,
        unique: new Set(lower).size,
        avgWord: words.length ? letters / words.length : 0,
        longest: words.reduce((a, b) => (b.length > a.length ? b : a), ''),
        readMin: words.length / 220,
        speakMin: words.length / 130,
        keywords: Array.from(freq, ([word, count]) => ({ word, count }))
            .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
            .slice(0, 10)
    };
}

export function formatDuration(min: number): string {
    if (min <= 0) return '0 sec';
    const sec = Math.round(min * 60);
    if (sec < 60) return `${sec} sec`;
    const m = Math.floor(sec / 60);
    return sec % 60 === 0 || m >= 10 ? `${m} min` : `${m} min ${sec % 60} sec`;
}

// --- case conversion ---------------------------------------------------------
const splitWords = (s: string): string[] => s.match(/\p{Lu}?\p{Ll}+|\p{Lu}+(?!\p{Ll})|\p{N}+/gu) ?? [];
const cap = (w: string): string => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w);
const perLine =
    (fn: (line: string) => string): ((text: string) => string) =>
    (text: string): string =>
        text.split('\n').map(fn).join('\n');

const SMALL = new Set([
    'a',
    'an',
    'and',
    'as',
    'at',
    'but',
    'by',
    'for',
    'in',
    'nor',
    'of',
    'on',
    'or',
    'the',
    'to',
    'up',
    'via',
    'vs'
]);

export const slugify = (s: string): string =>
    s
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

export interface Action {
    id: string;
    label: string;
    group: string;
    run: (text: string) => string;
}

const lines = (text: string): string[] => text.split(/\r\n|\r|\n/);
const uniqueBy = (arr: string[]): string[] => Array.from(new Set(arr));

export const ACTIONS: Action[] = [
    { id: 'upper', label: 'UPPERCASE', group: 'Case', run: t => t.toUpperCase() },
    { id: 'lower', label: 'lowercase', group: 'Case', run: t => t.toLowerCase() },
    {
        id: 'title',
        label: 'Title Case',
        group: 'Case',
        run: perLine(l =>
            l
                .toLowerCase()
                .replace(/(^|[\s(["'-])(\p{L}[\p{L}'’]*)/gu, (m: string, pre: string, w: string, off: number) =>
                    off > 0 && SMALL.has(w) ? m : pre + cap(w)
                )
        )
    },
    {
        id: 'sentence',
        label: 'Sentence case',
        group: 'Case',
        run: t =>
            t
                .toLowerCase()
                .replace(/(^|[.!?]\s+|\n\s*)(\p{L})/gu, (_m: string, pre: string, c: string) => pre + c.toUpperCase())
    },
    {
        id: 'invert',
        label: 'iNVERT cASE',
        group: 'Case',
        run: t => Array.from(t, c => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('')
    },
    {
        id: 'camel',
        label: 'camelCase',
        group: 'Code',
        run: perLine(l =>
            splitWords(l)
                .map((w, i) => (i ? cap(w) : w.toLowerCase()))
                .join('')
        )
    },
    { id: 'pascal', label: 'PascalCase', group: 'Code', run: perLine(l => splitWords(l).map(cap).join('')) },
    { id: 'snake', label: 'snake_case', group: 'Code', run: perLine(l => splitWords(l).join('_').toLowerCase()) },
    { id: 'kebab', label: 'kebab-case', group: 'Code', run: perLine(l => splitWords(l).join('-').toLowerCase()) },
    { id: 'constant', label: 'CONSTANT_CASE', group: 'Code', run: perLine(l => splitWords(l).join('_').toUpperCase()) },
    { id: 'slug', label: 'URL slug', group: 'Code', run: perLine(slugify) },
    { id: 'trim', label: 'Trim lines', group: 'Clean', run: perLine(l => l.trim()) },
    { id: 'spaces', label: 'Collapse spaces', group: 'Clean', run: perLine(l => l.replace(/[^\S\n]+/g, ' ').trim()) },
    {
        id: 'blank',
        label: 'Remove blank lines',
        group: 'Clean',
        run: t =>
            lines(t)
                .filter(l => l.trim() !== '')
                .join('\n')
    },
    { id: 'squeeze', label: 'Squeeze blank lines', group: 'Clean', run: t => t.replace(/(\r?\n){3,}/g, '\n\n') },
    { id: 'join', label: 'Join into one line', group: 'Clean', run: t => t.replace(/\s*\r?\n\s*/g, ' ').trim() },
    {
        id: 'accents',
        label: 'Strip accents',
        group: 'Clean',
        run: t => t.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC')
    },
    {
        id: 'quotes',
        label: 'Straighten quotes',
        group: 'Clean',
        run: t => t.replace(/[‘’‚]/g, "'").replace(/[“”„]/g, '"').replace(/[–—]/g, '-')
    },
    { id: 'nonascii', label: 'Remove non-ASCII', group: 'Clean', run: t => t.replace(/[^\x20-\x7e\n\t]/g, '') },
    { id: 'dedupe', label: 'Remove duplicate lines', group: 'Lines', run: t => uniqueBy(lines(t)).join('\n') },
    {
        id: 'sortaz',
        label: 'Sort A → Z',
        group: 'Lines',
        run: t =>
            lines(t)
                .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
                .join('\n')
    },
    {
        id: 'sortza',
        label: 'Sort Z → A',
        group: 'Lines',
        run: t =>
            lines(t)
                .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
                .join('\n')
    },
    { id: 'reverse', label: 'Reverse lines', group: 'Lines', run: t => lines(t).reverse().join('\n') },
    { id: 'reversetext', label: 'Reverse text', group: 'Lines', run: t => Array.from(t).reverse().join('') },
    {
        id: 'number',
        label: 'Number lines',
        group: 'Lines',
        run: t =>
            lines(t)
                .map((l, i) => `${i + 1}. ${l}`)
                .join('\n')
    },
    { id: 'shuffle', label: 'Shuffle lines', group: 'Lines', run: t => shuffle(lines(t)).join('\n') }
];

function shuffle(arr: string[]): string[] {
    const a = arr.slice();
    const rnd = new Uint32Array(a.length);
    crypto.getRandomValues(rnd);
    for (let i = a.length - 1; i > 0; i--) {
        const j = (rnd[i] as number) % (i + 1);
        [a[i], a[j]] = [a[j] as string, a[i] as string];
    }
    return a;
}

// --- lorem ipsum -------------------------------------------------------------
const LOREM =
    'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum curabitur pretium tincidunt lacus gravida pellentesque habitant morbi tristique senectus netus fames turpis egestas vestibulum tortor quam feugiat vitae ultricies eget tempor sit amet ante donec eu libero sit amet quam egestas semper aenean ultricies mi vitae est'.split(
        ' '
    );
const OPENER = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';

const rnd = (n: number): number => {
    const b = new Uint32Array(1);
    crypto.getRandomValues(b);
    return (b[0] as number) % n;
};

function sentence(): string {
    const len = 8 + rnd(10);
    const out: string[] = [];
    for (let i = 0; i < len; i++) {
        let w = LOREM[rnd(LOREM.length)] as string;
        if (i === 0) w = cap(w);
        if (i > 2 && i < len - 2 && rnd(9) === 0) w += ',';
        out.push(w);
    }
    return `${out.join(' ')}.`;
}

export type LoremUnit = 'paragraphs' | 'sentences' | 'words';
export type LoremFormat = 'text' | 'html' | 'list';

export function lorem(n: number, unit: LoremUnit, format: LoremFormat, classic: boolean): string {
    const count = Math.max(1, Math.min(unit === 'words' ? 2000 : 200, n));
    let items: string[];
    if (unit === 'words') {
        const w: string[] = [];
        while (w.length < count) w.push(LOREM[rnd(LOREM.length)] as string);
        if (classic)
            w.splice(
                0,
                Math.min(5, count),
                ...OPENER.toLowerCase().replace(/[,.]/g, '').split(' ').slice(0, Math.min(5, count))
            );
        items = [`${cap(w.join(' '))}.`];
    } else if (unit === 'sentences') {
        const s = Array.from({ length: count }, sentence);
        if (classic) s[0] = OPENER;
        items = [s.join(' ')];
    } else {
        items = Array.from({ length: count }, (_, i) => {
            const s = Array.from({ length: 3 + rnd(4) }, sentence);
            if (classic && i === 0) s[0] = OPENER;
            return s.join(' ');
        });
    }
    if (format === 'html') return items.map(p => `<p>${p}</p>`).join('\n');
    if (format === 'list') return `<ul>\n${items.map(p => `    <li>${p}</li>`).join('\n')}\n</ul>`;
    return items.join('\n\n');
}

// --- diff --------------------------------------------------------------------
export interface DiffRow {
    type: 'same' | 'add' | 'del';
    text: string;
    a: number | null;
    b: number | null;
}

export const DIFF_MAX_LINES = 3000;

/** Classic LCS line diff. Callers must cap input at DIFF_MAX_LINES per side (O(n·m) memory). */
export function diffLines(a: string[], b: string[], norm: (s: string) => string): DiffRow[] {
    const n = a.length;
    const m = b.length;
    const na = a.map(norm);
    const nb = b.map(norm);
    const w = m + 1;
    const t = new Uint16Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) {
        for (let j = m - 1; j >= 0; j--) {
            t[i * w + j] =
                na[i] === nb[j]
                    ? (t[(i + 1) * w + j + 1] as number) + 1
                    : Math.max(t[(i + 1) * w + j] as number, t[i * w + j + 1] as number);
        }
    }
    const rows: DiffRow[] = [];
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
        if (na[i] === nb[j]) {
            rows.push({ type: 'same', text: b[j] as string, a: i + 1, b: j + 1 });
            i++;
            j++;
        } else if ((t[(i + 1) * w + j] as number) >= (t[i * w + j + 1] as number)) {
            rows.push({ type: 'del', text: a[i] as string, a: i + 1, b: null });
            i++;
        } else {
            rows.push({ type: 'add', text: b[j] as string, a: null, b: j + 1 });
            j++;
        }
    }
    for (; i < n; i++) rows.push({ type: 'del', text: a[i] as string, a: i + 1, b: null });
    for (; j < m; j++) rows.push({ type: 'add', text: b[j] as string, a: null, b: j + 1 });
    return rows;
}
