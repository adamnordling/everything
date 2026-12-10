import { copyText, req } from '../../core/dom';
import { button, el, wait } from '../randomizer/ui';
import { RESOLVERS, ping, type Resolver } from './doh';

const POPULAR = ['google.com', 'wikipedia.org', 'cloudflare.com', 'github.com', 'amazon.com'];
const COLD_PARENTS = ['wikipedia.org', 'github.com', 'mozilla.org'];

interface Lane {
    resolver: Resolver;
    cached: number[];
    cold: number[];
    fails: number;
    row: HTMLElement;
    fill: HTMLElement;
    label: HTMLElement;
}

const median = (a: number[]): number | null => {
    if (a.length === 0) return null;
    const s = [...a].sort((x, y) => x - y);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 === 1 ? (s.at(mid) ?? 0) : ((s.at(mid - 1) ?? 0) + (s.at(mid) ?? 0)) / 2;
};

/** Median absolute deviation: how much latency wobbles around the typical value. */
const jitter = (a: number[]): number | null => {
    const m = median(a);
    return m === null ? null : median(a.map(v => Math.abs(v - m)));
};

const ms = (v: number | null): string => (v === null ? 'n/a' : `${v < 10 ? v.toFixed(1) : Math.round(v)} ms`);
const score = (l: Lane): number => {
    const c = median(l.cached);
    const k = median(l.cold);
    if (c === null) return Number.POSITIVE_INFINITY;
    return k === null ? c : c * 0.6 + k * 0.4;
};
const rand = (): string => Math.random().toString(36).slice(2, 10);

export function mountRace(host: HTMLElement): void {
    host.innerHTML = `
        <div class="dn-card dn-race-intro">
            <div>
                <h3 class="dn-result-title">Which DNS is fastest for you?</h3>
                <p class="dn-hint">Races ${RESOLVERS.length} public resolvers from your own connection using encrypted DNS. Each one answers the same questions for popular sites (cached) and for names nobody has asked yet (uncached, so it has to ask the internet).</p>
            </div>
            <div class="dn-race-actions"></div>
        </div>
        <div class="dn-card"><div class="dn-status font-mono" id="dn-race-status">Ready when you are.</div><div class="dn-lanes" id="dn-lanes"></div></div>
        <div id="dn-race-out"></div>`;
    const actions = req('.dn-race-actions', host);
    const status = req('#dn-race-status', host);
    const lanesHost = req('#dn-lanes', host);
    const out = req('#dn-race-out', host);

    const start = button('Start the race', 'btn-action-pill highlight', () => void race());
    const stop = button('Stop', 'btn-action-pill', () => ctrl?.abort());
    stop.hidden = true;
    actions.append(start, stop);

    let ctrl: AbortController | null = null;

    const makeLanes = (): Lane[] => {
        lanesHost.replaceChildren();
        return RESOLVERS.map(resolver => {
            const row = el('div', 'dn-lane');
            const name = el('span', 'dn-lane-name', resolver.name);
            const track = el('div', 'dn-track');
            const fill = el('div', 'dn-fill');
            const label = el('span', 'dn-lane-ms font-mono', '…');
            track.appendChild(fill);
            row.append(name, track, label);
            lanesHost.appendChild(row);
            return { resolver, cached: [], cold: [], fails: 0, row, fill, label };
        });
    };

    const refresh = (lanes: Lane[]): void => {
        const scored = lanes.filter(l => Number.isFinite(score(l)));
        const best = Math.min(...scored.map(score));
        lanes.forEach(l => {
            const s = score(l);
            const m = median(l.cached);
            l.fill.style.width = Number.isFinite(s) ? `${Math.max(6, (best / s) * 100)}%` : '4%';
            l.label.textContent = m === null ? (l.fails > 0 ? 'failed' : '…') : ms(m);
        });
        [...lanes]
            .sort((a, b) => score(a) - score(b))
            .forEach((l, i) => {
                l.row.style.order = String(i);
                l.row.classList.toggle('dn-leader', i === 0 && Number.isFinite(score(l)));
            });
    };

    async function race(): Promise<void> {
        ctrl?.abort();
        const mine = new AbortController();
        ctrl = mine;
        const { signal } = mine;
        start.disabled = true;
        stop.hidden = false;
        out.replaceChildren();
        const lanes = makeLanes();

        const measure = async (l: Lane, name: string, into: number[]): Promise<void> => {
            const t = await ping(l.resolver, name, signal);
            if (t === null) {
                if (!signal.aborted) l.fails += 1;
            } else into.push(t);
        };

        status.textContent = 'Warming up connections…';
        await Promise.all(lanes.map(l => ping(l.resolver, POPULAR.at(0) ?? 'google.com', signal)));

        for (const [i, domain] of POPULAR.entries()) {
            if (signal.aborted) break;
            status.textContent = `Round ${i + 1} of ${POPULAR.length + COLD_PARENTS.length}: ${domain} (cached)`;
            await Promise.all(lanes.map(l => ping(l.resolver, domain, signal))); // prime this resolver's cache, not scored
            await Promise.all(lanes.map(l => measure(l, domain, l.cached)));
            refresh(lanes);
            await wait(150);
        }
        for (const [i, parent] of COLD_PARENTS.entries()) {
            if (signal.aborted) break;
            status.textContent = `Round ${POPULAR.length + i + 1} of ${POPULAR.length + COLD_PARENTS.length}: a brand-new name under ${parent} (uncached)`;
            const name = `dn-${rand()}.${parent}`;
            await Promise.all(lanes.map(l => measure(l, name, l.cold)));
            refresh(lanes);
            await wait(150);
        }

        start.disabled = false;
        stop.hidden = true;
        if (signal.aborted) {
            status.textContent = 'Stopped.';
            return;
        }
        status.textContent = 'Finished.';
        showResults(out, lanes);
    }
}

function showResults(out: HTMLElement, lanes: Lane[]): void {
    const ranked = lanes.filter(l => Number.isFinite(score(l))).sort((a, b) => score(a) - score(b));
    out.replaceChildren();
    const winner = ranked.at(0);
    if (!winner) {
        out.appendChild(
            el('p', 'dn-empty dn-bad-text', 'No resolver answered. Your network may be blocking DNS-over-HTTPS.')
        );
        return;
    }
    const second = ranked.at(1);
    const gap = second ? score(second) - score(winner) : 0;

    const verdict = el('div', 'dn-card dn-verdict-card');
    verdict.append(
        el('span', 'dn-pill dn-ok', 'Fastest for you'),
        el('h3', 'dn-winner', winner.resolver.name),
        el(
            'p',
            'dn-hint',
            `${ms(median(winner.cached))} for popular sites and ${ms(median(winner.cold))} for brand-new names.${gap < 5 && second ? ` ${second.resolver.name} is within ${Math.max(1, Math.round(gap))} ms, so it is effectively a tie: choose on privacy and filtering.` : ''}`
        )
    );
    out.appendChild(verdict);

    const table = el('div', 'dn-card dn-results');
    const head = el('div', 'dn-res-row dn-res-head font-mono');
    ['#', 'RESOLVER', 'POPULAR', 'NEW NAMES', 'JITTER', 'OK', 'FILTERING & PRIVACY', 'ADDRESSES'].forEach(t =>
        head.appendChild(el('span', '', t))
    );
    table.appendChild(head);
    ranked.concat(lanes.filter(l => !ranked.includes(l))).forEach((l, i) => {
        const total = l.cached.length + l.fails;
        const row = el('div', 'dn-res-row');
        const info = el('span', 'dn-res-info');
        info.append(el('span', '', l.resolver.filtering), el('span', 'dn-muted', l.resolver.privacy));
        const addresses = el('span', 'dn-res-addr font-mono');
        for (const address of l.resolver.addresses) {
            const line = el('span', '');
            const copy = button('Copy', 'dn-mini', () => {
                copyText(address, copy);
            });
            copy.setAttribute('aria-label', `Copy ${address}`);
            line.append(el('span', '', address), copy);
            addresses.appendChild(line);
        }
        row.append(
            el('span', 'font-mono', Number.isFinite(score(l)) ? String(i + 1) : '–'),
            el('span', 'dn-res-name', l.resolver.name),
            el('span', 'font-mono', ms(median(l.cached))),
            el('span', 'font-mono', ms(median(l.cold))),
            el('span', 'font-mono', ms(jitter(l.cached))),
            el('span', 'font-mono', total === 0 ? 'n/a' : `${Math.round((l.cached.length / total) * 100)}%`),
            info,
            addresses
        );
        table.appendChild(row);
    });
    out.appendChild(table);
    out.appendChild(
        el(
            'p',
            'dn-hint dn-note',
            'This times encrypted DNS-over-HTTPS from your browser, so it shows how close each provider is to you. Your operating system may use plain DNS, which can differ by a few milliseconds. Results change with time of day and network.'
        )
    );
}
