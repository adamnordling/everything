import { button, copyText, el } from '../../core/dom';
import { READABLE, resolve, type Resolver } from './doh';
import {
    RCODES,
    RECORD_TYPES,
    isIPv4,
    isIPv6,
    normalizeHost,
    reverseName,
    type DnsRecord,
    type RecordType
} from './wire';

const CHIPS = [
    'A',
    'AAAA',
    'CNAME',
    'MX',
    'NS',
    'TXT',
    'SOA',
    'CAA',
    'SRV',
    'DS',
    'DNSKEY',
    'HTTPS',
    'PTR',
    'ALL'
] as const;
type Chip = (typeof CHIPS)[number];
const ALL_TYPES: RecordType[] = ['A', 'AAAA', 'CNAME', 'NS', 'MX', 'TXT', 'SOA', 'CAA', 'HTTPS'];

export interface Outcome {
    resolver: Resolver;
    records: DnsRecord[];
    rcode: number;
    ad: boolean;
    ms: number;
    error?: string;
    /** Set while some of the answers are still on their way. */
    isPartial?: boolean;
}

export function fmtTtl(s: number): string {
    if (s >= 86400) return `${Math.round(s / 86400)}d`;
    if (s >= 3600) return `${Math.round(s / 3600)}h`;
    if (s >= 60) return `${Math.round(s / 60)}m`;
    return `${s}s`;
}

type Answer = Awaited<ReturnType<typeof resolve>>;

/** Runs several record types against one resolver and merges the answers. `onPart` gets what has arrived so far. */
export async function runSet(
    resolver: Resolver,
    name: string,
    types: RecordType[],
    onPart?: (outcome: Outcome) => void
): Promise<Outcome> {
    const arrived: Answer[] = [];
    const settled = await Promise.allSettled(
        types.map(async t => {
            const answer = await resolve(resolver, name, RECORD_TYPES[t]);
            arrived.push(answer);
            if (arrived.length < types.length) onPart?.({ ...merge(resolver, arrived), isPartial: true });
            return answer;
        })
    );
    const ok = settled.flatMap(r => (r.status === 'fulfilled' ? [r.value] : []));
    if (!ok.length) {
        const failed = settled.find((r): r is PromiseRejectedResult => r.status === 'rejected');
        const reason: unknown = failed?.reason;
        const message = reason instanceof Error ? reason.message : 'Request failed.';
        return { resolver, records: [], rcode: -1, ad: false, ms: 0, error: message };
    }
    return merge(resolver, ok);
}

function merge(resolver: Resolver, answers: Answer[]): Outcome {
    const seen = new Set<string>();
    const records: DnsRecord[] = [];
    for (const { response } of answers) {
        for (const rec of response.answers) {
            const key = `${rec.name}|${rec.type}|${rec.data}`;
            if (!seen.has(key)) {
                seen.add(key);
                records.push(rec);
            }
        }
    }
    return {
        resolver,
        records,
        rcode: answers[0]?.response.rcode ?? -1,
        ad: answers.some(a => a.response.ad),
        ms: Math.max(...answers.map(a => a.ms))
    };
}

const chip = (text: string, tone: 'ok' | 'warn' | 'bad' | 'info'): HTMLElement =>
    el('span', `dl-pill dl-${tone}`, text);

function recordTable(records: DnsRecord[]): HTMLElement {
    const order = (t: string): number => {
        const i = (CHIPS as readonly string[]).indexOf(t);
        return i < 0 ? 99 : i;
    };
    const sorted = [...records].sort((a, b) => order(a.type) - order(b.type));
    const table = el('div', 'dl-table');
    for (const rec of sorted) {
        const row = el('div', 'dl-rec');
        const copy = button('Copy', 'dl-mini', () => {
            copyText(rec.data, copy);
        });
        row.append(
            el('span', 'dl-type font-mono', rec.type),
            el('span', 'dl-name font-mono', rec.name),
            el('span', 'dl-ttl font-mono', fmtTtl(rec.ttl)),
            el('span', 'dl-data font-mono', rec.data),
            copy
        );
        table.appendChild(row);
    }
    return table;
}

const signature = (o: Outcome): string =>
    o.records
        .map(r => `${r.type}|${r.data}`)
        .sort()
        .join('\n');

function emptyNote(o: Outcome): string {
    if (o.error) return o.error;
    if (o.rcode === 3) return 'This name does not exist (NXDOMAIN).';
    if (o.rcode === 2)
        return 'The resolver could not get an answer (SERVFAIL). The zone may be misconfigured or fail DNSSEC.';
    if (o.rcode === 5) return 'The resolver refused the query.';
    return 'The name exists but has no records of this type.';
}

function summary(o: Outcome): HTMLElement {
    const row = el('div', 'dl-chips-row');
    row.appendChild(el('span', 'dl-resolver-tag', o.resolver.name));
    if (o.error) {
        row.appendChild(chip('Failed', 'bad'));
        return row;
    }
    row.appendChild(chip(RCODES.at(o.rcode) ?? `RCODE ${o.rcode}`, o.rcode === 0 ? 'ok' : 'bad'));
    row.appendChild(chip(`${Math.round(o.ms)} ms`, 'info'));
    if (o.ad) row.appendChild(chip('DNSSEC validated', 'ok'));
    row.appendChild(chip(`${o.records.length} record${o.records.length === 1 ? '' : 's'}`, 'info'));
    if (o.isPartial) row.appendChild(chip('Asking for more…', 'info'));
    return row;
}

/** `asked` is how many resolvers were asked; some of them may not have answered yet. */
function render(out: HTMLElement, name: string, outcomes: Outcome[], asked: number): void {
    out.replaceChildren();
    const head = el('div', 'dl-result-head');
    head.appendChild(el('h3', 'dl-result-title font-mono', name));
    const all = outcomes.flatMap(o => o.records.map(r => `${r.name}\t${r.ttl}\tIN\t${r.type}\t${r.data}`));
    if (all.length > 0) {
        const copyAll = button('Copy all', 'btn-action-pill', () => {
            copyText(Array.from(new Set(all)).join('\n'), copyAll);
        });
        head.appendChild(copyAll);
    }
    out.appendChild(head);

    const isDone = outcomes.length === asked && !outcomes.some(o => o.isPartial);
    if (asked > 1 && isDone) {
        const ok = outcomes.filter(o => !o.error);
        const same = new Set(ok.map(signature)).size <= 1;
        const verdict = el('div', `dl-verdict ${same ? 'dl-ok' : 'dl-warn'}`);
        verdict.textContent = same
            ? `All ${ok.length} resolvers return the same answer.`
            : 'The resolvers disagree. That is normal for CDNs and geo-DNS, but after a DNS change it means the update has not reached every cache yet.';
        out.appendChild(verdict);
    }

    const grid = el('div', asked > 1 ? 'dl-cols' : 'dl-single');
    for (const o of outcomes) {
        const card = el('div', 'dl-card');
        card.appendChild(summary(o));
        if (o.records.length > 0) card.appendChild(recordTable(o.records));
        else if (!o.isPartial) card.appendChild(el('p', 'dl-empty', emptyNote(o)));
        grid.appendChild(card);
    }
    out.appendChild(grid);
}

export function mountLookup(host: HTMLElement, goHealth: (domain: string) => void): void {
    host.innerHTML = `
        <div class="dl-card">
            <form class="dl-form" id="dl-lk-form">
                <input id="dl-lk-input" class="dl-input font-mono" placeholder="example.com, an IP address or a URL" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Domain, IP or URL" />
                <button type="submit" class="btn-action-pill highlight">Look up</button>
            </form>
            <div class="dl-chips" id="dl-lk-types" role="group" aria-label="Record type"></div>
            <div class="dl-row">
                <label class="dl-label" for="dl-lk-resolver">RESOLVER</label>
                <select id="dl-lk-resolver" class="dl-select"></select>
                <span class="dl-hint" id="dl-lk-hint"></span>
            </div>
        </div>
        <div id="dl-lk-out"></div>`;

    const form = host.querySelector<HTMLFormElement>('#dl-lk-form');
    const input = host.querySelector<HTMLInputElement>('#dl-lk-input');
    const typesHost = host.querySelector<HTMLElement>('#dl-lk-types');
    const select = host.querySelector<HTMLSelectElement>('#dl-lk-resolver');
    const hint = host.querySelector<HTMLElement>('#dl-lk-hint');
    const out = host.querySelector<HTMLElement>('#dl-lk-out');
    if (!form || !input || !typesHost || !select || !hint || !out) return;

    select.innerHTML = [
        ...READABLE.map(r => `<option value="${r.id}">${r.name}</option>`),
        '<option value="compare">Compare all three</option>'
    ].join('');

    let type: Chip = 'A';
    const chipButtons = CHIPS.map(c => {
        const b = button(c, 'dl-type-chip', () => {
            type = c;
            chipButtons.forEach(x => x.classList.toggle('active', x === b));
            if (input.value.trim()) form.requestSubmit();
        });
        b.classList.toggle('active', c === type);
        typesHost.appendChild(b);
        return b;
    });

    const updateHint = (): void => {
        const v = input.value.trim();
        hint.textContent =
            v && (isIPv4(v) || isIPv6(v))
                ? 'IP address detected: doing a reverse lookup (PTR).'
                : select.value === 'compare'
                  ? 'Queries Cloudflare, Google and Control D at once and compares them.'
                  : 'Answers come over encrypted DNS-over-HTTPS.';
    };
    input.addEventListener('input', updateHint);
    select.addEventListener('change', updateHint);
    updateHint();

    let run = 0;
    form.addEventListener('submit', e => {
        e.preventDefault();
        const target = normalizeHost(input.value);
        if (!target) {
            out.replaceChildren(el('p', 'dl-empty dl-bad-text', 'Enter a valid domain name, IP address or URL.'));
            return;
        }
        const isIp = isIPv4(target) || isIPv6(target);
        const name = isIp ? (reverseName(target) ?? target) : target;
        const types: RecordType[] = isIp ? ['PTR'] : type === 'ALL' ? ALL_TYPES : [type];
        const resolvers = select.value === 'compare' ? READABLE : READABLE.filter(r => r.id === select.value);
        const id = ++run;
        out.replaceChildren(el('p', 'dl-empty', 'Asking…'));
        const title = isIp ? `${target}  →  ${name}` : name;
        const parts = new Map<Resolver, Outcome>();
        let frame = 0;
        /** Answers come in bursts, so they are drawn together. */
        const arrive = (outcome: Outcome): void => {
            parts.set(outcome.resolver, outcome);
            frame ||= requestAnimationFrame(() => {
                frame = 0;
                if (id !== run) return;
                const soFar = resolvers.flatMap(r => parts.get(r) ?? []);
                render(out, title, soFar, resolvers.length);
            });
        };
        const asking = resolvers.map(async r => {
            const outcome = await runSet(r, name, types, arrive);
            if (resolvers.length > 1) arrive(outcome);
            return outcome;
        });
        void Promise.all(asking).then(outcomes => {
            cancelAnimationFrame(frame);
            if (id !== run) return;
            render(out, title, outcomes, resolvers.length);
            if (!isIp) {
                const more = button('Run full health check for this domain', 'btn-action-pill', () => {
                    goHealth(target);
                });
                out.appendChild(more);
            }
        });
    });
}
