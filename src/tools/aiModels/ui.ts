/** Pieces the panes share. */

import { el } from '../../core/dom';
import type { Model } from './data';
import { daysSince, type Category } from './insights';
import { plansFor } from './plans';

export type Child = Node | string | false | null | undefined;

/** An element with its children; falsy children are skipped, so conditions can sit inline. */
export function node<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className?: string,
    ...children: Child[]
): HTMLElementTagNameMap[K] {
    const made = el(tag, className);
    for (const child of children) if (child) made.append(child);
    return made;
}

export type Tab = 'board' | 'new' | 'cost' | 'free' | 'compare';

/** What the panes get from the page: the data and the pinned models. */
export interface Hub {
    /** Every model, free copies of paid ones included. */
    all: Model[];
    /** One row per model: the list to rank. */
    list: Model[];
    categories: Category[];
    pins: string[];
    togglePin: (id: string) => void;
}

export function badge(text: string, tone: string): HTMLElement {
    return node('span', `am-badge am-badge-${tone}`, text);
}

/** The small labels that tell what kind of model it is. */
export function badges(m: Model): HTMLElement[] {
    const list: [boolean, string, string][] = [
        [daysSince(m.created) <= 30, 'New', 'new'],
        [m.open, 'Open weights', 'open'],
        [m.free, 'Free', 'free'],
        [m.reasoning, 'Reasoning', 'think'],
        [m.inputModes.includes('image'), 'Vision', 'plain'],
        [m.inputModes.includes('audio'), 'Audio in', 'plain'],
        [m.inputModes.includes('video'), 'Video in', 'plain'],
        [m.tools, 'Tools', 'plain']
    ];
    return list.filter(([on]) => on).map(([, text, tone]) => badge(text, tone));
}

/** The cheapest plan of each vendor that includes the model, as small labels. */
export function planChips(m: Model): HTMLElement[] {
    return plansFor(m).map(p => {
        const chip = node('span', 'am-plan-chip', p.label, node('em', undefined, p.price));
        chip.title = `${p.plan.usage}. ${p.plan.coding}.`;
        return chip;
    });
}

/** A ring filled to `value` out of `max`, with the number inside. */
export function ring(value: number, max: number, label: string): HTMLElement {
    const made = node('div', 'am-ring', node('strong', undefined, String(Math.round(value))), node('span', undefined, label));
    made.style.setProperty('--pct', `${String(Math.max(2, Math.min(100, (value / max) * 100)))}%`);
    return made;
}

export function pinButton(hub: Hub, m: Model): HTMLButtonElement {
    const made = el('button', 'am-pin');
    made.type = 'button';
    const refresh = (): void => {
        const on = hub.pins.includes(m.id);
        made.textContent = on ? '✓ Comparing' : '+ Compare';
        made.classList.toggle('on', on);
        made.setAttribute('aria-pressed', String(on));
    };
    made.addEventListener('click', () => {
        hub.togglePin(m.id);
        refresh();
    });
    refresh();
    return made;
}

export function link(href: string, text: string): HTMLAnchorElement {
    const made = el('a', 'am-link', text);
    made.href = href;
    made.target = '_blank';
    made.rel = 'noopener noreferrer';
    return made;
}

export const modelUrl = (m: Model): string => `https://openrouter.ai/${m.id}`;
