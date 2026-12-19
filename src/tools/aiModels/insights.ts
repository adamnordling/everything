/** What the numbers mean: categories, rankings, the reasons a model stands out, and what usage costs. */

import type { Model } from './data';

export interface Category {
    /** A key of `Model.scores`. */
    id: string;
    label: string;
    group: 'General' | 'Professional' | 'Design Arena';
    /** What the score is, for the legend. */
    about: string;
}

const BASE: Category[] = [
    {
        id: 'intelligence',
        label: 'Intelligence',
        group: 'General',
        about: 'Artificial Analysis Intelligence Index, 0 to 100'
    },
    { id: 'coding', label: 'Coding', group: 'General', about: 'Artificial Analysis Coding Index' },
    {
        id: 'agentic',
        label: 'Agents',
        group: 'General',
        about: 'Artificial Analysis Agentic Index: multi-step tool use'
    },
    { id: 'coding_agent', label: 'Coding agents', group: 'General', about: 'Artificial Analysis Coding Agent Index' },
    { id: 'multilingual', label: 'Languages', group: 'General', about: 'Artificial Analysis Multilingual Index' },
    { id: 'decision', label: 'Decision making', group: 'General', about: 'Artificial Analysis Decision Index' },
    { id: 'cyber', label: 'Cybersecurity', group: 'General', about: 'Artificial Analysis Cyber Index' },
    {
        id: 'openness',
        label: 'Openness',
        group: 'General',
        about: 'Artificial Analysis Openness Index: how open the model is'
    },
    {
        id: 'finance_and_accounting',
        label: 'Finance & accounting',
        group: 'Professional',
        about: 'Artificial Analysis Finance Index'
    },
    {
        id: 'strategy_and_ops',
        label: 'Strategy & operations',
        group: 'Professional',
        about: 'Artificial Analysis Strategy Index'
    },
    { id: 'legal', label: 'Legal', group: 'Professional', about: 'Artificial Analysis Legal Index' },
    {
        id: 'healthcare_and_medical',
        label: 'Healthcare',
        group: 'Professional',
        about: 'Artificial Analysis Healthcare Index'
    },
    { id: 'engineering', label: 'Engineering', group: 'Professional', about: 'Artificial Analysis Engineering Index' },
    { id: 'economics', label: 'Economics', group: 'Professional', about: 'Artificial Analysis Economics Index' }
];

const ARENA_NAMES: Record<string, string> = {
    '3d': '3D',
    androidnative: 'Android apps',
    asciiart: 'ASCII art',
    blender3d: 'Blender 3D',
    codeart: 'Code art',
    codecategories: 'Code categories',
    codetovideo: 'Code to video',
    dataviz: 'Data visualisation',
    fullstack: 'Full-stack apps',
    gamedev: 'Game development',
    godotgamedev: 'Godot games',
    graphicdesign: 'Graphic design',
    htmlslides: 'HTML slides',
    imageediting: 'Image editing',
    logo: 'Logos',
    mobileapps: 'Mobile apps',
    pdf: 'PDF documents',
    pptxslides: 'PowerPoint slides',
    'python-pptxslides': 'Python PowerPoint slides',
    spreadsheet: 'Spreadsheets',
    svg: 'SVG',
    uicomponent: 'UI components',
    webapps: 'Web apps',
    website: 'Websites',
    agenticgamedev: 'Agentic games',
    agentichtmlslides: 'Agentic HTML slides',
    agenticslides: 'Agentic slides'
};

const arenaLabel = (arena: string, category: string): string => {
    const name = ARENA_NAMES[category] ?? category.replace(/^./, c => c.toUpperCase());
    return `${arena === 'agents' ? 'Design agent' : 'Design'}: ${name}`;
};

/** Every category at least three models have a score in, the Design Arena ones found in the data. */
export function categoriesFor(models: Model[]): Category[] {
    const counts = new Map<string, number>();
    for (const m of models) for (const key of Object.keys(m.scores)) counts.set(key, (counts.get(key) ?? 0) + 1);
    const arena = [...counts.keys()]
        .filter(key => key.startsWith('da:'))
        .sort()
        .map<Category>(key => {
            const [kind = '', name = ''] = key.slice(3).split('/');
            return {
                id: key,
                label: arenaLabel(kind, name),
                group: 'Design Arena',
                about: 'Design Arena rating (Elo): people pick the better of two results'
            };
        });
    return [...BASE, ...arena].filter(c => (counts.get(c.id) ?? 0) >= 3);
}

export const score = (m: Model, category: string): number | null => m.scores[category] ?? null;

/** Best first; models without a score are left out. */
export function ranked(models: Model[], category: string): Model[] {
    return models
        .filter(m => score(m, category) !== null)
        .sort((a, b) => (score(b, category) ?? 0) - (score(a, category) ?? 0));
}

/** Dollars per million tokens at three input tokens for each output token, which is what most work looks like. */
export const blended = (m: Model): number => (3 * m.input + m.output) / 4;

export const DAY = 86_400_000;

export const daysSince = (ms: number): number => Math.max(0, Math.floor((Date.now() - ms) / DAY));

export function money(n: number): string {
    if (n === 0) return '$0';
    if (n < 0.01) return `$${n.toFixed(4)}`;
    if (n < 10) return `$${n.toFixed(2)}`;
    if (n < 1000) return `$${n.toFixed(n < 100 ? 1 : 0)}`;
    return `$${Math.round(n).toLocaleString('en-US')}`;
}

export const priceText = (m: Model, price: number): string => (m.free ? 'Free' : money(price));

export function tokens(n: number): string {
    if (n >= 1_000_000) return `${String(Math.round((n / 1_000_000) * 10) / 10)}M`;
    if (n >= 1000) return `${String(Math.round(n / 1000))}k`;
    return String(n);
}

export function ago(ms: number): string {
    const days = daysSince(ms);
    if (days === 0) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 60) return `${String(days)} days ago`;
    if (days < 365) return `${String(Math.round(days / 30))} months ago`;
    return `${String(Math.round((days / 365) * 10) / 10)} years ago`;
}

export const dateText = (ms: number): string =>
    new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export interface Reason {
    text: string;
    /** How remarkable it is, 0 to 1. The strongest few are shown. */
    weight: number;
}

const median = (values: number[]): number => {
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)] ?? 0;
};

/** The first sentence of the vendor's own description, which is where they say what is new. */
export function vendorClaim(m: Model): string {
    const first = m.description.replace(/\s+/g, ' ').split(/(?<=[.!?])\s/)[0] ?? '';
    return first.length > 260 ? `${first.slice(0, 257)}…` : first;
}

/** Why this model deserves a look, worked out from the data and ordered by how striking each point is. */
export function reasons(m: Model, pool: Model[], categories: Category[]): Reason[] {
    const found: Reason[] = [];
    const overall = ranked(pool, 'intelligence');
    const own = score(m, 'intelligence');

    if (own !== null) {
        const place = overall.filter(o => (score(o, 'intelligence') ?? 0) > own).length + 1;
        const top = overall[0];
        found.push({
            text: `Ranks #${String(place)} of ${String(overall.length)} tested models on intelligence (${String(own)} points).`,
            weight: 1 - place / (overall.length + 1)
        });

        const peers = overall.filter(
            o => o.id !== m.id && !o.free && Math.abs((score(o, 'intelligence') ?? 0) - own) <= 4
        );
        const typical = median(peers.map(blended));
        if (!m.free && peers.length >= 3 && typical > 0 && blended(m) <= typical * 0.7) {
            found.push({
                text: `${String(Math.round((typical / blended(m)) * 10) / 10)}× cheaper than the typical model of the same strength.`,
                weight: Math.min(0.95, 0.5 + typical / blended(m) / 20)
            });
        }
        if (m.free) {
            const below = overall.filter(o => (score(o, 'intelligence') ?? 0) < own).length;
            found.push({
                text: `Free, and smarter than ${String(Math.round((below / overall.length) * 100))}% of tested models.`,
                weight: 0.9
            });
        }
        if (
            top &&
            top.id !== m.id &&
            !m.free &&
            own >= (score(top, 'intelligence') ?? 0) - 8 &&
            blended(m) * 3 <= blended(top)
        ) {
            found.push({
                text: `Within ${String((score(top, 'intelligence') ?? 0) - own)} points of the best model at a third of the price or less.`,
                weight: 0.85
            });
        }

        // Against the vendor's best earlier model
        const before = overall
            .filter(o => o.vendor === m.vendor && o.created < m.created - 14 * DAY)
            .sort((a, b) => (score(b, 'intelligence') ?? 0) - (score(a, 'intelligence') ?? 0))[0];
        if (before && own > (score(before, 'intelligence') ?? 0)) {
            found.push({
                text: `+${String(own - (score(before, 'intelligence') ?? 0))} points over ${before.name}, the best earlier ${m.vendor} model.`,
                weight: 0.8
            });
        }
    }

    // The category it is strongest in, among those with enough models to mean something
    let best: { label: string; place: number; total: number } | undefined;
    for (const c of categories) {
        if (c.id === 'intelligence' || c.group === 'Design Arena' || c.id === 'openness') continue;
        const own2 = score(m, c.id);
        if (own2 === null) continue;
        const list = ranked(pool, c.id);
        if (list.length < 10) continue;
        const place = list.filter(o => (score(o, c.id) ?? 0) > own2).length + 1;
        if (!best || place / list.length < best.place / best.total)
            best = { label: c.label, place, total: list.length };
    }
    if (best && best.place / best.total <= 0.15) {
        found.push({
            text: `Strongest at ${best.label.toLowerCase()}: #${String(best.place)} of ${String(best.total)}.`,
            weight: 0.9 - best.place / best.total
        });
    }

    const longer = pool.filter(o => o.context < m.context).length / Math.max(1, pool.length);
    if (m.context >= 400_000 && longer >= 0.85) {
        found.push({
            text: `${tokens(m.context)}-token context: longer than ${String(Math.round(longer * 100))}% of models.`,
            weight: 0.6
        });
    }
    if (m.open) {
        found.push({
            text: 'Open weights: you can run it yourself or on any host, and nobody can take it away.',
            weight: 0.55
        });
    }
    if (m.inputModes.filter(x => x !== 'text').length >= 2) {
        found.push({ text: `Takes ${m.inputModes.join(', ')} as input.`, weight: 0.45 });
    }
    if (m.reasoning && m.tools && m.structured) {
        found.push({ text: 'Thinks before answering, calls tools and returns structured output.', weight: 0.35 });
    }
    return found.sort((a, b) => b.weight - a.weight).slice(0, 4);
}

export interface Usage {
    perDay: number;
    inputTokens: number;
    outputTokens: number;
    /** 0 to 1: the part of the input that is read from the cache. */
    cached: number;
    days: number;
}

/** Dollars for one request. */
export function requestCost(m: Model, u: Usage): number {
    const cachePrice = m.cacheRead ?? m.input;
    const input = u.inputTokens * ((1 - u.cached) * m.input + u.cached * cachePrice);
    return (input + u.outputTokens * m.output) / 1e6;
}

export const monthlyCost = (m: Model, u: Usage): number => requestCost(m, u) * u.perDay * u.days;
