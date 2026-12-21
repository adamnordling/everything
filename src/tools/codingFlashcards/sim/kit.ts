/** What the practice box needs from a simulation, and the key notation the non-Vim ones share. */
import { el } from '../../../core/dom';

export interface Session {
    /** Parts inside «…» stay blurred until the answer is revealed. */
    task: string;
    /** Keystrokes to beat, or 0 when the card is not scored. */
    par: number;
    press: (key: string) => void;
    /** `send` is for things clicked inside the simulation. */
    render: (history: string, send: (key: string) => void) => Node[];
    solved: () => boolean;
    /** True when Enter is free to move on to the next card. */
    idle: () => boolean;
    /** Keys the simulation needs that the box would otherwise use for itself. */
    claims: (key: string) => boolean;
}

export interface Kit {
    name: string;
    help: string;
    toKey: (event: KeyboardEvent, standIn: boolean) => string | null;
    start: (cardId: string) => Session;
}

export class Sim {
    /** Things that have happened, for the card goals. */
    readonly log = new Set<string>();
    /** The last thing that happened, in words. */
    note = '';

    did(event: string, note: string): void {
        this.log.add(event);
        this.note = note;
    }

    saw(...events: string[]): boolean {
        return events.every(event => this.log.has(event));
    }
}

export interface Task<S> {
    task: string;
    solution: string;
    done: (sim: S) => boolean;
    setup?: (sim: S) => void;
}

export const task = <S>(
    text: string,
    solution: string,
    done: (sim: S) => boolean,
    setup?: (sim: S) => void
): Task<S> => (setup ? { task: text, solution, done, setup } : { task: text, solution, done });

/** '<C-S-t>' is one key, every other character is itself. */
export const parseChords = (keys: string): string[] =>
    (keys.match(/<[^<>\s]+>|[\s\S]/g) ?? []).map(key => (key.length > 1 ? key.slice(1, -1) : key));

const NAMES: Record<string, string> = {
    ' ': 'Space',
    ArrowLeft: 'Left',
    ArrowRight: 'Right',
    ArrowUp: 'Up',
    ArrowDown: 'Down'
};
const NAMED = /^(Enter|Escape|Tab|Backspace|Delete|Home|End|PageUp|PageDown|PrintScreen|F\d{1,2})$/;

/** The key as 'C-A-S-M-name', or the character itself when no modifier is involved. */
export function toChord(event: KeyboardEvent, standIn?: 'C' | 'M'): string | null {
    // AltGr reports Ctrl+Alt on Windows, but types an ordinary character
    const altGr = event.getModifierState('AltGraph');
    const ctrl = (event.ctrlKey && !altGr) || standIn === 'C';
    const alt = event.altKey && !altGr;
    const win = event.metaKey || standIn === 'M';
    const modified = ctrl || alt || win;
    if (!modified && event.key.length === 1 && event.key !== ' ') return event.key;

    let name = NAMES[event.key] ?? (NAMED.test(event.key) ? event.key : '');
    if (!name) {
        // The physical key, so that Alt and Shift do not change which letter it is
        if (/^Key[A-Z]$/.test(event.code)) name = event.code.slice(3).toLowerCase();
        else if (/^Digit\d$/.test(event.code)) name = event.code.slice(5);
        else if (['+', '=', '-', '.', ';', '%', '"', ',', '['].includes(event.key)) name = event.key;
        else if (event.code === 'Period') name = '.';
        else return null;
    }
    return `${ctrl ? 'C-' : ''}${alt ? 'A-' : ''}${event.shiftKey ? 'S-' : ''}${win ? 'M-' : ''}${name}`;
}

export function makeKit<S extends Sim>(options: {
    name: string;
    help: string;
    standIn: 'C' | 'M';
    tasks: Record<string, Task<S>>;
    create: () => S;
    press: (sim: S, key: string) => void;
    render: (sim: S, send: (key: string) => void) => Node[];
    idle: (sim: S) => boolean;
    claims: (sim: S, key: string) => boolean;
}): Kit {
    return {
        name: options.name,
        help: options.help,
        toKey: (event, standIn) => toChord(event, standIn ? options.standIn : undefined),
        start(cardId): Session {
            const found = options.tasks[cardId];
            const sim = options.create();
            found?.setup?.(sim);
            return {
                task: found?.task ?? 'Free play: try anything here.',
                par: 0,
                press: key => {
                    options.press(sim, key);
                },
                render: (history, send) => {
                    const status = el('div', 'vs-status');
                    status.append(el('span', 'sm-note', sim.note), el('span', 'vs-keys', history));
                    return [...options.render(sim, send), status];
                },
                solved: () => found?.done(sim) ?? false,
                idle: () => options.idle(sim),
                claims: key => options.claims(sim, key)
            };
        }
    };
}

/** A list in a floating box, used by menus and dialogs. */
export function popup(title: string, lines: string[], selected = -1): HTMLElement {
    const box = el('div', 'vs-popup');
    box.append(el('strong', '', title));
    lines.forEach((line, i) => box.append(el('div', i === selected ? 'active' : '', line)));
    return box;
}
