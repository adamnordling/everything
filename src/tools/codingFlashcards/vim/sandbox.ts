/** The box under a flashcard: a simulation to type into, or a demo to watch before trying it for real. */
import { el } from '../../../core/dom';
import { CHROME_KIT } from '../sim/chrome';
import type { Kit, Session } from '../sim/kit';
import { SCENE_KITS } from '../scenes';
import { LINUX_KIT } from '../sim/linux';
import { WINDOWS_KIT } from '../sim/windows';
import { VIM_KIT } from './session';
import './sandbox.css';
import '../sim/sims.css';

interface SandboxActions {
    reveal: () => void;
    next: () => void;
    prev: () => void;
    solved: (cardId: string) => void;
}

interface Sandbox {
    /** Shows the task for a card, or hides the box. The same card again keeps its progress. */
    load: (deckId: string | null, cardId?: string, revealed?: boolean) => void;
}

type KeyboardLock = { lock?: () => Promise<void>; unlock?: () => void };

/** By deck id. A deck without an entry has no practice box. */
const KITS: Record<string, Kit> = {
    'neovim-lazyvim': VIM_KIT,
    'chromium-browser': CHROME_KIT,
    'windows-power': WINDOWS_KIT,
    'terminal-tmux': LINUX_KIT,
    ...SCENE_KITS
};

/** Held down, this key stands in for Ctrl in the terminal, where the browser keeps Ctrl+W. */
const STAND_IN = 'Backquote';

const MODIFIERS: Array<[string, string]> = [
    ['M-', 'Win'],
    ['C-', 'Ctrl'],
    ['A-', 'Alt'],
    ['S-', 'Shift']
];
const KEY_NAMES: Record<string, string> = {
    Escape: 'Esc',
    PageUp: 'PgUp',
    PageDown: 'PgDn',
    PrintScreen: 'PrtScn',
    Left: '←',
    Right: '→',
    Up: '↑',
    Down: '↓'
};

/** 'C-S-t' as it reads on a keyboard. */
function keyLabel(key: string): string {
    const [, prefix = '', name = key] = /^((?:[CASM]-)*)(.+)$/.exec(key) ?? [];
    const held = MODIFIERS.filter(([code]) => prefix.includes(code)).map(([, label]) => label);
    return [...held, KEY_NAMES[name] ?? (name.length === 1 ? name.toUpperCase() : name)].join('+');
}

/** One cap per shortcut, and one for each run of typed text. */
function keyCaps(steps: string[]): Array<{ label: string; from: number; to: number }> {
    const caps: Array<{ label: string; from: number; to: number }> = [];
    for (let from = 0; from < steps.length;) {
        let to = from + 1;
        while (steps[from]?.length === 1 && steps[to]?.length === 1) to++;
        // Two letters are two presses in a menu, not a word
        if (to - from < 3) to = from + 1;
        const label = to - from > 1 ? steps.slice(from, to).join('') : keyLabel(steps[from] ?? '');
        caps.push({ label, from, to });
        from = to;
    }
    return caps;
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
    focusMode.title = 'Fullscreen, so more shortcuts reach the simulation. Hold Esc to leave.';
    head.append(task, reset, focusMode, status);

    const careful = el('p', 'vs-careful');
    const caps = el('div', 'vs-caps');
    const box = el('div', 'vs-box');
    const help = el('p', 'vs-help');
    root.append(head, careful, caps, box, help);
    root.setAttribute('aria-live', 'off');
    host.appendChild(root);

    let kit = VIM_KIT;
    let cardId: string | null = null;
    let session: Session | null = null;
    let solved = false;
    let revealed = false;
    let history = '';
    let keyCount = 0;
    let standIn = false;
    /** How many steps of the demo have played. */
    let step = 0;
    let timer: number | undefined;

    function renderTask(): void {
        // Odd parts are the ones that were inside «…»
        const parts = (session?.task ?? '').split(/«(.*?)»/).map((part, i) => {
            if (i % 2 === 0) return part;
            const spoiler = el('span', revealed || solved ? 'vs-spoiler revealed' : 'vs-spoiler', part);
            spoiler.ariaHidden = String(!(revealed || solved));
            return spoiler;
        });
        task.replaceChildren(...parts);
    }

    function renderCaps(): void {
        const shown = kit.demo && !kit.scene && revealed && session ? keyCaps(session.steps) : [];
        caps.replaceChildren(
            ...shown.map(cap => el('kbd', step > cap.from && step <= cap.to ? 'active' : '', cap.label))
        );
    }

    function render(): void {
        if (!session) return;
        session.revealed = revealed;
        box.replaceChildren(...session.render(history, send));
        renderTask();
        renderCaps();
        careful.textContent = session.careful;
        const par = session.par;
        if (solved) {
            status.textContent = par
                ? `✓ Solved in ${keyCount} keys · par ${par} · Enter for next`
                : '✓ Solved · Enter for next';
        } else status.textContent = par ? `${keyCount} keys · par ${par}` : '';
    }

    function send(key: string): void {
        if (!session || cardId === null || kit.demo) return;
        const shown = key === ' ' ? '␣' : key.length > 1 && !key.startsWith('<') ? `[${key}]` : key;
        history = (history + shown).slice(-32);
        session.press(key);
        if (!solved) keyCount++;
        if (!solved && session.solved()) {
            solved = true;
            actions.solved(cardId);
        }
        render();
    }

    function playStep(): void {
        const key = session?.steps[step];
        if (!session || key === undefined) return;
        session.press(key);
        step++;
        render();
        // Typed text runs quickly, shortcuts wait long enough to be seen
        const typing = key.length === 1 && session.steps[step]?.length === 1;
        timer = window.setTimeout(playStep, typing ? 120 : 1100);
    }

    function restart(): void {
        window.clearTimeout(timer);
        step = 0;
        session = cardId === null ? null : kit.start(cardId);
        solved = false;
        history = '';
        keyCount = 0;
        render();
        if (kit.demo && (revealed || !kit.scene)) timer = window.setTimeout(playStep, kit.scene ? 300 : 900);
    }

    function setMode(demo: boolean): void {
        // A demo takes no keys, so the box must not take focus either
        if (demo) box.removeAttribute('tabindex');
        else box.tabIndex = 0;
        box.setAttribute('role', demo ? 'group' : 'application');
        box.classList.toggle('vs-demo', demo);
        focusMode.hidden = demo;
        reset.textContent = demo ? 'Replay' : 'Reset';
    }

    const cardKeys: Record<string, () => void> = { KeyR: actions.reveal, KeyN: actions.next, KeyP: actions.prev };

    function handle(event: KeyboardEvent): void {
        // Nothing typed here may reach the flashcard or site shortcuts
        event.stopPropagation();
        if (!session || kit.demo) return;
        if (event.code === STAND_IN && kit !== VIM_KIT) {
            event.preventDefault();
            standIn = true;
            return;
        }
        const key = kit.toKey(event, standIn);
        if (event.key === 'Escape' && event.shiftKey) {
            event.preventDefault();
            box.blur();
            return;
        }
        if (!standIn && event.altKey && !event.ctrlKey) {
            const action = cardKeys[event.code];
            if (action) {
                event.preventDefault();
                action();
                return;
            }
        }
        if (key === null) return;
        event.preventDefault();
        if (solved && (key === 'Enter' || key === '<CR>') && session.idle()) {
            actions.next();
            return;
        }
        send(key);
    }

    box.addEventListener('keydown', handle);
    box.addEventListener('keyup', event => {
        if (event.code === STAND_IN) standIn = false;
    });

    // Ctrl+W cannot be blocked outside focus mode, so at least ask before the tab closes
    const warn = (event: BeforeUnloadEvent): void => {
        event.preventDefault();
    };
    box.addEventListener('focus', () => {
        window.addEventListener('beforeunload', warn);
    });
    box.addEventListener('blur', () => {
        standIn = false;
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
        if (!kit.demo) box.focus();
    });

    return {
        load(deckId, id, isRevealed = false): void {
            const next = deckId === null ? undefined : KITS[deckId];
            root.hidden = !next || id === undefined;
            if (!next || id === undefined) {
                window.clearTimeout(timer);
                cardId = null;
                return;
            }
            const justRevealed = isRevealed && !revealed;
            revealed = isRevealed;
            if (id === cardId) {
                // A demo starts over on reveal, so the keys can be followed as it plays
                if (kit.demo && justRevealed) restart();
                else render();
                return;
            }
            kit = next;
            cardId = id;
            box.setAttribute('aria-label', kit.demo ? kit.name : `${kit.name}. Shift+Escape leaves.`);
            const typing =
                'Click inside to type · Alt+R reveal · Alt+N / Alt+P next / previous · Shift+Esc or click outside to leave';
            help.textContent = kit.demo ? `${kit.help} · Alt+N / Alt+P next / previous` : `${typing} · ${kit.help}`;
            setMode(kit.demo);
            restart();
        }
    };
}
