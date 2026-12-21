/** Animated pictures for concept cards, written as data: one string per step. */
import { el } from '../../../core/dom';
import type { Kit, Session } from '../sim/kit';

/** In any step, ‹text› is highlighted and ‹~text› is struck out. */
export type Scene =
    { kind: 'seq' | 'cols'; heads: string[]; steps: string[] } | { kind: 'term' | 'flow' | 'art'; steps: string[] };

/** Messages between actors: '0>1 SYN' goes from the first to the second, '1: text' happens at the second. */
export const seq = (actors: string, ...steps: string[]): Scene => ({ kind: 'seq', heads: actors.split('|'), steps });
/** A comparison table that fills row by row: 'cell | cell'. */
export const cols = (heads: string, ...steps: string[]): Scene => ({ kind: 'cols', heads: heads.split('|'), steps });
/** A terminal or code listing. Lines starting '$ ' are typed commands, '# ' are remarks. */
export const term = (...steps: string[]): Scene => ({ kind: 'term', steps });
/** A chain of boxes: 'title | detail'. */
export const flow = (...steps: string[]): Scene => ({ kind: 'flow', steps });
/** Drawings that replace each other, for things that move. */
export const art = (...steps: string[]): Scene => ({ kind: 'art', steps });

export const MESSAGE = /^(\d)(?:>(\d) |: )(.*)$/s;

function rich(tag: keyof HTMLElementTagNameMap, className: string, text: string): HTMLElement {
    const node = el(tag, className);
    // Odd parts are the ones that were inside ‹…›
    text.split(/‹(.*?)›/s).forEach((part, i) => {
        if (i % 2 === 0) node.append(part);
        else if (part.startsWith('~')) node.append(el('s', 'sc-off', part.slice(1)));
        else node.append(el('mark', 'sc-on', part));
    });
    return node;
}

function row(heads: number, ...cells: HTMLElement[]): HTMLElement {
    const node = el('div', 'sc-row');
    node.style.gridTemplateColumns = `repeat(${String(heads)}, minmax(0, 1fr))`;
    node.append(...cells);
    return node;
}

function message(step: string, actors: number): HTMLElement {
    const [, from = '0', to, text = step] = MESSAGE.exec(step) ?? [];
    const a = Number(from);
    const b = to === undefined ? a : Number(to);
    const kind = a === b ? 'sc-self' : a < b ? 'sc-right' : 'sc-left';
    const node = rich('div', `sc-msg ${kind}`, text);
    node.style.gridColumn = `${String(Math.min(a, b) + 1)} / ${String(Math.max(a, b) + 2)}`;
    return row(actors, node);
}

function line(scene: Scene, step: string): HTMLElement {
    switch (scene.kind) {
        case 'seq':
            return message(step, scene.heads.length);
        case 'cols':
            return row(scene.heads.length, ...step.split(' | ').map(cell => rich('div', 'sc-cell', cell)));
        case 'flow': {
            const [title = '', detail] = step.split(/ \|(?: |$)/);
            const node = el('div', 'sc-box');
            node.append(rich('strong', '', title));
            if (detail) node.append(rich('span', '', detail));
            return node;
        }
        case 'term': {
            const kind = step.startsWith('$ ') ? 'sc-typed' : step.startsWith('# ') ? 'sc-remark' : '';
            return rich('div', `sc-line ${kind}`, step);
        }
        case 'art':
            return rich('pre', 'sc-art', step);
    }
}

/** The first `count` steps of a scene. */
function draw(scene: Scene, count: number): HTMLElement {
    const root = el('div', `sc sc-${scene.kind}`);
    if (scene.kind === 'seq' || scene.kind === 'cols') {
        const heads = scene.heads.map(head => el('div', 'sc-head', head));
        root.append(row(heads.length, ...heads));
    }
    const shown = scene.steps.slice(0, count);
    const lines = (scene.kind === 'art' ? shown.slice(-1) : shown).map(step => line(scene, step));
    lines.at(-1)?.classList.add('sc-new');
    root.append(...lines);
    return root;
}

export function sceneKit(name: string, scenes: Record<string, Scene>): Kit {
    return {
        name,
        help: 'The picture plays when the card is revealed',
        demo: true,
        scene: true,
        toKey: () => null,
        start(cardId): Session {
            const scene = scenes[cardId];
            let count = 0;
            let revealed = false;
            return {
                get task(): string {
                    return revealed ? 'Watch how it plays out.' : 'Answer first, then reveal to see it happen.';
                },
                par: 0,
                steps: scene?.steps.map(() => 'next') ?? [],
                careful: '',
                get revealed(): boolean {
                    return revealed;
                },
                set revealed(value: boolean) {
                    revealed = value;
                },
                press: (): void => {
                    count++;
                },
                render: (): Node[] => {
                    if (!revealed || !scene) return [el('div', 'sc-wait', '▶')];
                    const counter = el('div', 'vs-status', `${String(count)} / ${String(scene.steps.length)}`);
                    return [draw(scene, count), counter];
                },
                solved: () => false,
                idle: () => true
            };
        }
    };
}
