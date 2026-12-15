import { escapeHtml as esc } from '../../../core/dom';
import { labelScene, splitV, wrapSvg, type Scene } from './shared';

function winSnapZ(): string {
    return wrapSvg(
        `
        <rect x="16" y="14" width="66" height="64" rx="4" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
        <rect x="86" y="14" width="66" height="64" rx="4" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
        <rect class="cf-svg-pulse-box" x="168" y="14" width="66" height="30" rx="4" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
        <rect x="168" y="48" width="66" height="30" rx="4" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
        <rect x="238" y="14" width="66" height="64" rx="4" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
    `,
        'Windows 11 Snap Layouts grid'
    );
}

function winMonitorMove(): string {
    return wrapSvg(
        `
        <rect x="16" y="16" width="124" height="60" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
        <text x="78" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="var(--text-muted)">Monitor 1</text>
        <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="14" font-weight="800" fill="var(--accent-brand)">⇄</text>
        <rect class="cf-svg-pulse-box" x="180" y="16" width="124" height="60" rx="5" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
        <text x="242" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-brand)">Monitor 2 [Win]</text>
    `,
        'Move window across monitors'
    );
}

function winTaskbarNum(): string {
    return wrapSvg(
        `
        <rect x="16" y="48" width="288" height="28" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
        <rect class="cf-svg-pulse-box" x="26" y="53" width="38" height="18" rx="3" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
        <text x="45" y="65" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-brand)">[1]</text>
        <rect x="72" y="53" width="38" height="18" rx="3" fill="var(--bg-elevated)"/>
        <text x="91" y="65" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-secondary)">[2]</text>
        <rect x="118" y="53" width="38" height="18" rx="3" fill="var(--bg-elevated)"/>
        <text x="137" y="65" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-secondary)">[3]</text>
        <text x="160" y="34" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--text-primary)">Launch / Focus Pinned Taskbar Slot 1..9</text>
    `,
        'Taskbar pinned slot shortcuts'
    );
}

function winRunMsc(scene: Scene): string {
    const subtitleMap: Record<string, string> = {
        'win-run-msc': 'devmgmt.msc | diskmgmt.msc | services.msc',
        'win-run-cpl': 'appwiz.cpl | ncpa.cpl | mmsys.cpl',
        'win-run-folders': 'shell:startup | %localappdata% | %temp%',
        'win-run-admin-tools': 'regedit | resmon | eventvwr.msc | msinfo32',
        'win-run-env': 'sysdm.cpl | Performance | Env Variables'
    };
    const sub = subtitleMap[scene] ?? 'Windows Run Command';
    return wrapSvg(
        `
        <rect x="18" y="12" width="284" height="68" rx="6" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
        <rect x="18" y="12" width="284" height="20" rx="6" fill="var(--accent-brand-subtle)"/>
        <text x="28" y="25" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-brand)">Run (Win+R)</text>
        <rect class="cf-svg-pulse-box" x="28" y="39" width="264" height="28" rx="4" fill="var(--bg-elevated)" stroke="var(--border-bold)"/>
        <text x="160" y="57" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--text-primary)">${esc(sub)}</text>
    `,
        sub
    );
}

function winDesktops(): string {
    return wrapSvg(
        `
        <rect x="18" y="18" width="84" height="54" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
        <text x="60" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="var(--text-muted)">Desktop 1</text>
        <rect class="cf-svg-pulse-box" x="118" y="18" width="84" height="54" rx="5" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
        <text x="160" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-brand)">Desktop 2</text>
        <rect x="218" y="18" width="84" height="54" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)" stroke-dasharray="4 3"/>
        <text x="260" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" fill="var(--accent-mint)">+ New</text>
    `,
        'Virtual desktops'
    );
}

export const windowsScenes = {
    'win-snap': splitV,
    'win-snap-z': winSnapZ,
    'win-monitor-move': winMonitorMove,
    'win-taskbar-num': winTaskbarNum,
    'win-run-msc': winRunMsc,
    'win-run-cpl': winRunMsc,
    'win-run-folders': winRunMsc,
    'win-run-admin-tools': winRunMsc,
    'win-run-env': winRunMsc,
    'win-desktops': winDesktops,
    'win-x': labelScene('Power Menu: Terminal | Device Mgr | Disk Mgmt'),
    'task-mgr': labelScene('CPU / RAM / Processes (Instant Launch)'),
    'run-admin': labelScene('Win+R -> Launch Elevated Administrator'),
    'gpu-reset': labelScene('Beep -> Display Stack Re-Initialized'),
    'clip-history': labelScene('Clip #1 | Clip #2 | Clip #3 (History)'),
    'snip-tool': labelScene('Crosshair Capture -> Clipboard Image'),
    'win-lock-settings': labelScene('Lock PC | Settings | Quick Panel | Display'),
    'win-alt-tab': labelScene('Switch Windows (Alt+Tab) / Clear Clutter'),
    'win-emoji': labelScene('Emoji, Symbols & Special Characters Panel'),
    'win-voice-game': labelScene('Voice Dictation Mic | Game Bar Overlay'),
    explorer: labelScene('Quick Launch File Explorer / Rename / URL'),
    'win-explorer-ops': labelScene('Rename [F2] | Props | Permanent Delete'),
    'win-explorer-path': labelScene('New Folder | Preview | Copy Full Path')
} satisfies Partial<Record<Scene, (kind: Scene) => string>>;
