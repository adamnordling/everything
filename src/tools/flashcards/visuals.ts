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

function svgPipeline(steps: Array<{ title: string; sub?: string; color?: string }>, label: string): string {
    const n = steps.length;
    const gap = 14;
    const margin = 12;
    const boxW = Math.floor((320 - margin * 2 - gap * (n - 1)) / n);
    const items = steps.map((st, idx) => {
        const x = margin + idx * (boxW + gap);
        const col = st.color ?? 'var(--accent-brand)';
        const arrow =
            idx < n - 1
                ? `<text x="${x + boxW + gap / 2}" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--text-muted)">➔</text>`
                : '';
        return `
            <rect x="${x}" y="20" width="${boxW}" height="52" rx="5" fill="var(--bg-surface)" stroke="${col}"/>
            <text x="${x + boxW / 2}" y="${st.sub ? 42 : 50}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="${n >= 4 ? 8.5 : 9.5}" font-weight="800" fill="${col}">${esc(st.title)}</text>
            ${st.sub ? `<text x="${x + boxW / 2}" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8" fill="var(--text-secondary)">${esc(st.sub)}</text>` : ''}
            ${arrow}
        `;
    });
    return wrapSvg(items.join(''), label);
}

function svgCompare(
    lTitle: string,
    lSub1: string,
    lSub2: string,
    rTitle: string,
    rSub1: string,
    rSub2: string,
    lCol = 'var(--accent-brand)',
    rCol = 'var(--accent-mint)'
): string {
    return wrapSvg(
        `
        <rect x="14" y="14" width="138" height="64" rx="6" fill="var(--bg-surface)" stroke="${lCol}"/>
        <text x="83" y="32" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="${lCol}">${esc(lTitle)}</text>
        <text x="83" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-primary)">${esc(lSub1)}</text>
        <text x="83" y="64" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8" fill="var(--text-muted)">${esc(lSub2)}</text>
        <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="800" fill="var(--text-muted)">vs</text>
        <rect x="168" y="14" width="138" height="64" rx="6" fill="var(--bg-surface)" stroke="${rCol}"/>
        <text x="237" y="32" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="${rCol}">${esc(rTitle)}</text>
        <text x="237" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-primary)">${esc(rSub1)}</text>
        <text x="237" y="64" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8" fill="var(--text-muted)">${esc(rSub2)}</text>
    `,
        `${lTitle} vs ${rTitle}`
    );
}

function svgSequence(
    leftActor: string,
    rightActor: string,
    msgs: Array<{ dir: 'right' | 'left'; text: string; color?: string }>,
    label: string
): string {
    const rows = msgs.slice(0, 3).map((m, idx) => {
        const y = 26 + idx * 22;
        const col = m.color ?? 'var(--accent-brand)';
        const arrow = m.dir === 'right' ? `${esc(m.text)} ➔` : `← ${esc(m.text)}`;
        return `
            <line x1="86" y1="${y + 4}" x2="234" y2="${y + 4}" stroke="${col}" stroke-width="1.8"/>
            <text x="160" y="${y}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" font-weight="700" fill="${col}">${arrow}</text>
        `;
    });
    return wrapSvg(
        `
        <rect x="14" y="14" width="68" height="64" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
        <text x="48" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--text-primary)">${esc(leftActor)}</text>
        <rect x="238" y="14" width="68" height="64" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
        <text x="272" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--text-primary)">${esc(rightActor)}</text>
        ${rows.join('')}
    `,
        label
    );
}

function svgTriad(items: Array<{ title: string; sub: string; color?: string }>, label: string): string {
    const cards = items.slice(0, 3).map((it, idx) => {
        const x = 14 + idx * 100;
        const col = it.color ?? 'var(--accent-brand)';
        return `
            <rect x="${x}" y="16" width="92" height="60" rx="5" fill="var(--bg-surface)" stroke="${col}"/>
            <text x="${x + 46}" y="39" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="${col}">${esc(it.title)}</text>
            <text x="${x + 46}" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.2" fill="var(--text-secondary)">${esc(it.sub)}</text>
        `;
    });
    return wrapSvg(cards.join(''), label);
}

function svgGrid4(items: Array<{ title: string; sub: string; color?: string }>, label: string): string {
    const cells = items.slice(0, 4).map((it, idx) => {
        const colIdx = idx % 2;
        const rowIdx = Math.floor(idx / 2);
        const x = 14 + colIdx * 149;
        const y = 12 + rowIdx * 36;
        const col = it.color ?? 'var(--accent-brand)';
        return `
            <rect x="${x}" y="${y}" width="143" height="32" rx="5" fill="var(--bg-surface)" stroke="${col}"/>
            <text x="${x + 8}" y="${y + 14}" font-family="ui-monospace, monospace" font-size="8.5" font-weight="800" fill="${col}">${esc(it.title)}</text>
            <text x="${x + 8}" y="${y + 26}" font-family="ui-monospace, monospace" font-size="8" fill="var(--text-secondary)">${esc(it.sub)}</text>
        `;
    });
    return wrapSvg(cells.join(''), label);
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
                <text x="160" y="29" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="var(--text-secondary)">Block 1 (lines 1-8)</text>
                <text x="160" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--accent-brand)">↕  blank line boundary</text>
                <rect class="fc-svg-pulse-box" x="24" y="54" width="272" height="26" rx="4" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
                <text x="160" y="71" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-brand)">Block 2 (lines 10-18)</text>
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

        case 'term-bg-fg': {
            return svgPipeline(
                [
                    { title: 'Paused [Z]', sub: 'SIGTSTP', color: 'var(--accent-amber)' },
                    { title: 'Background', sub: 'bg · jobs', color: 'var(--accent-sky)' },
                    { title: 'Foreground', sub: 'fg (Active)', color: 'var(--accent-mint)' }
                ],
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

        default: {
            const labelMap: Record<string, string | undefined> = {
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
                'browser-task-mgr': 'Tab CPU & Memory Monitor (Kill Heavy Tabs)',
                'browser-profile': 'Switch Browser User Profile Menu',
                'focus-bars': 'Cycle Focus: Page <-> Address Bar <-> Bookmarks',
                'page-source': 'view-source: | Save HTML | Print / PDF',
                'fullscreen-f11': '[   Fullscreen Immersive / Caret F7   ]',
                'win-x': 'Power Menu: Terminal | Device Mgr | Disk Mgmt',
                'task-mgr': 'CPU / RAM / Processes (Instant Launch)',
                'run-admin': 'Win+R -> Launch Elevated Administrator',
                'gpu-reset': 'Beep -> Display Stack Re-Initialized',
                'clip-history': 'Clip #1 | Clip #2 | Clip #3 (History)',
                'snip-tool': 'Crosshair Capture -> Clipboard Image',
                explorer: 'Quick Launch File Explorer / Rename / URL',
                'win-lock-settings': 'Lock PC | Settings | Quick Panel | Display',
                'win-alt-tab': 'Switch Windows (Alt+Tab) / Clear Clutter',
                'win-emoji': 'Emoji, Symbols & Special Characters Panel',
                'win-voice-game': 'Voice Dictation Mic | Game Bar Overlay',
                'win-explorer-ops': 'Rename [F2] | Props | Permanent Delete',
                'win-explorer-path': 'New Folder | Preview | Copy Full Path',
                'term-search': '(reverse-i-search): git push origin main',
                'term-clear': 'Clean Terminal Screen (Keep Prompt)',
                'term-kill': 'SIGINT (Kill Task) / EOF (Exit)',
                'term-editor': 'Edit Long Command in $EDITOR -> Run on Save',
                'term-last-arg': 'Reuse Last Argument / Repeat with sudo',
                'term-htop': 'CPU/RAM Live Monitor & Process Killer',
                'term-cd-nav': 'Jump Home (~) / Prev (-) / List All (-lah)',
                'term-tail-follow': 'Live Stream Log Lines as App Writes...',
                'term-disk-df': 'Filesystem Free Space & Folder Usage',
                'term-find-rg': 'Locate File Paths & Grep Codebase Text',
                'term-tar': 'Create / Extract Compressed .tar.gz Archive',
                'term-systemd': 'Service Status / Restart + Live Journal Logs',
                'tmux-detach': 'Session [dev] detached (still alive)'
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
    }
}

function renderDiagram(diagram: Extract<VisualKind, { type: 'diagram' }>['diagram']): string {
    switch (diagram) {
        // =====================================================================
        // VIM & LINUX DIAGRAMS
        // =====================================================================
        case 'vim-modes-diag':
            return svgCompare(
                'NORMAL (~80%)',
                'Motions & Verbs',
                'No text typed',
                'INSERT / VISUAL',
                'i/a/o Type Text',
                'v/V/Ctrl+v Select',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'vim-grammar-diag':
            return svgPipeline(
                [
                    { title: '1. VERB', sub: 'd / c / y', color: 'var(--accent-rose)' },
                    { title: '2. SCOPE', sub: 'i / a', color: 'var(--accent-amber)' },
                    { title: '3. OBJECT', sub: 'w / " / ( / {', color: 'var(--accent-brand)' }
                ],
                'Vim verb plus motion grammar'
            );
        case 'vim-textobj-diag':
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
        case 'vim-buffers-diag':
            return svgCompare(
                'BUFFERS (RAM)',
                '[main.ts] [css]',
                'All open files',
                'WINDOWS & TABS',
                'Viewports on screen',
                'Tab holds split layout',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'linux-pipes':
            return svgCompare(
                'STREAM FD',
                '1: stdout (out)',
                '2: stderr (err)',
                'OPERATORS',
                '> write · >> append',
                '| pipe · 2>&1 · &&',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'linux-chmod':
            return svgTriad(
                [
                    { title: 'Owner (7)', sub: 'rwx (4+2+1)', color: 'var(--accent-mint)' },
                    { title: 'Group (5)', sub: 'r-x (4+0+1)', color: 'var(--accent-brand)' },
                    { title: 'Public (5)', sub: 'r-x (4+0+1)', color: 'var(--text-secondary)' }
                ],
                'Unix octal permissions'
            );
        case 'linux-symlink':
            return svgCompare(
                'SYMLINK',
                'ln -s target link',
                'Pointer file',
                'REAL TARGET',
                '/opt/app/bin',
                'Actual inode data',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'linux-ports':
            return wrapSvg(
                `
                <rect x="18" y="14" width="284" height="64" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <text x="30" y="32" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">LISTEN   0.0.0.0:3000   pid=4120 (node)</text>
                <text x="30" y="49" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-secondary)">LISTEN   127.0.0.1:5432 pid=892  (postgres)</text>
                <text x="30" y="66" font-family="ui-monospace, monospace" font-size="9" fill="var(--accent-brand)">ss -tulnp · lsof -i :3000 · curl -I</text>
            `,
                'Active listening socket ports and HTTP headers'
            );
        case 'linux-ssh-tunnel':
            return svgPipeline(
                [
                    { title: 'localhost:8080', sub: 'Your Browser', color: 'var(--accent-brand)' },
                    { title: 'SSH Tunnel', sub: 'Encrypted -L', color: 'var(--accent-mint)' },
                    { title: 'Remote :80', sub: 'Private Host', color: 'var(--accent-sky)' }
                ],
                'SSH port forwarding tunnel'
            );

        // =====================================================================
        // COMPILERS, RUNTIMES & MEMORY
        // =====================================================================
        case 'compiler-pipeline':
            return svgPipeline(
                [
                    { title: 'Lexer', sub: 'Tokens', color: 'var(--accent-sky)' },
                    { title: 'Parser', sub: 'AST', color: 'var(--accent-brand)' },
                    { title: 'IR (SSA)', sub: 'Optimize', color: 'var(--accent-amber)' },
                    { title: 'Machine', sub: 'Native Bin', color: 'var(--accent-mint)' }
                ],
                'Compiler pipeline'
            );
        case 'aot-vs-jit':
            return svgCompare(
                'AOT (Rust/C++)',
                'Native binary upfront',
                'Fast cold start',
                'JIT (V8 / JVM)',
                'Profile hot loops',
                'Compile + Inline Cache',
                'var(--accent-mint)',
                'var(--accent-amber)'
            );
        case 'static-dynamic-type':
            return svgCompare(
                'STATIC CHECK',
                'Verified at compile',
                'Zero type tag RAM',
                'DYNAMIC CHECK',
                'Value carries tag',
                'Checked at runtime',
                'var(--accent-brand)',
                'var(--accent-amber)'
            );
        case 'static-dynamic-link':
            return svgCompare(
                'STATIC (.a/.lib)',
                'Copied into binary',
                'Zero external deps',
                'DYNAMIC (.so/.dll)',
                'Loaded by OS loader',
                'Shared RAM pages',
                'var(--accent-mint)',
                'var(--accent-sky)'
            );
        case 'static-dynamic-dispatch':
            return svgCompare(
                'STATIC DISPATCH',
                'Direct call address',
                'Can inline (fast)',
                'DYNAMIC (vtable)',
                'Runtime ptr lookup',
                'Polymorphic flex',
                'var(--accent-mint)',
                'var(--accent-amber)'
            );
        case 'stack-heap':
            return svgCompare(
                'STACK (LIFO)',
                'SP bump (1 instr)',
                'Thread-local, auto-free',
                'HEAP (Dynamic)',
                'malloc / GC trace',
                'Long-lived, pointer hop',
                'var(--accent-mint)',
                'var(--accent-amber)'
            );
        case 'raii-gc-rc':
            return svgGrid4(
                [
                    { title: 'Manual (C)', sub: 'Fast · Use-after-free risk', color: 'var(--accent-rose)' },
                    { title: 'RAII (Rust/C++)', sub: 'Deterministic drop · Zero GC', color: 'var(--accent-mint)' },
                    { title: 'Ref-Count (Py)', sub: 'Instant · Leaks cycles', color: 'var(--accent-amber)' },
                    { title: 'Tracing GC (JVM)', sub: 'Handles cycles · Pause/RAM', color: 'var(--accent-brand)' }
                ],
                'Memory management models'
            );
        case 'virtual-memory-tlb':
            return svgPipeline(
                [
                    { title: 'Virt Addr', sub: 'Process ptr', color: 'var(--accent-brand)' },
                    { title: 'MMU / TLB', sub: 'Fast cache', color: 'var(--accent-mint)' },
                    { title: 'Page Table', sub: 'OS map / Fault', color: 'var(--accent-amber)' },
                    { title: 'Phys RAM', sub: '4KB frame', color: 'var(--accent-sky)' }
                ],
                'Virtual memory translation'
            );
        case 'cache-locality':
            return svgCompare(
                'ARRAY [1][2][3][4]',
                'Contiguous in RAM',
                '64B Cache Line HIT',
                'LINKED LIST',
                '[1]-> [2]-> [3]',
                'Random RAM stalls',
                'var(--accent-mint)',
                'var(--accent-rose)'
            );
        case 'false-sharing':
            return wrapSvg(
                `
                <rect x="20" y="18" width="280" height="56" rx="6" fill="var(--bg-surface)" stroke="var(--accent-rose)"/>
                <text x="160" y="33" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" font-weight="800" fill="var(--accent-rose)">SAME 64-BYTE CACHE LINE (BOUNCES!)</text>
                <rect class="fc-svg-pulse-box" x="42" y="42" width="108" height="22" rx="4" fill="var(--bg-elevated)" stroke="var(--accent-amber)"/>
                <text x="96" y="57" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" font-weight="700" fill="var(--accent-amber)">Core 0 writes X</text>
                <rect class="fc-svg-pulse-box" x="170" y="42" width="108" height="22" rx="4" fill="var(--bg-elevated)" stroke="var(--accent-sky)"/>
                <text x="224" y="57" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" font-weight="700" fill="var(--accent-sky)">Core 1 writes Y</text>
            `,
                'CPU cache line false sharing'
            );
        case 'branch-prediction':
            return svgCompare(
                'SORTED DATA',
                'Predictable branch',
                'Pipeline stays FULL',
                'RANDOM DATA',
                '~50% mispredicts',
                '15-stage pipeline FLUSH',
                'var(--accent-mint)',
                'var(--accent-rose)'
            );
        case 'syscall-ring':
            return svgPipeline(
                [
                    { title: 'Ring 3', sub: 'User App', color: 'var(--accent-brand)' },
                    { title: 'Syscall Trap', sub: 'Save regs', color: 'var(--accent-amber)' },
                    { title: 'Ring 0', sub: 'Kernel I/O', color: 'var(--accent-rose)' }
                ],
                'User space to kernel syscall transition'
            );
        case 'zero-copy-io':
            return svgCompare(
                'STANDARD I/O (4×)',
                'Disk->Kern->User',
                'User->Kern->NIC',
                'ZERO-COPY (sendfile)',
                'Disk -> Page Cache',
                'DMA straight to NIC',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );
        case 'abi-calling-conv':
            return svgCompare(
                'API (Source)',
                'fn add(a, b)',
                'Compile-time names',
                'ABI (Binary)',
                'Regs · Stack · Pad',
                'u64 before u8 = 16B',
                'var(--accent-brand)',
                'var(--accent-sky)'
            );
        case 'endianness':
            return svgCompare(
                'LITTLE-ENDIAN (x86)',
                '0x1234 -> [34][12]',
                'LSB at lowest addr',
                'BIG-ENDIAN (Net)',
                '0x1234 -> [12][34]',
                'MSB first (TCP/IP)',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'ieee754-float':
            return svgCompare(
                'IEEE-754 FLOAT',
                '0.1 + 0.2 = 0.30004',
                'Base-2 rounding error',
                'MONEY SAFE',
                'Integer cents/ore',
                'or fixed Decimal',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );

        // =====================================================================
        // ALGOS & NEETCODE PATTERNS
        // =====================================================================
        case 'big-o-hash':
        case 'big-o-binary':
        case 'big-o-sort':
            return wrapSvg(
                `
                <line x1="28" y1="76" x2="170" y2="76" stroke="var(--border-bold)" stroke-width="1.5"/>
                <line x1="28" y1="14" x2="28" y2="76" stroke="var(--border-bold)" stroke-width="1.5"/>
                <path d="M 30 74 Q 70 68 165 18" fill="none" stroke="var(--accent-rose)" stroke-width="1.5" stroke-dasharray="3 2"/>
                <path d="M 30 72 Q 90 54 165 46" fill="none" stroke="var(--accent-sky)" stroke-width="2"/>
                <line x1="30" y1="68" x2="165" y2="68" stroke="var(--accent-mint)" stroke-width="2"/>
                <text x="184" y="28" font-family="ui-monospace, monospace" font-size="10" fill="var(--accent-mint)">O(1) Hash / Bitwise</text>
                <text x="184" y="48" font-family="ui-monospace, monospace" font-size="10" fill="var(--accent-sky)">O(log n) / O(n log n)</text>
                <text x="184" y="68" font-family="ui-monospace, monospace" font-size="10" fill="var(--accent-rose)">O(n) / O(n²) Worst</text>
            `,
                'Big-O complexity curves'
            );
        case 'stack-queue':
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
        case 'nc-two-pointers':
            return wrapSvg(
                `
                <rect x="30" y="24" width="44" height="28" rx="4" fill="var(--bg-surface)" stroke="var(--accent-mint)"/>
                <text x="52" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--accent-mint)">1</text>
                <rect x="82" y="24" width="44" height="28" rx="4" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                <text x="104" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-primary)">3</text>
                <rect x="134" y="24" width="44" height="28" rx="4" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                <text x="156" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-primary)">4</text>
                <rect x="186" y="24" width="44" height="28" rx="4" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                <text x="208" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-primary)">7</text>
                <rect x="238" y="24" width="44" height="28" rx="4" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
                <text x="260" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--accent-brand)">9</text>
                <text x="52" y="72" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">L ➔</text>
                <text x="260" y="72" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-brand)">← R</text>
            `,
                'Two pointers converging'
            );
        case 'nc-sliding-window':
            return wrapSvg(
                `
                <rect x="28" y="26" width="42" height="26" rx="4" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <text x="49" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-muted)">a</text>
                <rect class="fc-svg-pulse-box" x="76" y="18" width="144" height="42" rx="6" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)" stroke-width="1.8"/>
                <text x="100" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--text-primary)">b</text>
                <text x="148" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--text-primary)">c</text>
                <text x="196" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="800" fill="var(--text-primary)">d</text>
                <rect x="228" y="26" width="42" height="26" rx="4" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
                <text x="249" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-muted)">e</text>
                <text x="160" y="76" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" font-weight="700" fill="var(--accent-brand)">Expand R ➔ · Shrink L when invalid</text>
            `,
                'Sliding window subarray'
            );
        case 'nc-monotonic-stack':
            return wrapSvg(
                `
                <rect x="30" y="44" width="30" height="28" rx="3" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                <rect x="70" y="22" width="30" height="50" rx="3" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
                <rect x="110" y="38" width="30" height="34" rx="3" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
                <rect class="fc-svg-pulse-box" x="150" y="14" width="30" height="58" rx="3" fill="var(--accent-mint)" opacity="0.28" stroke="var(--accent-mint)"/>
                <text x="242" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">Next Greater</text>
                <text x="242" y="54" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-secondary)">Pop smaller items</text>
                <text x="242" y="68" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-muted)">in O(n) total</text>
            `,
                'Monotonic stack next greater element'
            );
        case 'nc-fast-slow':
            return wrapSvg(
                `
                <line x1="28" y1="46" x2="128" y2="46" stroke="var(--border-bold)" stroke-width="2"/>
                <circle cx="44" cy="46" r="8" fill="var(--bg-surface)" stroke="var(--accent-brand)" stroke-width="2"/>
                <circle cx="96" cy="46" r="8" fill="var(--bg-surface)" stroke="var(--accent-brand)" stroke-width="2"/>
                <circle cx="176" cy="46" r="28" fill="none" stroke="var(--accent-amber)" stroke-width="2"/>
                <circle cx="148" cy="46" r="7" fill="var(--accent-mint)"/>
                <circle class="fc-svg-pulse-box" cx="204" cy="46" r="7" fill="var(--accent-rose)"/>
                <text x="262" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" font-weight="800" fill="var(--accent-mint)">Slow +1</text>
                <text x="262" y="54" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" font-weight="800" fill="var(--accent-rose)">Fast +2</text>
                <text x="262" y="70" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8" fill="var(--text-muted)">Collide = Cycle</text>
            `,
                'Floyd cycle detection fast and slow pointers'
            );
        case 'nc-binary-ans':
            return svgPipeline(
                [
                    { title: 'F F F', sub: 'Too small', color: 'var(--accent-rose)' },
                    { title: '[First T]', sub: 'Optimal Min', color: 'var(--accent-mint)' },
                    { title: 'T T T', sub: 'Valid range', color: 'var(--accent-brand)' }
                ],
                'Binary search on monotonic answer space'
            );
        case 'nc-prefix-sum':
            return svgPipeline(
                [
                    { title: 'prefix[i]', sub: 'Running sum', color: 'var(--accent-brand)' },
                    { title: 'sum - k', sub: 'Target delta', color: 'var(--accent-amber)' },
                    { title: 'Map[delta]', sub: 'O(1) hits', color: 'var(--accent-mint)' }
                ],
                'Prefix sums plus hashmap'
            );
        case 'nc-heap-topk':
            return svgCompare(
                'MIN-HEAP (Size K)',
                'Root = Kth largest',
                'O(n log K) · O(K) RAM',
                'TWO HEAPS',
                'MaxHeap <= MinHeap',
                'O(log n) Median',
                'var(--accent-mint)',
                'var(--accent-brand)'
            );
        case 'bfs-dfs':
            return svgCompare(
                'BFS (Queue)',
                'Level by level',
                'Shortest unweighted',
                'DFS (Stack/Rec)',
                'Go deep first',
                'Pre / In / Post-order',
                'var(--accent-mint)',
                'var(--accent-brand)'
            );
        case 'nc-dijkstra':
            return svgTriad(
                [
                    { title: 'BFS', sub: 'Unweighted O(V+E)', color: 'var(--accent-mint)' },
                    { title: 'Dijkstra', sub: 'Weights >= 0', color: 'var(--accent-brand)' },
                    { title: 'Bellman-Ford', sub: 'Neg edges O(VE)', color: 'var(--accent-amber)' }
                ],
                'Shortest path algorithms'
            );
        case 'nc-topo-sort':
            return svgPipeline(
                [
                    { title: 'in_deg=0', sub: 'Queue init', color: 'var(--accent-mint)' },
                    { title: 'Pop Node', sub: 'Decr neighbors', color: 'var(--accent-brand)' },
                    { title: 'Count<N?', sub: 'Cycle check', color: 'var(--accent-rose)' }
                ],
                'Kahns topological sort'
            );
        case 'nc-union-find':
            return svgCompare(
                'FIND(x)',
                'Path Compression',
                'Flattens parent tree',
                'UNION(a, b)',
                'Union by Rank',
                '~O(1) amortized',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'nc-trie':
            return wrapSvg(
                `
                <circle cx="160" cy="20" r="8" fill="var(--bg-surface)" stroke="var(--accent-brand)" stroke-width="2"/>
                <line x1="160" y1="28" x2="112" y2="48" stroke="var(--border-bold)" stroke-width="1.5"/>
                <line x1="160" y1="28" x2="208" y2="48" stroke="var(--border-bold)" stroke-width="1.5"/>
                <circle cx="112" cy="48" r="9" fill="var(--bg-surface)" stroke="var(--accent-mint)"/>
                <text x="112" y="52" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">a</text>
                <circle cx="208" cy="48" r="9" fill="var(--bg-surface)" stroke="var(--accent-sky)"/>
                <text x="208" y="52" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-sky)">o</text>
                <text x="112" y="76" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-secondary)">app / api (O(L))</text>
                <text x="208" y="76" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-secondary)">ops / out</text>
            `,
                'Trie prefix tree'
            );
        case 'nc-backtracking':
            return svgTriad(
                [
                    { title: 'Greedy', sub: '1 local choice', color: 'var(--accent-amber)' },
                    { title: 'Backtrack', sub: 'Try -> Undo all', color: 'var(--accent-rose)' },
                    { title: 'DP', sub: 'Cache subproblems', color: 'var(--accent-mint)' }
                ],
                'Greedy vs Backtracking vs DP'
            );
        case 'nc-dp-memo':
            return svgCompare(
                'TOP-DOWN (Memo)',
                'Recursion + Cache',
                'Only reachable states',
                'BOTTOM-UP (Table)',
                'Iterative DP array',
                'Zero stack overflow',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );

        // =====================================================================
        // OS, CONCURRENCY & DATABASES
        // =====================================================================
        case 'process-thread':
            return svgTriad(
                [
                    { title: 'Process', sub: 'Isolated RAM (~MB)', color: 'var(--accent-amber)' },
                    { title: 'OS Thread', sub: 'Shared heap (~KB)', color: 'var(--accent-brand)' },
                    { title: 'Coroutine', sub: 'Async state (~B)', color: 'var(--accent-mint)' }
                ],
                'Process vs Thread vs Coroutine'
            );
        case 'race-vs-datarace':
            return svgCompare(
                'DATA RACE',
                '2 threads, 1 addr',
                '>=1 write, no sync',
                'RACE CONDITION',
                'Timing logic flaw',
                'Check-then-act bug',
                'var(--accent-rose)',
                'var(--accent-amber)'
            );
        case 'mutex-sem-spin':
            return svgGrid4(
                [
                    { title: 'Mutex', sub: '1 owner · Sleeps waiters', color: 'var(--accent-brand)' },
                    { title: 'Semaphore', sub: 'N permits · Signaling', color: 'var(--accent-mint)' },
                    { title: 'Spinlock', sub: 'CPU busy-loop (tiny)', color: 'var(--accent-amber)' },
                    { title: 'RwLock', sub: 'Many readers XOR 1 writer', color: 'var(--accent-sky)' }
                ],
                'Synchronization primitives'
            );
        case 'deadlock':
            return svgGrid4(
                [
                    { title: '1. Mutual Excl', sub: 'Exclusive resource', color: 'var(--accent-rose)' },
                    { title: '2. Hold & Wait', sub: 'Keep A, wait for B', color: 'var(--accent-rose)' },
                    { title: '3. No Preempt', sub: 'Cannot force release', color: 'var(--accent-amber)' },
                    { title: '4. Circular Wait', sub: 'Fix: Global Lock Order', color: 'var(--accent-mint)' }
                ],
                'Deadlock 4 Coffman conditions'
            );
        case 'lockfree-cas':
            return svgPipeline(
                [
                    { title: 'Read Val', sub: 'Expected = A', color: 'var(--accent-brand)' },
                    { title: 'Atomic CAS', sub: 'If *p==A -> B', color: 'var(--accent-mint)' },
                    { title: 'ABA Risk', sub: 'A->B->A fooled', color: 'var(--accent-rose)' }
                ],
                'Compare-And-Swap lock-free atomic'
            );
        case 'async-state-machine':
            return svgPipeline(
                [
                    { title: 'Poll()', sub: 'Run to await', color: 'var(--accent-brand)' },
                    { title: 'Pending', sub: 'Register epoll', color: 'var(--accent-amber)' },
                    { title: 'Wake()', sub: 'Resume state', color: 'var(--accent-mint)' }
                ],
                'Async/await compiler state machine'
            );
        case 'io-epoll-iocp':
            return svgCompare(
                'BLOCKING I/O',
                '1 thread per socket',
                'C10K context churn',
                'EPOLL / KQUEUE',
                '1 loop -> 100k FDs',
                'Wake only ready FDs',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );
        case 'btree-vs-lsm':
            return svgCompare(
                'B+TREE (Postgres)',
                'In-place page update',
                'Fast reads · Random write',
                'LSM-TREE (RocksDB)',
                'MemTable + SSTables',
                'Blistering writes + Bloom',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'acid-mvcc':
            return svgCompare(
                'WAL (Durability)',
                'Append log BEFORE',
                'Replay after crash',
                'MVCC (Snapshots)',
                'Row versions by txID',
                'Readers != block writers',
                'var(--accent-amber)',
                'var(--accent-mint)'
            );
        case 'isolation-levels':
            return svgTriad(
                [
                    { title: 'Read Commit', sub: 'Fresh snap/stmt', color: 'var(--accent-sky)' },
                    { title: 'Repeat Read', sub: 'Tx snapshot', color: 'var(--accent-brand)' },
                    { title: 'Serializable', sub: 'No anomalies', color: 'var(--accent-mint)' }
                ],
                'SQL isolation levels'
            );
        case 'index-leftmost':
            return svgCompare(
                'INDEX (a, b, c)',
                'WHERE a=1 AND b=2',
                'Uses B-Tree + INCLUDE',
                'SKIPPED PREFIX',
                'WHERE b=2 (no a)',
                'Full Seq Scan!',
                'var(--accent-mint)',
                'var(--accent-rose)'
            );
        case 'n-plus-one':
            return svgCompare(
                'N+1 QUERIES',
                '1 parent + 100 loops',
                '101 round-trips!',
                'BATCH / JOIN',
                'WHERE id IN (...)',
                '1–2 round-trips',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );
        case 'conn-pool':
            return svgPipeline(
                [
                    { title: 'App Reqs', sub: '1,000 workers', color: 'var(--accent-brand)' },
                    { title: 'PgBouncer', sub: 'Reuse warm TLS', color: 'var(--accent-mint)' },
                    { title: 'Postgres', sub: '20-50 DB procs', color: 'var(--accent-sky)' }
                ],
                'Database connection pooling'
            );

        // =====================================================================
        // UNIVERSAL LANGUAGES & WEB
        // =====================================================================
        case 'val-vs-ref':
            return svgCompare(
                'VALUE / INLINE',
                'Copied on assign',
                'C# struct / Go / Rust',
                'OBJ REF BY VALUE',
                'obj.x=2 mutates',
                'obj=new does NOT',
                'var(--accent-mint)',
                'var(--accent-brand)'
            );
        case 'nominal-vs-structural':
            return svgCompare(
                'NOMINAL (Java/Rust)',
                'Must share name/impl',
                'Explicit contract',
                'STRUCTURAL (TS/Go)',
                'Matches field shape',
                'Compile duck typing',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'ts-unknown-any':
            return svgCompare(
                'unknown (Safe)',
                'Must narrow first',
                'typeof / in / zod',
                'any / never',
                'any: unsafe off',
                'never: impossible',
                'var(--accent-mint)',
                'var(--accent-rose)'
            );
        case 'ts-pick-omit':
        case 'ts-record':
            return svgCompare(
                'Pick<T, K>',
                'Keep ONLY keys K',
                'Subset of T',
                'Omit / Record',
                'Omit: drop K',
                'Record<K,V>: map',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'variance-co-contra':
            return svgTriad(
                [
                    { title: 'Covariant', sub: 'Read: Dog->Animal', color: 'var(--accent-mint)' },
                    { title: 'Contravariant', sub: 'Fn param: Animal->Dog', color: 'var(--accent-sky)' },
                    { title: 'Invariant', sub: 'Mutable List<T>', color: 'var(--accent-rose)' }
                ],
                'Type variance rules'
            );
        case 'generics-mono-erasure':
            return svgTriad(
                [
                    { title: 'Monomorph', sub: 'Rust/C++ · N copies', color: 'var(--accent-mint)' },
                    { title: 'Reified', sub: 'C# · Kept at runtime', color: 'var(--accent-brand)' },
                    { title: 'Erased', sub: 'Java/TS · Stripped', color: 'var(--accent-amber)' }
                ],
                'Generics implementation models'
            );
        case 'closures-capture':
            return svgCompare(
                'CLOSURE ENV',
                'Captures outer vars',
                'Heap-allocated frame',
                'LOOP TRAP',
                'Shared var by ref',
                'Fix: per-iter binding',
                'var(--accent-brand)',
                'var(--accent-rose)'
            );
        case 'tail-call-opt':
            return svgCompare(
                'NORMAL RECURSION',
                'Grows O(n) stack',
                'Stack overflow risk',
                'TAIL CALL (TCO)',
                'Reuses same frame',
                'O(1) stack space',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );
        case 'errors-exc-result':
            return svgCompare(
                'EXCEPTIONS',
                'try / catch unwind',
                'Hidden exit paths',
                'RESULT<T, E>',
                'Value in signature',
                'Forced explicit check',
                'var(--accent-amber)',
                'var(--accent-mint)'
            );
        case 'sum-types-match':
            return svgCompare(
                'SUM TYPE (|)',
                'Ok(T) | Err(E)',
                'No impossible states',
                'EXHAUSTIVE MATCH',
                'Compiler verifies',
                'every variant handled',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'null-safety':
            return svgCompare(
                'UNCHECKED NULL',
                'NullPointerException',
                'Silent runtime crash',
                'OPTION<T> / T?',
                'Compiler forces',
                'null check first',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );
        case 'event-loop':
            return svgPipeline(
                [
                    { title: '1. Sync', sub: 'Call stack', color: 'var(--accent-brand)' },
                    { title: '2. Microtask', sub: 'ALL Promises', color: 'var(--accent-mint)' },
                    { title: '3. Macrotask', sub: '1 Timer / UI', color: 'var(--accent-amber)' }
                ],
                'Event loop execution order'
            );
        case 'py-gil':
            return svgCompare(
                'THREADING (GIL)',
                '1 Python bytecode',
                'Good for I/O waits',
                'MULTIPROCESS',
                'Separate OS PIDs',
                'True CPU multi-core',
                'var(--accent-amber)',
                'var(--accent-mint)'
            );
        case 'rust-own':
        case 'rust-borrow':
            return svgCompare(
                'IMMUTABLE (&T)',
                'Many readers OK',
                'Zero data races',
                'MUTABLE (&mut T)',
                '1 exclusive writer',
                'Dropped at scope end',
                'var(--accent-sky)',
                'var(--accent-mint)'
            );
        case 'py-gen':
            return svgCompare(
                'EAGER LIST [ ]',
                'Allocates all in RAM',
                'O(n) memory',
                'LAZY GEN / ITER',
                'Yields 1 by 1',
                'O(1) extra memory',
                'var(--accent-amber)',
                'var(--accent-mint)'
            );
        case 'immutability-cow':
            return svgCompare(
                'STRUCTURAL SHARE',
                'New root node',
                'Shares old branches',
                'COPY-ON-WRITE',
                'Share read-only',
                'Clone ONLY on write',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'reflection-macros':
            return svgCompare(
                'REFLECTION',
                'Runtime type inspect',
                'Flexible, slower',
                'MACROS / CODEGEN',
                'Compile-time AST',
                'Fast, type-checked',
                'var(--accent-amber)',
                'var(--accent-mint)'
            );
        case 'browser-crp':
            return svgPipeline(
                [
                    { title: 'DOM+CSS', sub: 'Parse tree', color: 'var(--accent-sky)' },
                    { title: 'Layout', sub: 'Geometry', color: 'var(--accent-rose)' },
                    { title: 'Paint', sub: 'Pixels', color: 'var(--accent-amber)' },
                    { title: 'Composite', sub: 'GPU 120fps', color: 'var(--accent-mint)' }
                ],
                'Browser critical rendering path'
            );
        case 'css-layers':
            return svgPipeline(
                [
                    { title: 'reset', sub: 'Lowest', color: 'var(--text-muted)' },
                    { title: 'base', sub: 'Tokens', color: 'var(--accent-sky)' },
                    { title: 'layout', sub: 'Grid', color: 'var(--accent-brand)' },
                    { title: 'utils', sub: 'Highest', color: 'var(--accent-mint)' }
                ],
                'CSS cascade layers precedence'
            );
        case 'cors-preflight':
            return svgSequence(
                'Browser',
                'API',
                [
                    { dir: 'right', text: 'OPTIONS + Origin + Headers', color: 'var(--accent-amber)' },
                    { dir: 'left', text: 'Access-Control-Allow-*', color: 'var(--accent-mint)' },
                    { dir: 'right', text: 'Actual PUT/POST + JSON', color: 'var(--accent-brand)' }
                ],
                'CORS preflight sequence'
            );

        // =====================================================================
        // SYSTEM DESIGN & DISTRIBUTED SYSTEMS
        // =====================================================================
        case 'cap-pacelc':
            return svgCompare(
                'P: PARTITION',
                'Pick CP (Consistent)',
                'or AP (Available)',
                'E: ELSE (Healthy)',
                'Trade Latency (L)',
                'vs Consistency (C)',
                'var(--accent-amber)',
                'var(--accent-brand)'
            );
        case 'lb-l4-l7':
            return svgCompare(
                'L4 BALANCER',
                'IP + Port packets',
                'Ultra-fast, blind',
                'L7 BALANCER',
                'TLS + HTTP URLs',
                'Smart route & WAF',
                'var(--accent-sky)',
                'var(--accent-mint)'
            );
        case 'consistent-hash':
            return wrapSvg(
                `
                <circle cx="90" cy="46" r="30" fill="none" stroke="var(--border-bold)" stroke-width="2"/>
                <circle cx="90" cy="16" r="5" fill="var(--accent-mint)"/>
                <circle cx="118" cy="56" r="5" fill="var(--accent-brand)"/>
                <circle cx="62" cy="56" r="5" fill="var(--accent-amber)"/>
                <circle class="fc-svg-pulse-box" cx="107" cy="24" r="4" fill="var(--accent-rose)"/>
                <text x="218" y="34" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-mint)">Hash Ring 0..2^32</text>
                <text x="218" y="51" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-secondary)">Key walks clockwise</text>
                <text x="218" y="65" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-muted)">Scale moves ~1/N keys</text>
            `,
                'Consistent hashing ring'
            );
        case 'cache-patterns':
            return svgTriad(
                [
                    { title: 'Cache-Aside', sub: 'App reads/fills', color: 'var(--accent-brand)' },
                    { title: 'Write-Thru', sub: 'Sync Cache + DB', color: 'var(--accent-mint)' },
                    { title: 'Write-Back', sub: 'Async DB flush', color: 'var(--accent-amber)' }
                ],
                'Caching strategies'
            );
        case 'cache-stampede':
            return svgCompare(
                'STAMPEDE RISK',
                'Hot key expires',
                '10k reqs slam DB',
                'DEFENSES',
                'Singleflight lock',
                'TTL Jitter + Bloom',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );
        case 'rate-limit-bucket':
            return wrapSvg(
                `
                <rect x="26" y="18" width="76" height="56" rx="6" fill="var(--bg-surface)" stroke="var(--accent-brand)" stroke-width="2"/>
                <circle cx="48" cy="58" r="5" fill="var(--accent-mint)"/>
                <circle cx="64" cy="58" r="5" fill="var(--accent-mint)"/>
                <circle cx="80" cy="58" r="5" fill="var(--accent-mint)"/>
                <circle cx="56" cy="44" r="5" fill="var(--accent-mint)"/>
                <circle cx="72" cy="44" r="5" fill="var(--accent-mint)"/>
                <text x="210" y="34" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-brand)">Token Bucket</text>
                <text x="210" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--accent-mint)">Refill R/sec · Allows burst</text>
                <text x="210" y="65" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--accent-rose)">Empty? HTTP 429</text>
            `,
                'Token bucket rate limiter'
            );
        case 'queue-vs-pubsub':
            return svgCompare(
                'QUEUE (1 Worker)',
                'Point-to-point job',
                'Deleted after ACK',
                'PUB/SUB (Kafka)',
                'Broadcast to groups',
                'Replayable log',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'idempotency-key':
            return svgPipeline(
                [
                    { title: 'Client UUID', sub: 'Retry x3', color: 'var(--accent-amber)' },
                    { title: 'Atomic Check', sub: 'DB / Redis', color: 'var(--accent-brand)' },
                    { title: '1 Charge', sub: 'Cached reply', color: 'var(--accent-mint)' }
                ],
                'Idempotency key retry safety'
            );
        case 'circuit-breaker':
            return svgTriad(
                [
                    { title: 'CLOSED', sub: 'Normal traffic', color: 'var(--accent-mint)' },
                    { title: 'OPEN', sub: 'Fail fast (no wait)', color: 'var(--accent-rose)' },
                    { title: 'HALF-OPEN', sub: 'Probe recovery', color: 'var(--accent-amber)' }
                ],
                'Circuit breaker state machine'
            );
        case 'sharding-repl':
            return svgCompare(
                'REPLICATION',
                'Full copy on followers',
                'Scales READS (lag!)',
                'SHARDING',
                'Split rows by key',
                'Scales WRITES (no JOIN)',
                'var(--accent-sky)',
                'var(--accent-brand)'
            );
        case 'cdn-edge':
            return svgCompare(
                '/assets/app.hash.js',
                'max-age=31536000',
                'immutable edge hit',
                '/index.html & API',
                'max-age=0',
                'must-revalidate',
                'var(--accent-mint)',
                'var(--accent-amber)'
            );
        case 'observability-pillars':
            return svgTriad(
                [
                    { title: 'LOGS', sub: 'JSON events', color: 'var(--accent-sky)' },
                    { title: 'METRICS', sub: 'RED aggregates', color: 'var(--accent-mint)' },
                    { title: 'TRACES', sub: 'Span waterfall', color: 'var(--accent-brand)' }
                ],
                'Three pillars of observability'
            );

        // =====================================================================
        // AI ENGINEERING & LLM SYSTEMS
        // =====================================================================
        case 'llm-token-bpe':
            return svgPipeline(
                [
                    { title: '"strawberry"', sub: 'Raw text', color: 'var(--text-secondary)' },
                    { title: 'BPE Split', sub: '[str][aw][berry]', color: 'var(--accent-amber)' },
                    { title: 'Token IDs', sub: '[192, 41, 88]', color: 'var(--accent-brand)' }
                ],
                'BPE subword tokenization'
            );
        case 'llm-attention-kv':
            return svgCompare(
                'PREFILL O(N²)',
                'All prompt tokens',
                'Builds K & V cache',
                'DECODE (KV-Cache)',
                '1 new token vs VRAM',
                'Lost in middle risk',
                'var(--accent-amber)',
                'var(--accent-mint)'
            );
        case 'llm-sampling':
            return svgTriad(
                [
                    { title: 'Temp = 0', sub: 'Deterministic', color: 'var(--accent-mint)' },
                    { title: 'Top-p (0.9)', sub: 'Nucleus mass', color: 'var(--accent-brand)' },
                    { title: 'JSON FSM', sub: 'Constrained out', color: 'var(--accent-sky)' }
                ],
                'LLM sampling and constrained decoding'
            );
        case 'rag-pipeline':
            return svgPipeline(
                [
                    { title: 'Chunk', sub: 'Split + Meta', color: 'var(--accent-sky)' },
                    { title: 'Embed', sub: 'Vector + BM25', color: 'var(--accent-brand)' },
                    { title: 'Rerank', sub: 'Top-K chunks', color: 'var(--accent-amber)' },
                    { title: 'Generate', sub: 'Cited answer', color: 'var(--accent-mint)' }
                ],
                'RAG pipeline'
            );
        case 'rag-hybrid-rerank':
            return svgPipeline(
                [
                    { title: 'BM25 + Vec', sub: 'Exact + Meaning', color: 'var(--accent-brand)' },
                    { title: 'RRF Merge', sub: 'Top 50', color: 'var(--accent-amber)' },
                    { title: 'Cross-Enc', sub: 'High-acc Top 5', color: 'var(--accent-mint)' }
                ],
                'Hybrid search with RRF and reranker'
            );
        case 'llm-tool-mcp':
            return svgSequence(
                'LLM',
                'Host / MCP',
                [
                    { dir: 'right', text: '{ tool: "sql", args }', color: 'var(--accent-brand)' },
                    { dir: 'right', text: 'Validate & Run Locally', color: 'var(--accent-amber)' },
                    { dir: 'left', text: 'Tool Result Context', color: 'var(--accent-mint)' }
                ],
                'Tool calling and MCP execution'
            );
        case 'agent-vs-workflow':
            return svgCompare(
                'WORKFLOW (Fixed)',
                'Deterministic steps',
                'Cheap & reliable',
                'AGENT LOOP',
                'Model picks next tool',
                'Needs step cap + gate',
                'var(--accent-mint)',
                'var(--accent-amber)'
            );
        case 'llm-evals':
            return svgTriad(
                [
                    { title: 'Retrieval', sub: 'Recall@K · MRR', color: 'var(--accent-sky)' },
                    { title: 'Assertions', sub: 'JSON / Regex', color: 'var(--accent-mint)' },
                    { title: 'LLM Judge', sub: 'Faithfulness', color: 'var(--accent-brand)' }
                ],
                'AI evaluation layers'
            );
        case 'owasp-llm-inject':
            return svgCompare(
                'DIRECT / INDIRECT',
                'Prompt + Doc in',
                'ONE flat token stream',
                'DEFENSES',
                'Least-priv tools',
                'Human gate + Escape',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );
        case 'ai-rag-poison':
            return svgPipeline(
                [
                    { title: 'Query', sub: 'tenant_id=A', color: 'var(--accent-brand)' },
                    { title: 'ACL Filter', sub: 'Pre-filter DB!', color: 'var(--accent-mint)' },
                    { title: 'Sanitized', sub: 'No cross-leak', color: 'var(--accent-sky)' }
                ],
                'Multi-tenant RAG security'
            );

        // =====================================================================
        // NETWORKING, PROTOCOLS & ENTERPRISE IT
        // =====================================================================
        case 'tcp-handshake':
            return svgSequence(
                'Client',
                'Server',
                [
                    { dir: 'right', text: '1. SYN', color: 'var(--accent-brand)' },
                    { dir: 'left', text: '2. SYN-ACK', color: 'var(--accent-sky)' },
                    { dir: 'right', text: '3. ACK (FIN close)', color: 'var(--accent-mint)' }
                ],
                'TCP 3-way handshake'
            );
        case 'tcp-udp':
            return svgCompare(
                'TCP (Reliable)',
                'Ordered + Backoff',
                'Web, DB, SSH',
                'UDP (Low Jitter)',
                'No handshake/retry',
                'DNS, VoIP, QUIC',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'http-1-2-3':
            return svgTriad(
                [
                    { title: 'HTTP/1.1', sub: 'App HOL block', color: 'var(--accent-rose)' },
                    { title: 'HTTP/2', sub: '1 TCP (TCP HOL)', color: 'var(--accent-amber)' },
                    { title: 'HTTP/3', sub: 'QUIC over UDP', color: 'var(--accent-mint)' }
                ],
                'HTTP protocol evolution'
            );
        case 'ws-sse-poll':
            return svgTriad(
                [
                    { title: 'Long Poll', sub: 'Repeated HTTP', color: 'var(--text-secondary)' },
                    { title: 'SSE', sub: '1-way HTTP stream', color: 'var(--accent-mint)' },
                    { title: 'WebSocket', sub: '2-way full duplex', color: 'var(--accent-brand)' }
                ],
                'Real-time web transports'
            );
        case 'http-401-403':
            return svgGrid4(
                [
                    { title: '301 / 302', sub: 'Perm / Temp Redirect', color: 'var(--accent-sky)' },
                    { title: '401 vs 403', sub: 'No Login vs Forbidden', color: 'var(--accent-amber)' },
                    { title: '429', sub: 'Rate Limit Exceeded', color: 'var(--accent-rose)' },
                    { title: '502 / 504', sub: 'Bad Gateway / Timeout', color: 'var(--accent-rose)' }
                ],
                'Essential HTTP status codes'
            );
        case 'dns-resolution':
            return svgPipeline(
                [
                    { title: 'Resolver', sub: 'Recursive', color: 'var(--accent-brand)' },
                    { title: 'Root (.)', sub: 'Points TLD', color: 'var(--accent-sky)' },
                    { title: 'TLD (.com)', sub: 'Points Auth', color: 'var(--accent-amber)' },
                    { title: 'Auth NS', sub: 'Returns IP', color: 'var(--accent-mint)' }
                ],
                'Recursive DNS lookup chain'
            );
        case 'dns-records-sec':
            return svgGrid4(
                [
                    { title: 'A / AAAA', sub: 'IPv4 / IPv6 address', color: 'var(--accent-brand)' },
                    { title: 'CNAME / MX', sub: 'Alias / Mail server', color: 'var(--accent-sky)' },
                    { title: 'DNSSEC', sub: 'Signed (not encrypted)', color: 'var(--accent-mint)' },
                    { title: 'SPF/DKIM/DMARC', sub: 'TXT email spoofing fix', color: 'var(--accent-amber)' }
                ],
                'DNS records and email security'
            );
        case 'cidr-subnet':
            return svgGrid4(
                [
                    { title: '/24 (254 hosts)', sub: '255.255.255.0', color: 'var(--accent-mint)' },
                    { title: '/26 (62 hosts)', sub: '4 blocks per /24', color: 'var(--accent-brand)' },
                    { title: '/30 (2 hosts)', sub: 'Point-to-point link', color: 'var(--accent-amber)' },
                    { title: '/32 (1 host)', sub: 'Single exact route', color: 'var(--accent-sky)' }
                ],
                'CIDR subnet host counts'
            );
        case 'nat-pat':
            return svgPipeline(
                [
                    { title: 'LAN Hosts', sub: '192.168.x:5100', color: 'var(--accent-brand)' },
                    { title: 'PAT Table', sub: 'Maps src port', color: 'var(--accent-amber)' },
                    { title: '1 Public IP', sub: 'WAN:40012', color: 'var(--accent-mint)' }
                ],
                'NAT / PAT address translation'
            );
        case 'vlan-trunk':
            return svgCompare(
                'L2 SWITCH (MAC)',
                '802.1Q VLAN tags',
                'ARP Spoof risk on LAN',
                'L3 ROUTER (IP)',
                'Subnets & CIDRs',
                'Breaks broadcast domain',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'bgp-vs-ospf':
            return svgTriad(
                [
                    { title: 'OSPF', sub: 'Internal IGP cost', color: 'var(--accent-sky)' },
                    { title: 'BGP', sub: 'Global AS routing', color: 'var(--accent-brand)' },
                    { title: 'Anycast', sub: 'Nearest PoP IP', color: 'var(--accent-mint)' }
                ],
                'OSPF, BGP and Anycast'
            );
        case 'dhcp-dora':
            return svgPipeline(
                [
                    { title: 'Discover', sub: 'Broadcast', color: 'var(--accent-sky)' },
                    { title: 'Offer', sub: 'IP lease', color: 'var(--accent-brand)' },
                    { title: 'Request', sub: 'Client picks', color: 'var(--accent-amber)' },
                    { title: 'Ack', sub: 'IP + DNS', color: 'var(--accent-mint)' }
                ],
                'DHCP DORA handshake'
            );
        case 'ports':
            return svgGrid4(
                [
                    { title: '22 · 53 · 67', sub: 'SSH · DNS · DHCP', color: 'var(--accent-sky)' },
                    { title: '80 · 443 · 88', sub: 'HTTP · HTTPS · Kerb', color: 'var(--accent-mint)' },
                    { title: '445 · 3389', sub: 'SMB · RDP (Lateral)', color: 'var(--accent-rose)' },
                    { title: '5432 · 6379', sub: 'Postgres · Redis', color: 'var(--accent-brand)' }
                ],
                'Standard network ports'
            );
        case 'kerberos-flow':
            return svgPipeline(
                [
                    { title: 'AS Login', sub: 'Get TGT', color: 'var(--accent-brand)' },
                    { title: 'TGS Req', sub: 'Get Svc Ticket', color: 'var(--accent-amber)' },
                    { title: 'Target Svc', sub: '<=5m NTP sync', color: 'var(--accent-mint)' }
                ],
                'Kerberos authentication flow'
            );
        case 'saml-vs-oidc':
            return svgCompare(
                'SAML 2.0',
                'Signed XML assertions',
                'Enterprise browser SSO',
                'OIDC (OAuth2)',
                'JSON / JWT ID Token',
                'Web, Mobile & APIs',
                'var(--accent-amber)',
                'var(--accent-mint)'
            );
        case 'rbac-vs-abac':
            return svgCompare(
                'RBAC (Roles)',
                'User -> Role -> Perm',
                'Simple static teams',
                'ABAC (Attributes)',
                'Dept + Posture + Time',
                'Fine-grained policy',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );

        // =====================================================================
        // APPSEC, AUTH & APPLIED CRYPTO
        // =====================================================================
        case 'xss-csrf':
            return svgCompare(
                'XSS (Code Inject)',
                'Runs evil JS in site',
                'Fix: Encode + CSP',
                'CSRF (Forged Req)',
                'Abuses auto-cookies',
                'Fix: SameSite + Token',
                'var(--accent-rose)',
                'var(--accent-amber)'
            );
        case 'csp-block':
            return svgCompare(
                'CSP GUARD',
                "object-src 'none'",
                "base-uri 'self'",
                'CLICKJACK FIX',
                "frame-ancestors 'none'",
                'Nonces > unsafe-inline',
                'var(--accent-mint)',
                'var(--accent-brand)'
            );
        case 'ssrf-metadata':
            return svgPipeline(
                [
                    { title: 'User URL', sub: 'Unvalidated', color: 'var(--accent-rose)' },
                    { title: 'Backend', sub: 'Fetches IMDS', color: 'var(--accent-amber)' },
                    { title: '169.254.x', sub: 'Steals IAM keys', color: 'var(--accent-rose)' }
                ],
                'SSRF to cloud metadata service'
            );
        case 'idor-bola':
            return svgCompare(
                'VULNERABLE',
                '/invoices/102',
                'Checks login only!',
                'FIXED AUTHZ',
                'invoice.owner_id',
                '=== current_user.id',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );
        case 'sqli-param':
            return svgCompare(
                'STRING CONCAT',
                "WHERE id='" + "' OR 1=1",
                'Parsed as SQL code!',
                'PARAMETERIZED',
                'WHERE id = $1',
                'Data separate from AST',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );
        case 'toctou-race':
            return svgCompare(
                'TOCTOU RACE',
                'Both check bal>=100',
                'Both withdraw! ($-100)',
                'ATOMIC / TX',
                'UPDATE ... WHERE',
                'bal >= 100 (1 wins)',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );
        case 'nosniff':
            return svgCompare(
                'SNIFFING / TRAVERSAL',
                'avatar.jpg -> HTML/JS',
                '../../etc/passwd',
                'HARDENING',
                'nosniff header',
                'realpath + UUID name',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );
        case 'samesite-cookie':
            return svgTriad(
                [
                    { title: 'HttpOnly', sub: 'Hidden from JS', color: 'var(--accent-mint)' },
                    { title: 'Secure', sub: 'HTTPS only', color: 'var(--accent-sky)' },
                    { title: 'SameSite=Lax', sub: 'Blocks CSRF', color: 'var(--accent-brand)' }
                ],
                'Secure cookie flags'
            );
        case 'oauth2-pkce':
            return svgSequence(
                'Client',
                'Auth Srv',
                [
                    { dir: 'right', text: 'Login + SHA256(verifier)', color: 'var(--accent-brand)' },
                    { dir: 'left', text: 'Short-lived Auth Code', color: 'var(--accent-amber)' },
                    { dir: 'right', text: 'Code + Verifier -> Tokens', color: 'var(--accent-mint)' }
                ],
                'OAuth 2.0 Authorization Code with PKCE'
            );
        case 'jwt-pitfalls':
            return svgGrid4(
                [
                    { title: '1. alg: none / HS256', sub: 'Pin expected verify alg!', color: 'var(--accent-rose)' },
                    { title: '2. Base64 != Encrypt', sub: 'Payload is readable!', color: 'var(--accent-amber)' },
                    { title: '3. Hard to Revoke', sub: 'Short TTL / Session ID', color: 'var(--accent-brand)' },
                    { title: '4. localStorage XSS', sub: 'Prefer HttpOnly cookie', color: 'var(--accent-mint)' }
                ],
                'Top 4 JWT security pitfalls'
            );
        case 'crypto-triad':
            return svgTriad(
                [
                    { title: 'Encode', sub: 'Base64 (0 secrecy)', color: 'var(--text-secondary)' },
                    { title: 'Hash / HMAC', sub: '1-way integrity', color: 'var(--accent-brand)' },
                    { title: 'Encrypt', sub: '2-way with key', color: 'var(--accent-mint)' }
                ],
                'Encoding vs Hashing vs Encryption'
            );
        case 'sym-asym-aead':
            return svgCompare(
                'AEAD (AES-GCM)',
                'Confidential + Auth Tag',
                'NEVER reuse nonce!',
                'ASYMMETRIC (ECC)',
                'Enc: Pub | Dec: Priv',
                'Sign: Priv | Ver: Pub',
                'var(--accent-mint)',
                'var(--accent-brand)'
            );
        case 'password-kdf':
            return svgCompare(
                'SHA-256 (FAST)',
                'Billions/sec on GPU',
                'Cracked easily!',
                'ARGON2ID / BCRYPT',
                'Salted + Memory-hard',
                'Slows brute-force',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );
        case 'tls13-handshake':
            return svgSequence(
                'Client',
                'Server',
                [
                    { dir: 'right', text: 'ClientHello + ECDHE Share', color: 'var(--accent-brand)' },
                    { dir: 'left', text: 'ServerHello + Cert + Fin', color: 'var(--accent-sky)' },
                    { dir: 'right', text: 'Encrypted App Data (1-RTT)', color: 'var(--accent-mint)' }
                ],
                'TLS 1.3 1-RTT handshake with PFS'
            );
        case 'mtls-pki':
            return svgPipeline(
                [
                    { title: 'Root CA', sub: 'OS Trust Store', color: 'var(--accent-sky)' },
                    { title: 'Interm CA', sub: 'Signs leaf', color: 'var(--accent-brand)' },
                    { title: 'mTLS Certs', sub: 'Client <-> Svc', color: 'var(--accent-mint)' }
                ],
                'PKI trust chain and mutual TLS'
            );
        case 'timing-attack':
            return svgCompare(
                'NAIVE ==',
                'Fails on 1st bad byte',
                'Leaks length via timing',
                'timingSafeEqual',
                'Checks ALL bytes',
                'Constant-time exit',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );

        // =====================================================================
        // SOC, BLUE TEAM & INCIDENT RESPONSE
        // =====================================================================
        case 'zero-trust':
            return svgTriad(
                [
                    { title: 'Verify Always', sub: 'Identity + Device', color: 'var(--accent-brand)' },
                    { title: 'Least Priv', sub: 'JIT short tokens', color: 'var(--accent-mint)' },
                    { title: 'Micro-Seg', sub: 'Assume breach', color: 'var(--accent-amber)' }
                ],
                'Zero Trust Architecture pillars'
            );
        case 'stride-model':
            return svgGrid4(
                [
                    { title: 'S · T', sub: 'Spoofing · Tampering', color: 'var(--accent-rose)' },
                    { title: 'R · I', sub: 'Repudiation · Info Leak', color: 'var(--accent-amber)' },
                    { title: 'D · E', sub: 'DoS · Priv Escalation', color: 'var(--accent-brand)' },
                    { title: 'Prioritize', sub: 'KEV + EPSS + Exposure', color: 'var(--accent-mint)' }
                ],
                'STRIDE threat modeling'
            );
        case 'mitre-attack':
            return svgPipeline(
                [
                    { title: 'Access', sub: 'Phish / Exploit', color: 'var(--accent-amber)' },
                    { title: 'Persist', sub: 'PrivEsc / Creds', color: 'var(--accent-rose)' },
                    { title: 'Lateral', sub: 'SMB / RDP / SSH', color: 'var(--accent-rose)' },
                    { title: 'Exfil', sub: 'C2 / Impact', color: 'var(--accent-brand)' }
                ],
                'MITRE ATT&CK kill chain'
            );
        case 'ir-picerl':
            return svgPipeline(
                [
                    { title: '1. Prep', sub: 'Playbooks', color: 'var(--accent-sky)' },
                    { title: '2. ID', sub: 'Triage RAM', color: 'var(--accent-amber)' },
                    { title: '3. Contain', sub: 'Isolate net', color: 'var(--accent-rose)' },
                    { title: '4-6. Recover', sub: 'Erad + Learn', color: 'var(--accent-mint)' }
                ],
                'PICERL incident response lifecycle'
            );
        case 'siem-edr':
            return svgGrid4(
                [
                    { title: 'EDR', sub: 'Endpoint procs & isolate', color: 'var(--accent-mint)' },
                    { title: 'NDR', sub: 'East-West net anomalies', color: 'var(--accent-sky)' },
                    { title: 'SIEM', sub: 'Central log correlation', color: 'var(--accent-brand)' },
                    { title: 'LotL Check', sub: 'winword -> powershell!', color: 'var(--accent-rose)' }
                ],
                'SOC detection stack'
            );
        case 'win-event-ids':
            return svgGrid4(
                [
                    { title: '4624 / 4625', sub: 'OK / Failed Logon', color: 'var(--accent-sky)' },
                    { title: '4688 / 4672', sub: 'Process CLI / Admin', color: 'var(--accent-amber)' },
                    { title: '4720 / 7045', sub: 'New User / New Svc', color: 'var(--accent-rose)' },
                    { title: '1102', sub: 'Audit Log Cleared!', color: 'var(--accent-rose)' }
                ],
                'Windows security event IDs'
            );
        case 'container-escape':
            return svgCompare(
                'DANGER FLAGS',
                '--privileged · UID 0',
                'Mount docker.sock',
                'HARDENED POD',
                'Non-root user',
                'Drop caps + ReadOnly',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );
        case 'supply-chain-sbom':
            return svgTriad(
                [
                    { title: 'SAST', sub: 'Source AST scan', color: 'var(--accent-brand)' },
                    { title: 'SCA + SBOM', sub: 'npm ci + lock CVEs', color: 'var(--accent-mint)' },
                    { title: 'DAST', sub: 'Probe live app', color: 'var(--accent-amber)' }
                ],
                'Supply chain security and AppSec'
            );

        // =====================================================================
        // DEVOPS, GIT & INTERVIEWS
        // =====================================================================
        case 'git-objects':
            return svgGrid4(
                [
                    { title: 'Blob', sub: 'Raw file bytes', color: 'var(--accent-sky)' },
                    { title: 'Tree', sub: 'Dir map -> Blobs', color: 'var(--accent-brand)' },
                    { title: 'Commit', sub: 'Tree + Parent + Msg', color: 'var(--accent-mint)' },
                    { title: 'Branch/HEAD', sub: '41-byte hash pointer', color: 'var(--accent-amber)' }
                ],
                'Git internal object model'
            );
        case 'git-reset-modes':
            return svgTriad(
                [
                    { title: '--soft', sub: 'Keeps STAGED', color: 'var(--accent-mint)' },
                    { title: '--mixed', sub: 'Keeps WORKING', color: 'var(--accent-amber)' },
                    { title: '--hard', sub: 'DISCARDS edits', color: 'var(--accent-rose)' }
                ],
                'Git reset modes'
            );
        case 'git-bisect':
            return svgPipeline(
                [
                    { title: 'Good', sub: 'Old hash', color: 'var(--accent-mint)' },
                    { title: 'Midpoint', sub: 'O(log N) test', color: 'var(--accent-brand)' },
                    { title: 'Bad', sub: 'Culprit found', color: 'var(--accent-rose)' }
                ],
                'Git bisect binary search'
            );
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
        case 'container-ns-cgroups':
            return svgTriad(
                [
                    { title: 'Namespaces', sub: 'PID / Net / Mount', color: 'var(--accent-brand)' },
                    { title: 'cgroups', sub: 'Cap CPU & RAM', color: 'var(--accent-mint)' },
                    { title: 'OverlayFS', sub: 'Layered CoW disk', color: 'var(--accent-sky)' }
                ],
                'Linux container primitives'
            );
        case 'multistage':
            return svgCompare(
                'STAGE 1: BUILDER',
                'SDK + Source (~900MB)',
                'Compiles artifact',
                'STAGE 2: RUNTIME',
                'Binary only (~22MB)',
                'No compiler/shell',
                'var(--accent-amber)',
                'var(--accent-mint)'
            );
        case 'cmd-entry':
            return svgCompare(
                'ENTRYPOINT',
                'Fixed executable',
                'Exec form ["app"]',
                'CMD',
                'Default args',
                'PID 1 gets SIGTERM',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'wslc-run':
            return svgPipeline(
                [
                    { title: 'Windows', sub: 'wslc.exe', color: 'var(--accent-brand)' },
                    { title: 'VirtioFS', sub: 'Zero Desktop', color: 'var(--accent-sky)' },
                    { title: 'OCI App', sub: 'Native WSL', color: 'var(--accent-mint)' }
                ],
                'WSLC Windows container flow'
            );
        case 'wslc-mount':
            return svgCompare(
                'PATH SYNTAX',
                '-v C:/src:/app',
                'Forward slashes!',
                'MEMORY UNIT',
                '-m 512M',
                'Uppercase M / G',
                'var(--accent-brand)',
                'var(--accent-mint)'
            );
        case 'deploy-blue-canary':
            return svgTriad(
                [
                    { title: 'Blue-Green', sub: 'Instant LB flip', color: 'var(--accent-sky)' },
                    { title: 'Canary', sub: '1%->5%->100%', color: 'var(--accent-mint)' },
                    { title: 'DB Migrate', sub: 'Expand->Contract', color: 'var(--accent-amber)' }
                ],
                'Zero-downtime deployment patterns'
            );
        case 'iac-state-drift':
            return svgCompare(
                'DESIRED (Git)',
                'terraform.tfstate',
                'CI-only applies',
                'LIVE DRIFT!',
                'Manual console edit',
                'Causes silent overwrites',
                'var(--accent-mint)',
                'var(--accent-rose)'
            );
        case 'iv-url-to-pixel':
            return svgPipeline(
                [
                    { title: 'DNS', sub: 'Resolve IP', color: 'var(--accent-sky)' },
                    { title: 'TCP+TLS', sub: '1-RTT / QUIC', color: 'var(--accent-brand)' },
                    { title: 'HTTP/App', sub: 'DB + Cache', color: 'var(--accent-amber)' },
                    { title: 'DOM->GPU', sub: 'Paint & Show', color: 'var(--accent-mint)' }
                ],
                'End-to-end URL to pixel flow'
            );
        case 'iv-debug-502':
            return svgPipeline(
                [
                    { title: 'Deploys?', sub: 'Check diff', color: 'var(--accent-amber)' },
                    { title: '502/504', sub: 'Crash vs Hung', color: 'var(--accent-rose)' },
                    { title: 'Pools/DB', sub: 'CPU/Conn sat', color: 'var(--accent-brand)' },
                    { title: 'Mitigate', sub: 'Rollback 1st', color: 'var(--accent-mint)' }
                ],
                'Production 502/504 debugging'
            );
        case 'iv-memory-leak':
            return svgPipeline(
                [
                    { title: 'RSS Climb', sub: 'No GC sawtooth', color: 'var(--accent-rose)' },
                    { title: '2 Snapshots', sub: 'Diff retained', color: 'var(--accent-amber)' },
                    { title: 'Root Cause', sub: 'Cache / Listener', color: 'var(--accent-mint)' }
                ],
                'Memory leak triage'
            );
        case 'iv-api-styles':
            return svgTriad(
                [
                    { title: 'REST', sub: 'HTTP cache/CRUD', color: 'var(--accent-mint)' },
                    { title: 'GraphQL', sub: 'Flexible UI query', color: 'var(--accent-amber)' },
                    { title: 'gRPC', sub: 'Binary internal', color: 'var(--accent-brand)' }
                ],
                'API architecture styles'
            );
        case 'iv-cursor-paging':
            return svgCompare(
                'OFFSET ?page=500',
                'Discards 10k rows',
                'Slow + duplicates',
                'CURSOR ?after=id',
                'Indexed WHERE < id',
                'O(log n) at any depth',
                'var(--accent-rose)',
                'var(--accent-mint)'
            );
        case 'iv-test-pyramid':
            return svgTriad(
                [
                    { title: 'Unit (Many)', sub: 'Pure fast logic', color: 'var(--accent-mint)' },
                    { title: 'Integ (Real)', sub: 'Testcontainers DB', color: 'var(--accent-brand)' },
                    { title: 'E2E (Few)', sub: 'Critical flows', color: 'var(--accent-amber)' }
                ],
                'Software testing pyramid'
            );
        case 'iv-slo-error-budget':
            return svgGrid4(
                [
                    { title: 'SLI', sub: 'Measured 99.95%', color: 'var(--accent-sky)' },
                    { title: 'SLO', sub: 'Target 99.9%', color: 'var(--accent-mint)' },
                    { title: 'Error Budget', sub: '0.1% spendable risk', color: 'var(--accent-amber)' },
                    { title: 'p95 / p99', sub: 'Catches tail spikes!', color: 'var(--accent-brand)' }
                ],
                'SLI, SLO, Error Budget and tail latency'
            );
        case 'iv-star-tradeoff':
            return svgPipeline(
                [
                    { title: 'Context', sub: 'Scale & Goal', color: 'var(--accent-sky)' },
                    { title: 'My Action', sub: 'Trade-off X/Y', color: 'var(--accent-brand)' },
                    { title: 'Result', sub: 'Metrics + Learn', color: 'var(--accent-mint)' }
                ],
                'Interview STAR and trade-off framework'
            );
    }
}

/** Keycap row for shortcut and command cards. */
function svgKeys(keys: string[], caption?: string): string {
    const widths = keys.map(k => Math.max(34, k.length * 8.2 + 20));
    const gap = 16;
    const total = widths.reduce((a, b) => a + b, 0) + gap * (keys.length - 1);
    const scale = Math.min(1, 296 / total);
    let x = (320 - total * scale) / 2;
    const parts = keys.map((k, i) => {
        const w = widths[i] * scale;
        const cap = `
            <rect x="${x}" y="${caption ? 14 : 24}" width="${w}" height="40" rx="7" fill="var(--bg-surface)" stroke="var(--accent-brand)" stroke-width="1.4"/>
            <rect x="${x + 2}" y="${caption ? 16 : 26}" width="${w - 4}" height="34" rx="5" fill="none" stroke="var(--border-subtle)"/>
            <text x="${x + w / 2}" y="${caption ? 39 : 49}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="${13 * scale}" font-weight="800" fill="var(--text-primary)">${esc(k)}</text>`;
        const plus =
            i < keys.length - 1
                ? `<text x="${x + w + (gap * scale) / 2}" y="${caption ? 39 : 49}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="800" fill="var(--text-muted)">+</text>`
                : '';
        x += w + gap * scale;
        return cap + plus;
    });
    if (caption) {
        parts.push(
            `<text x="160" y="78" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-secondary)">${esc(caption)}</text>`
        );
    }
    return wrapSvg(parts.join(''), `Keys: ${keys.join(' ')}`);
}

export function renderVisual(visual: VisualKind): string {
    switch (visual.type) {
        case 'keys':
            return svgKeys(visual.keys, visual.caption);
        case 'pipeline':
            return svgPipeline(
                visual.steps.map(s => ({ title: s.title, sub: s.sub, color: s.color })),
                visual.label
            );
        case 'triad':
            return svgTriad(visual.items, visual.label);
        case 'grid4':
            return svgGrid4(visual.items, visual.label);
        case 'compare':
            return svgCompare(
                visual.left.title,
                visual.left.lines[0],
                visual.left.lines[1],
                visual.right.title,
                visual.right.lines[0],
                visual.right.lines[1],
                visual.left.color,
                visual.right.color
            );
        default:
            break;
    }
    if (visual.type === 'cursor-line') return renderCursorLine(visual);
    if (visual.type === 'ui-scene') return renderUiScene(visual.scene);
    return renderDiagram(visual.diagram);
}
