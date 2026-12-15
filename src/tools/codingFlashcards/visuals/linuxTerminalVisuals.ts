import { labelScene, splitV, svgCompare, svgPipeline, svgTriad, wrapSvg, type Diagram, type Scene } from './shared';

function termBgFg(): string {
    return svgPipeline(
        [
            { title: 'Paused [Z]', sub: 'SIGTSTP', color: 'var(--accent-amber)' },
            { title: 'Background', sub: 'bg · jobs', color: 'var(--accent-sky)' },
            { title: 'Foreground', sub: 'fg (Active)', color: 'var(--accent-mint)' }
        ],
        'Background and foreground job control'
    );
}

function tmuxSessions(scene: Scene): string {
    const isWin = scene === 'tmux-windows';
    const isZoom = scene === 'tmux-zoom-copy';
    return wrapSvg(
        isWin
            ? `
            <rect x="16" y="14" width="288" height="64" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
            <text x="160" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--text-primary)">Create / Cycle / Rename Tmux Windows</text>
            <rect x="16" y="58" width="288" height="20" rx="4" fill="var(--accent-mint)" opacity="0.22"/>
            <text x="28" y="72" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">[dev]  0:zsh   1:nvim*   2:server</text>
        `
            : isZoom
              ? `
            <rect class="cf-svg-pulse-box" x="16" y="14" width="288" height="64" rx="5" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
            <text x="160" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--accent-brand)">[ FULLSCREEN PANE ZOOM / SCROLL ]</text>
            <text x="160" y="60" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-secondary)">Toggle zoom temporarily or browse pane buffer</text>
        `
              : `
            <rect x="16" y="16" width="288" height="60" rx="6" fill="var(--bg-surface)" stroke="var(--accent-mint)"/>
            <text x="160" y="40" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--accent-mint)">Session [dev]: 3 windows (attached)</text>
            <text x="160" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-secondary)">Create · Attach · List Persistent Sessions</text>
        `,
        'Tmux workspace management'
    );
}

export const linuxTerminalScenes = {
    'tmux-split': splitV,
    'term-bg-fg': termBgFg,
    'tmux-sessions': tmuxSessions,
    'tmux-windows': tmuxSessions,
    'tmux-zoom-copy': tmuxSessions,
    'term-search': labelScene('(reverse-i-search): git push origin main'),
    'term-clear': labelScene('Clean Terminal Screen (Keep Prompt)'),
    'term-kill': labelScene('SIGINT (Kill Task) / EOF (Exit)'),
    'term-editor': labelScene('Edit Long Command in $EDITOR -> Run on Save'),
    'term-last-arg': labelScene('Reuse Last Argument / Repeat with sudo'),
    'term-htop': labelScene('CPU/RAM Live Monitor & Process Killer'),
    'term-cd-nav': labelScene('Jump Home (~) / Prev (-) / List All (-lah)'),
    'term-tail-follow': labelScene('Live Stream Log Lines as App Writes...'),
    'term-disk-df': labelScene('Filesystem Free Space & Folder Usage'),
    'term-find-rg': labelScene('Locate File Paths & Grep Codebase Text'),
    'term-tar': labelScene('Create / Extract Compressed .tar.gz Archive'),
    'term-systemd': labelScene('Service Status / Restart + Live Journal Logs'),
    'tmux-detach': labelScene('Session [dev] detached (still alive)')
} satisfies Partial<Record<Scene, (kind: Scene) => string>>;

export const linuxTerminalDiagrams = {
    'linux-pipes': (): string =>
        svgCompare(
            'STREAM FD',
            '1: stdout (out)',
            '2: stderr (err)',
            'OPERATORS',
            '> write · >> append',
            '| pipe · 2>&1 · &&',
            'var(--accent-brand)',
            'var(--accent-mint)'
        ),
    'linux-chmod': (): string =>
        svgTriad(
            [
                { title: 'Owner (7)', sub: 'rwx (4+2+1)', color: 'var(--accent-mint)' },
                { title: 'Group (5)', sub: 'r-x (4+0+1)', color: 'var(--accent-brand)' },
                { title: 'Public (5)', sub: 'r-x (4+0+1)', color: 'var(--text-secondary)' }
            ],
            'Unix octal permissions'
        ),
    'linux-symlink': (): string =>
        svgCompare(
            'SYMLINK',
            'ln -s target link',
            'Pointer file',
            'REAL TARGET',
            '/opt/app/bin',
            'Actual inode data',
            'var(--accent-brand)',
            'var(--accent-mint)'
        ),
    'linux-ports': (): string =>
        wrapSvg(
            `
            <rect x="18" y="14" width="284" height="64" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
            <text x="30" y="32" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">LISTEN   0.0.0.0:3000   pid=4120 (node)</text>
            <text x="30" y="49" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-secondary)">LISTEN   127.0.0.1:5432 pid=892  (postgres)</text>
            <text x="30" y="66" font-family="ui-monospace, monospace" font-size="9" fill="var(--accent-brand)">ss -tulnp · lsof -i :3000 · curl -I</text>
        `,
            'Active listening socket ports and HTTP headers'
        ),
    'linux-ssh-tunnel': (): string =>
        svgPipeline(
            [
                { title: 'localhost:8080', sub: 'Your Browser', color: 'var(--accent-brand)' },
                { title: 'SSH Tunnel', sub: 'Encrypted -L', color: 'var(--accent-mint)' },
                { title: 'Remote :80', sub: 'Private Host', color: 'var(--accent-sky)' }
            ],
            'SSH port forwarding tunnel'
        )
} satisfies Partial<Record<Diagram, (kind: Diagram) => string>>;
