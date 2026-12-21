/** The practice box under a Vim flashcard: takes the keyboard while focused and draws the engine's state. */
import { el } from '../../../core/dom';
import { VIEW_HEIGHT, Vim, parseKeys, type Buffer } from './engine';
import { FREE_PLAY, SCENARIOS, isSolved, type Scenario } from './scenarios';
import './sandbox.css';

interface SandboxActions {
    reveal: () => void;
    next: () => void;
    prev: () => void;
    solved: (cardId: string) => void;
}

interface Sandbox {
    /** Shows the task for a card, or hides the box for null. The same card again keeps its progress. */
    load: (cardId: string | null, revealed?: boolean) => void;
}

type KeyboardLock = { lock?: () => Promise<void>; unlock?: () => void };

/** Dead keys on Swedish and US-International layouts, by physical key: [plain, shift, AltGr]. */
const DEAD_KEYS: Record<string, [string, string, string]> = {
    BracketRight: ['', '^', '~'],
    Equal: ['', '`', ''],
    Backquote: ['`', '~', ''],
    Quote: ["'", '"', ''],
    Digit6: ['', '^', '']
};

const NAMED: Record<string, string> = {
    Escape: '<Esc>',
    Enter: '<CR>',
    Backspace: '<BS>',
    Delete: '<Del>',
    Tab: '<Tab>',
    ArrowLeft: '<Left>',
    ArrowRight: '<Right>',
    ArrowUp: '<Up>',
    ArrowDown: '<Down>'
};

/** The key in Vim notation, or null to leave it to the browser. */
function toVimKey(event: KeyboardEvent): string | null {
    if (event.metaKey) return null;
    // AltGr reports Ctrl+Alt on Windows, but types an ordinary character
    const altGr = event.getModifierState('AltGraph') || (event.ctrlKey && event.altKey);
    if (event.key === 'Dead') {
        const dead = DEAD_KEYS[event.code];
        return dead?.[altGr ? 2 : event.shiftKey ? 1 : 0] || null;
    }
    if (!altGr && event.ctrlKey) {
        if (event.code === 'Slash' || event.code === 'NumpadDivide' || event.key === '/') return '<C-/>';
        if (event.shiftKey) return null;
        if (event.key === '[') return '<Esc>';
        return event.key.length === 1 ? `<C-${event.key.toLowerCase()}>` : null;
    }
    if (!altGr && event.altKey) {
        return event.code.startsWith('Key') ? `<A-${event.code.slice(3).toLowerCase()}>` : null;
    }
    return NAMED[event.key] ?? (event.key.length === 1 ? event.key : null);
}

export function createSandbox(host: HTMLElement, actions: SandboxActions): Sandbox {
    const root = el('div', 'vs-root');
    const head = el('div', 'vs-head');
    const task = el('p', 'vs-task');
    const status = el('span', 'vs-result');
    const reset = el('button', 'btn-action-pill', 'Reset');
    const focusMode = el('button', 'btn-action-pill', 'Focus mode');
    reset.type = 'button';
    focusMode.type = 'button';
    focusMode.title = 'Fullscreen, so Ctrl+W, Ctrl+T and Ctrl+N reach Vim. Hold Esc to leave.';
    head.append(task, status, reset, focusMode);

    const box = el('div', 'vs-box');
    box.tabIndex = 0;
    box.setAttribute('role', 'application');
    box.setAttribute('aria-label', 'Vim practice. Shift+Escape leaves.');
    const help = el(
        'p',
        'vs-help',
        'Click inside to type · Alt+R reveal · Alt+N / Alt+P next / previous card · Shift+Esc or click outside to leave'
    );
    root.append(head, box, help);
    root.setAttribute('aria-live', 'off');
    host.appendChild(root);

    let cardId: string | null = null;
    let scenario: Scenario = FREE_PLAY;
    let vim = new Vim(scenario.buffers);
    let solved = false;
    let revealed = false;
    let history = '';
    let keyCount = 0;

    function renderBuffer(buffer: Buffer, active: boolean): HTMLElement {
        const pane = el('div', 'vs-pane');
        const top = active ? vim.top : Math.max(0, buffer.cur.row - VIEW_HEIGHT + 1);
        const search = active ? vim.searchRegex() : null;
        for (let r = top; r < top + VIEW_HEIGHT; r++) {
            const text = buffer.lines[r];
            const line = el('div', 'vs-line');
            if (text === undefined) {
                line.append(el('span', 'vs-gutter', '~'));
                pane.append(line);
                continue;
            }
            // Relative numbers, as LazyVim shows them
            const number = r === buffer.cur.row ? r + 1 : Math.abs(r - buffer.cur.row);
            line.append(el('span', buffer.diagnostics.includes(r) ? 'vs-gutter vs-error' : 'vs-gutter', String(number)));
            const found = new Set<number>();
            for (const match of search ? text.matchAll(search) : []) {
                for (let i = 0; i < match[0].length; i++) found.add(match.index + i);
            }
            // One extra cell so the cursor can sit past the end of the line
            const cells = `${text} `;
            let run = '';
            let runClass = '';
            const flush = (): void => {
                if (run) line.append(el('span', runClass, run));
                run = '';
            };
            for (let c = 0; c < cells.length; c++) {
                const label = active ? vim.flash.get(`${r}:${c}`) : undefined;
                if (label) {
                    flush();
                    line.append(el('span', 'vs-label', label));
                    continue;
                }
                const isCursor = active && r === buffer.cur.row && c === buffer.cur.col;
                const cls = isCursor
                    ? `vs-cursor vs-cursor-${vim.mode}`
                    : active && vim.isSelected(r, c)
                      ? 'vs-selected'
                      : found.has(c)
                        ? 'vs-found'
                        : '';
                if (cls !== runClass) flush();
                runClass = cls;
                run += cells.charAt(c);
            }
            flush();
            pane.append(line);
        }
        return pane;
    }

    function renderTask(): void {
        // Odd parts are the ones that were inside «…»
        const parts = scenario.task.split(/«(.*?)»/).map((part, i) => {
            if (i % 2 === 0) return part;
            const spoiler = el('span', revealed || solved ? 'vs-spoiler revealed' : 'vs-spoiler', part);
            spoiler.ariaHidden = String(!(revealed || solved));
            return spoiler;
        });
        task.replaceChildren(...parts);
    }

    function render(): void {
        const tabs = el('div', 'vs-tabs');
        for (const buffer of vim.buffers) {
            const changed = buffer.lines.join('\n') !== buffer.saved;
            tabs.append(el('span', buffer === vim.buffer ? 'vs-tab active' : 'vs-tab', buffer.name + (changed ? ' ●' : '')));
        }

        const body = el('div', 'vs-body');
        if (vim.explorer) {
            const tree = el('div', 'vs-explorer');
            tree.append(el('div', '', '▾ project'));
            for (const name of [...vim.buffers.map(b => b.name), 'package.json', 'README.md']) {
                tree.append(el('div', name === vim.buffer.name ? 'active' : '', `  ${name}`));
            }
            body.append(tree);
        }
        const windows = el('div', `vs-windows vs-split-${vim.splitDirection}`);
        vim.windows.forEach((index, i) => {
            const buffer = vim.buffers[index];
            if (buffer) windows.append(renderBuffer(buffer, i === vim.activeWindow));
        });
        body.append(windows);

        if (vim.popup || vim.terminal || vim.closed) {
            const popup = el('div', 'vs-popup');
            if (vim.closed) {
                popup.append(el('strong', '', 'You quit Vim'), el('div', '', 'Press any key to reopen'));
            } else if (vim.popup) {
                popup.append(el('strong', '', vim.popup.title));
                vim.popup.lines.forEach((text, i) => {
                    popup.append(el('div', i === vim.popup?.selected ? 'active' : '', text));
                });
            } else {
                popup.append(el('strong', '', 'Terminal (mock)'), el('div', '', '$ _'), el('div', '', 'Ctrl+/ closes'));
            }
            body.append(popup);
        }

        const bar = el('div', 'vs-status');
        bar.append(
            el('span', `vs-mode vs-mode-${vim.mode}`, vim.mode.toUpperCase()),
            el('span', '', vim.recording ? `recording @${vim.recording}` : ''),
            el('span', 'vs-keys', history),
            el('span', '', `${vim.cur.row + 1}:${vim.cur.col + 1}`)
        );
        const command = el('div', 'vs-command', vim.commandLine || vim.message || ' ');
        box.replaceChildren(tabs, body, bar, command);

        renderTask();
        const par = scenario.challenge ? parseKeys(scenario.solution).length : 0;
        if (solved) {
            status.textContent = par
                ? `✓ Solved in ${keyCount} keys · par ${par} · Enter for next`
                : '✓ Solved · Enter for next';
        } else status.textContent = par ? `${keyCount} keys · par ${par}` : '';
    }

    function restart(): void {
        vim = new Vim(scenario.buffers);
        solved = false;
        history = '';
        keyCount = 0;
        render();
    }

    const cardKeys: Record<string, () => void> = { KeyR: actions.reveal, KeyN: actions.next, KeyP: actions.prev };
    box.addEventListener('keydown', event => {
        // Nothing typed here may reach the flashcard or site shortcuts
        event.stopPropagation();
        if (event.key === 'Escape' && event.shiftKey) {
            event.preventDefault();
            box.blur();
            return;
        }
        if (event.altKey && !event.ctrlKey) {
            const action = cardKeys[event.code];
            if (action) {
                event.preventDefault();
                action();
                return;
            }
        }
        const key = toVimKey(event);
        if (key === null) return;
        event.preventDefault();
        if (solved && key === '<CR>' && vim.mode === 'normal') {
            actions.next();
            return;
        }
        history = (history + (key === ' ' ? '␣' : key)).slice(-24);
        vim.press(key);
        if (!solved) keyCount++;
        if (!solved && cardId !== null && isSolved(vim, scenario)) {
            solved = true;
            actions.solved(cardId);
        }
        render();
    });

    // Ctrl+W cannot be blocked outside focus mode, so at least ask before the tab closes
    const warn = (event: BeforeUnloadEvent): void => {
        event.preventDefault();
    };
    box.addEventListener('focus', () => {
        window.addEventListener('beforeunload', warn);
    });
    box.addEventListener('blur', () => {
        window.removeEventListener('beforeunload', warn);
    });

    const keyboard = (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;
    focusMode.addEventListener('click', () => {
        if (document.fullscreenElement === root) {
            void document.exitFullscreen();
            return;
        }
        void root
            .requestFullscreen()
            .then(async () => {
                box.focus();
                await keyboard?.lock?.();
            })
            .catch(() => undefined);
    });
    root.addEventListener('fullscreenchange', () => {
        const isFull = document.fullscreenElement === root;
        focusMode.textContent = isFull ? 'Exit focus mode' : 'Focus mode';
        if (!isFull) keyboard?.unlock?.();
    });

    reset.addEventListener('click', () => {
        restart();
        box.focus();
    });

    return {
        load(id: string | null, isRevealed = false): void {
            root.hidden = id === null;
            if (id === null) return;
            revealed = isRevealed;
            if (id === cardId) {
                renderTask();
                return;
            }
            cardId = id;
            scenario = SCENARIOS[id] ?? FREE_PLAY;
            restart();
        }
    };
}
