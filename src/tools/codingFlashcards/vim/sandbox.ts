/** The practice box under a flashcard: takes the keyboard while focused and draws the simulation. */
import { el } from '../../../core/dom';
import { CHROME_KIT } from '../sim/chrome';
import type { Kit, Session } from '../sim/kit';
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
    'terminal-tmux': LINUX_KIT
};

/** Held down, this key stands in for Ctrl or Win, which the browser and Windows often keep. */
const STAND_IN = 'Backquote';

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

    const box = el('div', 'vs-box');
    box.tabIndex = 0;
    box.setAttribute('role', 'application');
    const help = el('p', 'vs-help');
    root.append(head, box, help);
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

    function render(): void {
        if (!session) return;
        box.replaceChildren(...session.render(history, send));
        renderTask();
        const par = session.par;
        if (solved) {
            status.textContent = par
                ? `✓ Solved in ${keyCount} keys · par ${par} · Enter for next`
                : '✓ Solved · Enter for next';
        } else status.textContent = par ? `${keyCount} keys · par ${par}` : '';
    }

    function send(key: string): void {
        if (!session || cardId === null) return;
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

    function restart(): void {
        session = cardId === null ? null : kit.start(cardId);
        solved = false;
        history = '';
        keyCount = 0;
        render();
    }

    const cardKeys: Record<string, () => void> = { KeyR: actions.reveal, KeyN: actions.next, KeyP: actions.prev };

    function handle(event: KeyboardEvent): void {
        // Nothing typed here may reach the flashcard or site shortcuts
        event.stopPropagation();
        if (!session) return;
        if (event.code === STAND_IN && kit !== VIM_KIT) {
            event.preventDefault();
            standIn = true;
            return;
        }
        const key = kit.toKey(event, standIn);
        const claimed = key !== null && session.claims(key);
        if (!claimed && event.key === 'Escape' && event.shiftKey) {
            event.preventDefault();
            box.blur();
            return;
        }
        if (!claimed && !standIn && event.altKey && !event.ctrlKey) {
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

    box.addEventListener('keydown', event => {
        // Windows only reports PrintScreen on release
        if (event.key !== 'PrintScreen') handle(event);
    });
    box.addEventListener('keyup', event => {
        if (event.code === STAND_IN) standIn = false;
        else if (event.key === 'PrintScreen') handle(event);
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
        box.focus();
    });

    return {
        load(deckId, id, isRevealed = false): void {
            const next = deckId === null ? undefined : KITS[deckId];
            root.hidden = !next || id === undefined;
            if (!next || id === undefined) return;
            revealed = isRevealed;
            if (id === cardId) {
                renderTask();
                return;
            }
            kit = next;
            cardId = id;
            box.setAttribute('aria-label', `${kit.name}. Shift+Escape leaves.`);
            help.textContent = `Click inside to type · Alt+R reveal · Alt+N / Alt+P next / previous · Shift+Esc or click outside to leave · ${kit.help}`;
            restart();
        }
    };
}
