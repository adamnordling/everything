// The scan box shared by both optimization guides: either script can be pasted into either one.
import { SCAN_SCRIPT as LINUX_SCRIPT } from '../linuxOptimization/detect';
import { SCAN_SCRIPT as WINDOWS_SCRIPT } from './detect';
import { command, list, note } from './ui';

type System = 'windows' | 'linux';

const SYSTEMS: Record<System, { name: string; body: string }> = {
    windows: {
        name: 'Windows',
        body: `${list(
            [
                'Press <kbd>Win</kbd>+<kbd>X</kbd>, then <kbd>A</kbd>, to open <strong>Terminal (Admin)</strong> or <strong>Windows PowerShell (Admin)</strong>. Choose <strong>Yes</strong>.',
                'Right-click in the window to paste, then press <kbd>Enter</kbd>.',
                'The result is copied for you. Paste it into the field below; it applies by itself.'
            ],
            'ol'
        )}${command('PowerShell (Administrator): reads your hardware, changes nothing', WINDOWS_SCRIPT, 'Copy scan')}`
    },
    linux: {
        name: 'Linux',
        body: `${list(
            [
                'Open a terminal, usually <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>T</kbd>.',
                'Paste with <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>V</kbd> and press <kbd>Enter</kbd>. No <code>sudo</code> needed.',
                'The result is copied if your system allows it. Paste it into the field below; it applies by itself.'
            ],
            'ol'
        )}${command('Terminal: reads your hardware, changes nothing', LINUX_SCRIPT, 'Copy scan')}${note('For a real Linux install or live USB, not Git Bash or WSL.')}`
    }
};

/** Fills the mount with a tab per system, opening on the guide's own. */
export function mountScanBox(mount: HTMLElement | null, own: System): void {
    if (!mount) return;
    const systems = Object.entries(SYSTEMS);

    mount.innerHTML = `
        <div class="tool-tabs" role="group" aria-label="System to scan">${systems
            .map(([id, s]) => `<button type="button" data-scan-tab="${id}">${s.name}</button>`)
            .join('')}</div>
        ${systems.map(([id, s]) => `<div class="wo-body" data-scan-panel="${id}">${s.body}</div>`).join('')}`;

    const show = (system: string): void => {
        mount.querySelectorAll<HTMLButtonElement>('[data-scan-tab]').forEach(tab => {
            const active = tab.dataset['scanTab'] === system;
            tab.classList.toggle('active', active);
            tab.setAttribute('aria-pressed', String(active));
        });
        mount.querySelectorAll<HTMLElement>('[data-scan-panel]').forEach(panel => {
            // Not `hidden`: the panel's own flex layout would override it
            panel.classList.toggle('is-hidden', panel.dataset['scanPanel'] !== system);
        });
    };
    mount.addEventListener('click', e => {
        const tab = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-scan-tab]');
        if (tab?.dataset['scanTab']) show(tab.dataset['scanTab']);
    });
    show(own);
}
