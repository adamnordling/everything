import { debounce } from '../../core/dom';
import { inferColumnType, type ColumnType } from './parsers';

const PAGE_SIZE = 100;
const MAX_COLS = 200;
const MAX_CELL = 500;
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export interface TableOptions {
    header: string[];
    rows: string[][];
    /** Rows whose cell count differs from this are flagged as malformed. */
    expectedCols: number;
}

export function mountTable(host: HTMLElement, opts: TableOptions): void {
    const { rows, expectedCols } = opts;
    let colCount = opts.header.length;
    for (let i = 0; i < Math.min(rows.length, 2000); i++) colCount = Math.max(colCount, (rows[i] as string[]).length);
    colCount = Math.min(colCount, MAX_COLS);
    const header = Array.from({ length: colCount }, (_, c) => opts.header[c] || `Column ${c + 1}`);
    const types: ColumnType[] = header.map((_, c) => inferColumnType(rows.slice(0, 1000).map(r => r[c] ?? '')));

    let query = '';
    let sortCol = -1;
    let sortDir = 1;
    let page = 0;
    let view: number[] = rows.map((_, i) => i);

    host.replaceChildren();
    const toolbar = document.createElement('div');
    toolbar.className = 'fv-table-bar';
    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'input-field fv-search';
    search.placeholder = 'Filter rows…';
    search.setAttribute('aria-label', 'Filter rows');
    const count = document.createElement('span');
    count.className = 'fv-count font-mono';
    const pager = document.createElement('div');
    pager.className = 'fv-pager';
    const prev = document.createElement('button');
    const next = document.createElement('button');
    for (const [b, t] of [
        [prev, '‹'],
        [next, '›']
    ] as const) {
        b.type = 'button';
        b.className = 'btn-action-pill';
        b.textContent = t;
    }
    const pageLabel = document.createElement('span');
    pageLabel.className = 'font-mono';
    pager.append(prev, pageLabel, next);
    toolbar.append(search, count, pager);

    const scroll = document.createElement('div');
    scroll.className = 'fv-table-scroll';
    const table = document.createElement('table');
    table.className = 'fv-table';
    const thead = document.createElement('thead');
    const tbody = document.createElement('tbody');
    table.append(thead, tbody);
    scroll.appendChild(table);
    host.append(toolbar, scroll);

    const buildHead = (): void => {
        const tr = document.createElement('tr');
        const idx = document.createElement('th');
        idx.textContent = '#';
        idx.className = 'fv-idx';
        tr.appendChild(idx);
        header.forEach((h, c) => {
            const th = document.createElement('th');
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'fv-th-btn';
            const name = document.createElement('span');
            name.textContent = h.length > 60 ? `${h.slice(0, 60)}…` : h;
            const badge = document.createElement('em');
            badge.textContent = c === sortCol ? (sortDir === 1 ? '▲' : '▼') : (types[c] as ColumnType);
            btn.append(name, badge);
            btn.addEventListener('click', () => {
                sortDir = sortCol === c ? -sortDir : 1;
                sortCol = c;
                applySort();
                page = 0;
                renderAll();
            });
            th.appendChild(btn);
            tr.appendChild(th);
        });
        thead.replaceChildren(tr);
    };

    const applySort = (): void => {
        if (sortCol < 0) return;
        const val = (i: number): string => (rows[i] as string[])[sortCol] ?? '';
        if (types[sortCol] === 'number') {
            // Read once per row: a sort compares each row many times
            const numbers = new Float64Array(rows.length);
            for (const i of view) numbers[i] = parseFloat(val(i).replace(',', '.'));
            view.sort((a, b) => ((numbers[a] as number) - (numbers[b] as number) || 0) * sortDir);
            return;
        }
        view.sort((a, b) => collator.compare(val(a), val(b)) * sortDir);
    };

    const renderPage = (): void => {
        const pages = Math.max(1, Math.ceil(view.length / PAGE_SIZE));
        page = Math.min(page, pages - 1);
        const frag = document.createDocumentFragment();
        for (const i of view.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)) {
            const r = rows[i] as string[];
            const tr = document.createElement('tr');
            if (r.length !== expectedCols) tr.className = 'fv-bad';
            const idx = document.createElement('td');
            idx.className = 'fv-idx';
            idx.textContent = String(i + 1);
            tr.appendChild(idx);
            for (let c = 0; c < colCount; c++) {
                const td = document.createElement('td');
                const v = r[c] ?? '';
                td.textContent = v.length > MAX_CELL ? `${v.slice(0, MAX_CELL)}…` : v;
                if (types[c] === 'number') td.className = 'fv-num';
                tr.appendChild(td);
            }
            frag.appendChild(tr);
        }
        tbody.replaceChildren(frag);
        pageLabel.textContent = `${page + 1} / ${pages}`;
        prev.disabled = page === 0;
        next.disabled = page >= pages - 1;
        count.textContent = `${view.length.toLocaleString('en-US')} of ${rows.length.toLocaleString('en-US')} rows · ${colCount} cols`;
    };

    const renderAll = (): void => {
        buildHead();
        renderPage();
    };

    const filterRows = (): void => {
        query = search.value.trim().toLowerCase();
        view = [];
        for (let i = 0; i < rows.length; i++) {
            if (query === '' || (rows[i] as string[]).some(c => c.toLowerCase().includes(query))) view.push(i);
        }
        applySort();
        page = 0;
        renderPage();
    };
    search.addEventListener('input', debounce(filterRows, 150));
    prev.addEventListener('click', () => {
        page--;
        renderPage();
        scroll.scrollTop = 0;
    });
    next.addEventListener('click', () => {
        page++;
        renderPage();
        scroll.scrollTop = 0;
    });
    renderAll();
}
