import { copyText, req } from '../../core/dom';
import {
    ACTIONS,
    DIFF_MAX_LINES,
    diffLines,
    formatDuration,
    lorem,
    textStats,
    type LoremFormat,
    type LoremUnit
} from './text';
import template from './textView.html?raw';
import './text.css';

const PREFS_KEY = 'everything_text_v1';
const TABS = ['count', 'lorem', 'convert', 'diff'] as const;
type Tab = (typeof TABS)[number];

const LIMITS: [string, number][] = [
    ['X / Twitter post', 280],
    ['SMS (1 segment)', 160],
    ['Meta title', 60],
    ['Meta description', 160],
    ['Instagram caption', 2200],
    ['LinkedIn post', 3000]
];

interface Prefs {
    tab: Tab;
    n: number;
    unit: LoremUnit;
    fmt: LoremFormat;
    classic: boolean;
}

const DEFAULTS: Prefs = { tab: 'count', n: 3, unit: 'paragraphs', fmt: 'text', classic: true };

function loadPrefs(): Prefs {
    try {
        const r: unknown = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null');
        if (typeof r !== 'object' || r === null) return { ...DEFAULTS };
        const o = r as Record<string, unknown>;
        const tab = TABS.find(t => t === o['tab']) ?? DEFAULTS.tab;
        const unit = o['unit'] === 'sentences' || o['unit'] === 'words' ? o['unit'] : 'paragraphs';
        const fmt = o['fmt'] === 'html' || o['fmt'] === 'list' ? o['fmt'] : 'text';
        const n =
            typeof o['n'] === 'number' && Number.isFinite(o['n'])
                ? Math.max(1, Math.min(200, Math.round(o['n'])))
                : DEFAULTS.n;
        return { tab, n, unit, fmt, classic: o['classic'] !== false };
    } catch {
        return { ...DEFAULTS };
    }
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

function debounce(fn: () => void, ms: number): () => void {
    let t: number | undefined;
    return (): void => {
        window.clearTimeout(t);
        t = window.setTimeout(fn, ms);
    };
}

let isInitialized = false;

export function initTextToolkit(): void {
    const stage = document.getElementById('view-tool-text');
    if (!stage || isInitialized) return;
    isInitialized = true;
    if (!stage.hasChildNodes()) stage.innerHTML = template;

    const prefs = loadPrefs();
    const save = (): void => {
        try {
            localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
        } catch {
            // Storage unavailable.
        }
    };

    const tabs = stage.querySelectorAll<HTMLButtonElement>('#tx-tabs button');
    const panes = stage.querySelectorAll<HTMLElement>('[data-pane]');
    const showTab = (tab: Tab): void => {
        prefs.tab = tab;
        tabs.forEach(b => b.classList.toggle('active', b.dataset['tab'] === tab));
        panes.forEach(p => {
            p.hidden = p.dataset['pane'] !== tab;
        });
        save();
    };
    tabs.forEach(b => {
        b.addEventListener('click', () => {
            showTab(TABS.find(t => t === b.dataset['tab']) ?? 'count');
        });
    });

    // --- Counter ---
    const countIn = req<HTMLTextAreaElement>('#tx-count-in', stage);
    const statsEl = req('#tx-stats', stage);
    const limitsEl = req('#tx-limits', stage);
    const kwEl = req('#tx-keywords', stage);
    const n = (v: number): string => v.toLocaleString('en-US');

    const renderCount = (): void => {
        const text = countIn.value;
        const s = textStats(text);
        const cells: [string, string][] = [
            ['Words', n(s.words)],
            ['Characters', n(s.chars)],
            ['No spaces', n(s.charsNoSpaces)],
            ['Sentences', n(s.sentences)],
            ['Paragraphs', n(s.paragraphs)],
            ['Lines', n(s.lines)],
            ['Unique words', n(s.unique)],
            ['Avg word length', s.avgWord.toFixed(1)],
            ['Reading time', formatDuration(s.readMin)],
            ['Speaking time', formatDuration(s.speakMin)],
            ['Size', `${n(s.bytes)} bytes`],
            ['Longest word', s.longest || '—']
        ];
        statsEl.replaceChildren(
            ...cells.map(([k, v]) => {
                const c = el('div', 'tx-stat');
                c.append(el('strong', 'font-mono', v), el('span', '', k));
                return c;
            })
        );
        limitsEl.replaceChildren(
            ...LIMITS.map(([name, max]) => {
                const row = el('div', 'tx-limit');
                const over = s.chars > max;
                const head = el('div', 'tx-limit-head');
                head.append(
                    el('span', '', name),
                    el('span', `font-mono${over ? ' is-over' : ''}`, `${n(s.chars)} / ${n(max)}`)
                );
                const bar = el('div', 'tx-bar-track');
                const fill = el('i', over ? 'is-over' : '');
                fill.style.width = `${Math.min(100, (s.chars / max) * 100)}%`;
                bar.appendChild(fill);
                row.append(head, bar);
                return row;
            })
        );
        if (s.keywords.length === 0)
            kwEl.replaceChildren(el('p', 'tx-muted', 'Keywords appear once you add some text.'));
        else {
            const top = s.keywords[0].count;
            kwEl.replaceChildren(
                ...s.keywords.map(k => {
                    const row = el('div', 'tx-kw');
                    const bar = el('i');
                    bar.style.width = `${(k.count / top) * 100}%`;
                    row.append(
                        el('span', '', k.word),
                        el('span', 'font-mono', `${k.count} · ${((k.count / s.words) * 100).toFixed(1)}%`),
                        bar
                    );
                    return row;
                })
            );
        }
    };
    const renderCountSoon = debounce(renderCount, 120);
    countIn.addEventListener('input', renderCountSoon);
    req('#tx-count-clear', stage).addEventListener('click', () => {
        countIn.value = '';
        renderCount();
    });
    req('#tx-count-paste', stage).addEventListener('click', () => {
        navigator.clipboard
            .readText()
            .then(t => {
                countIn.value = t.slice(0, countIn.maxLength);
                renderCount();
            })
            .catch(() => {
                countIn.focus();
            });
    });

    // --- Lorem ---
    const loN = req<HTMLInputElement>('#tx-lo-n', stage);
    const loUnit = req<HTMLSelectElement>('#tx-lo-unit', stage);
    const loFmt = req<HTMLSelectElement>('#tx-lo-fmt', stage);
    const loStart = req<HTMLInputElement>('#tx-lo-start', stage);
    const loOut = req<HTMLTextAreaElement>('#tx-lo-out', stage);
    const loInfo = req('#tx-lo-info', stage);
    loN.value = String(prefs.n);
    loUnit.value = prefs.unit;
    loFmt.value = prefs.fmt;
    loStart.checked = prefs.classic;

    const renderLorem = (): void => {
        loOut.value = lorem(prefs.n, prefs.unit, prefs.fmt, prefs.classic);
        const s = textStats(loOut.value);
        loInfo.textContent = `${n(s.words)} WORDS · ${n(loOut.value.length)} CHARACTERS`;
    };
    const readLorem = (): void => {
        prefs.n = Math.max(1, Math.min(prefs.unit === 'words' ? 2000 : 200, Math.floor(Number(loN.value) || 1)));
        prefs.unit = loUnit.value === 'sentences' || loUnit.value === 'words' ? loUnit.value : 'paragraphs';
        prefs.fmt = loFmt.value === 'html' || loFmt.value === 'list' ? loFmt.value : 'text';
        prefs.classic = loStart.checked;
        save();
        renderLorem();
    };
    [loN, loUnit, loFmt, loStart].forEach(i => {
        i.addEventListener('input', readLorem);
    });
    loN.addEventListener('blur', () => {
        loN.value = String(prefs.n);
    });
    req('#tx-lo-regen', stage).addEventListener('click', renderLorem);
    const loCopy = req('#tx-lo-copy', stage);
    loCopy.addEventListener('click', () => {
        copyText(loOut.value, loCopy);
    });

    // --- Convert & clean ---
    const cvIn = req<HTMLTextAreaElement>('#tx-cv-in', stage);
    const cvOut = req<HTMLTextAreaElement>('#tx-cv-out', stage);
    const cvLabel = req('#tx-cv-label', stage);
    const cvActions = req('#tx-cv-actions', stage);
    for (const group of Array.from(new Set(ACTIONS.map(a => a.group)))) {
        const wrap = el('div', 'tx-action-group');
        wrap.appendChild(el('span', 'tx-label-top', group.toUpperCase()));
        const row = el('div', 'tx-action-row');
        for (const a of ACTIONS.filter(x => x.group === group)) {
            const b = el('button', 'btn-action-pill', a.label);
            b.type = 'button';
            b.addEventListener('click', () => {
                cvOut.value = a.run(cvIn.value);
                cvLabel.textContent = `RESULT · ${a.label}`;
            });
            row.appendChild(b);
        }
        wrap.appendChild(row);
        cvActions.appendChild(wrap);
    }
    req('#tx-cv-clear', stage).addEventListener('click', () => {
        cvIn.value = '';
        cvOut.value = '';
        cvLabel.textContent = 'RESULT';
    });
    req('#tx-cv-use', stage).addEventListener('click', () => {
        if (cvOut.value) cvIn.value = cvOut.value;
    });
    const cvCopy = req('#tx-cv-copy', stage);
    cvCopy.addEventListener('click', () => {
        copyText(cvOut.value, cvCopy);
    });

    // --- Diff ---
    const dfA = req<HTMLTextAreaElement>('#tx-df-a', stage);
    const dfB = req<HTMLTextAreaElement>('#tx-df-b', stage);
    const dfWs = req<HTMLInputElement>('#tx-df-ws', stage);
    const dfCase = req<HTMLInputElement>('#tx-df-case', stage);
    const dfOnly = req<HTMLInputElement>('#tx-df-only', stage);
    const dfOut = req('#tx-df-out', stage);
    const dfSum = req('#tx-df-sum', stage);

    const renderDiff = (): void => {
        const a = dfA.value === '' ? [] : dfA.value.split(/\r\n|\r|\n/);
        const b = dfB.value === '' ? [] : dfB.value.split(/\r\n|\r|\n/);
        if (a.length === 0 && b.length === 0) {
            dfSum.textContent = 'DIFFERENCES';
            dfOut.replaceChildren(el('p', 'tx-muted', 'Paste two versions of a text to compare them line by line.'));
            return;
        }
        if (a.length > DIFF_MAX_LINES || b.length > DIFF_MAX_LINES) {
            dfSum.textContent = 'DIFFERENCES';
            dfOut.replaceChildren(
                el('p', 'tx-muted', `Each side is limited to ${n(DIFF_MAX_LINES)} lines for the comparison.`)
            );
            return;
        }
        const norm = (s: string): string => {
            let r = dfWs.checked ? s.replace(/\s+/g, ' ').trim() : s;
            if (dfCase.checked) r = r.toLowerCase();
            return r;
        };
        const rows = diffLines(a, b, norm);
        const added = rows.filter(r => r.type === 'add').length;
        const removed = rows.filter(r => r.type === 'del').length;
        dfSum.textContent = added + removed === 0 ? 'IDENTICAL' : `+${n(added)} ADDED · −${n(removed)} REMOVED`;
        const shown = (dfOnly.checked ? rows.filter(r => r.type !== 'same') : rows).slice(0, 5000);
        const frag = document.createDocumentFragment();
        for (const r of shown) {
            const line = el('div', `tx-dl is-${r.type}`);
            line.append(
                el('span', 'tx-dn', r.a === null ? '' : String(r.a)),
                el('span', 'tx-dn', r.b === null ? '' : String(r.b)),
                el('span', 'tx-ds', r.type === 'add' ? '+' : r.type === 'del' ? '−' : ''),
                el('span', 'tx-dt', r.text)
            );
            frag.appendChild(line);
        }
        dfOut.replaceChildren(frag);
    };
    const renderDiffSoon = debounce(renderDiff, 200);
    [dfA, dfB].forEach(i => {
        i.addEventListener('input', renderDiffSoon);
    });
    [dfWs, dfCase, dfOnly].forEach(i => {
        i.addEventListener('change', renderDiff);
    });

    showTab(prefs.tab);
    renderCount();
    renderLorem();
    renderDiff();
}
