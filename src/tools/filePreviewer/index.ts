import { copyText, req } from '../../core/dom';
import { readDimensions } from '../faviconStudio/export';
import { validatePixelBounds } from '../mediaConverter/security';
import { describeDimensions, formatBytes, readImageMeta, type ImageMeta, type MetaSection } from './imageMeta';
import { renderMarkdown } from './markdown';
import {
    DELIMITERS,
    decodeText,
    detectDelimiter,
    jsonErrorPosition,
    jsonToTable,
    jsonTree,
    parseCsv,
    textStats,
    xmlTree,
    type Decoded
} from './parsers';
import './preview.css';
import template from './previewView.html?raw';
import { mountTable } from './table';
import { mountTree } from './tree';

const MAX_FILE_BYTES = 50 * 1024 * 1024;
const MAX_TEXT_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_BYTES = 30 * 1024 * 1024;
const MAX_RAW_LINES = 2000;
const MAX_RAW_LINE_CHARS = 5000;

const CSV_EXTS = ['csv', 'tsv', 'tab'];
const JSON_EXTS = ['json', 'geojson', 'jsonl', 'ndjson', 'webmanifest'];
const XML_EXTS = ['xml', 'rss', 'atom', 'xsd', 'xsl', 'xslt', 'plist', 'gpx', 'kml', 'xhtml', 'resx'];
const MD_EXTS = ['md', 'markdown', 'mdx'];

const MAGIC: [number[], string][] = [
    [[0x25, 0x50, 0x44, 0x46], 'PDF document'],
    [[0x50, 0x4b, 0x03, 0x04], 'ZIP container (ZIP, DOCX, XLSX, PPTX, JAR, APK…)'],
    [[0x1f, 0x8b], 'GZIP archive'],
    [[0x52, 0x61, 0x72, 0x21], 'RAR archive'],
    [[0x37, 0x7a, 0xbc, 0xaf], '7-Zip archive'],
    [[0x4d, 0x5a], 'Windows executable (PE)'],
    [[0x7f, 0x45, 0x4c, 0x46], 'ELF executable'],
    [[0x53, 0x51, 0x4c, 0x69], 'SQLite database'],
    [[0x49, 0x44, 0x33], 'MP3 audio (ID3)'],
    [[0x4f, 0x67, 0x67, 0x53], 'Ogg media'],
    [[0x66, 0x4c, 0x61, 0x43], 'FLAC audio'],
    [[0x1a, 0x45, 0xdf, 0xa3], 'Matroska / WebM video'],
    [[0xd0, 0xcf, 0x11, 0xe0], 'Legacy Office document (OLE)'],
    [[0x00, 0x61, 0x73, 0x6d], 'WebAssembly module'],
    [[0x77, 0x4f, 0x46, 0x46], 'WOFF font'],
    [[0x77, 0x4f, 0x46, 0x32], 'WOFF2 font']
];

function detectMagic(b: Uint8Array): string {
    for (const [sig, name] of MAGIC) if (sig.every((v, i) => b[i] === v)) return name;
    const at = (o: number, t: string): boolean => Array.from(t).every((c, i) => b[o + i] === c.charCodeAt(0));
    if (at(4, 'ftyp')) return 'MP4 / MOV / HEIC family';
    if (at(0, 'RIFF') && at(8, 'WAVE')) return 'WAV audio';
    if (at(0, 'RIFF') && at(8, 'AVI ')) return 'AVI video';
    return 'Unknown binary';
}

function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className?: string,
    text?: string
): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

/** Raw text with a line-number gutter. Long files/lines are clipped so the DOM stays light. */
function renderRaw(host: HTMLElement, text: string): void {
    const all = text.split(/\r\n|\r|\n/);
    const shown = all
        .slice(0, MAX_RAW_LINES)
        .map(l =>
            l.length > MAX_RAW_LINE_CHARS
                ? `${l.slice(0, MAX_RAW_LINE_CHARS)}… (+${l.length - MAX_RAW_LINE_CHARS} chars)`
                : l
        );
    const wrap = el('div', 'pv-raw');
    const gutter = el('pre', 'pv-gutter', shown.map((_, i) => String(i + 1)).join('\n'));
    const code = el('pre', 'pv-code', shown.join('\n'));
    wrap.append(gutter, code);
    host.replaceChildren(wrap);
    if (all.length > MAX_RAW_LINES) {
        host.appendChild(
            el(
                'p',
                'pv-note',
                `Showing the first ${MAX_RAW_LINES.toLocaleString('en-US')} of ${all.length.toLocaleString('en-US')} lines.`
            )
        );
    }
}

function renderHex(host: HTMLElement, b: Uint8Array): void {
    const lines: string[] = [];
    const slice = b.subarray(0, 4096);
    for (let o = 0; o < slice.length; o += 16) {
        const row = slice.subarray(o, o + 16);
        const hex = Array.from(row, v => v.toString(16).padStart(2, '0')).join(' ');
        const txt = Array.from(row, v => (v >= 32 && v < 127 ? String.fromCharCode(v) : '.')).join('');
        lines.push(`${o.toString(16).padStart(8, '0')}  ${hex.padEnd(47, ' ')}  ${txt}`);
    }
    const wrap = el('div', 'pv-raw');
    wrap.appendChild(el('pre', 'pv-code pv-hex', lines.join('\n')));
    host.replaceChildren(wrap);
    if (b.length > 4096)
        host.appendChild(el('p', 'pv-note', `Showing the first 4 KB of ${b.length.toLocaleString('en-US')} bytes.`));
}

function isValidJson(text: string): boolean {
    try {
        JSON.parse(text);
        return true;
    } catch {
        return false;
    }
}

function message(host: HTMLElement, text: string): void {
    host.replaceChildren(el('p', 'pv-note', text));
}

let isInitialized = false;

export function initFilePreviewer(): void {
    const stage = document.getElementById('view-tool-preview');
    if (!stage || isInitialized) return;
    isInitialized = true;
    if (!stage.hasChildNodes()) stage.innerHTML = template;

    const root = req('.pv-studio', stage);
    const dropEl = req('#pv-drop', stage);
    const fileInput = req<HTMLInputElement>('#pv-file-input', stage);
    const infobar = req('#pv-infobar', stage);
    const chipsEl = req('#pv-chips', stage);
    const errorEl = req('#pv-error', stage);
    const workbench = req('#pv-workbench', stage);
    const left = req('#pv-left', stage);
    const right = req('#pv-right', stage);
    const leftTitle = req('#pv-left-title', stage);
    const rightTitle = req('#pv-right-title', stage);
    const tools = req('#pv-right-tools', stage);
    const clearBtn = req('#pv-clear', stage);

    let objectUrl: string | null = null;
    let baseChips: [string, string][] = [];
    let session = 0;

    const setChips = (extra: [string, string][] = []): void => {
        chipsEl.replaceChildren(
            ...[...baseChips, ...extra].map(([text, cls]) => el('span', `pv-chip ${cls}`.trim(), text))
        );
    };

    const reset = (): void => {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = null;
        left.replaceChildren();
        right.replaceChildren();
        tools.replaceChildren();
        errorEl.textContent = '';
        baseChips = [];
        workbench.hidden = true;
        infobar.hidden = true;
        clearBtn.hidden = true;
        root.classList.remove('has-file');
    };

    const segmented = (labels: string[], onPick: (i: number) => void): HTMLElement => {
        const seg = el('div', 'pv-seg');
        labels.forEach((label, i) => {
            const b = el('button', i === 0 ? 'active' : '', label);
            b.type = 'button';
            b.addEventListener('click', () => {
                seg.querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
                onPick(i);
            });
            seg.appendChild(b);
        });
        return seg;
    };

    const pill = (label: string, onClick: () => void): HTMLButtonElement => {
        const b = el('button', 'btn-action-pill', label);
        b.type = 'button';
        b.addEventListener('click', onClick);
        return b;
    };

    /** Sections as definition lists with a live filter and copy button. */
    const renderMeta = (host: HTMLElement, sections: MetaSection[], alerts: string[] = []): void => {
        const wrap = el('div', 'pv-meta');
        if (alerts.length) {
            const box = el('div', 'pv-alert');
            box.appendChild(el('strong', '', '⚠ Privacy & safety'));
            const ul = el('ul');
            alerts.forEach(a => ul.appendChild(el('li', '', a)));
            box.appendChild(ul);
            wrap.appendChild(box);
        }
        const search = el('input', 'input-field pv-meta-search');
        search.type = 'search';
        search.placeholder = 'Filter metadata…';
        search.setAttribute('aria-label', 'Filter metadata');
        wrap.appendChild(search);

        const rows: { row: HTMLElement; text: string; section: HTMLElement }[] = [];
        sections.forEach(sec => {
            const s = el('section', 'pv-meta-section');
            s.appendChild(el('h3', '', sec.title));
            const dl = el('dl');
            sec.rows.forEach(r => {
                const row = el('div', 'pv-meta-row');
                row.append(el('dt', '', r.label), el('dd', '', r.value));
                dl.appendChild(row);
                rows.push({ row, text: `${r.label} ${r.value}`.toLowerCase(), section: s });
            });
            s.appendChild(dl);
            wrap.appendChild(s);
        });
        search.addEventListener('input', () => {
            const q = search.value.trim().toLowerCase();
            rows.forEach(r => {
                r.row.hidden = q !== '' && !r.text.includes(q);
            });
            wrap.querySelectorAll<HTMLElement>('.pv-meta-section').forEach(s => {
                s.hidden = s.querySelectorAll('.pv-meta-row:not([hidden])').length === 0;
            });
        });
        host.replaceChildren(wrap);
        tools.replaceChildren(
            pill('Copy all', () => {
                copyText(
                    sections
                        .map(s => `${s.title}\n${s.rows.map(r => `  ${r.label}: ${r.value}`).join('\n')}`)
                        .join('\n\n')
                );
            })
        );
    };

    const fileSection = (file: File, detected: string): MetaSection => ({
        title: 'File',
        rows: [
            { label: 'Name', value: file.name },
            { label: 'Size', value: formatBytes(file.size) },
            { label: 'Reported type', value: file.type || 'unknown' },
            { label: 'Detected as', value: detected },
            { label: 'Last modified', value: new Date(file.lastModified).toLocaleString() }
        ]
    });

    const begin = (file: File, kind: string, leftLabel: string, rightLabel: string): void => {
        baseChips = [
            [file.name, 'is-name'],
            [kind, 'is-kind'],
            [formatBytes(file.size).split(' (')[0], '']
        ];
        leftTitle.textContent = leftLabel;
        rightTitle.textContent = rightLabel;
        workbench.hidden = false;
        infobar.hidden = false;
        clearBtn.hidden = false;
        root.classList.add('has-file');
        setChips();
    };

    // --- Images -----------------------------------------------------------------
    const showImage = (file: File, bytes: Uint8Array, meta: ImageMeta, ext: string, svgInfo?: MetaSection): void => {
        const isSvg = svgInfo !== undefined;
        let dims: { width: number; height: number } | null = null;
        if (!isSvg) {
            const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
            dims =
                readDimensions(bytes) ??
                (meta.format === 'GIF' ? { width: dv.getUint16(6, true), height: dv.getUint16(8, true) } : null) ??
                (meta.format === 'BMP'
                    ? { width: Math.abs(dv.getInt32(18, true)), height: Math.abs(dv.getInt32(22, true)) }
                    : null);
            if (!dims) throw new Error('Could not read the image dimensions.');
            validatePixelBounds(dims.width, dims.height);
        }
        objectUrl = URL.createObjectURL(isSvg ? new Blob([bytes], { type: 'image/svg+xml' }) : file);
        begin(file, `${meta.format || ext.toUpperCase()} image`, 'IMAGE', 'METADATA');
        const frame = el('div', 'pv-image-frame');
        const img = el('img');
        img.alt = file.name;
        img.src = objectUrl;
        img.addEventListener('error', () => {
            errorEl.textContent = 'This browser could not render the image (the metadata is still shown).';
        });
        frame.appendChild(img);
        left.replaceChildren(frame);

        const sections: MetaSection[] = [fileSection(file, meta.format || 'SVG')];
        if (dims) sections.push({ title: 'Image', rows: describeDimensions(dims.width, dims.height) });
        if (svgInfo) sections.push(svgInfo);
        sections.push(...meta.sections);
        if (meta.sections.length === 0 && !svgInfo) {
            sections.push({
                title: 'Embedded metadata',
                rows: [{ label: 'Result', value: 'No EXIF, text or profile chunks found.' }]
            });
        }
        renderMeta(right, sections, meta.privacy);
        const chips: [string, string][] = [];
        if (dims) chips.push([`${dims.width} × ${dims.height}`, '']);
        if (meta.gps) chips.push(['GPS data', 'is-warn']);
        setChips(chips);
    };

    const showSvg = (file: File, bytes: Uint8Array): void => {
        if (bytes.length > 5 * 1024 * 1024) throw new Error('SVG is too large to preview (max 5 MB).');
        const text = new TextDecoder().decode(bytes);
        if (/<!ENTITY/i.test(text)) throw new Error('SVG with entity declarations is not previewed for safety.');
        const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
        const svg = doc.documentElement;
        if (svg.localName !== 'svg' || doc.querySelector('parsererror'))
            throw new Error('This is not a valid SVG file.');
        const risky =
            doc.querySelector('script, foreignObject') !== null ||
            Array.from(doc.querySelectorAll('*')).some(e =>
                Array.from(e.attributes).some(a => a.name.toLowerCase().startsWith('on'))
            );
        const info: MetaSection = {
            title: 'SVG',
            rows: [
                {
                    label: 'width / height',
                    value: `${svg.getAttribute('width') ?? '—'} / ${svg.getAttribute('height') ?? '—'}`
                },
                { label: 'viewBox', value: svg.getAttribute('viewBox') ?? '—' },
                { label: 'Elements', value: String(doc.getElementsByTagName('*').length) },
                { label: 'Scripts / handlers', value: risky ? 'Found (not executed in this preview)' : 'None found' }
            ]
        };
        const meta: ImageMeta = {
            format: 'SVG',
            sections: [],
            gps: null,
            privacy: risky
                ? [
                      'This SVG contains scripts or event handlers. They are NOT run here, but sanitize it before using it on a website.'
                  ]
                : []
        };
        showImage(file, bytes, meta, 'svg', info);
    };

    // --- Text-based kinds ---------------------------------------------------------
    const showCsv = (file: File, d: Decoded): void => {
        begin(file, 'CSV', 'ORIGINAL (RAW)', 'TABLE');
        renderRaw(left, d.text);
        const detected = detectDelimiter(d.text);
        let delimiter = detected;
        let hasHeader = true;

        const select = el('select', 'select-studio');
        select.setAttribute('aria-label', 'Delimiter');
        Object.entries(DELIMITERS).forEach(([ch, name]) => {
            const o = el('option', '', name + (ch === detected ? ' (detected)' : ''));
            o.value = ch;
            select.appendChild(o);
        });
        select.value = detected;
        const label = el('label', 'feature-toggle-label');
        const check = el('input', 'task-check-custom');
        check.type = 'checkbox';
        check.checked = true;
        label.append(check, el('span', '', 'Header row'));
        tools.replaceChildren(select, label);

        const draw = (): void => {
            const res = parseCsv(d.text, delimiter);
            const rows = res.rows;
            if (rows.length === 0) {
                message(right, 'No rows found.');
                setChips([['0 rows', 'is-warn']]);
                return;
            }
            const expected = rows[0].length;
            const header = hasHeader ? rows[0] : [];
            const body = hasHeader ? rows.slice(1) : rows;
            mountTable(right, { header, rows: body, expectedCols: expected });

            const bad = body.filter(r => r.length !== expected).length;
            const cells = body.reduce((n, r) => n + r.length, 0);
            const empty = body.reduce((n, r) => n + r.filter(c => c.trim() === '').length, 0);
            const extra: [string, string][] = [
                [`${body.length.toLocaleString('en-US')} rows`, ''],
                [`${expected} columns`, ''],
                [`${DELIMITERS[delimiter]} delimited`, ''],
                [`${cells ? ((empty / cells) * 100).toFixed(1) : '0'}% empty cells`, '']
            ];
            if (bad) extra.push([`${bad} rows with a different column count (red)`, 'is-warn']);
            if (hasHeader && new Set(header).size !== header.length) extra.push(['Duplicate column names', 'is-warn']);
            if (res.unterminatedQuote) extra.push(['Unterminated quote: file may be broken', 'is-warn']);
            if (res.truncated) extra.push(['Truncated at 200,000 rows', 'is-warn']);
            if (bad === 0 && !res.unterminatedQuote) extra.push(['Consistent structure ✓', '']);
            setChips(extra);
        };
        select.addEventListener('change', () => {
            delimiter = select.value;
            draw();
        });
        check.addEventListener('change', () => {
            hasHeader = check.checked;
            draw();
        });
        draw();
    };

    const showJson = (file: File, d: Decoded): void => {
        let value: unknown;
        let lines = false;
        let failure: unknown = null;
        try {
            value = JSON.parse(d.text);
        } catch (err) {
            failure = err;
            const parts = d.text.split(/\r?\n/).filter(l => l.trim() !== '');
            if (parts.length > 1 && parts.length <= 200_000) {
                try {
                    value = parts.map(l => JSON.parse(l) as unknown);
                    lines = true;
                    failure = null;
                } catch {
                    // Not JSON Lines either.
                }
            }
        }
        begin(file, lines ? 'JSON Lines' : 'JSON', 'ORIGINAL (RAW)', failure ? 'ERROR' : 'STRUCTURE');
        renderRaw(left, d.text);
        if (failure) {
            const pos = jsonErrorPosition(d.text, failure);
            const msg = failure instanceof Error ? failure.message : 'Invalid JSON';
            message(right, `Invalid JSON${pos ? ` at line ${pos.line}, column ${pos.col}` : ''}: ${msg}`);
            setChips([['Invalid JSON', 'is-warn']]);
            return;
        }

        const table = jsonToTable(value);
        const rootKind = Array.isArray(value)
            ? `array (${value.length.toLocaleString('en-US')} items)`
            : value === null
              ? 'null'
              : typeof value === 'object'
                ? `object (${Object.keys(value).length} keys)`
                : typeof value;
        let handle = mountTree(right, jsonTree(value, '$'));
        const expand = pill('Expand all', () => {
            handle.expandAll();
        });
        const collapse = pill('Collapse', () => {
            handle.collapseAll();
        });
        const treeTools = [expand, collapse];
        const draw = (asTable: boolean): void => {
            treeTools.forEach(b => {
                b.hidden = asTable;
            });
            if (asTable && table) {
                rightTitle.textContent = 'TABLE';
                mountTable(right, { header: table.header, rows: table.rows, expectedCols: table.header.length });
            } else {
                rightTitle.textContent = 'STRUCTURE';
                handle = mountTree(right, jsonTree(value, '$'));
            }
        };
        tools.replaceChildren(
            ...(table
                ? [
                      segmented(['Tree', `Table (${table.rows.length.toLocaleString('en-US')} rows)`], i => {
                          draw(i === 1);
                      })
                  ]
                : []),
            expand,
            collapse
        );
        setChips([
            ['Valid ✓', ''],
            [`Root: ${rootKind}`, '']
        ]);
    };

    const showXml = (file: File, d: Decoded): void => {
        begin(file, 'XML', 'ORIGINAL (RAW)', 'STRUCTURE');
        renderRaw(left, d.text);
        if (/<!ENTITY/i.test(d.text)) {
            message(
                right,
                'This file declares XML entities. It is not parsed here, since entity expansion can be abused.'
            );
            setChips([['Entities blocked', 'is-warn']]);
            return;
        }
        const doc = new DOMParser().parseFromString(d.text, 'application/xml');
        const err = doc.querySelector('parsererror');
        if (err) {
            rightTitle.textContent = 'ERROR';
            message(right, `Not well-formed XML: ${(err.textContent ?? '').trim().slice(0, 400)}`);
            setChips([['Not well-formed', 'is-warn']]);
            return;
        }
        const handle = mountTree(right, xmlTree(doc.documentElement));
        tools.replaceChildren(
            pill('Expand all', () => {
                handle.expandAll();
            }),
            pill('Collapse', () => {
                handle.collapseAll();
            })
        );
        setChips([
            ['Well-formed ✓', ''],
            [`Root: <${doc.documentElement.tagName}>`, ''],
            [`${doc.getElementsByTagName('*').length.toLocaleString('en-US')} elements`, '']
        ]);
    };

    const showMarkdown = (file: File, d: Decoded): void => {
        begin(file, 'Markdown', 'SOURCE', 'RENDERED');
        renderRaw(left, d.text);
        const md = el('div', 'pv-md');
        md.innerHTML = renderMarkdown(d.text); // safe: renderMarkdown escapes all input and whitelists link schemes
        right.replaceChildren(md);
        const s = textStats(d.text);
        setChips([
            [`${s.words.toLocaleString('en-US')} words`, ''],
            [`~${Math.max(1, Math.round(s.words / 200))} min read`, '']
        ]);
    };

    const showPlain = (file: File, d: Decoded, ext: string): void => {
        begin(file, ext ? `${ext.toUpperCase()} text` : 'Text', 'CONTENT', 'DETAILS');
        renderRaw(left, d.text);
        const s = textStats(d.text);
        const rows = [
            { label: 'Lines', value: s.lines.toLocaleString('en-US') },
            { label: 'Words', value: s.words.toLocaleString('en-US') },
            { label: 'Characters', value: s.chars.toLocaleString('en-US') },
            { label: 'Longest line', value: `${s.longestLine.toLocaleString('en-US')} chars` },
            { label: 'Line endings', value: s.lineEnding },
            { label: 'Encoding', value: d.encoding },
            { label: 'Byte order mark', value: d.bom ? 'Yes' : 'No' }
        ];
        const secs: MetaSection[] = [
            fileSection(file, ext ? `${ext.toUpperCase()} text` : 'Plain text'),
            { title: 'Text statistics', rows }
        ];
        renderMeta(
            right,
            secs,
            ['html', 'htm'].includes(ext) ? ['HTML is shown as source only and is never rendered or executed.'] : []
        );
        setChips([
            [`${s.lines.toLocaleString('en-US')} lines`, ''],
            [d.encoding, '']
        ]);
    };

    const showBinary = (file: File, bytes: Uint8Array): void => {
        const detected = detectMagic(bytes);
        begin(file, detected, 'HEX (FIRST 4 KB)', 'DETAILS');
        renderHex(left, bytes);
        renderMeta(
            right,
            [
                fileSection(file, detected),
                {
                    title: 'Header',
                    rows: [
                        {
                            label: 'First bytes',
                            value: Array.from(bytes.subarray(0, 16), v => v.toString(16).padStart(2, '0')).join(' ')
                        }
                    ]
                }
            ],
            ['No visual preview is available for this file type; only its header and bytes are shown.']
        );
    };

    // --- Routing ------------------------------------------------------------------
    const openFile = async (file: File): Promise<void> => {
        const mine = ++session;
        reset();
        try {
            if (file.size === 0) throw new Error('This file is empty.');
            if (file.size > MAX_FILE_BYTES) throw new Error('File is too large to preview (max 50 MB).');
            const bytes = new Uint8Array(await file.arrayBuffer());
            if (mine !== session) return;
            const ext = file.name.includes('.') ? (file.name.split('.').pop() ?? '').toLowerCase() : '';

            let img = readImageMeta(bytes);
            if (img?.format === 'BMP' && ext !== 'bmp') img = null; // "BM" also starts plain text
            if (img) {
                if (file.size > MAX_IMAGE_BYTES) throw new Error('Image is too large to preview (max 30 MB).');
                showImage(file, bytes, img, ext);
                return;
            }
            if (ext === 'svg') {
                showSvg(file, bytes);
                return;
            }
            const decoded = decodeText(bytes);
            if (!decoded) {
                showBinary(file, bytes);
                return;
            }
            if (bytes.length > MAX_TEXT_BYTES) throw new Error('Text file is too large to preview (max 10 MB).');

            const head = decoded.text.trimStart();
            const looksJson = /^[[{]/.test(head) && isValidJson(decoded.text);
            if (CSV_EXTS.includes(ext)) showCsv(file, decoded);
            else if (JSON_EXTS.includes(ext) || looksJson) showJson(file, decoded);
            else if (XML_EXTS.includes(ext) || head.startsWith('<?xml')) showXml(file, decoded);
            else if (MD_EXTS.includes(ext)) showMarkdown(file, decoded);
            else showPlain(file, decoded, ext);
        } catch (err) {
            reset();
            errorEl.textContent = err instanceof Error ? err.message : 'Could not preview this file.';
        }
    };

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
        fileInput.value = '';
        if (f) void openFile(f);
    });
    stage.addEventListener('dragover', e => {
        e.preventDefault();
        dropEl.classList.add('is-over');
    });
    stage.addEventListener('dragleave', e => {
        if (e.target === stage || e.target === dropEl) dropEl.classList.remove('is-over');
    });
    stage.addEventListener('drop', e => {
        e.preventDefault();
        dropEl.classList.remove('is-over');
        const f = e.dataTransfer?.files[0];
        if (f) void openFile(f);
    });
    clearBtn.addEventListener('click', () => {
        session++;
        reset();
    });
}
