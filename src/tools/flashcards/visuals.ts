import type { VisualKind } from './types';

function esc(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function wrapSvg(inner: string, label: string): string {
    return `
        <svg class="fc-visual-svg" viewBox="0 0 320 92" role="img" aria-label="${esc(label)}">
            <rect x="1" y="1" width="318" height="90" rx="8" fill="var(--bg-elevated)" stroke="var(--border-bold)" stroke-width="1"/>
            ${inner}
        </svg>
    `;
}

function renderCursorLine(v: Extract<VisualKind, { type: 'cursor-line' }>): string {
    const mode = v.modeLabel ?? 'NORMAL';
    const modeColor =
        mode === 'INSERT' ? 'var(--accent-mint)' : mode === 'VISUAL' ? 'var(--accent-amber)' : 'var(--accent-brand)';

    const beforeLen = v.before.length;
    const hlLen = v.highlight?.length ?? 0;

    const startX = 16;
    const charW = 7.8;
    const hlX = startX + beforeLen * charW;
    const hlW = Math.max(8, hlLen * charW);
    const afterX = hlX + (v.highlight ? hlLen * charW : 0);

    const cursorX = v.cursorAt === 'start' ? startX : v.cursorAt === 'end' ? afterX + v.after.length * charW : hlX;

    return wrapSvg(
        `
        <rect x="10" y="9" width="64" height="18" rx="4" fill="${modeColor}" opacity="0.18"/>
        <text x="42" y="21.5" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="800" fill="${modeColor}">${esc(mode)}</text>
        <text x="84" y="21.5" font-family="ui-monospace, monospace" font-size="10" fill="var(--text-muted)">${esc(v.promptTag)}</text>
        <line x1="10" y1="33" x2="310" y2="33" stroke="var(--border-subtle)" stroke-width="1"/>
        <rect x="10" y="42" width="300" height="36" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
        ${
            v.highlight
                ? `<rect class="fc-svg-pulse-box" x="${hlX - 1}" y="49" width="${hlW + 2}" height="22" rx="3" fill="${modeColor}" opacity="0.22" stroke="${modeColor}" stroke-width="1"/>`
                : ''
        }
        <text x="${startX}" y="64" font-family="ui-monospace, monospace" font-size="13" fill="var(--text-secondary)">${esc(v.before)}</text>
        ${
            v.highlight
                ? `<text x="${hlX}" y="64" font-family="ui-monospace, monospace" font-size="13" font-weight="700" fill="var(--text-primary)">${esc(v.highlight)}</text>`
                : ''
        }
        <text x="${afterX}" y="64" font-family="ui-monospace, monospace" font-size="13" fill="var(--text-secondary)">${esc(v.after)}</text>
        <rect class="fc-svg-cursor" x="${cursorX}" y="49" width="2.5" height="22" rx="1" fill="${modeColor}"/>
    `,
        v.promptTag
    );
}

function renderUiScene(scene: Extract<VisualKind, { type: 'ui-scene' }>['scene']): string {
    switch (scene) {
        case 'tab-move':
        case 'tab-duplicate': {
            const isDup = scene === 'tab-duplicate';
            const msg = isDup ? 'Clone Tab [1] -> [1*]' : 'Slide Tab  <--  [Tab]  -->';
            return wrapSvg(
                `
                    <rect x="14" y="14" width="292" height="64" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                    <rect x="24" y="20" width="64" height="18" rx="4" fill="var(--bg-elevated)"/>
                    <rect class="fc-svg-pulse-box" x="96" y="20" width="70" height="18" rx="4" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
                    <text x="131" y="33" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-brand)">${isDup ? 'Tab 1*' : '◀ Tab ▶'}</text>
                    <rect x="174" y="20" width="64" height="18" rx="4" fill="var(--bg-elevated)"/>
                    <text x="160" y="61" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--text-primary)">${esc(msg)}</text>
                `,
                msg
            );
        }

        case 'omnibox-www':
        case 'omnibox-newtab':
        case 'omnibox-del-suggest': {
            const msg =
                scene === 'omnibox-www'
                    ? 'github  ->  https://www.github.com'
                    : scene === 'omnibox-newtab'
                      ? 'URL  ->  Opens in New Tab'
                      : 'Drop Down [x]  ->  Purge Entry';
            const col = scene === 'omnibox-del-suggest' ? 'var(--accent-rose)' : 'var(--accent-mint)';
            return wrapSvg(
                `
                    <rect x="16" y="14" width="288" height="26" rx="5" fill="var(--bg-surface)" stroke="${col}"/>
                    <text x="26" y="31" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${col}">${esc(msg)}</text>
                    <rect x="24" y="45" width="272" height="32" rx="4" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                    <text x="34" y="65" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-muted)">Omnibox Instant Keyboard Action</text>
                `,
                msg
            );
        }

        case 'find-page':
        case 'zoom-page': {
            const isZoom = scene === 'zoom-page';
            return wrapSvg(
                isZoom
                    ? `
                        <rect x="18" y="16" width="284" height="60" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                        <rect x="30" y="28" width="66" height="36" rx="4" fill="var(--bg-elevated)" stroke="var(--border-bold)"/>
                        <text x="63" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="var(--text-muted)">75%</text>
                        <rect class="fc-svg-pulse-box" x="116" y="23" width="88" height="46" rx="5" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
                        <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="800" fill="var(--accent-brand)">100%</text>
                        <rect x="224" y="28" width="66" height="36" rx="4" fill="var(--bg-elevated)" stroke="var(--border-bold)"/>
                        <text x="257" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="var(--text-primary)">150%</text>
                    `
                    : `
                        <rect x="18" y="14" width="284" height="64" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                        <rect x="176" y="20" width="118" height="22" rx="4" fill="var(--bg-elevated)" stroke="var(--accent-amber)"/>
                        <text x="184" y="34" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--accent-amber)">Find: query [2/7]</text>
                        <rect class="fc-svg-pulse-box" x="34" y="50" width="54" height="16" rx="3" fill="rgba(245,158,11,0.25)" stroke="var(--accent-amber)"/>
                        <text x="38" y="62" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--text-primary)">query</text>
                        <text x="98" y="62" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-muted)">Enter ▾ / Shift+Enter ▴</text>
                    `,
                isZoom ? 'Page zoom levels' : 'Find in page bar'
            );
        }

        case 'bookmark-add':
        case 'bookmark-mgr': {
            const isMgr = scene === 'bookmark-mgr';
            const title = isMgr ? 'Bookmarks Bar / Manager / History / Downloads' : 'Bookmark Page / All Open Tabs';
            return wrapSvg(
                `
                    <rect x="18" y="16" width="284" height="60" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                    <polygon class="fc-svg-pulse-box" points="48,26 52,35 62,36 55,43 57,53 48,48 39,53 41,43 34,36 44,35" fill="var(--accent-amber)" opacity="0.28" stroke="var(--accent-amber)" stroke-width="1.5"/>
                    <text x="76" y="42" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--text-primary)">${esc(title)}</text>
                    <text x="76" y="58" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-muted)">${isMgr ? 'Instant Library &amp; File Access' : 'Save to Folder [Done]'}</text>
                `,
                title
            );
        }

        case 'devtools-mobile':
        case 'devtools-dock': {
            return wrapSvg(
                `
                    <rect x="18" y="12" width="114" height="68" rx="6" fill="var(--bg-surface)" stroke="var(--accent-mint)"/>
                    <rect x="30" y="20" width="90" height="50" rx="3" fill="var(--bg-elevated)" stroke="var(--border-bold)"/>
                    <text x="75" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--accent-mint)">390 × 844</text>
                    <rect x="144" y="12" width="158" height="68" rx="6" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
                    <text x="223" y="34" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-brand)">DEVTOOLS DOCK</text>
                    <text x="223" y="52" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-secondary)">Mobile View / Dock Side</text>
                `,
                'DevTools responsive mobile toolbar and dock toggle'
            );
        }

        case 'browser-task-mgr':
        case 'browser-profile':
        case 'focus-bars':
        case 'page-source':
        case 'fullscreen-f11': {
            const labelMap: Record<string, string> = {
                'browser-task-mgr': 'Tab CPU & Memory Monitor (Kill Heavy Tabs)',
                'browser-profile': 'Switch Browser User Profile Menu',
                'focus-bars': 'Cycle Focus: Page <-> Address Bar <-> Bookmarks',
                'page-source': 'view-source: | Save HTML | Print / PDF',
                'fullscreen-f11': '[   Fullscreen Immersive / Caret F7   ]'
            };
            const msg = labelMap[scene] ?? scene;
            return wrapSvg(
                `
                    <rect class="fc-svg-pulse-box" x="16" y="20" width="288" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
                    <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--text-primary)">${esc(msg)}</text>
                `,
                msg
            );
        }

        case 'win-snap-z': {
            return wrapSvg(
                `
                    <rect x="16" y="14" width="66" height="64" rx="4" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                    <rect x="86" y="14" width="66" height="64" rx="4" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                    <rect class="fc-svg-pulse-box" x="168" y="14" width="66" height="30" rx="4" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
                    <rect x="168" y="48" width="66" height="30" rx="4" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                    <rect x="238" y="14" width="66" height="64" rx="4" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                `,
                'Windows 11 Snap Layouts grid'
            );
        }

        case 'win-monitor-move': {
            return wrapSvg(
                `
                    <rect x="16" y="16" width="124" height="60" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                    <text x="78" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="var(--text-muted)">Monitor 1</text>
                    <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="14" font-weight="800" fill="var(--accent-brand)">⇄</text>
                    <rect class="fc-svg-pulse-box" x="180" y="16" width="124" height="60" rx="5" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
                    <text x="242" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-brand)">Monitor 2 [Win]</text>
                `,
                'Move window across monitors'
            );
        }

        case 'win-taskbar-num': {
            return wrapSvg(
                `
                    <rect x="16" y="48" width="288" height="28" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                    <rect class="fc-svg-pulse-box" x="26" y="53" width="38" height="18" rx="3" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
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

        case 'win-run-msc':
        case 'win-run-cpl':
        case 'win-run-folders':
        case 'win-run-admin-tools':
        case 'win-run-env': {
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
                    <rect class="fc-svg-pulse-box" x="28" y="39" width="264" height="28" rx="4" fill="var(--bg-elevated)" stroke="var(--border-bold)"/>
                    <text x="160" y="57" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--text-primary)">${esc(sub)}</text>
                `,
                sub
            );
        }

        case 'win-lock-settings':
        case 'win-alt-tab':
        case 'win-emoji':
        case 'win-voice-game':
        case 'win-explorer-ops':
        case 'win-explorer-path': {
            const labelMap: Record<string, string> = {
                'win-lock-settings': 'Lock PC | Settings | Quick Panel | Display',
                'win-alt-tab': 'Switch Windows (Alt+Tab) / Clear Clutter',
                'win-emoji': 'Emoji, Symbols & Special Characters Panel',
                'win-voice-game': 'Voice Dictation Mic | Game Bar Overlay',
                'win-explorer-ops': 'Rename [F2] | Props | Permanent Delete',
                'win-explorer-path': 'New Folder | Preview | Copy Full Path'
            };
            const msg = labelMap[scene] ?? scene;
            return wrapSvg(
                `
                    <rect class="fc-svg-pulse-box" x="16" y="20" width="288" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
                    <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--text-primary)">${esc(msg)}</text>
                `,
                msg
            );
        }

        case 'term-bg-fg': {
            return wrapSvg(
                `
                    <rect x="16" y="20" width="84" height="52" rx="5" fill="var(--bg-surface)" stroke="var(--accent-amber)"/>
                    <text x="58" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-amber)">Paused [Z]</text>
                    <text x="58" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-muted)">SIGTSTP</text>
                    <text x="112" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="800" fill="var(--text-muted)">➔</text>
                    <rect class="fc-svg-pulse-box" x="124" y="20" width="84" height="52" rx="5" fill="var(--bg-surface)" stroke="var(--accent-sky)"/>
                    <text x="166" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-sky)">Background</text>
                    <text x="166" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-muted)">job &amp; [1]</text>
                    <text x="220" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="800" fill="var(--text-muted)">➔</text>
                    <rect x="232" y="20" width="72" height="52" rx="5" fill="rgba(16,185,129,0.14)" stroke="var(--accent-mint)"/>
                    <text x="268" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">Foregrnd</text>
                    <text x="268" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-secondary)">Active</text>
                `,
                'Background and foreground job control'
            );
        }

        case 'tmux-sessions':
        case 'tmux-windows':
        case 'tmux-zoom-copy': {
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
                        <rect class="fc-svg-pulse-box" x="16" y="14" width="288" height="64" rx="5" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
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

        case 'term-editor':
        case 'term-last-arg':
        case 'term-htop':
        case 'term-cd-nav':
        case 'term-tail-follow':
        case 'term-disk-df':
        case 'term-find-rg':
        case 'term-tar':
        case 'term-systemd': {
            const labelMap: Record<string, string> = {
                'term-editor': 'Edit Long Command in $EDITOR -> Run on Save',
                'term-last-arg': 'Reuse Last Argument / Repeat with sudo',
                'term-htop': 'CPU/RAM Live Monitor & Process Killer',
                'term-cd-nav': 'Jump Home (~) / Prev (-) / List All (-lah)',
                'term-tail-follow': 'Live Stream Log Lines as App Writes...',
                'term-disk-df': 'Filesystem Free Space & Folder Usage',
                'term-find-rg': 'Locate File Paths & Grep Codebase Text',
                'term-tar': 'Create / Extract Compressed .tar.gz Archive',
                'term-systemd': 'Service Status / Restart + Live Journal Logs'
            };
            const msg = labelMap[scene] ?? scene;
            return wrapSvg(
                `
                    <rect class="fc-svg-pulse-box" x="16" y="20" width="288" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--accent-mint)"/>
                    <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--text-primary)">${esc(msg)}</text>
                `,
                msg
            );
        }
        case 'tab-new-close':
        case 'tab-reopen':
        case 'tab-cycle':
        case 'tab-jump':
        case 'tab-search':
        case 'tab-bg-link': {
            const activeTabX = scene === 'tab-jump' ? 216 : scene === 'tab-cycle' ? 148 : 80;
            const label =
                scene === 'tab-reopen'
                    ? 'Closed tab pops back'
                    : scene === 'tab-search'
                      ? 'Search open tabs'
                      : scene === 'tab-bg-link'
                        ? 'Link opens in background tab'
                        : scene === 'tab-jump'
                          ? 'Tab 1..8 / Last Tab'
                          : scene === 'tab-cycle'
                            ? 'Step Prev <-> Next Tab'
                            : 'Create / Close Tab';
            return wrapSvg(
                `
                <rect x="12" y="12" width="296" height="68" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <rect x="18" y="18" width="56" height="18" rx="4" fill="var(--bg-elevated)"/>
                <rect x="80" y="18" width="62" height="18" rx="4" fill="${activeTabX === 80 ? 'var(--accent-brand-subtle)' : 'var(--bg-elevated)'}" stroke="${activeTabX === 80 ? 'var(--accent-brand)' : 'none'}"/>
                <rect x="148" y="18" width="62" height="18" rx="4" fill="${activeTabX === 148 ? 'var(--accent-brand-subtle)' : 'var(--bg-elevated)'}" stroke="${activeTabX === 148 ? 'var(--accent-brand)' : 'none'}"/>
                <rect class="fc-svg-pulse-box" x="216" y="18" width="62" height="18" rx="4" fill="${activeTabX === 216 ? 'var(--accent-brand-subtle)' : 'var(--bg-elevated)'}" stroke="${scene === 'tab-reopen' || activeTabX === 216 ? 'var(--accent-mint)' : 'var(--border-subtle)'}" stroke-dasharray="${scene === 'tab-reopen' ? '3 2' : 'none'}"/>
                <text x="288" y="31" font-family="ui-monospace, monospace" font-size="12" font-weight="800" fill="var(--accent-brand)">+</text>
                <line x1="12" y1="40" x2="308" y2="40" stroke="var(--border-subtle)"/>
                <text x="160" y="63" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="var(--text-secondary)">${esc(label)}</text>
            `,
                label
            );
        }

        case 'url-bar':
        case 'history-nav':
        case 'hard-reload':
        case 'incognito':
        case 'bookmarks-bar':
        case 'clear-data': {
            const accent =
                scene === 'incognito'
                    ? 'var(--accent-violet)'
                    : scene === 'clear-data'
                      ? 'var(--accent-rose)'
                      : 'var(--accent-brand)';
            const msg =
                scene === 'url-bar'
                    ? 'https://everything.adamnordling.se'
                    : scene === 'history-nav'
                      ? '< Back   |   Forward >'
                      : scene === 'hard-reload'
                        ? 'Bypass Cache -> Fresh Fetch'
                        : scene === 'incognito'
                          ? 'Private / Incognito Session'
                          : scene === 'bookmarks-bar'
                            ? '[*] Bookmarks Bar Toggle'
                            : 'Purge Cache, Cookies & History';
            return wrapSvg(
                `
                <rect x="14" y="14" width="292" height="28" rx="6" fill="var(--bg-surface)" stroke="${accent}"/>
                <text x="24" y="32" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${accent}">${esc(msg)}</text>
                <rect class="fc-svg-pulse-box" x="14" y="50" width="292" height="28" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <text x="160" y="68" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--text-muted)">Browser Toolbar &amp; State Action</text>
            `,
                msg
            );
        }

        case 'devtools-console':
        case 'devtools-inspect':
        case 'devtools-cmd': {
            const title =
                scene === 'devtools-inspect'
                    ? 'Pick Element on Page'
                    : scene === 'devtools-cmd'
                      ? '> Run DevTools Command...'
                      : '> console.log("ready")';
            return wrapSvg(
                `
                <rect x="14" y="12" width="166" height="68" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <rect class="fc-svg-pulse-box" x="26" y="24" width="76" height="26" rx="4" fill="var(--accent-sky)" opacity="0.22" stroke="var(--accent-sky)"/>
                <rect x="186" y="12" width="120" height="68" rx="5" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
                <text x="194" y="27" font-family="ui-monospace, monospace" font-size="9" font-weight="800" fill="var(--accent-brand)">DEVTOOLS</text>
                <line x1="186" y1="33" x2="306" y2="33" stroke="var(--border-subtle)"/>
                <text x="194" y="50" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-primary)">${esc(title)}</text>
            `,
                'DevTools panel'
            );
        }

        case 'split-v':
        case 'split-h':
        case 'tmux-split':
        case 'win-snap': {
            const isVertical = scene === 'split-v' || scene === 'tmux-split' || scene === 'win-snap';
            return wrapSvg(
                isVertical
                    ? `
                    <rect x="18" y="12" width="136" height="68" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                    <rect class="fc-svg-pulse-box" x="166" y="12" width="136" height="68" rx="5" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
                    <text x="86" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-muted)">Pane A</text>
                    <text x="234" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="var(--accent-brand)">Pane B</text>
                `
                    : `
                    <rect x="18" y="10" width="284" height="32" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                    <rect class="fc-svg-pulse-box" x="18" y="48" width="284" height="32" rx="5" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
                    <text x="160" y="30" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--text-muted)">Top Pane</text>
                    <text x="160" y="68" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--accent-brand)">Bottom Split</text>
                `,
                'Split window panes'
            );
        }

        case 'vim-splits': {
            return wrapSvg(
                `
                <rect x="18" y="12" width="134" height="68" rx="5" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
                <text x="85" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--accent-brand)">Left Split</text>
                <rect x="168" y="12" width="134" height="30" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                <text x="235" y="31" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="var(--text-secondary)">Top Right</text>
                <rect class="fc-svg-pulse-box" x="168" y="50" width="134" height="30" rx="5" fill="var(--accent-mint)" opacity="0.16" stroke="var(--accent-mint)"/>
                <text x="235" y="69" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-mint)">Bottom Right</text>
            `,
                'Vertical and horizontal window splits'
            );
        }

        case 'win-desktops': {
            return wrapSvg(
                `
                <rect x="18" y="18" width="84" height="54" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                <text x="60" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="var(--text-muted)">Desktop 1</text>
                <rect class="fc-svg-pulse-box" x="118" y="18" width="84" height="54" rx="5" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
                <text x="160" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-brand)">Desktop 2</text>
                <rect x="218" y="18" width="84" height="54" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)" stroke-dasharray="4 3"/>
                <text x="260" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" fill="var(--accent-mint)">+ New</text>
            `,
                'Virtual desktops'
            );
        }

        case 'mode-visual-block':
        case 'vim-reselect': {
            const note = scene === 'vim-reselect' ? 'Re-highlight / Swap End' : 'Column Block Selection';
            return wrapSvg(
                `
                <rect x="22" y="10" width="276" height="72" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <rect class="fc-svg-pulse-box" x="72" y="16" width="46" height="48" rx="3" fill="var(--accent-amber)" opacity="0.24" stroke="var(--accent-amber)"/>
                <text x="34" y="29" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--text-primary)">let  alpha = 1;</text>
                <text x="34" y="44" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--text-primary)">let  bravo = 2;</text>
                <text x="34" y="59" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--text-primary)">let  delta = 3;</text>
                <text x="160" y="76" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-muted)">${esc(note)}</text>
            `,
                note
            );
        }

        case 'vim-block-insert': {
            return wrapSvg(
                `
                <rect x="20" y="12" width="280" height="68" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <rect class="fc-svg-pulse-box" x="30" y="19" width="24" height="52" rx="3" fill="var(--accent-mint)" opacity="0.24" stroke="var(--accent-mint)"/>
                <text x="34" y="32" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="var(--accent-mint)">// </text>
                <text x="58" y="32" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-primary)">const a = 1;</text>
                <text x="34" y="49" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="var(--accent-mint)">// </text>
                <text x="58" y="49" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-primary)">const b = 2;</text>
                <text x="34" y="66" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="var(--accent-mint)">// </text>
                <text x="58" y="66" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-primary)">const c = 3;</text>
            `,
                'Multi-line block insert'
            );
        }

        case 'file-top':
        case 'file-bottom':
        case 'scroll-half':
        case 'center-zz':
        case 'vim-screen-hml': {
            const barY = scene === 'file-top' ? 16 : scene === 'file-bottom' ? 56 : 36;
            const label =
                scene === 'file-top'
                    ? 'Top / Bottom / Line N'
                    : scene === 'file-bottom'
                      ? 'Jump to Last Line'
                      : scene === 'center-zz'
                        ? 'Center / Top / Bottom Viewport'
                        : scene === 'vim-screen-hml'
                          ? 'Screen Top · Mid · Low'
                          : 'Half-Page Scroll';
            return wrapSvg(
                `
                <rect x="20" y="12" width="248" height="68" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <rect x="282" y="12" width="16" height="68" rx="4" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <rect class="fc-svg-pulse-box" x="284" y="${barY}" width="12" height="20" rx="3" fill="var(--accent-brand)"/>
                <line x1="34" y1="26" x2="210" y2="26" stroke="${scene === 'vim-screen-hml' ? 'var(--accent-mint)' : 'var(--border-bold)'}" stroke-width="2"/>
                <line x1="34" y1="44" x2="245" y2="44" stroke="var(--accent-brand)" stroke-width="2.5"/>
                <line x1="34" y1="62" x2="180" y2="62" stroke="${scene === 'vim-screen-hml' ? 'var(--accent-amber)' : 'var(--border-bold)'}" stroke-width="2"/>
                <text x="144" y="75" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-muted)">${esc(label)}</text>
            `,
                label
            );
        }

        case 'vim-counts': {
            return wrapSvg(
                `
                <rect x="20" y="12" width="280" height="68" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <text x="34" y="29" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--text-muted)"> 2  let a = 1;</text>
                <text x="34" y="45" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--text-muted)"> 1  let b = 2;</text>
                <text x="34" y="61" font-family="ui-monospace, monospace" font-size="10.5" font-weight="800" fill="var(--accent-brand)">42&gt; let c = 3;  (count + motion)</text>
                <text x="34" y="74" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--text-muted)"> 1  let d = 4;</text>
            `,
                'Relative line numbers with count prefix'
            );
        }

        case 'vim-paragraph': {
            return wrapSvg(
                `
                <rect x="24" y="12" width="272" height="26" rx="4" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <text x="160" y="29" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="var(--text-secondary)">Block 1 (lines 1–8)</text>
                <text x="160" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--accent-brand)">↕  blank line boundary</text>
                <rect class="fc-svg-pulse-box" x="24" y="54" width="272" height="26" rx="4" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
                <text x="160" y="71" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-brand)">Block 2 (lines 10–18)</text>
            `,
                'Jump across blank-line blocks'
            );
        }

        case 'vim-jump-list': {
            return wrapSvg(
                `
                <rect x="18" y="22" width="110" height="48" rx="6" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                <text x="73" y="44" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--text-primary)">fileA.ts:14</text>
                <text x="73" y="59" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-muted)">Prev Spot</text>
                <line x1="132" y1="46" x2="188" y2="46" stroke="var(--accent-brand)" stroke-width="2"/>
                <text x="160" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" font-weight="800" fill="var(--accent-brand)">◀ ▶</text>
                <rect class="fc-svg-pulse-box" x="192" y="22" width="110" height="48" rx="6" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
                <text x="247" y="44" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-brand)">fileB.ts:88</text>
                <text x="247" y="59" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-muted)">Current Spot</text>
            `,
                'Jump list back and forward'
            );
        }

        case 'vim-register-clip': {
            return wrapSvg(
                `
                <rect x="18" y="20" width="120" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                <text x="78" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--text-primary)">Neovim Buffer</text>
                <text x="78" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-muted)">Selected Text</text>
                <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="14" font-weight="800" fill="var(--accent-mint)">⇄</text>
                <rect class="fc-svg-pulse-box" x="182" y="20" width="120" height="52" rx="6" fill="rgba(16,185,129,0.14)" stroke="var(--accent-mint)"/>
                <text x="242" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--accent-mint)">OS Clipboard</text>
                <text x="242" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-secondary)">Browser / Apps</text>
            `,
                'System clipboard register'
            );
        }

        case 'vim-blackhole': {
            return wrapSvg(
                `
                <rect x="18" y="20" width="124" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--accent-mint)"/>
                <text x="80" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-mint)">Copied Yank</text>
                <text x="80" y="57" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-secondary)">Kept Safe ✓</text>
                <rect class="fc-svg-pulse-box" x="178" y="20" width="124" height="52" rx="6" fill="rgba(244,63,94,0.12)" stroke="var(--accent-rose)"/>
                <text x="240" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-rose)">Trash Void ∅</text>
                <text x="240" y="57" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-secondary)">Deleted cleanly</text>
            `,
                'Black hole register delete'
            );
        }

        case 'vim-macro': {
            return wrapSvg(
                `
                <circle class="fc-svg-pulse-box" cx="44" cy="46" r="14" fill="rgba(244,63,94,0.18)" stroke="var(--accent-rose)" stroke-width="2"/>
                <circle cx="44" cy="46" r="6" fill="var(--accent-rose)"/>
                <rect x="74" y="24" width="136" height="44" rx="6" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                <text x="142" y="44" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--text-primary)">Record Keystrokes</text>
                <text x="142" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-muted)">Slot [a] ➔ Replay x10</text>
                <rect x="224" y="24" width="76" height="44" rx="6" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
                <text x="262" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--accent-brand)">▶ Replay</text>
            `,
                'Macro recording and playback'
            );
        }

        case 'vim-marks': {
            return wrapSvg(
                `
                <rect x="20" y="16" width="280" height="60" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <rect x="30" y="26" width="54" height="20" rx="4" fill="var(--accent-amber)" opacity="0.2" stroke="var(--accent-amber)"/>
                <text x="57" y="39" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-amber)">PIN [a]</text>
                <text x="96" y="40" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--text-primary)">Line 42 · Anchor Spot</text>
                <text x="160" y="64" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--accent-brand)">Set Bookmark ➔ Jump Back Anytime</text>
            `,
                'Editor bookmark marks'
            );
        }

        case 'vim-search-replace': {
            return wrapSvg(
                `
                <rect x="18" y="16" width="284" height="60" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <rect x="30" y="24" width="76" height="22" rx="4" fill="rgba(244,63,94,0.16)" stroke="var(--accent-rose)"/>
                <text x="68" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--accent-rose)">oldName</text>
                <text x="134" y="39" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" font-weight="800" fill="var(--text-muted)">➔</text>
                <rect class="fc-svg-pulse-box" x="160" y="24" width="84" height="22" rx="4" fill="rgba(16,185,129,0.16)" stroke="var(--accent-mint)"/>
                <text x="202" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--accent-mint)">newName</text>
                <text x="160" y="65" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-secondary)">Global File Substitution [Confirm? y/n]</text>
            `,
                'Global search and replace'
            );
        }

        case 'vim-join-lines': {
            return wrapSvg(
                `
                <rect x="20" y="14" width="280" height="64" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <text x="34" y="34" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-primary)">1: const msg = "hello"</text>
                <text x="34" y="54" font-family="ui-monospace, monospace" font-size="11" fill="var(--accent-brand)">2:   + " world";  ↰ merge up / flip Case</text>
            `,
                'Join lines or toggle case'
            );
        }

        case 'vim-indent': {
            return wrapSvg(
                `
                <rect x="20" y="14" width="280" height="64" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <rect class="fc-svg-pulse-box" x="30" y="24" width="38" height="44" rx="3" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)" stroke-dasharray="3 2"/>
                <text x="49" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="800" fill="var(--accent-brand)">⇥</text>
                <text x="76" y="42" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-primary)">return items.filter(ok);</text>
                <text x="76" y="60" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-muted)">Shift Right / Left / Auto-Align</text>
            `,
                'Indent and unindent lines'
            );
        }

        default: {
            const labelMap: Record<string, string> = {
                'mode-esc': 'INSERT / VISUAL  --->  NORMAL',
                'file-save': 'Write File  |  Save & Exit  |  Discard & Quit',
                'undo-redo': 'State v2  <---  Undo / Redo  --->  State v3',
                'repeat-dot': 'Edit once  ->  Replay exact edit again',
                'which-key': 'Leader Menu: [f] Files  [s] Search  [g] Git',
                'fuzzy-files': 'Find File / Grep Text Across Repo',
                'file-tree': '[+] src/  |  [-] public/  |  main.ts',
                'buffer-tabs': '[ index.ts ]  [ types.ts ]  [ visuals.ts ]',
                'lsp-def': 'callSite()  --->  function callSite() { ... }',
                'lsp-actions': 'Code Action / Rename Symbol / Format File',
                'terminal-float': '[ LazyGit / Floating Shell Overlay ]',
                'vim-diagnostics': 'Error #1 -> Error #2  |  Diagnostics Drawer',
                'vim-tutor': 'Interactive 20-Min Practice Inside Editor',
                'cmd-palette': '> Type any editor command...',
                'win-x': 'Power Menu: Terminal | Device Mgr | Disk Mgmt',
                'task-mgr': 'CPU / RAM / Processes (Instant Launch)',
                'run-admin': 'Win+R -> Launch Elevated Administrator',
                'gpu-reset': 'Beep -> Display Stack Re-Initialized',
                'clip-history': 'Clip #1 | Clip #2 | Clip #3 (History)',
                'snip-tool': 'Crosshair Capture -> Clipboard Image',
                explorer: 'Quick Launch File Explorer / Rename / URL',
                'term-search': '(reverse-i-search): git push origin main',
                'term-clear': 'Clean Terminal Screen (Keep Prompt)',
                'term-kill': 'SIGINT (Kill Task) / EOF (Exit)',
                'tmux-detach': 'Session [dev] detached (still alive)'
            };
            const msg = labelMap[scene] ?? scene;
            return wrapSvg(
                `
                <rect class="fc-svg-pulse-box" x="16" y="20" width="288" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
                <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--text-primary)">${esc(msg)}</text>
            `,
                msg
            );
        }
    }
}

function renderDiagram(diagram: Extract<VisualKind, { type: 'diagram' }>['diagram']): string {
    switch (diagram) {
        case 'linux-pipes': {
            return wrapSvg(
                `
                    <rect x="16" y="20" width="76" height="52" rx="5" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
                    <text x="54" y="44" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="800" fill="var(--accent-brand)">stdout(1)</text>
                    <text x="54" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--accent-rose)">stderr(2)</text>
                    <text x="114" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--text-muted)">| / &gt;</text>
                    <rect x="136" y="20" width="168" height="52" rx="5" fill="var(--bg-surface)" stroke="var(--accent-mint)"/>
                    <text x="220" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--accent-mint)">&gt; Write   &gt;&gt; Append</text>
                    <text x="220" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-secondary)">2&gt;&amp;1 Merge · &amp;&amp; If OK</text>
                `,
                'Linux stream redirection and pipes'
            );
        }

        case 'linux-chmod': {
            return wrapSvg(
                `
                    <rect x="18" y="16" width="86" height="60" rx="5" fill="var(--bg-surface)" stroke="var(--accent-mint)"/>
                    <text x="61" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="800" fill="var(--accent-mint)">Owner (7)</text>
                    <text x="61" y="56" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-primary)">rwx (4+2+1)</text>
                    <rect x="117" y="16" width="86" height="60" rx="5" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
                    <text x="160" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="800" fill="var(--accent-brand)">Group (5)</text>
                    <text x="160" y="56" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-primary)">r-x (4+0+1)</text>
                    <rect x="216" y="16" width="86" height="60" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                    <text x="259" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="800" fill="var(--text-secondary)">Public (5)</text>
                    <text x="259" y="56" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-primary)">r-x (4+0+1)</text>
                `,
                'Unix octal file permissions rwx'
            );
        }

        case 'linux-symlink': {
            return wrapSvg(
                `
                    <rect x="18" y="22" width="110" height="48" rx="6" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)" stroke-dasharray="4 2"/>
                    <text x="73" y="44" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-brand)">Symlink Shortcut</text>
                    <text x="73" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-secondary)">ln -s target link</text>
                    <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="14" font-weight="800" fill="var(--accent-mint)">➔</text>
                    <rect x="192" y="22" width="110" height="48" rx="6" fill="var(--bg-surface)" stroke="var(--accent-mint)"/>
                    <text x="247" y="44" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-mint)">Real Target</text>
                    <text x="247" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-muted)">/opt/app/bin</text>
                `,
                'Symbolic link pointer to target'
            );
        }

        case 'linux-ports': {
            return wrapSvg(
                `
                    <rect x="18" y="14" width="284" height="64" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                    <text x="30" y="32" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">LISTEN   0.0.0.0:3000   pid=4120 (node)</text>
                    <text x="30" y="49" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-secondary)">LISTEN   127.0.0.1:5432 pid=892  (postgres)</text>
                    <text x="30" y="66" font-family="ui-monospace, monospace" font-size="9" fill="var(--accent-brand)">HTTP/2 200 OK · curl -I inspection</text>
                `,
                'Active listening socket ports and HTTP headers'
            );
        }

        case 'linux-ssh-tunnel': {
            return wrapSvg(
                `
                    <rect x="16" y="20" width="94" height="52" rx="5" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
                    <text x="63" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-brand)">localhost:8080</text>
                    <text x="63" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-muted)">Your Browser</text>
                    <rect x="116" y="34" width="88" height="24" rx="12" fill="rgba(16,185,129,0.14)" stroke="var(--accent-mint)"/>
                    <text x="160" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" font-weight="800" fill="var(--accent-mint)">SSH Tunnel</text>
                    <rect x="210" y="20" width="94" height="52" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                    <text x="257" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--text-primary)">Remote :80</text>
                    <text x="257" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-muted)">Private Server</text>
                `,
                'Encrypted SSH local port forwarding tunnel'
            );
        }
        case 'vim-modes-diag': {
            return wrapSvg(
                `
                <rect x="16" y="16" width="84" height="60" rx="6" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)" stroke-width="1.5"/>
                <text x="58" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="800" fill="var(--accent-brand)">NORMAL</text>
                <text x="58" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-secondary)">Commands (~80%)</text>
                <text x="118" y="48" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="800" fill="var(--text-muted)">⇄</text>
                <rect x="136" y="14" width="168" height="28" rx="5" fill="var(--bg-surface)" stroke="var(--accent-mint)"/>
                <text x="220" y="32" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-mint)">INSERT (Type Text)</text>
                <rect x="136" y="50" width="168" height="28" rx="5" fill="var(--bg-surface)" stroke="var(--accent-amber)"/>
                <text x="220" y="68" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-amber)">VISUAL / COMMAND (:)</text>
            `,
                'Vim modes architecture'
            );
        }

        case 'vim-grammar-diag': {
            return wrapSvg(
                `
                <rect x="16" y="22" width="86" height="48" rx="6" fill="var(--bg-surface)" stroke="var(--accent-rose)"/>
                <text x="59" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="800" fill="var(--accent-rose)">1. VERB</text>
                <text x="59" y="57" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-muted)">d / c / y</text>
                <text x="112" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" font-weight="800" fill="var(--text-muted)">+</text>
                <rect x="122" y="22" width="76" height="48" rx="6" fill="var(--bg-surface)" stroke="var(--accent-amber)"/>
                <text x="160" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="800" fill="var(--accent-amber)">2. SCOPE</text>
                <text x="160" y="57" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-muted)">i / a</text>
                <text x="208" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" font-weight="800" fill="var(--text-muted)">+</text>
                <rect x="218" y="22" width="86" height="48" rx="6" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
                <text x="261" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="800" fill="var(--accent-brand)">3. OBJECT</text>
                <text x="261" y="57" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-muted)">w / " / ( / {</text>
            `,
                'Vim verb plus motion grammar'
            );
        }

        case 'vim-textobj-diag': {
            return wrapSvg(
                `
                <rect x="18" y="14" width="284" height="64" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <rect x="86" y="22" width="148" height="22" rx="4" fill="rgba(245,158,11,0.16)" stroke="var(--accent-amber)" stroke-dasharray="3 2"/>
                <rect x="98" y="25" width="124" height="16" rx="3" fill="rgba(16,185,129,0.22)" stroke="var(--accent-mint)"/>
                <text x="160" y="37" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--text-primary)">fn("hello world")</text>
                <text x="96" y="64" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--accent-mint)">i" = inner only</text>
                <text x="224" y="64" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--accent-amber)">a" = includes ""</text>
            `,
                'Inner versus around text objects'
            );
        }

        case 'vim-buffers-diag': {
            return wrapSvg(
                `
                <rect x="16" y="16" width="128" height="60" rx="6" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
                <text x="80" y="34" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-brand)">BUFFERS (RAM)</text>
                <text x="80" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-secondary)">[main.ts] [css] [test]</text>
                <text x="80" y="65" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-muted)">All open files</text>
                <text x="160" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="800" fill="var(--text-muted)">➔</text>
                <rect x="176" y="16" width="128" height="60" rx="6" fill="var(--bg-surface)" stroke="var(--accent-mint)"/>
                <text x="240" y="34" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">WINDOWS &amp; TABS</text>
                <text x="240" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-secondary)">Viewports on screen</text>
                <text x="240" y="65" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-muted)">Tab holds split layout</text>
            `,
                'Buffers versus windows and tabs'
            );
        }

        case 'big-o-hash':
        case 'big-o-binary':
        case 'big-o-sort': {
            return wrapSvg(
                `
                <line x1="28" y1="76" x2="170" y2="76" stroke="var(--border-bold)" stroke-width="1.5"/>
                <line x1="28" y1="14" x2="28" y2="76" stroke="var(--border-bold)" stroke-width="1.5"/>
                <path d="M 30 74 Q 70 68 165 18" fill="none" stroke="var(--accent-rose)" stroke-width="1.5" stroke-dasharray="3 2"/>
                <path d="M 30 72 Q 90 54 165 46" fill="none" stroke="var(--accent-sky)" stroke-width="2"/>
                <line x1="30" y1="68" x2="165" y2="68" stroke="var(--accent-mint)" stroke-width="2"/>
                <text x="184" y="28" font-family="ui-monospace, monospace" font-size="10" fill="var(--accent-mint)">O(1) Constant</text>
                <text x="184" y="48" font-family="ui-monospace, monospace" font-size="10" fill="var(--accent-sky)">O(log n) / O(n log n)</text>
                <text x="184" y="68" font-family="ui-monospace, monospace" font-size="10" fill="var(--accent-rose)">O(n) / O(n²) Worst</text>
            `,
                'Big-O complexity curves'
            );
        }

        case 'stack-queue': {
            return wrapSvg(
                `
                <rect x="20" y="16" width="120" height="60" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <text x="80" y="30" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-brand)">STACK (LIFO)</text>
                <rect x="44" y="37" width="72" height="14" rx="3" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
                <rect x="44" y="55" width="72" height="14" rx="3" fill="var(--bg-elevated)" stroke="var(--border-bold)"/>
                <rect x="180" y="16" width="120" height="60" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <text x="240" y="30" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">QUEUE (FIFO)</text>
                <rect x="192" y="44" width="26" height="20" rx="3" fill="var(--bg-elevated)" stroke="var(--border-bold)"/>
                <rect x="224" y="44" width="26" height="20" rx="3" fill="var(--bg-elevated)" stroke="var(--border-bold)"/>
                <rect x="256" y="44" width="26" height="20" rx="3" fill="rgba(16,185,129,0.2)" stroke="var(--accent-mint)"/>
            `,
                'Stack LIFO vs Queue FIFO'
            );
        }

        case 'tcp-handshake': {
            return wrapSvg(
                `
                <rect x="18" y="16" width="64" height="60" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                <text x="50" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--text-primary)">Client</text>
                <rect x="238" y="16" width="64" height="60" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                <text x="270" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--text-primary)">Server</text>
                <line x1="86" y1="26" x2="232" y2="26" stroke="var(--accent-brand)" stroke-width="2"/>
                <text x="160" y="22" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--accent-brand)">1. SYN ➔</text>
                <line x1="86" y1="48" x2="232" y2="48" stroke="var(--accent-sky)" stroke-width="2"/>
                <text x="160" y="44" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--accent-sky)">← 2. SYN-ACK</text>
                <line x1="86" y1="70" x2="232" y2="70" stroke="var(--accent-mint)" stroke-width="2"/>
                <text x="160" y="66" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--accent-mint)">3. ACK ➔</text>
            `,
                'TCP 3-way handshake'
            );
        }

        case 'multistage': {
            return wrapSvg(
                `
                <rect x="16" y="16" width="118" height="60" rx="6" fill="var(--bg-surface)" stroke="var(--accent-amber)"/>
                <text x="75" y="40" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-amber)">Stage 1: Builder</text>
                <text x="75" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-muted)">SDK + Source (~900MB)</text>
                <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="14" font-weight="800" fill="var(--accent-mint)">➔</text>
                <rect x="186" y="24" width="118" height="44" rx="6" fill="rgba(16,185,129,0.12)" stroke="var(--accent-mint)"/>
                <text x="245" y="44" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-mint)">Stage 2: Runtime</text>
                <text x="245" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-primary)">Binary Only (~22MB)</text>
            `,
                'Multi-stage container build'
            );
        }

        case 'git-soft-reset':
        case 'git-reflog':
        case 'git-revert':
        case 'git-cherry':
        case 'git-rebase': {
            const label =
                diagram === 'git-soft-reset'
                    ? 'HEAD~1 (Keeps files staged)'
                    : diagram === 'git-reflog'
                      ? 'Recovery Log of all HEAD moves'
                      : diagram === 'git-revert'
                        ? 'C1 -> C2 -> [!C2 Safe Undo]'
                        : diagram === 'git-cherry'
                          ? 'Pick [C4] -> Apply onto main'
                          : "Linear History: C1 -> C2 -> C3'";
            return wrapSvg(
                `
                <line x1="36" y1="38" x2="284" y2="38" stroke="var(--border-bold)" stroke-width="2.5"/>
                <circle cx="56" cy="38" r="9" fill="var(--bg-surface)" stroke="var(--text-muted)" stroke-width="2"/>
                <circle cx="136" cy="38" r="9" fill="var(--bg-surface)" stroke="var(--accent-brand)" stroke-width="2"/>
                <circle class="fc-svg-pulse-box" cx="216" cy="38" r="9" fill="var(--accent-mint)" opacity="0.25" stroke="var(--accent-mint)" stroke-width="2"/>
                <text x="160" y="70" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--text-primary)">${esc(label)}</text>
            `,
                label
            );
        }

        default: {
            const textMap: Record<string, string> = {
                'ts-unknown-any': 'unknown -> [Narrow Type] -> Safe  |  any -> Unsafe',
                'ts-pick-omit': 'Pick<T, K> = Keep K   |   Omit<T, K> = Drop K',
                'ts-record': 'Record<Key, Val>  ->  { [key]: Val }',
                'event-loop': 'Sync Stack  ->  ALL Microtasks  ->  Macrotask',
                'css-layers': 'reset < base < layout < components < utilities',
                'rust-own': '1 Owner  |  Move transfers  |  Drop at scope end',
                'rust-borrow': 'Many (&T) Readers   XOR   1 (&mut T) Writer',
                'py-gen': 'List: [ALL in RAM]   |   Gen: yield 1 by 1 (O(1))',
                'py-gil': 'Threads: 1 Python Core (GIL)  |  Processes: Multi-Core',
                'bfs-dfs': 'BFS: Queue (Shortest Path)  |  DFS: Stack (Deep)',
                'stack-heap': 'Stack: Fast LIFO Frames  |  Heap: Dynamic Alloc',
                'process-thread': 'Process: Isolated RAM  |  Threads: Shared Heap',
                'cache-locality': 'Array: [1][2][3][4] Cache Hit  |  List: Pointer Hop',
                deadlock: 'Mutual Excl + Hold&Wait + No Preempt + Cycle',
                'csp-block': 'Blocks <object>/<embed> & <base> URL hijacks',
                'xss-csrf': 'XSS: Evil Script on Site  |  CSRF: Forged Cross-Request',
                'crypto-triad': 'Hash (1-way) | Encrypt (Key) | Encode (Format)',
                nosniff: 'Stops text/img upload from running as JS/HTML',
                'tcp-udp': 'TCP: Reliable Ordered  |  UDP: Low-Jitter Fire & Forget',
                ports: '22 SSH · 53 DNS · 80 HTTP · 443 HTTPS · 5432 PG',
                'http-401-403': '401: Who are you?  |  403: Known, No Access',
                'wslc-run': 'Windows -> wslc.exe -> VirtioFS -> OCI Container',
                'wslc-mount': '-v C:/src:/app (/)   &   -m 512M (Uppercase)',
                'cmd-entry': 'ENTRYPOINT: Fixed Bin  |  CMD: Default Args'
            };
            const text = textMap[diagram] ?? diagram;
            return wrapSvg(
                `
                <rect x="14" y="20" width="292" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
                <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--text-primary)">${esc(text)}</text>
            `,
                text
            );
        }
    }
}

export function renderVisual(visual: VisualKind): string {
    if (visual.type === 'cursor-line') return renderCursorLine(visual);
    if (visual.type === 'ui-scene') return renderUiScene(visual.scene);
    return renderDiagram(visual.diagram);
}
