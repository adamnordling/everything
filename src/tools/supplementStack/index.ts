import { escapeHtml as esc, keepFocus, req } from '../../core/dom';
import { packSvg } from './packs';
import { COVERS, labelTotal, rank, reasons, tierOf, type Taking } from './multi';
import { NUTRIENTS, SLOTS, SUPPLEMENTS, type Facts, type Supplement } from './data';
import {
    CHECKED,
    cheapest,
    dayAmount,
    dayCost,
    ordered,
    productOf,
    unitPrice,
    valueOf,
    type Item,
    type Choice,
    type Tier
} from './products';
import template from './supplementStackView.html?raw';
import './supplementStack.css';

const money = new Intl.NumberFormat('sv-SE', { style: 'currency', currency: 'SEK', maximumFractionDigits: 2 });
const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const amount = new Intl.NumberFormat('en-GB', { maximumSignificantDigits: 3 });

type Sort = 'quality' | 'value';

const SORTS: Record<Sort, string> = { quality: 'Best ingredients', value: 'Best value' };

const metricOf = (s: Supplement): { key: string; per: number } | undefined =>
    s.metric ? { key: s.id, per: s.metric.per } : undefined;

/** The cheapest pick by the price it is ranked on, with a price. */
const valueWinner = (s: Supplement): Choice | undefined =>
    ordered(s.id, metricOf(s), 'value').find(p => valueOf(p, metricOf(s)) !== null);

/** What a day of the pick gives, such as "200 mg magnesium" or "2,500 IE (62.5 µg) D3 + 100 µg K2". */
function gives(pick: Choice, s: Supplement): string {
    return s.parts
        .map(({ key, unit }) => {
            const total = dayAmount(pick, key);
            return key === 'd3'
                ? `${number.format(total)} IE (${number.format(total / 40)} µg) D3`
                : `${number.format(total)} ${unit}`;
        })
        .join(' + ');
}

/** The whole label for a day of the pick: each nutrient, and its share of the label reference and of the upper limit. */
function labelTable(pk: Choice): string {
    const rows = Object.entries(NUTRIENTS).flatMap(([key, n]) => {
        const total = labelTotal(pk, key);
        if (!total) return [];
        const share = n.limit ? (total / n.limit) * 100 : null;
        const cls = share === null ? '' : share > 100 ? ' class="is-over"' : share >= 80 ? ' class="is-near"' : '';
        const iu = key === 'vitd' ? ` (${amount.format(total * 40)} IE)` : '';
        return [
            `<tr${cls}><th scope="row">${esc(n.name)}</th><td>${amount.format(total)} ${n.unit}${iu}</td><td>${n.ref ? `${String(Math.round((total / n.ref) * 100))}%` : ''}</td><td>${share === null ? '' : `${String(Math.round(share))}%`}</td></tr>`
        ];
    });
    return `<details class="ss-label" open><summary>A day gives</summary><table><thead><tr><th>Nutrient</th><th>Amount</th><th>Of label reference</th><th>Of upper limit</th></tr></thead><tbody>${rows.join('')}</tbody></table></details>`;
}

function buttons(item: Item): string {
    const { offers } = productOf(item);
    const best = cheapest(productOf(item));
    return offers
        .map(o => {
            const note = [o.sale ? 'campaign price' : '', o.stock === 'Back-order' ? 'back-order' : '']
                .filter(Boolean)
                .join(', ');
            const price = offers.length > 1 && o.price !== null ? ` ${money.format(o.price)}` : '';
            const label = `${esc(o.store)}${price}${o === best && offers.length > 1 ? ' (cheapest)' : ''}`;
            return `<a class="btn-action-pill" href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>${note ? `<small>${note}</small>` : ''}`;
        })
        .join('');
}

function row(item: Item): string {
    const p = productOf(item);
    const best = cheapest(p);
    const unit = unitPrice(p);
    const price =
        best?.price === undefined || best.price === null || unit === null
            ? 'Price not confirmed'
            : `${money.format(best.price)} for ${String(p.count)} (${money.format(unit)} each)`;
    return `<li class="ss-item">
        <div class="ss-photo">${packSvg(p.pack, `${p.brand} ${p.name}`)}</div>
        <div class="ss-info">
            <strong>${esc(p.brand)}</strong> ${esc(p.name)}
            <small>${String(item.perDay)} ${esc(p.unit)}${item.perDay > 1 && !p.unit.includes(' of ') ? 's' : ''} a day · ${price}</small>
            <small>${esc(p.form)} · ${esc(p.content)}</small>
        </div>
        <div class="ss-buy">${buttons(item)}</div>
    </li>`;
}

function pick(pk: Choice, s: Supplement, badges: string[], fitted?: { tier: Tier; notes: string[] }): string {
    const day = dayCost(pk);
    const value = valueOf(pk, metricOf(s));
    const stats =
        day === null || value === null
            ? '<div><dt>Price</dt><dd>not confirmed</dd></div>'
            : `<div><dt>Per day</dt><dd>${money.format(day)}</dd></div>${
                  s.metric ? `<div><dt>Per ${esc(s.metric.label)}</dt><dd>${money.format(value)}</dd></div>` : ''
              }`;
    return `<li class="ss-pick">
        <div class="ss-top"><b class="ss-tier is-${(fitted?.tier ?? pk.tier).toLowerCase()}" aria-label="Tier ${fitted?.tier ?? pk.tier}">${fitted?.tier ?? pk.tier}</b>${badges.map(b => `<i class="ss-badge">${esc(b)}</i>`).join('')}${pk.items.length > 1 ? '<small>Taken together</small>' : ''}</div>
        <dl class="ss-stats">${stats}${s.table ? '' : `<div><dt>A day gives</dt><dd>${esc(gives(pk, s))}</dd></div>`}</dl>
        <ul class="ss-items">${pk.items.map(row).join('')}</ul>
        <p>${esc(pk.why)}</p>
        ${fitted ? `<ul class="ss-reasons">${fitted.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
        <p class="ss-drawback"><strong>Catch:</strong> ${esc(pk.drawback)}</p>
        ${s.table ? labelTable(pk) : ''}
    </li>`;
}

const fact = (label: string, text: string, kind = ''): string =>
    `<div class="ss-box${kind ? ` is-${kind}` : ''}"><dt>${label}</dt><dd>${esc(text)}</dd></div>`;

const tags = (s: Supplement): string =>
    `<span class="ss-tags"><i>${s.solubility}</i><i>${s.evidence} evidence</i></span>`;

/** A small box for choosing a supplement: its name and what its best value pick costs. */
function tile(s: Supplement, on: boolean): string {
    const best = valueWinner(s);
    const value = best ? valueOf(best, metricOf(s)) : null;
    const cost =
        value === null
            ? 'Price not confirmed'
            : `from ${money.format(value)} ${s.metric ? `per ${s.metric.label}` : 'a day'}`;
    return `<button type="button" class="ss-tile${on ? ' is-on' : ''}" data-key="open:${s.id}" data-open="${s.id}" aria-pressed="${String(on)}">
        <strong>${esc(s.name)}</strong>
        <span class="ss-meta">${cost}</span>
    </button>`;
}

const boxes = (f: Facts): string =>
    [
        fact('Why you may be short', f.why),
        fact('Dose', f.dose),
        fact('Buy this form', f.best),
        fact('Skip this', f.skip),
        fact('Take it with', f.with),
        fact('Keep apart from', f.apart),
        fact('Careful if', f.caution, 'care')
    ].join('');

/** The left side: everything to know about one supplement; a pair of vitamins gets a set of boxes each. */
function info(s: Supplement): string {
    const sets = s.also
        ? `<h3>${esc(s.lead ?? s.name)}</h3><dl class="ss-facts">${boxes(s)}</dl><h3>${esc(s.also.title)}</h3><dl class="ss-facts">${boxes(s.also)}</dl>`
        : `<dl class="ss-facts">${boxes(s)}</dl>`;
    const left = s.leftOut
        ? `<div class="ss-box"><dt>Checked and left out</dt><dd><ul>${s.leftOut.map(t => `<li>${esc(t)}</li>`).join('')}</ul></dd></div>`
        : '';
    return `<div><h2 class="ss-title">${esc(s.name)}</h2><p>${esc(s.tagline)}</p></div>
        ${tags(s)}
        ${sets}
        ${s.extra ? `<dl class="ss-facts">${s.extra.map(e => fact(e.title, e.text)).join('')}</dl>` : ''}
        <dl class="ss-facts">${fact('Where the science disagrees', s.debate, 'debate')}${left}</dl>`;
}

const TAKE_OPTIONS: ReadonlyArray<readonly [string, string]> = [
    ['none', 'Only a multivitamin'],
    ...Object.entries(COVERS).map(([id, c]) => [id, c.label] as const),
    ['iron', 'I need iron']
];

/** For the multivitamin: what the reader already takes, which re-ranks the list. */
function takeChips(t: Taking): string {
    const chips = TAKE_OPTIONS.map(([id, label]) => {
        const on = id === 'none' ? t.covered.size === 0 : id === 'iron' ? t.iron : t.covered.has(id);
        return `<button type="button" class="preset-chip-btn${on ? ' active' : ''}" data-key="take:${id}" data-take="${id}" aria-pressed="${String(on)}">${esc(label)}</button>`;
    }).join('');
    return `<div class="ss-take"><strong>What do you already take?</strong><div class="ss-sort">${chips}</div><small>The list re-ranks as you choose. Iron suits people who menstruate or have low blood iron.</small></div>`;
}

/** The right side: the tier list of products, in the chosen order. */
function list(s: Supplement, sort: Sort, taking: Taking): string {
    const raw = ordered(s.id, metricOf(s), 'quality');
    const scored = s.table ? rank(raw, taking) : [];
    const scores = new Map<Choice, number>(scored.map(r => [r.pick, r.score] as const));
    const picks = s.table
        ? sort === 'quality'
            ? scored.map(r => r.pick)
            : ordered(s.id, metricOf(s), 'value')
        : ordered(s.id, metricOf(s), sort);
    const topQuality = s.table ? scored[0]?.pick : raw[0];
    const topValue = valueWinner(s);
    const sorts = (Object.keys(SORTS) as Sort[])
        .map(
            k =>
                `<button type="button" class="preset-chip-btn${k === sort ? ' active' : ''}" data-key="sort:${k}" data-sort="${k}" aria-pressed="${String(k === sort)}">${SORTS[k]}</button>`
        )
        .join('');
    const note = s.table
        ? 'Letters show how well each suits what you take, with safety counted.'
        : 'Letters rate the ingredients (S best, B has a catch).';
    return `<h2>Best products in Sweden</h2>
        ${s.table ? takeChips(taking) : ''}
        <div class="ss-sort">${sorts}<small>${note} Prices read ${CHECKED}.</small></div>
        <ul class="ss-picks">${picks
            .map((pk, n) => {
                const badges = [
                    ...(pk === topQuality ? [SORTS.quality] : []),
                    ...(pk === topValue ? [SORTS.value] : [])
                ];
                const score = scores.get(pk);
                return pick(
                    pk,
                    s,
                    badges,
                    score === undefined ? undefined : { tier: tierOf(score), notes: reasons(pk, taking, picks[n - 1]) }
                );
            })
            .join('')}</ul>`;
}

function schedule(): string {
    return SLOTS.map(slot => {
        const names = SUPPLEMENTS.filter(s => s.slot === slot).map(s => esc(s.name));
        return names.length ? `<div><strong>${slot}</strong>${names.join(' · ')}</div>` : '';
    }).join('');
}

/** What the best value pick of every supplement costs a day, added up. */
function cost(): string {
    const days = SUPPLEMENTS.flatMap(s => {
        const best = valueWinner(s);
        const day = best ? dayCost(best) : null;
        return day === null ? [] : [day];
    });
    const total = days.reduce((sum, d) => sum + d, 0);
    return `The best value pick for each of the ${String(days.length)} supplements adds up to about ${money.format(total)} a day, or ${money.format(total * 30)} a month.`;
}

export function initSupplementStack(view: HTMLElement): void {
    view.innerHTML = template;
    const grid = req('#ss-grid', view);
    const left = req('#ss-left', view);
    const right = req('#ss-right', view);
    const first = SUPPLEMENTS[0];
    if (!first) return;
    let current: Supplement = first;
    let sort: Sort = 'quality';
    const taking = { covered: new Set<string>(), iron: false };

    req('#ss-schedule', view).innerHTML = schedule();
    req('#ss-cost', view).textContent = cost();
    req('#ss-foot', view).textContent =
        `Prices are SEK including VAT, read from the shops’ own product pages on ${CHECKED}. They change, and campaigns come and go. The links earn nothing. The packs are drawings that only look like the real ones. This is general information, not medical advice: ask a doctor first if you are pregnant, take medicine (blood thinners above all) or have kidney problems. Nothing here has been lab-tested by me: the letters go by what each label states.`;

    /** Shows two rows of boxes and scrolls the rest, with a fade where more is hidden. */
    function fitGrid(): void {
        const keep = grid.scrollTop;
        grid.style.maxHeight = 'none';
        const first = grid.firstElementChild as HTMLElement | null;
        const thirdRow = [...new Set([...grid.children].map(c => (c as HTMLElement).offsetTop))].sort(
            (x, y) => x - y
        )[2];
        if (first && thirdRow !== undefined)
            grid.style.maxHeight = `${String(thirdRow - first.offsetTop - parseFloat(getComputedStyle(grid).rowGap))}px`;
        grid.scrollTop = keep;
        fadeGrid();
    }

    function fadeGrid(): void {
        grid.dataset['fade'] = [
            grid.scrollTop > 2 ? 'top' : '',
            grid.scrollTop + grid.clientHeight < grid.scrollHeight - 2 ? 'bottom' : ''
        ]
            .filter(Boolean)
            .join(' ');
    }

    grid.addEventListener('scroll', fadeGrid, { passive: true });
    let width = 0;
    new ResizeObserver(() => {
        if (grid.clientWidth === width) return;
        width = grid.clientWidth;
        fitGrid();
    }).observe(grid);

    function draw(): void {
        grid.innerHTML = SUPPLEMENTS.map(s => tile(s, s === current)).join('');
        fitGrid();
        left.innerHTML = info(current);
        right.innerHTML = list(current, sort, taking);
    }

    view.addEventListener('click', event => {
        const target = event.target as HTMLElement;
        const open = target.closest<HTMLElement>('[data-open]');
        const order = target.closest<HTMLElement>('[data-sort]');
        const take = target.closest<HTMLElement>('[data-take]')?.dataset['take'];
        if (open) current = SUPPLEMENTS.find(s => s.id === open.dataset['open']) ?? current;
        else if (take) {
            if (take === 'none') taking.covered.clear();
            else if (take === 'iron') taking.iron = !taking.iron;
            else if (!taking.covered.delete(take)) taking.covered.add(take);
        } else if (order) sort = order.dataset['sort'] === 'value' ? 'value' : 'quality';
        else return;
        keepFocus(view, draw);
    });

    draw();
}
