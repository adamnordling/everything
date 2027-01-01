/**
 * Fetches pictures before they are needed, in one queue for all tools: those of the tool on screen, then what every tool
 * shows first, then the rest. Asked for all at once they would share the line, and each would arrive late.
 */
import { savesData } from './dom';
import { isToolActive } from './router';
import type { ToolId } from './tools';

/** `first` is for what is on screen as soon as its tool or tab is opened. */
type Order = 'first' | 'rest';

interface Job {
    host: string;
    order: Order;
    tool: ToolId;
    load: () => Promise<unknown>;
}

/** A browser opens no more connections than this to most servers. */
const PER_HOST = 6;
/** Over all servers together, so that there is room for live data. The tool on screen does not wait for it. */
const AT_ONCE = 12;

/** In the order they were asked for, by address. */
const waiting = new Map<string, Job>();
const asked = new Set<string>();
const running = new Map<string, number>();
let total = 0;
/** Held so that the browser keeps them ready to draw. */
const held = new Map<string, HTMLImageElement>();

/** The address to fetch now, if there is room for one. */
function pick(): string | undefined {
    let best: string | undefined;
    let bestRank = Infinity;
    for (const [url, { host, order, tool }] of waiting) {
        const isOpen = isToolActive(tool);
        if ((running.get(host) ?? 0) >= PER_HOST || (!isOpen && total >= AT_ONCE)) continue;
        const rank = (isOpen ? 0 : 2) + (order === 'first' ? 0 : 1);
        if (rank >= bestRank) continue;
        best = url;
        bestRank = rank;
    }
    return best;
}

function count(host: string, change: 1 | -1): void {
    total += change;
    running.set(host, (running.get(host) ?? 0) + change);
}

function next(): void {
    for (let url = pick(); url !== undefined; url = pick()) {
        const { host, load } = waiting.get(url) as Job;
        waiting.delete(url);
        count(host, 1);
        void load()
            .catch(() => undefined)
            .then(() => {
                count(host, -1);
                next();
            });
    }
}

function add(url: string, order: Order, tool: ToolId, load: () => Promise<unknown>): void {
    const job = waiting.get(url);
    if (job && order === 'first') job.order = order;
    if (asked.has(url)) return;
    asked.add(url);
    waiting.set(url, { host: new URL(url).host, order, tool, load });
}

const loadImage = (url: string): Promise<void> =>
    new Promise(resolve => {
        const image = new Image();
        const done = (): void => {
            resolve();
        };
        image.addEventListener('load', done);
        image.addEventListener('error', done);
        image.referrerPolicy = 'no-referrer';
        image.fetchPriority = 'low';
        held.set(url, image);
        image.src = url;
    });

/** Nothing is fetched when saving data. */
export function preloadImages(urls: Iterable<string>, order: Order, tool: ToolId): void {
    if (savesData()) return;
    for (const url of urls) {
        if (url.startsWith('https://')) add(url, order, tool, () => loadImage(url));
    }
    next();
}

/** Waits its turn among the pictures, for a tool that fetches and keeps its own. */
export function preloadWith(url: string, order: Order, tool: ToolId, load: () => Promise<unknown>): void {
    if (savesData()) return;
    add(url, order, tool, load);
    next();
}

/** Whether a picture is in, and can be drawn at once. */
export const isPreloaded = (url: string): boolean => {
    const image = held.get(url);
    return image !== undefined && image.complete && image.naturalWidth > 0;
};
