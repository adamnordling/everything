import { copyText, req } from '../../core/dom';
import {
    aggregate,
    bitsOf,
    classify,
    compressV6,
    expandV6,
    fmtCidr,
    fmtCount,
    fmtIp,
    fmtV4,
    ipv4Class,
    lastOf,
    maskOf,
    networkOf,
    parseCidr,
    parseIp,
    reverseName,
    sizeOf,
    splitBlock,
    toBinary,
    vlsm,
    type Block,
    type Cidr,
    type VlsmRequest
} from './net';
import './subnet.css';
import template from './subnetView.html?raw';

const TABS = ['calc', 'split', 'vlsm', 'agg', 'sheet'] as const;
type Tab = (typeof TABS)[number];
const SPLIT_LIMIT = 1024;
const MAX_LINES = 5000;
const EXAMPLES = [
    '192.168.1.10/24',
    '10.0.0.0/8',
    '172.16.5.4 255.255.240.0',
    '8.8.8.8/32',
    '2001:db8::/32',
    'fe80::1/64'
];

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

function buildTable(headers: string[], rows: string[][]): HTMLTableElement {
    const t = el('table', 'sn-table');
    const head = el('tr');
    headers.forEach(h => head.appendChild(el('th', '', h)));
    t.appendChild(el('thead')).appendChild(head);
    const body = el('tbody');
    for (const r of rows) {
        const tr = el('tr');
        r.forEach(c => tr.appendChild(el('td', 'font-mono', c)));
        body.appendChild(tr);
    }
    t.appendChild(body);
    return t;
}

const tsv = (headers: string[], rows: string[][]): string => [headers, ...rows].map(r => r.join('\t')).join('\n');
const blockRow = (b: Block): string[] => {
    const c = { v: b.v, n: b.n, prefix: b.prefix };
    const first = networkOf(c);
    const last = lastOf(c);
    const size = sizeOf(b.v, b.prefix);
    const usable = b.v === 4 && b.prefix < 31 ? size - 2n : size;
    const [f, l] = b.v === 4 && b.prefix < 31 ? [first + 1n, last - 1n] : [first, last];
    return [
        fmtCidr({ v: b.v, n: first }, b.prefix),
        `${fmtIp({ v: b.v, n: f })} – ${fmtIp({ v: b.v, n: l })}`,
        b.v === 4 && b.prefix < 31 ? fmtV4(last) : '—',
        fmtCount(usable)
    ];
};

let isInitialized = false;

export function initSubnetEngine(): void {
    const stage = document.getElementById('view-tool-network');
    if (!stage || isInitialized) return;
    isInitialized = true;
    if (!stage.hasChildNodes()) stage.innerHTML = template;

    const tabs = stage.querySelectorAll<HTMLButtonElement>('#sn-tabs button');
    const panes = stage.querySelectorAll<HTMLElement>('.sn-studio > [data-pane]');
    const showTab = (tab: Tab): void => {
        tabs.forEach(b => b.classList.toggle('active', b.dataset['tab'] === tab));
        panes.forEach(p => {
            p.hidden = p.dataset['pane'] !== tab;
        });
    };
    tabs.forEach(b => {
        b.addEventListener('click', () => {
            showTab(TABS.find(t => t === b.dataset['tab']) ?? 'calc');
        });
    });

    const chip = (host: HTMLElement, label: string, onClick: () => void): void => {
        const b = el('button', 'sn-chip', label);
        b.type = 'button';
        b.addEventListener('click', onClick);
        host.appendChild(b);
    };

    // --- Calculator ---
    const calcIn = req<HTMLInputElement>('#sn-calc-in', stage);
    const calcErr = req('#sn-calc-err', stage);
    const calcOut = req('#sn-calc-out', stage);
    const calcHero = req('#sn-calc-hero', stage);
    const calcRows = req('#sn-calc-rows', stage);
    const calcBin = req('#sn-calc-bin', stage);
    const containsIn = req<HTMLInputElement>('#sn-contains-in', stage);
    const containsOut = req('#sn-contains-out', stage);
    let current: Cidr | null = null;

    const copyable = (value: string): HTMLElement => {
        const dd = el('dd', 'font-mono', value);
        dd.title = 'Click to copy';
        dd.addEventListener('click', () => {
            copyText(value);
        });
        return dd;
    };

    const binaryView = (c: Cidr): HTMLElement => {
        const bits = bitsOf(c.v);
        const wrap = el('div', 'sn-bin');
        const line = (label: string, n: bigint, split: number | null): void => {
            const row = el('div', 'sn-bin-row');
            row.appendChild(el('span', 'sn-bin-label', label));
            const s = toBinary(n, bits);
            const code = el('code', 'font-mono');
            const group = c.v === 4 ? 8 : 16;
            for (let i = 0; i < bits; i += group) {
                const g = el('span', 'sn-bin-group');
                for (let j = i; j < i + group; j++) {
                    g.appendChild(el('b', split !== null && j < split ? 'is-net' : 'is-host', s[j]));
                }
                code.appendChild(g);
            }
            row.appendChild(code);
            wrap.appendChild(row);
        };
        line('Address', c.n, c.prefix);
        line('Mask', maskOf(c.v, c.prefix), null);
        line('Network', networkOf(c), c.prefix);
        const legend = el('p', 'sn-hint');
        legend.append(
            el('b', 'is-net', 'Network bits'),
            ` (${c.prefix})  ·  `,
            el('b', 'is-host', 'Host bits'),
            ` (${bits - c.prefix})`
        );
        wrap.appendChild(legend);
        return wrap;
    };

    const rowsFor = (c: Cidr): [string, string][] => {
        const net = networkOf(c);
        const last = lastOf(c);
        const size = sizeOf(c.v, c.prefix);
        const kind = classify(c);
        const rows: [string, string][] = [];
        if (c.v === 4) {
            const p31 = c.prefix >= 31;
            rows.push(
                ['Subnet mask', fmtV4(maskOf(4, c.prefix))],
                ['Wildcard mask', fmtV4(maskOf(4, c.prefix) ^ 0xffffffffn)],
                ['Network address', fmtV4(net)]
            );
            rows.push(['Broadcast address', p31 ? 'None (point-to-point /31 or single host)' : fmtV4(last)]);
            rows.push(
                ['First usable host', fmtV4(p31 ? net : net + 1n)],
                ['Last usable host', fmtV4(p31 ? last : last - 1n)]
            );
            rows.push(
                ['Total addresses', fmtCount(size)],
                ['Usable hosts', fmtCount(c.prefix === 32 ? 1n : c.prefix === 31 ? 2n : size - 2n)]
            );
            rows.push(
                ['Address class', ipv4Class(c.n)],
                ['Address type', kind.note ? `${kind.name} · ${kind.note}` : kind.name]
            );
            rows.push(['Hex', `0x${c.n.toString(16).padStart(8, '0').toUpperCase()}`], ['Integer', c.n.toString()]);
            rows.push(['Reverse DNS (PTR)', reverseName(c)], ['Reverse zone', reverseName({ v: 4, n: net }, c.prefix)]);
            rows.push(
                ['IPv4-mapped IPv6', `::ffff:${fmtV4(c.n)}`],
                ['6to4 prefix', `2002:${(c.n >> 16n).toString(16)}:${(c.n & 0xffffn).toString(16)}::/48`]
            );
        } else {
            rows.push(
                ['Compressed', compressV6(c.n)],
                ['Expanded', expandV6(c.n)],
                ['Network address', compressV6(net)]
            );
            rows.push(['First address', compressV6(net)], ['Last address', compressV6(last)]);
            rows.push(['Total addresses', fmtCount(size)]);
            if (c.prefix <= 64) rows.push(['/64 subnets inside', fmtCount(1n << BigInt(64 - c.prefix))]);
            rows.push(['Address type', kind.note ? `${kind.name} · ${kind.note}` : kind.name]);
            rows.push(['Integer', c.n.toString()], ['Hex', `0x${c.n.toString(16).padStart(32, '0')}`]);
            rows.push(['Reverse DNS (PTR)', reverseName(c)], ['Reverse zone', reverseName({ v: 6, n: net }, c.prefix)]);
        }
        return rows;
    };

    const renderCalc = (): void => {
        const text = calcIn.value.trim();
        calcErr.textContent = '';
        current = null;
        if (!text) {
            calcOut.hidden = true;
            return;
        }
        const r = parseCidr(text);
        if (!r.ok) {
            calcErr.textContent = r.error;
            calcOut.hidden = true;
            return;
        }
        const c = r.value;
        current = c;
        calcOut.hidden = false;
        const bits = bitsOf(c.v);
        const net = networkOf(c);
        calcHero.replaceChildren();
        const head = el('div', 'sn-hero-line');
        head.append(
            el('span', 'sn-big font-mono', fmtCidr({ v: c.v, n: net }, c.prefix)),
            el('span', 'sn-tag', `IPv${c.v}`)
        );
        const assumedNote = c.assumed ? ` · No prefix given, assuming /${c.prefix}` : '';
        const sub = el(
            'p',
            'sn-hint',
            `${fmtCount(sizeOf(c.v, c.prefix))} addresses · ${fmtIp(c)} is ${c.n === net ? 'the network address' : 'a host inside this network'}${assumedNote}`
        );
        const bar = el('div', 'sn-bitbar');
        const netFill = el('i');
        netFill.style.width = `${(c.prefix / bits) * 100}%`;
        bar.appendChild(netFill);
        calcHero.append(head, sub, bar);

        calcRows.replaceChildren();
        for (const [k, v] of rowsFor(c)) {
            const row = el('div', 'sn-row');
            row.append(el('dt', '', k), copyable(v));
            calcRows.appendChild(row);
        }
        calcBin.replaceChildren(binaryView(c));
        renderContains();
    };

    const renderContains = (): void => {
        const text = containsIn.value.trim();
        containsOut.className = 'sn-verdict';
        if (!text || !current) {
            containsOut.textContent = '';
            return;
        }
        const ip = parseIp(text);
        if (!ip) {
            containsOut.textContent = 'Not a valid IP address.';
            return;
        }
        if (ip.v !== current.v) {
            containsOut.textContent = `That is an IPv${ip.v} address; this network is IPv${current.v}.`;
            return;
        }
        const inside = ip.n >= networkOf(current) && ip.n <= lastOf(current);
        containsOut.textContent = inside
            ? `✓ ${fmtIp(ip)} is inside ${fmtCidr({ v: current.v, n: networkOf(current) }, current.prefix)}`
            : `✗ ${fmtIp(ip)} is outside this network`;
        containsOut.classList.add(inside ? 'is-yes' : 'is-no');
    };

    EXAMPLES.forEach(e => {
        chip(req('#sn-calc-examples', stage), e, () => {
            calcIn.value = e;
            renderCalc();
        });
    });
    calcIn.addEventListener('input', debounce(renderCalc, 100));
    containsIn.addEventListener('input', renderContains);

    // --- Split ---
    const spIn = req<HTMLInputElement>('#sn-sp-in', stage);
    const spPrefix = req<HTMLInputElement>('#sn-sp-prefix', stage);
    const spErr = req('#sn-sp-err', stage);
    const spCard = req('#sn-sp-card', stage);
    const spSum = req('#sn-sp-sum', stage);
    const spOut = req('#sn-sp-out', stage);
    const spCopy = req('#sn-sp-copy', stage);
    const spQuick = req('#sn-sp-quick', stage);
    let spText = '';

    const renderSplit = (): void => {
        spErr.textContent = '';
        spCard.hidden = true;
        if (!spIn.value.trim()) return;
        const r = parseCidr(spIn.value);
        if (!r.ok) {
            spErr.textContent = r.error;
            return;
        }
        const c = r.value;
        const bits = bitsOf(c.v);
        if (spPrefix.value === '') spPrefix.value = String(Math.min(bits, c.prefix + 1));
        const np = Math.floor(Number(spPrefix.value));
        if (!Number.isFinite(np) || np < c.prefix || np > bits) {
            spErr.textContent = `New prefix must be between /${c.prefix} and /${bits}.`;
            return;
        }
        const parent: Block = { v: c.v, n: networkOf(c), prefix: c.prefix };
        const { blocks, total } = splitBlock(parent, np, SPLIT_LIMIT);
        const headers = ['Subnet', 'Usable range', 'Broadcast', 'Usable hosts'];
        const rows = blocks.map(blockRow);
        spOut.replaceChildren(buildTable(headers, rows));
        spText = tsv(headers, rows);
        spSum.textContent = `${fmtCount(total)} × /${np} SUBNETS OF ${fmtCount(sizeOf(c.v, np))} ADDRESSES${total > BigInt(SPLIT_LIMIT) ? ` · SHOWING FIRST ${SPLIT_LIMIT}` : ''}`;
        spCard.hidden = false;
        spQuick.replaceChildren();
        for (const n of [2, 4, 8, 16, 64, 256]) {
            const target = c.prefix + Math.log2(n);
            if (target <= bits)
                chip(spQuick, `÷ ${n}`, () => {
                    spPrefix.value = String(target);
                    renderSplit();
                });
        }
    };
    spIn.addEventListener('input', () => {
        spPrefix.value = '';
        renderSplit();
    });
    spPrefix.addEventListener('input', renderSplit);
    spCopy.addEventListener('click', () => {
        copyText(spText, spCopy);
    });

    // --- VLSM ---
    const vlIn = req<HTMLInputElement>('#sn-vl-in', stage);
    const vlReqs = req<HTMLTextAreaElement>('#sn-vl-reqs', stage);
    const vlErr = req('#sn-vl-err', stage);
    const vlCard = req('#sn-vl-card', stage);
    const vlSum = req('#sn-vl-sum', stage);
    const vlOut = req('#sn-vl-out', stage);
    const vlCopy = req('#sn-vl-copy', stage);
    let vlText = '';

    const renderVlsm = (): void => {
        vlErr.textContent = '';
        vlCard.hidden = true;
        if (!vlIn.value.trim() || !vlReqs.value.trim()) return;
        const r = parseCidr(vlIn.value);
        if (!r.ok) {
            vlErr.textContent = r.error;
            return;
        }
        if (r.value.v !== 4) {
            vlErr.textContent =
                'VLSM planning supports IPv4. For IPv6 use the Split tab (every subnet is normally a /64).';
            return;
        }
        const reqs: VlsmRequest[] = [];
        for (const [i, line] of vlReqs.value.split(/\r?\n/).entries()) {
            if (!line.trim()) continue;
            const m = /^(.*?)[\s,;:=]+(\d+)\s*$/.exec(line.trim());
            const hosts = m ? Number(m[2]) : NaN;
            if (!m || hosts < 1 || hosts > 4294967294) {
                vlErr.textContent = `Line ${i + 1}: use "name, hosts" with at least 1 host.`;
                return;
            }
            reqs.push({ name: m[1].trim() || `Subnet ${reqs.length + 1}`, hosts });
            if (reqs.length > 500) {
                vlErr.textContent = 'Up to 500 subnets are supported.';
                return;
            }
        }
        const res = vlsm({ v: 4, n: networkOf(r.value), prefix: r.value.prefix }, reqs);
        if (!res.ok) {
            vlErr.textContent = res.error;
            return;
        }
        const headers = ['Name', 'Needed', 'Subnet', 'Mask', 'Usable range', 'Broadcast', 'Usable'];
        const rows = res.rows.map(x => {
            const b = blockRow(x.block);
            return [x.name, String(x.hosts), b[0], fmtV4(maskOf(4, x.block.prefix)), b[1], b[2], b[3]];
        });
        vlOut.replaceChildren(buildTable(headers, rows));
        vlText = tsv(headers, rows);
        const used = res.rows.reduce((n, x) => n + sizeOf(4, x.block.prefix), 0n);
        const total = sizeOf(4, r.value.prefix);
        const pct = Number((used * 1000n) / total) / 10;
        vlSum.textContent = `${pct}% USED · ${res.freeFrom === null ? 'NO FREE SPACE LEFT' : `${fmtCount(res.freeCount)} FREE FROM ${fmtV4(res.freeFrom)}`}`;
        vlCard.hidden = false;
    };
    const renderVlsmSoon = debounce(renderVlsm, 150);
    vlIn.addEventListener('input', renderVlsmSoon);
    vlReqs.addEventListener('input', renderVlsmSoon);
    vlCopy.addEventListener('click', () => {
        copyText(vlText, vlCopy);
    });

    // --- Aggregate ---
    const agIn = req<HTMLTextAreaElement>('#sn-ag-in', stage);
    const agOut = req<HTMLTextAreaElement>('#sn-ag-out', stage);
    const agSum = req('#sn-ag-sum', stage);
    const agNotes = req('#sn-ag-notes', stage);
    const agCopy = req('#sn-ag-copy', stage);

    const renderAgg = (): void => {
        agNotes.replaceChildren();
        const note = (text: string, cls = ''): void => {
            agNotes.appendChild(el('p', `sn-note ${cls}`.trim(), text));
        };
        const intervals: Record<4 | 6, [bigint, bigint][]> = { 4: [], 6: [] };
        const inputs: { label: string; v: 4 | 6; s: bigint; e: bigint }[] = [];
        const lines = agIn.value.split(/\r?\n/).filter(l => l.trim() !== '');
        if (lines.length > MAX_LINES) {
            agOut.value = '';
            agSum.textContent = 'RESULT';
            note(`Up to ${MAX_LINES.toLocaleString('en-US')} lines are supported.`, 'is-bad');
            return;
        }
        lines.forEach((raw, i) => {
            const line = raw.trim();
            const range = /^(\S+)\s*(?:-|–|to)\s*(\S+)$/i.exec(line);
            const a = range ? parseIp(range[1]) : null;
            const b = range ? parseIp(range[2]) : null;
            if (range && a && b && a.v === b.v && a.n <= b.n) {
                intervals[a.v].push([a.n, b.n]);
                inputs.push({ label: line, v: a.v, s: a.n, e: b.n });
                return;
            }
            const r = parseCidr(line);
            if (r.ok && !range) {
                const c = r.value;
                const s = networkOf(c);
                const e = lastOf(c);
                if (c.assumed) {
                    // A bare IP means a single host here, not the calculator's default.
                    intervals[c.v].push([c.n, c.n]);
                    inputs.push({ label: line, v: c.v, s: c.n, e: c.n });
                } else {
                    intervals[c.v].push([s, e]);
                    inputs.push({ label: line, v: c.v, s, e });
                }
                return;
            }
            note(`Line ${i + 1} ignored: "${line.slice(0, 60)}" is not a valid CIDR, IP or range.`, 'is-bad');
        });
        const out: string[] = [];
        for (const v of [4, 6] as const) {
            if (intervals[v].length)
                for (const b of aggregate(v, intervals[v])) out.push(fmtCidr({ v, n: b.n }, b.prefix));
        }
        agOut.value = out.join('\n');
        agSum.textContent = inputs.length
            ? `${inputs.length} INPUT${inputs.length === 1 ? '' : 'S'} → ${out.length} BLOCK${out.length === 1 ? '' : 'S'}`
            : 'RESULT';
        // Report inputs that are fully swallowed by another input.
        inputs.forEach((a, i) => {
            const cover = inputs.find(
                (b, j) => j !== i && b.v === a.v && b.s <= a.s && b.e >= a.e && (b.s < a.s || b.e > a.e || j < i)
            );
            if (cover) note(`${a.label} is already covered by ${cover.label}.`);
        });
    };
    agIn.addEventListener('input', debounce(renderAgg, 150));
    agCopy.addEventListener('click', () => {
        copyText(agOut.value, agCopy);
    });

    // --- Cheat sheet ---
    const sheetHeaders = ['Prefix', 'Subnet mask', 'Wildcard', 'Addresses', 'Usable hosts'];
    const sheetRows = Array.from({ length: 33 }, (_, p) => {
        const size = sizeOf(4, p);
        return [
            `/${p}`,
            fmtV4(maskOf(4, p)),
            fmtV4(maskOf(4, p) ^ 0xffffffffn),
            size.toLocaleString('en-US'),
            (p === 32 ? 1n : p === 31 ? 2n : size - 2n).toLocaleString('en-US')
        ];
    });
    req('#sn-sheet', stage).replaceChildren(buildTable(sheetHeaders, sheetRows));

    showTab('calc');
}
