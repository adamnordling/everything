import { escapeHtml as esc } from '../../../core/dom';
import { labelScene, wrapSvg, type Scene } from './shared';

function tabNewClose(scene: Scene): string {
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
        <rect class="cf-svg-pulse-box" x="216" y="18" width="62" height="18" rx="4" fill="${activeTabX === 216 ? 'var(--accent-brand-subtle)' : 'var(--bg-elevated)'}" stroke="${scene === 'tab-reopen' || activeTabX === 216 ? 'var(--accent-mint)' : 'var(--border-subtle)'}" stroke-dasharray="${scene === 'tab-reopen' ? '3 2' : 'none'}"/>
        <text x="288" y="31" font-family="ui-monospace, monospace" font-size="12" font-weight="800" fill="var(--accent-brand)">+</text>
        <line x1="12" y1="40" x2="308" y2="40" stroke="var(--border-subtle)"/>
        <text x="160" y="63" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="var(--text-secondary)">${esc(label)}</text>
    `,
        label
    );
}

function tabMove(scene: Scene): string {
    const isDup = scene === 'tab-duplicate';
    const msg = isDup ? 'Clone Tab [1] -> [1*]' : 'Slide Tab  <--  [Tab]  -->';
    return wrapSvg(
        `
        <rect x="14" y="14" width="292" height="64" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
        <rect x="24" y="20" width="64" height="18" rx="4" fill="var(--bg-elevated)"/>
        <rect class="cf-svg-pulse-box" x="96" y="20" width="70" height="18" rx="4" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
        <text x="131" y="33" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="800" fill="var(--accent-brand)">${isDup ? 'Tab 1*' : '◀ Tab ▶'}</text>
        <rect x="174" y="20" width="64" height="18" rx="4" fill="var(--bg-elevated)"/>
        <text x="160" y="61" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--text-primary)">${esc(msg)}</text>
    `,
        msg
    );
}

function urlBar(scene: Scene): string {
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
        <rect class="cf-svg-pulse-box" x="14" y="50" width="292" height="28" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
        <text x="160" y="68" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--text-muted)">Browser Toolbar &amp; State Action</text>
    `,
        msg
    );
}

function omniboxWww(scene: Scene): string {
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

function findPage(scene: Scene): string {
    const isZoom = scene === 'zoom-page';
    return wrapSvg(
        isZoom
            ? `
            <rect x="18" y="16" width="284" height="60" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
            <rect x="30" y="28" width="66" height="36" rx="4" fill="var(--bg-elevated)" stroke="var(--border-bold)"/>
            <text x="63" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="var(--text-muted)">75%</text>
            <rect class="cf-svg-pulse-box" x="116" y="23" width="88" height="46" rx="5" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
            <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="800" fill="var(--accent-brand)">100%</text>
            <rect x="224" y="28" width="66" height="36" rx="4" fill="var(--bg-elevated)" stroke="var(--border-bold)"/>
            <text x="257" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="var(--text-primary)">150%</text>
        `
            : `
            <rect x="18" y="14" width="284" height="64" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
            <rect x="176" y="20" width="118" height="22" rx="4" fill="var(--bg-elevated)" stroke="var(--accent-amber)"/>
            <text x="184" y="34" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--accent-amber)">Find: query [2/7]</text>
            <rect class="cf-svg-pulse-box" x="34" y="50" width="54" height="16" rx="3" fill="rgba(245,158,11,0.25)" stroke="var(--accent-amber)"/>
            <text x="38" y="62" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--text-primary)">query</text>
            <text x="98" y="62" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-muted)">Next ▾ / Previous ▴</text>
        `,
        isZoom ? 'Page zoom levels' : 'Find in page bar'
    );
}

function bookmarkAdd(scene: Scene): string {
    const isMgr = scene === 'bookmark-mgr';
    const title = isMgr ? 'Bookmarks Bar / Manager / History / Downloads' : 'Bookmark Page / All Open Tabs';
    return wrapSvg(
        `
        <rect x="18" y="16" width="284" height="60" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
        <polygon class="cf-svg-pulse-box" points="48,26 52,35 62,36 55,43 57,53 48,48 39,53 41,43 34,36 44,35" fill="var(--accent-amber)" opacity="0.28" stroke="var(--accent-amber)" stroke-width="1.5"/>
        <text x="76" y="42" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--text-primary)">${esc(title)}</text>
        <text x="76" y="58" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-muted)">${isMgr ? 'Instant Library &amp; File Access' : 'Save to Folder [Done]'}</text>
    `,
        title
    );
}

function devtoolsConsole(scene: Scene): string {
    const title =
        scene === 'devtools-inspect'
            ? 'Pick Element on Page'
            : scene === 'devtools-cmd'
              ? '> Run DevTools Command...'
              : '> console.log("ready")';
    return wrapSvg(
        `
        <rect x="14" y="12" width="166" height="68" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
        <rect class="cf-svg-pulse-box" x="26" y="24" width="76" height="26" rx="4" fill="var(--accent-sky)" opacity="0.22" stroke="var(--accent-sky)"/>
        <rect x="186" y="12" width="120" height="68" rx="5" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
        <text x="194" y="27" font-family="ui-monospace, monospace" font-size="9" font-weight="800" fill="var(--accent-brand)">DEVTOOLS</text>
        <line x1="186" y1="33" x2="306" y2="33" stroke="var(--border-subtle)"/>
        <text x="194" y="50" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--text-primary)">${esc(title)}</text>
    `,
        'DevTools panel'
    );
}

function devtoolsMobile(): string {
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

export const chromiumScenes = {
    'tab-new-close': tabNewClose,
    'tab-reopen': tabNewClose,
    'tab-cycle': tabNewClose,
    'tab-jump': tabNewClose,
    'tab-search': tabNewClose,
    'tab-bg-link': tabNewClose,
    'tab-move': tabMove,
    'tab-duplicate': tabMove,
    'url-bar': urlBar,
    'history-nav': urlBar,
    'hard-reload': urlBar,
    incognito: urlBar,
    'bookmarks-bar': urlBar,
    'clear-data': urlBar,
    'omnibox-www': omniboxWww,
    'omnibox-newtab': omniboxWww,
    'omnibox-del-suggest': omniboxWww,
    'find-page': findPage,
    'zoom-page': findPage,
    'bookmark-add': bookmarkAdd,
    'bookmark-mgr': bookmarkAdd,
    'devtools-console': devtoolsConsole,
    'devtools-inspect': devtoolsConsole,
    'devtools-cmd': devtoolsConsole,
    'devtools-mobile': devtoolsMobile,
    'devtools-dock': devtoolsMobile,
    'focus-bars': labelScene('Cycle Focus: Page <-> Address Bar <-> Bookmarks'),
    'page-source': labelScene('view-source: | Save HTML | Print / PDF'),
    'fullscreen-f11': labelScene('[   Fullscreen Immersive / Caret Browsing   ]'),
    'browser-task-mgr': labelScene('Tab CPU & Memory Monitor (Kill Heavy Tabs)'),
    'browser-profile': labelScene('Switch Browser User Profile Menu')
} satisfies Partial<Record<Scene, (kind: Scene) => string>>;
