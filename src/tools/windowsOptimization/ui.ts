import { escapeHtml as esc } from '../../core/dom';
import { jumpTo, spySections } from '../../core/sectionRail';
import { type Profile } from './hardwareData';
import { searchUrl } from './detect';

export const link = (label: string, href: string): string =>
    `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="link-chip">${esc(label)} ↗</a>`;

export const search = (label: string, ...words: string[]): string => link(label, searchUrl(...words));

export const list = (items: Array<string | false>, tag: 'ul' | 'ol' = 'ul'): string =>
    `<${tag} class="${tag === 'ul' ? 'clean-bullet-list' : 'ordered-step-list'}">${items
        .filter((i): i is string => Boolean(i))
        .map(i => `<li>${i}</li>`)
        .join('')}</${tag}>`;

/** A copyable command block. */
export const command = (title: string, cmd: string, label = 'Copy'): string => `
    <div class="terminal-code-window">
        <div class="terminal-bar">
            <div class="terminal-badge"><span class="terminal-dot"></span><span class="terminal-title">${esc(title)}</span></div>
            <button type="button" class="btn-action-pill copy-btn-trigger" data-copy="${esc(cmd)}">${esc(label)}</button>
        </div>
        <pre class="terminal-code-body"><code>${esc(cmd)}</code></pre>
    </div>`;

/** How to undo a step, optionally with the command that does it. */
export const undo = (html: string, cmd?: string): string => `
    <div class="revert-box">
        <div class="wo-row">
            <span class="revert-title">How to undo</span>
            ${cmd ? `<button type="button" class="btn-text-link copy-btn-trigger" data-copy="${esc(cmd)}">Copy undo command</button>` : ''}
        </div>
        <span class="revert-text">${html}${cmd ? ` <code>${esc(cmd)}</code>` : ''}</span>
    </div>`;

export const step = (title: string, body: string, action = ''): string => `
    <div class="step-content-box">
        <div class="wo-row"><strong class="wo-step-title">${title}</strong>${action}</div>
        ${body}
    </div>`;

export const note = (html: string): string => `<p class="wo-note">${html}</p>`;

export const warn = (html: string, tone: 'info' | 'warn' | 'danger' = 'warn'): string =>
    `<div class="advisory-pill ${tone}">${html}</div>`;

export const needsHardware = (): string =>
    note(
        'These steps depend on your hardware. <strong>Run the scan at the top</strong>, or set the form factor, processor and graphics card yourself.'
    );

/** The name to search for: the board on a self-built desktop, the model on a branded PC or laptop. */
export function machineName(p: Profile): string {
    const board = p.scan['MOBO'] ?? '';
    const model = `${p.scan['MAKER'] ?? ''} ${p.scan['MODEL'] ?? ''}`.trim();
    return p.form === 'laptop' || p.maker === 'oem' ? model || board : board || model;
}

export const DDU_URL = 'https://www.wagnardsoft.com/display-driver-uninstaller-ddu-';

export const windowsName = (p: Profile): string => (p.os === 'win11' ? 'Windows 11' : 'Windows 10');

/** The side rail and jump pills; `prefix` keeps each guide's element ids apart. */
export function wireStepNav(view: HTMLElement, prefix: string): void {
    const el = (id: string): HTMLElement | null => view.querySelector<HTMLElement>(`#${prefix}-${id}`);
    const setActive = (id: string): void => {
        view.querySelectorAll<HTMLElement>('[data-wo-jump]').forEach(btn => {
            btn.classList.toggle('is-in-view', btn.dataset['woJump'] === id);
        });
    };
    const buttons = [...view.querySelectorAll<HTMLButtonElement>('[data-wo-jump]')];
    // The rail and the pills name the same sections
    const sections = [...new Set(buttons.map(btn => btn.dataset['woJump'] ?? ''))].flatMap(id => {
        const target = el(`section-${id}`);
        return target ? [{ id, target }] : [];
    });
    const spy = spySections(
        view,
        sections.map(s => s.target),
        index => {
            setActive(sections[index]?.id ?? '');
        }
    );
    buttons.forEach(btn => {
        const index = sections.findIndex(s => s.id === btn.dataset['woJump']);
        const section = sections[index];
        if (!section) return;
        btn.addEventListener('click', () => {
            spy.hold(index);
            jumpTo(section.target, index === sections.length - 1);
        });
    });
}
