// The hardware choices, the category buttons, the tiles of one category and the panel the chosen program fills.
import { escapeHtml as esc } from '../../core/dom';
import { command, link, list, note, step, warn } from '../windowsOptimization/ui';
import { type App, type Gpu, type Hardware, type Os, type Tier, type Warning, APPS, CATEGORIES } from './apps';
import { LOGOS } from './logos';

export const OS_NAMES: Record<Os, string> = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };
export const GPU_NAMES: Record<Gpu, string> = { unknown: 'Not sure', nvidia: 'NVIDIA', amd: 'AMD', intel: 'Intel' };
export const RAM_NAMES: Record<string, string> = {
    '0': 'Not sure',
    '8': '8 GB or less',
    '16': '16 GB',
    '32': '32 GB or more'
};

export interface Profile extends Hardware {
    /** An id from APPS; empty before one is picked. */
    app: string;
}

export const EMPTY_PROFILE: Profile = { os: 'windows', gpu: 'unknown', ram: 0, app: '' };

const TIERS: Tier[] = ['S+', 'S', 'A', 'A-', 'B+', 'B', 'B-', 'C'];

const appOf = (p: Profile): App | undefined => APPS.find(a => a.id === p.app);

/** Programs with no system list run everywhere. */
export const availableOn = (app: App, os: Os): boolean => !app.os || app.os.includes(os);

/** The programs of one category that run on this system, best first. */
export const ranked = (category: App['category'], os: Os): App[] =>
    APPS.filter(a => a.category === category && availableOn(a, os)).sort(
        (a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier)
    );

const svg = (inner: string, attrs: string, viewBox = '0 0 24 24'): string =>
    `<svg class="lo-logo" viewBox="${viewBox}" ${attrs} aria-hidden="true">${inner}</svg>`;

const categoryIcon = (category: App['category']): string =>
    svg(
        CATEGORIES[category].icon,
        'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
    );

/** The program's own mark, or its category's icon when it has none. */
const appIcon = (app: App): string => {
    const logo = LOGOS[app.id];
    if (!logo) return categoryIcon(app.category);
    const [shapes, color, viewBox] = logo;
    // Multi-colour marks carry their own fills and a viewBox; the rest are one path in one colour
    return viewBox ? svg(shapes, color && `fill="${color}"`, viewBox) : svg(`<path d="${shapes}"/>`, `fill="${color}"`);
};

const chip = (key: string, label: string, active: boolean): string =>
    `<button type="button" class="preset-chip-btn${active ? ' active' : ''}" aria-pressed="${String(active)}" data-pick="${key}">${label}</button>`;

const chips = (title: string, prefix: string, options: Record<string, string>, current: string): string =>
    `<div class="lo-chips ao-chips" role="group" aria-label="${title}">
        <span class="wo-step-title">${title}</span>
        ${Object.entries(options)
            .map(([id, label]) => chip(`${prefix}:${id}`, label, id === current))
            .join('')}
    </div>`;

export const hardwareSummary = (p: Profile): string =>
    [
        OS_NAMES[p.os],
        p.gpu === 'unknown' ? 'graphics not set' : `${GPU_NAMES[p.gpu]} graphics`,
        p.ram ? `${RAM_NAMES[String(p.ram)] ?? ''} memory` : 'memory not set'
    ].join(' · ');

export function renderHardware(p: Profile): string {
    return `
        ${chips('System', 'os', OS_NAMES, p.os)}
        ${chips('Graphics', 'gpu', GPU_NAMES, p.gpu)}
        ${chips('Memory', 'ram', RAM_NAMES, String(p.ram))}`;
}

/** The kinds of program that have something for this system, all visible at once. */
export function renderCategories(p: Profile): string {
    const current = appOf(p)?.category;
    return `<div class="lo-chips" role="group" aria-label="What kind of program">
        <span class="wo-step-title">What do you want to set up?</span>
        ${Object.entries(CATEGORIES)
            .filter(([id]) => APPS.some(a => a.category === id && availableOn(a, p.os)))
            .map(([id, c]) =>
                chip(
                    `category:${id}`,
                    `<span class="po-brand">${svg(c.icon, 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"')}${c.name}</span>`,
                    id === current
                )
            )
            .join('')}
    </div>`;
}

/** Every program in the chosen category as a tile, best tier first. */
export function renderTiles(p: Profile): string {
    const current = appOf(p);
    if (!current) return '';
    return `<div class="ao-tiles" role="group" aria-label="${esc(CATEGORIES[current.category].name)}">${ranked(
        current.category,
        p.os
    )
        .map(
            a => `<button type="button" class="ao-tile${a.id === p.app ? ' is-active' : ''}" aria-pressed="${String(a.id === p.app)}" data-pick="app:${a.id}">
                <span class="ao-tile-head">${appIcon(a)}<span class="ao-tile-name">${esc(a.name)}</span><span class="ao-tier">${a.tier}</span></span>
                <span class="ao-tile-line">${esc(a.price)}</span>
                <span class="ao-tile-line">${esc(a.glance ?? (a.facts ? `${a.facts[1]?.[1] ?? ''} idle · ${a.facts[2]?.[1] ?? ''} start` : (a.good[0] ?? '')))}</span>
            </button>`
        )
        .join('')}</div>`;
}

/** Where this program stands among the others of its kind, in words. */
function standing(app: App, os: Os): string {
    const all = ranked(app.category, os);
    const rank = TIERS.indexOf(app.tier);
    const names = (apps: App[]): string => apps.map(a => esc(a.name)).join(', ');
    const ahead = all.filter(a => a.id !== app.id && TIERS.indexOf(a.tier) > rank);
    const level = all.filter(a => a.id !== app.id && TIERS.indexOf(a.tier) === rank);
    const behind = all.filter(a => TIERS.indexOf(a.tier) < rank);
    const ranking = CATEGORIES[app.category].ranking;
    return [
        `Tier ${app.tier}: number ${String(all.indexOf(app) + 1)} of ${String(all.length)} in ${esc(CATEGORIES[app.category].name.toLowerCase())}.${ranking ? ` ${esc(ranking)}` : ''}`,
        ahead.length ? `Placed above ${names(ahead)}.` : '',
        level.length ? `Level with ${names(level)}.` : '',
        behind.length ? `Placed below ${names(behind)}.` : ''
    ]
        .filter(Boolean)
        .join(' ');
}

/** What runs badly on the chosen hardware. */
function warningsFor(app: App, p: Profile): string {
    const found: Warning[] = [];
    if (app.minRam && p.ram && p.ram < app.minRam)
        found.push([
            `Your memory (${RAM_NAMES[String(p.ram)] ?? ''}) is below the ${String(app.minRam)} GB ${app.name} is comfortable with.`,
            'warn'
        ]);
    found.push(...(app.warnings?.(p) ?? []));
    return found.map(([text, tone]) => warn(esc(text), tone)).join('');
}

export function renderApp(p: Profile): string {
    const app = appOf(p);
    if (!app)
        return note(
            'Choose a kind of program above. Its programs appear here, best first, and the one you pick fills this space.'
        );

    const facts = app.facts
        ? `<dl class="ao-facts">${app.facts.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`
        : '';
    let heading = '';
    const settings = app
        .settings(p)
        .map(([name, value, why, group = '']) => {
            const title = group && group !== heading ? `<h3 class="ao-group">${esc(group)}</h3>` : '';
            heading = group;
            return `${title}<div class="ao-setting"><span class="ao-name">${esc(name)}${why ? `<small>${esc(why)}</small>` : ''}</span><strong class="ao-value">${esc(value)}</strong></div>`;
        })
        .join('');

    return `
        <div class="wo-row">
            <h2 class="ao-title">${appIcon(app)}${esc(app.name)} <span class="ao-tier">${app.tier}</span></h2>
            ${link('Get it', app.url)}
        </div>
        <p class="wo-note"><strong>${esc(app.verdict)}</strong> ${standing(app, p.os)}</p>
        ${app.usedBy ? `<p class="wo-note"><strong>Who uses it:</strong> ${esc(app.usedBy)}</p>` : ''}
        ${warningsFor(app, p)}
        ${facts}
        <div class="ao-cols">
            <div class="ao-good"><strong>Good</strong>${list(app.good.map(esc))}</div>
            <div class="ao-bad"><strong>Trade-offs</strong>${list(app.bad.map(esc))}</div>
        </div>
        ${settings ? step('Settings worth changing', `<div class="ao-settings">${settings}</div>`) : ''}
        ${app.config ? step(app.config.title, command(app.config.title, app.config.code, 'Copy settings')) : ''}
        ${step('Worth knowing', list(app.tips.map(esc)))}
        ${app.addons?.length ? step('Add-ons', list(app.addons.map(a => `<strong>${esc(a.name)}.</strong> ${esc(a.purpose)}`))) : ''}`;
}
