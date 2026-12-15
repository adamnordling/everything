import { escapeHtml as esc } from '../../../core/dom';
import { labelScene, splitV, svgCompare, svgPipeline, wrapSvg, type Diagram, type Scene } from './shared';

function vimSplits(): string {
    return wrapSvg(
        `
        <rect x="18" y="12" width="134" height="68" rx="5" fill="var(--bg-surface)" stroke="var(--accent-brand)"/>
        <text x="85" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--accent-brand)">Left Split</text>
        <rect x="168" y="12" width="134" height="30" rx="5" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
        <text x="235" y="31" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="var(--text-secondary)">Top Right</text>
        <rect class="cf-svg-pulse-box" x="168" y="50" width="134" height="30" rx="5" fill="var(--accent-mint)" opacity="0.16" stroke="var(--accent-mint)"/>
        <text x="235" y="69" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-mint)">Bottom Right</text>
    `,
        'Vertical and horizontal window splits'
    );
}

function modeVisualBlock(scene: Scene): string {
    const note = scene === 'vim-reselect' ? 'Re-highlight / Swap End' : 'Column Block Selection';
    return wrapSvg(
        `
        <rect x="22" y="10" width="276" height="72" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
        <rect class="cf-svg-pulse-box" x="72" y="16" width="46" height="48" rx="3" fill="var(--accent-amber)" opacity="0.24" stroke="var(--accent-amber)"/>
        <text x="34" y="29" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--text-primary)">let  alpha = 1;</text>
        <text x="34" y="44" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--text-primary)">let  bravo = 2;</text>
        <text x="34" y="59" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--text-primary)">let  delta = 3;</text>
        <text x="160" y="76" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-muted)">${esc(note)}</text>
    `,
        note
    );
}

function vimBlockInsert(): string {
    return wrapSvg(
        `
        <rect x="20" y="12" width="280" height="68" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
        <rect class="cf-svg-pulse-box" x="30" y="19" width="24" height="52" rx="3" fill="var(--accent-mint)" opacity="0.24" stroke="var(--accent-mint)"/>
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

function fileTop(scene: Scene): string {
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
        <rect class="cf-svg-pulse-box" x="284" y="${barY}" width="12" height="20" rx="3" fill="var(--accent-brand)"/>
        <line x1="34" y1="26" x2="210" y2="26" stroke="${scene === 'vim-screen-hml' ? 'var(--accent-mint)' : 'var(--border-bold)'}" stroke-width="2"/>
        <line x1="34" y1="44" x2="245" y2="44" stroke="var(--accent-brand)" stroke-width="2.5"/>
        <line x1="34" y1="62" x2="180" y2="62" stroke="${scene === 'vim-screen-hml' ? 'var(--accent-amber)' : 'var(--border-bold)'}" stroke-width="2"/>
        <text x="144" y="75" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-muted)">${esc(label)}</text>
    `,
        label
    );
}

function vimCounts(): string {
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

function vimParagraph(): string {
    return wrapSvg(
        `
        <rect x="24" y="12" width="272" height="26" rx="4" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
        <text x="160" y="29" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="var(--text-secondary)">Block 1 (lines 1-8)</text>
        <text x="160" y="49" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--accent-brand)">↕  blank line boundary</text>
        <rect class="cf-svg-pulse-box" x="24" y="54" width="272" height="26" rx="4" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
        <text x="160" y="71" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-brand)">Block 2 (lines 10-18)</text>
    `,
        'Jump across blank-line blocks'
    );
}

function vimJumpList(): string {
    return wrapSvg(
        `
        <rect x="18" y="22" width="110" height="48" rx="6" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
        <text x="73" y="44" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--text-primary)">fileA.ts:14</text>
        <text x="73" y="59" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-muted)">Prev Spot</text>
        <line x1="132" y1="46" x2="188" y2="46" stroke="var(--accent-brand)" stroke-width="2"/>
        <text x="160" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" font-weight="800" fill="var(--accent-brand)">◀ ▶</text>
        <rect class="cf-svg-pulse-box" x="192" y="22" width="110" height="48" rx="6" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)"/>
        <text x="247" y="44" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-brand)">fileB.ts:88</text>
        <text x="247" y="59" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-muted)">Current Spot</text>
    `,
        'Jump list back and forward'
    );
}

function vimRegisterClip(): string {
    return wrapSvg(
        `
        <rect x="18" y="20" width="120" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--border-bold)"/>
        <text x="78" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--text-primary)">Neovim Buffer</text>
        <text x="78" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-muted)">Selected Text</text>
        <text x="160" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="14" font-weight="800" fill="var(--accent-mint)">⇄</text>
        <rect class="cf-svg-pulse-box" x="182" y="20" width="120" height="52" rx="6" fill="rgba(16,185,129,0.14)" stroke="var(--accent-mint)"/>
        <text x="242" y="43" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--accent-mint)">OS Clipboard</text>
        <text x="242" y="58" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-secondary)">Browser / Apps</text>
    `,
        'System clipboard register'
    );
}

function vimBlackhole(): string {
    return wrapSvg(
        `
        <rect x="18" y="20" width="124" height="52" rx="6" fill="var(--bg-surface)" stroke="var(--accent-mint)"/>
        <text x="80" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-mint)">Copied Yank</text>
        <text x="80" y="57" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-secondary)">Kept Safe ✓</text>
        <rect class="cf-svg-pulse-box" x="178" y="20" width="124" height="52" rx="6" fill="rgba(244,63,94,0.12)" stroke="var(--accent-rose)"/>
        <text x="240" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="var(--accent-rose)">Trash Void ∅</text>
        <text x="240" y="57" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9" fill="var(--text-secondary)">Deleted cleanly</text>
    `,
        'Black hole register delete'
    );
}

function vimMacro(): string {
    return wrapSvg(
        `
        <circle class="cf-svg-pulse-box" cx="44" cy="46" r="14" fill="rgba(244,63,94,0.18)" stroke="var(--accent-rose)" stroke-width="2"/>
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

function vimMarks(): string {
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

function vimSearchReplace(): string {
    return wrapSvg(
        `
        <rect x="18" y="16" width="284" height="60" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
        <rect x="30" y="24" width="76" height="22" rx="4" fill="rgba(244,63,94,0.16)" stroke="var(--accent-rose)"/>
        <text x="68" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--accent-rose)">oldName</text>
        <text x="134" y="39" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" font-weight="800" fill="var(--text-muted)">➔</text>
        <rect class="cf-svg-pulse-box" x="160" y="24" width="84" height="22" rx="4" fill="rgba(16,185,129,0.16)" stroke="var(--accent-mint)"/>
        <text x="202" y="38" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--accent-mint)">newName</text>
        <text x="160" y="65" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-secondary)">Global File Substitution [Confirm? y/n]</text>
    `,
        'Global search and replace'
    );
}

function vimJoinLines(): string {
    return wrapSvg(
        `
        <rect x="20" y="14" width="280" height="64" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
        <text x="34" y="34" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-primary)">1: const msg = "hello"</text>
        <text x="34" y="54" font-family="ui-monospace, monospace" font-size="11" fill="var(--accent-brand)">2:   + " world";  ↰ merge up / flip Case</text>
    `,
        'Join lines or toggle case'
    );
}

function vimIndent(): string {
    return wrapSvg(
        `
        <rect x="20" y="14" width="280" height="64" rx="5" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
        <rect class="cf-svg-pulse-box" x="30" y="24" width="38" height="44" rx="3" fill="var(--accent-brand-subtle)" stroke="var(--accent-brand)" stroke-dasharray="3 2"/>
        <text x="49" y="50" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="800" fill="var(--accent-brand)">⇥</text>
        <text x="76" y="42" font-family="ui-monospace, monospace" font-size="11" fill="var(--text-primary)">return items.filter(ok);</text>
        <text x="76" y="60" font-family="ui-monospace, monospace" font-size="9.5" fill="var(--text-muted)">Shift Right / Left / Auto-Align</text>
    `,
        'Indent and unindent lines'
    );
}

export const vimScenes = {
    'split-v': splitV,
    'split-h': splitV,
    'vim-splits': vimSplits,
    'mode-visual-block': modeVisualBlock,
    'vim-reselect': modeVisualBlock,
    'vim-block-insert': vimBlockInsert,
    'file-top': fileTop,
    'file-bottom': fileTop,
    'scroll-half': fileTop,
    'center-zz': fileTop,
    'vim-screen-hml': fileTop,
    'vim-counts': vimCounts,
    'vim-paragraph': vimParagraph,
    'vim-jump-list': vimJumpList,
    'vim-register-clip': vimRegisterClip,
    'vim-blackhole': vimBlackhole,
    'vim-macro': vimMacro,
    'vim-marks': vimMarks,
    'vim-search-replace': vimSearchReplace,
    'vim-join-lines': vimJoinLines,
    'vim-indent': vimIndent,
    'mode-esc': labelScene('INSERT / VISUAL  --->  NORMAL'),
    'file-save': labelScene('Write File  |  Save & Exit  |  Discard & Quit'),
    'undo-redo': labelScene('State v2  <---  Undo / Redo  --->  State v3'),
    'repeat-dot': labelScene('Edit once  ->  Replay exact edit again'),
    'which-key': labelScene('Leader Menu: [f] Files  [s] Search  [g] Git'),
    'fuzzy-files': labelScene('Find File / Grep Text Across Repo'),
    'live-grep': labelScene('live-grep'),
    'file-tree': labelScene('[+] src/  |  [-] public/  |  main.ts'),
    'buffer-tabs': labelScene('[ index.ts ]  [ types.ts ]  [ visuals.ts ]'),
    'lsp-def': labelScene('callSite()  --->  function callSite() { ... }'),
    'lsp-actions': labelScene('Code Action / Rename Symbol / Format File'),
    'terminal-float': labelScene('[ LazyGit / Floating Shell Overlay ]'),
    'cmd-palette': labelScene('> Type any editor command...'),
    'vim-tutor': labelScene('Interactive 20-Min Practice Inside Editor'),
    'vim-diagnostics': labelScene('Error #1 -> Error #2  |  Diagnostics Drawer')
} satisfies Partial<Record<Scene, (kind: Scene) => string>>;

export const vimDiagrams = {
    'vim-modes-diag': (): string =>
        svgCompare(
            'NORMAL (~80%)',
            'Motions & Verbs',
            'No text typed',
            'INSERT / VISUAL',
            'i/a/o Type Text',
            'v/V/Ctrl+v Select',
            'var(--accent-brand)',
            'var(--accent-mint)'
        ),
    'vim-grammar-diag': (): string =>
        svgPipeline(
            [
                { title: '1. VERB', sub: 'd / c / y', color: 'var(--accent-rose)' },
                { title: '2. SCOPE', sub: 'i / a', color: 'var(--accent-amber)' },
                { title: '3. OBJECT', sub: 'w / " / ( / {', color: 'var(--accent-brand)' }
            ],
            'Vim verb plus motion grammar'
        ),
    'vim-textobj-diag': (): string =>
        wrapSvg(
            `
            <rect x="18" y="14" width="284" height="64" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)"/>
            <rect x="86" y="22" width="148" height="22" rx="4" fill="rgba(245,158,11,0.16)" stroke="var(--accent-amber)" stroke-dasharray="3 2"/>
            <rect x="98" y="25" width="124" height="16" rx="3" fill="rgba(16,185,129,0.22)" stroke="var(--accent-mint)"/>
            <text x="160" y="37" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--text-primary)">fn("hello world")</text>
            <text x="96" y="64" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--accent-mint)">i" = inner only</text>
            <text x="224" y="64" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700" fill="var(--accent-amber)">a" = includes ""</text>
        `,
            'Inner versus around text objects'
        ),
    'vim-buffers-diag': (): string =>
        svgCompare(
            'BUFFERS (RAM)',
            '[main.ts] [css]',
            'All open files',
            'WINDOWS & TABS',
            'Viewports on screen',
            'Tab holds split layout',
            'var(--accent-brand)',
            'var(--accent-mint)'
        )
} satisfies Partial<Record<Diagram, (kind: Diagram) => string>>;
