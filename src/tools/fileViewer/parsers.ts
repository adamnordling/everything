export interface CsvResult {
    rows: string[][];
    delimiter: string;
    unterminatedQuote: boolean;
    truncated: boolean;
}

export const DELIMITERS: Record<string, string> = { ',': 'Comma', ';': 'Semicolon', '\t': 'Tab', '|': 'Pipe' };

/** RFC 4180 style parser: quoted fields, escaped quotes, embedded newlines, CRLF/LF/CR. */
export function parseCsv(text: string, delimiter: string, maxRows = 200_000): CsvResult {
    const rows: string[][] = [];
    let row: string[] = [];
    let field = '';
    let inQuotes = false;
    let truncated = false;
    const n = text.length;

    const pushRow = (): void => {
        row.push(field);
        field = '';
        if (!(row.length === 1 && row[0] === '')) rows.push(row); // skip blank lines
        row = [];
    };

    for (let i = 0; i < n; i++) {
        const c = text[i] as string;
        if (inQuotes) {
            if (c === '"') {
                if (text[i + 1] === '"') {
                    field += '"';
                    i++;
                } else inQuotes = false;
            } else field += c;
        } else if (c === '"' && field === '') {
            inQuotes = true;
        } else if (c === delimiter) {
            row.push(field);
            field = '';
        } else if (c === '\n' || c === '\r') {
            if (c === '\r' && text[i + 1] === '\n') i++;
            pushRow();
            if (rows.length >= maxRows) {
                truncated = true;
                break;
            }
        } else field += c;
    }
    if (!truncated && (field !== '' || row.length > 0)) pushRow();
    return { rows, delimiter, unterminatedQuote: inQuotes, truncated };
}

/** Picks the delimiter that gives the most consistent multi-column rows in a sample. */
export function detectDelimiter(text: string): string {
    const cut = text.slice(0, 65536);
    const sample = cut.length < text.length ? cut.slice(0, cut.lastIndexOf('\n') + 1 || cut.length) : cut;
    let best = ',';
    let bestScore = 0;
    for (const d of Object.keys(DELIMITERS)) {
        const rows = parseCsv(sample, d, 60).rows;
        if (rows.length === 0) continue;
        const freq = new Map<number, number>();
        rows.forEach(r => freq.set(r.length, (freq.get(r.length) ?? 0) + 1));
        const [cols, count] = [...freq.entries()].sort((a, b) => b[1] - a[1])[0] as [number, number];
        const score = (count / rows.length) * (cols - 1);
        if (score > bestScore) {
            bestScore = score;
            best = d;
        }
    }
    return best;
}

export type ColumnType = 'number' | 'date' | 'boolean' | 'text' | 'empty';

const NUM_RE = /^[+-]?(\d+([.,]\d+)?|[.,]\d+)([eE][+-]?\d+)?$/;
const DATE_RE = /^(\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?|\d{1,2}[/.]\d{1,2}[/.]\d{2,4})/;
const BOOL_RE = /^(true|false|yes|no)$/i;

export function inferColumnType(values: string[]): ColumnType {
    const filled = values.filter(v => v.trim() !== '').slice(0, 1000);
    if (filled.length === 0) return 'empty';
    const share = (re: RegExp): boolean => filled.filter(v => re.test(v.trim())).length / filled.length >= 0.95;
    if (share(NUM_RE)) return 'number';
    if (share(BOOL_RE)) return 'boolean';
    if (share(DATE_RE)) return 'date';
    return 'text';
}

// ---------------------------------------------------------------------------
// Text decoding & stats
// ---------------------------------------------------------------------------

export interface Decoded {
    text: string;
    encoding: string;
    bom: boolean;
}

/** Returns null when the bytes look binary. */
export function decodeText(bytes: Uint8Array): Decoded | null {
    if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
        return { text: new TextDecoder('utf-8').decode(bytes.subarray(3)), encoding: 'UTF-8', bom: true };
    }
    if (bytes[0] === 0xff && bytes[1] === 0xfe) {
        return { text: new TextDecoder('utf-16le').decode(bytes.subarray(2)), encoding: 'UTF-16 LE', bom: true };
    }
    if (bytes[0] === 0xfe && bytes[1] === 0xff) {
        return { text: new TextDecoder('utf-16be').decode(bytes.subarray(2)), encoding: 'UTF-16 BE', bom: true };
    }
    const head = bytes.subarray(0, 8192);
    let control = 0;
    for (const b of head) {
        if (b === 0) return null;
        if (b < 9 || (b > 13 && b < 32 && b !== 27)) control++;
    }
    if (head.length > 0 && control / head.length > 0.1) return null;
    try {
        return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), encoding: 'UTF-8', bom: false };
    } catch {
        return { text: new TextDecoder('windows-1252').decode(bytes), encoding: 'Windows-1252 (fallback)', bom: false };
    }
}

export interface TextStats {
    lines: number;
    words: number;
    chars: number;
    longestLine: number;
    lineEnding: string;
}

export function textStats(text: string): TextStats {
    let lf = 0;
    let crlf = 0;
    let cr = 0;
    let longest = 0;
    let cur = 0;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (c === '\n') {
            if (text[i - 1] === '\r') crlf++;
            else lf++;
            longest = Math.max(longest, cur);
            cur = 0;
        } else if (c === '\r') {
            if (text[i + 1] !== '\n') cr++;
            cur++;
        } else cur++;
    }
    longest = Math.max(longest, cur);
    const kinds = [lf && 'LF', crlf && 'CRLF', cr && 'CR'].filter(Boolean);
    return {
        lines: text === '' ? 0 : lf + crlf + cr + 1,
        words: text.trim() === '' ? 0 : text.trim().split(/\s+/).length,
        chars: text.length,
        longestLine: longest,
        lineEnding: kinds.length === 0 ? 'none' : kinds.length === 1 ? String(kinds[0]) : `mixed (${kinds.join('+')})`
    };
}

// ---------------------------------------------------------------------------
// JSON / XML models
// ---------------------------------------------------------------------------

export type NodeKind = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null' | 'element' | 'text';

export interface TreeNode {
    label: string;
    kind: NodeKind;
    preview: string;
    count: number;
    children: () => TreeNode[];
}

const clip = (s: string, n = 300): string => (s.length > n ? `${s.slice(0, n)}…` : s);

export function jsonTree(value: unknown, label: string): TreeNode {
    if (Array.isArray(value)) {
        return {
            label,
            kind: 'array',
            preview: `[${value.length} ${value.length === 1 ? 'item' : 'items'}]`,
            count: value.length,
            children: () => value.map((v, i) => jsonTree(v, String(i)))
        };
    }
    if (typeof value === 'object' && value !== null) {
        const entries = Object.entries(value);
        return {
            label,
            kind: 'object',
            preview: `{${entries.length} ${entries.length === 1 ? 'key' : 'keys'}}`,
            count: entries.length,
            children: () => entries.map(([k, v]) => jsonTree(v, k))
        };
    }
    const kind: NodeKind =
        typeof value === 'string'
            ? 'string'
            : typeof value === 'number'
              ? 'number'
              : value === null
                ? 'null'
                : 'boolean';
    const preview = typeof value === 'string' ? JSON.stringify(clip(value)) : String(value);
    return { label, kind, preview, count: 0, children: () => [] };
}

export function xmlTree(el: Element): TreeNode {
    const attrs = Array.from(el.attributes)
        .map(a => `${a.name}="${a.value}"`)
        .join(' ');
    const kids = Array.from(el.childNodes).filter(
        n => n.nodeType === 1 || ((n.nodeType === 3 || n.nodeType === 4) && (n.textContent ?? '').trim() !== '')
    );
    const hasElements = kids.some(n => n.nodeType === 1);
    const children = (): TreeNode[] =>
        kids.map(n =>
            n.nodeType === 1
                ? xmlTree(n as Element)
                : {
                      label: '#text',
                      kind: 'text' as const,
                      preview: clip((n.textContent ?? '').trim()),
                      count: 0,
                      children: () => []
                  }
        );
    if (!hasElements) {
        const text = clip(kids.map(n => (n.textContent ?? '').trim()).join(' '));
        return {
            label: el.tagName,
            kind: 'element',
            preview: [attrs, text].filter(Boolean).join('  '),
            count: 0,
            children: () => []
        };
    }
    return { label: el.tagName, kind: 'element', preview: clip(attrs), count: kids.length, children };
}

export function jsonErrorPosition(text: string, err: unknown): { line: number; col: number } | null {
    const msg = err instanceof Error ? err.message : '';
    const lc = /line (\d+) column (\d+)/.exec(msg);
    if (lc) return { line: Number(lc[1]), col: Number(lc[2]) };
    const pos = /position (\d+)/.exec(msg);
    if (!pos) return null;
    const before = text.slice(0, Number(pos[1]));
    const lines = before.split('\n');
    return { line: lines.length, col: (lines[lines.length - 1] as string).length + 1 };
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
    typeof v === 'object' && v !== null && !Array.isArray(v);

const cell = (v: unknown): string => {
    if (v === undefined) return '';
    if (typeof v === 'string') return v;
    if (v === null) return 'null';
    if (typeof v === 'object') return clip(JSON.stringify(v), 200);
    return typeof v === 'number' || typeof v === 'boolean' || typeof v === 'bigint' ? String(v) : '';
};

/** Turns an array of objects (or an object holding one) into table rows. */
export function jsonToTable(root: unknown): { header: string[]; rows: string[][]; path: string } | null {
    const asTable = (arr: unknown[], path: string): { header: string[]; rows: string[][]; path: string } | null => {
        if (arr.length === 0 || !arr.every(isPlainObject)) return null;
        const keys: string[] = [];
        const seen = new Set<string>();
        for (const item of arr.slice(0, 500)) {
            for (const k of Object.keys(item)) {
                if (!seen.has(k) && keys.length < 60) {
                    seen.add(k);
                    keys.push(k);
                }
            }
        }
        return { header: keys, rows: arr.map(o => keys.map(k => cell(o[k]))), path };
    };
    if (Array.isArray(root)) return asTable(root, '$');
    if (isPlainObject(root)) {
        let best: { header: string[]; rows: string[][]; path: string } | null = null;
        for (const [k, v] of Object.entries(root)) {
            const t = Array.isArray(v) ? asTable(v, `$.${k}`) : null;
            if (t && (!best || t.rows.length > best.rows.length)) best = t;
        }
        return best;
    }
    return null;
}
