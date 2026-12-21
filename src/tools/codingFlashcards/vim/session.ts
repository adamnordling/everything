/** The Vim engine as a practice session: its screen, keys and card tasks. */
import { el } from '../../../core/dom';
import { popup, type Kit, type Session } from '../sim/kit';
import { VIEW_HEIGHT, Vim, parseKeys, type Buffer } from './engine';
import { FREE_PLAY, SCENARIOS, isSolved } from './scenarios';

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

function renderBuffer(vim: Vim, buffer: Buffer, active: boolean): HTMLElement {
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

function renderVim(vim: Vim, history: string): Node[] {
    const tabs = el('div', 'vs-tabs');
    for (const buffer of vim.buffers) {
        const changed = buffer.lines.join('\n') !== buffer.saved;
        tabs.append(
            el('span', buffer === vim.buffer ? 'vs-tab active' : 'vs-tab', buffer.name + (changed ? ' ●' : ''))
        );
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
        if (buffer) windows.append(renderBuffer(vim, buffer, i === vim.activeWindow));
    });
    body.append(windows);
    if (vim.closed) body.append(popup('You quit Vim', ['Press any key to reopen']));
    else if (vim.popup) body.append(popup(vim.popup.title, vim.popup.lines, vim.popup.selected));
    else if (vim.terminal) body.append(popup('Terminal (mock)', ['$ _', 'Ctrl+/ closes']));

    const bar = el('div', 'vs-status');
    bar.append(
        el('span', `vs-mode vs-mode-${vim.mode}`, vim.mode.toUpperCase()),
        el('span', '', vim.recording ? `recording @${vim.recording}` : ''),
        el('span', 'vs-keys', history),
        el('span', '', `${vim.cur.row + 1}:${vim.cur.col + 1}`)
    );
    return [tabs, body, bar, el('div', 'vs-command', vim.commandLine || vim.message || ' ')];
}

export const VIM_KIT: Kit = {
    name: 'Vim practice',
    help: 'Use Focus mode for Ctrl+W',
    demo: false,
    toKey: toVimKey,
    start(cardId): Session {
        const scenario = SCENARIOS[cardId] ?? FREE_PLAY;
        const vim = new Vim(scenario.buffers);
        return {
            task: scenario.task,
            par: scenario.challenge ? parseKeys(scenario.solution).length : 0,
            press: (key): void => {
                vim.press(key);
            },
            render: history => renderVim(vim, history),
            solved: () => isSolved(vim, scenario),
            idle: () => vim.mode === 'normal',
            steps: [],
            careful: '',
            revealed: false
        };
    }
};
