/** Page pieces shared by the Claude Code and the Codex setup. */

import { copyText, el, req } from '../../core/dom';
import type { Notes } from './notes';

const GITHUB_ICON =
    '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';

export function button(className: string, text: string, onClick: () => void): HTMLButtonElement {
    const node = el('button', className, text);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
}

/** Two lines under a description: a green dot with what the option gains, a red dot with what it costs. */
export function notes({ pro, con }: Notes): HTMLElement {
    const box = el('span', 'cas-notes');
    box.append(el('small', 'cas-note cas-note-pro', pro), el('small', 'cas-note cas-note-con', con));
    return box;
}

/** A checkbox with its explanation underneath, and optionally the green and red notes. */
export function option(
    label: string,
    help: string,
    checked: boolean,
    onChange: (checked: boolean) => void,
    note?: Notes
): HTMLElement {
    const row = el('label', 'cas-option');
    const box = el('input', 'task-check-custom');
    box.type = 'checkbox';
    box.checked = checked;
    box.addEventListener('change', () => {
        onChange(box.checked);
    });
    const text = el('span', undefined, label);
    text.append(el('small', undefined, help));
    if (note) text.append(notes(note));
    row.append(box, text);
    return row;
}

export function commandBlocks(commands: [string, string][]): HTMLElement[] {
    return commands.map(([title, command]) => {
        const block = el('div', 'cas-command');
        const copy = button('btn-action-pill', 'Copy', () => {
            copyText(command, copy);
        });
        copy.setAttribute('aria-label', `Copy: ${title}`);
        block.append(el('strong', undefined, title), el('pre', undefined, command), copy);
        return block;
    });
}

/** A button-like link to a GitHub repository, given as `owner/name`. */
export function repoLink(repo: string): HTMLAnchorElement {
    const link = el('a', 'btn-action-pill cas-repo');
    link.href = `https://github.com/${repo}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.innerHTML = GITHUB_ICON;
    link.append(repo, ' ↗');
    return link;
}

export interface Preview {
    root: HTMLElement;
    text: HTMLTextAreaElement;
}

/** A read-only code window with a copy button, placed in `[data-preview="name"]`. */
export function preview(stage: HTMLElement, name: string, title: string): Preview {
    const root = req(`[data-preview="${name}"]`, stage);
    root.className = 'terminal-code-window';
    const text = el('textarea', 'terminal-code-area cas-preview');
    text.readOnly = true;
    text.spellcheck = false;
    text.setAttribute('aria-label', title);
    const bar = el('div', 'terminal-bar');
    const badge = el('div', 'terminal-badge');
    badge.append(el('span', 'terminal-dot'), el('span', 'terminal-title', title));
    const copy = button('btn-action-pill', 'Copy', () => {
        copyText(text.value, copy);
    });
    copy.setAttribute('aria-label', `Copy ${title}`);
    bar.append(badge, copy);
    root.append(bar, text);
    return { root, text };
}
