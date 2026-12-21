/** A mock Chromium browser: tabs, address bar, panels and DevTools. */
import { el } from '../../../core/dom';
import { Sim, makeKit, popup, task, type Kit, type Task } from './kit';

interface Tab {
    title: string;
    url: string;
    back: string[];
    forward: string[];
}

const tab = (title: string, url: string, back: string[] = []): Tab => ({ title, url, back, forward: [] });

export class Browser extends Sim {
    tabs = [
        tab('GitHub', 'github.com', ['google.com']),
        tab('Docs', 'developer.mozilla.org'),
        tab('News', 'news.ycombinator.com'),
        tab('Mail', 'mail.proton.me')
    ];
    active = 0;
    closed: Tab[] = [];
    focus: 'page' | 'omnibox' | 'bookmarks' = 'page';
    typed = '';
    /** True until the first key, which replaces the highlighted address. */
    selected = false;
    suggestions = ['github.com', 'gmial.com (old typo)', 'google.com'];
    suggestion = 0;
    panel: { title: string; lines: string[] } | null = null;
    devtools: { panel: string; device: boolean; dock: string } | null = null;
    finding: { query: string } | null = null;
    scroll = 2;
    zoom = 100;
    fullscreen = false;
    caret = false;
    bookmarksBar = false;
    bookmarks = ['MDN'];
    windows = 1;

    get tab(): Tab {
        return this.tabs[this.active] ?? tab('New Tab', '');
    }
}

function openTab(b: Browser, next: Tab, background = false): void {
    b.tabs.splice(b.active + 1, 0, next);
    if (!background) b.active++;
}

function closeTab(b: Browser): void {
    const [gone] = b.tabs.splice(b.active, 1);
    if (gone) b.closed.push(gone);
    if (!b.tabs.length) b.tabs.push(tab('New Tab', ''));
    b.active = Math.min(b.active, b.tabs.length - 1);
    b.did('close-tab', 'Tab closed');
}

function go(b: Browser, url: string): void {
    const current = b.tab;
    current.back.push(current.url);
    current.forward = [];
    current.url = url;
    current.title = url.replace(/^www\./, '').split('.')[0] || 'New Tab';
    b.focus = 'page';
}

function travel(b: Browser, delta: number): void {
    const current = b.tab;
    const from = delta < 0 ? current.back : current.forward;
    const to = delta < 0 ? current.forward : current.back;
    const url = from.pop();
    if (url === undefined) return;
    to.push(current.url);
    current.url = url;
    b.did(delta < 0 ? 'back' : 'forward', delta < 0 ? 'Went back' : 'Went forward');
}

function focusBar(b: Browser, prefix = ''): void {
    b.focus = 'omnibox';
    b.typed = prefix || b.tab.url;
    b.selected = !prefix;
}

function show(b: Browser, event: string, title: string, ...lines: string[]): void {
    b.panel = { title, lines };
    b.did(event, title);
}

function openTools(b: Browser, panel: string, event: string, note: string): void {
    b.devtools = { panel, device: b.devtools?.device ?? false, dock: b.devtools?.dock ?? 'bottom' };
    b.did(event, note);
}

function move(b: Browser, delta: number): void {
    const to = b.active + delta;
    if (to < 0 || to >= b.tabs.length) return;
    b.tabs.splice(to, 0, ...b.tabs.splice(b.active, 1));
    b.active = to;
    b.did(delta < 0 ? 'move-left' : 'move-right', 'Tab moved');
}

function cycleFocus(b: Browser, delta: number): void {
    const order = ['page', 'omnibox', 'bookmarks'] as const;
    b.focus = order[(order.indexOf(b.focus) + delta + 3) % 3] ?? 'page';
    if (b.focus === 'omnibox') b.typed = b.tab.url;
    b.did(delta > 0 ? 'cycle' : 'cycle-back', `Focus: ${b.focus}`);
}

function zoom(b: Browser, to: number, event: string): void {
    b.zoom = to;
    b.did(event, `Zoom ${to}%`);
}

function addWindow(b: Browser, event: string, note: string): void {
    b.windows++;
    b.did(event, note);
}

function closeWindow(b: Browser): void {
    b.windows = Math.max(0, b.windows - 1);
    b.did('close-window', 'Window closed');
}

type Command = (b: Browser) => void;

const newTab: Command = b => {
    openTab(b, tab('New Tab', ''));
    focusBar(b);
    b.did('new-tab', 'New tab');
};
const addressBar: Command = b => {
    focusBar(b);
    b.did('omnibox', 'Address bar focused');
};
const searchBar: Command = b => {
    focusBar(b, '? ');
    b.did('search-bar', 'Ready for a web search');
};
const reload: Command = b => {
    b.did('reload', 'Reloaded from cache');
};
const hardReload: Command = b => {
    b.did('hard-reload', 'Hard reload, cache bypassed');
};
const devTools: Command = b => {
    openTools(b, 'Elements', 'devtools', 'DevTools opened');
};

/** Keys that mean the same wherever the focus is. */
const COMMANDS: Record<string, Command> = {
    'C-t': newTab,
    'C-w': closeTab,
    'C-F4': closeTab,
    'C-S-t': b => {
        const last = b.closed.pop();
        if (!last) return;
        openTab(b, last);
        b.did('reopen', `Reopened ${last.title}`);
    },
    'C-Tab': b => {
        b.active = (b.active + 1) % b.tabs.length;
        b.did('next-tab', 'Next tab');
    },
    'C-S-Tab': b => {
        b.active = (b.active + b.tabs.length - 1) % b.tabs.length;
        b.did('prev-tab', 'Previous tab');
    },
    'C-S-PageUp': b => {
        move(b, -1);
    },
    'C-S-PageDown': b => {
        move(b, 1);
    },
    'C-S-a': b => {
        show(b, 'tab-search', 'Search tabs', ...b.tabs.map(t => t.title), ...b.closed.map(t => `${t.title} (closed)`));
    },
    'C-l': addressBar,
    'A-d': addressBar,
    'C-k': searchBar,
    'C-e': searchBar,
    F6: b => {
        cycleFocus(b, 1);
    },
    'S-F6': b => {
        cycleFocus(b, -1);
    },
    'A-Left': b => {
        travel(b, -1);
    },
    'A-Right': b => {
        travel(b, 1);
    },
    'C-r': reload,
    F5: reload,
    'C-S-r': hardReload,
    'C-F5': hardReload,
    'C-f': b => {
        b.finding = { query: '' };
        b.did('find', 'Find on page');
    },
    'C-+': b => {
        zoom(b, b.zoom + 10, 'zoom-in');
    },
    'C--': b => {
        zoom(b, b.zoom - 10, 'zoom-out');
    },
    'C-0': b => {
        zoom(b, 100, 'zoom-reset');
    },
    'C-u': b => {
        openTab(b, tab('view-source', `view-source:${b.tab.url}`));
        b.did('source', 'Page source');
    },
    'C-s': b => {
        show(b, 'save', 'Save page as', `${b.tab.title}.html`);
    },
    'C-p': b => {
        show(b, 'print', 'Print', 'Destination: Save as PDF');
    },
    F11: b => {
        b.fullscreen = !b.fullscreen;
        b.did(b.fullscreen ? 'fullscreen' : 'fullscreen-off', 'Fullscreen toggled');
    },
    F7: b => {
        b.caret = !b.caret;
        b.did('caret', 'Caret browsing toggled');
    },
    'C-n': b => {
        addWindow(b, 'window', 'New window');
    },
    'C-S-n': b => {
        addWindow(b, 'incognito', 'Private window');
    },
    'A-S-n': b => {
        addWindow(b, 'tor', 'Private window with Tor (Brave)');
    },
    'S-Escape': b => {
        show(b, 'task-manager', 'Task Manager', ...b.tabs.map((t, i) => `${t.title}  ${80 + i * 37} MB`));
    },
    'C-S-m': b => {
        if (!b.devtools) {
            show(b, 'profile', 'Profiles', 'Personal', 'Work', 'Add profile');
            return;
        }
        b.devtools.device = !b.devtools.device;
        b.did('device', 'Device toolbar toggled');
    },
    'C-S-w': closeWindow,
    'A-F4': closeWindow,
    'C-d': b => {
        b.bookmarks.push(b.tab.title);
        b.did('bookmark', 'Bookmarked this tab');
    },
    'C-S-d': b => {
        if (b.devtools) {
            b.devtools.dock = b.devtools.dock === 'bottom' ? 'right' : 'bottom';
            b.did('dock', `DevTools docked ${b.devtools.dock}`);
            return;
        }
        b.bookmarks.push(`Folder (${b.tabs.length} tabs)`);
        b.did('bookmark-all', 'Bookmarked all tabs');
    },
    'C-S-b': b => {
        b.bookmarksBar = !b.bookmarksBar;
        b.did('bookmarks-bar', 'Bookmarks bar toggled');
    },
    'C-S-o': b => {
        show(b, 'bookmark-manager', 'Bookmark Manager', ...b.bookmarks);
    },
    'C-h': b => {
        show(b, 'history', 'History', ...b.tabs.map(t => t.url));
    },
    'C-j': b => {
        show(b, 'downloads', 'Downloads', 'report.pdf');
    },
    F12: devTools,
    'C-S-i': devTools,
    'C-S-j': b => {
        openTools(b, 'Console', 'console', 'DevTools console');
    },
    'C-S-c': b => {
        openTools(b, 'Inspect: pick an element', 'inspect', 'Element picker');
    },
    'C-S-p': b => {
        if (b.devtools) show(b, 'command-palette', 'Run >', 'Capture full size screenshot', 'Disable cache');
        else b.note = 'The command palette lives inside DevTools';
    },
    'C-S-Delete': b => {
        show(b, 'clear-data', 'Delete browsing data', 'History', 'Cookies', 'Cached files');
    }
};

/** Keys that only mean something with no address bar or find box in the way. */
const PAGE: Record<string, Command> = {
    Space: b => {
        b.scroll = Math.min(9, b.scroll + 3);
        b.did('page-down', 'One screen down');
    },
    'S-Space': b => {
        b.scroll = Math.max(0, b.scroll - 3);
        b.did('page-up', 'One screen up');
    },
    Home: b => {
        b.scroll = 0;
        b.did('top', 'Top of page');
    },
    End: b => {
        b.scroll = 9;
        b.did('bottom', 'Bottom of page');
    },
    'C-Click': b => {
        openTab(b, tab('Article', 'example.com/article'), true);
        b.did('background-tab', 'Opened in a background tab');
    },
    'C-S-Click': b => {
        openTab(b, tab('Article', 'example.com/article'));
        b.did('foreground-tab', 'Opened in a new active tab');
    },
    'S-Click': b => {
        addWindow(b, 'link-window', 'Opened in a new window');
    }
};

/** True when the address bar used the key. */
function omnibox(b: Browser, key: string): boolean {
    if (key === 'Enter') {
        b.did('navigate', `Opened ${b.typed}`);
        go(b, b.typed);
    } else if (key === 'C-Enter') {
        b.did('www-com', `Opened www.${b.typed}.com`);
        go(b, `www.${b.typed}.com`);
    } else if (key === 'A-Enter') {
        const same = b.typed === b.tab.url;
        openTab(b, same ? tab(b.tab.title, b.tab.url, [...b.tab.back]) : tab(b.typed, b.typed));
        b.focus = 'page';
        b.did(same ? 'duplicate' : 'open-new-tab', same ? 'Tab duplicated' : 'Opened in a new tab');
    } else if (key === 'S-Delete') {
        b.suggestions.splice(b.suggestion, 1);
        b.suggestion = 0;
        b.did('delete-suggestion', 'Suggestion removed');
    } else if (key === 'Down' || key === 'Up') {
        const count = b.suggestions.length;
        b.suggestion = (b.suggestion + (key === 'Down' ? 1 : count - 1)) % Math.max(1, count);
    } else if (key === 'Backspace') b.typed = b.selected ? '' : b.typed.slice(0, -1);
    else if (key.length === 1 || key === 'Space') b.typed = (b.selected ? '' : b.typed) + (key === 'Space' ? ' ' : key);
    else return false;
    b.selected = false;
    return true;
}

/** True when the find box used the key. */
function findBox(b: Browser, key: string): boolean {
    if (!b.finding) return false;
    if (key === 'Enter' || key === 'F3' || key === 'S-Enter' || key === 'S-F3') {
        const back = key.startsWith('S-');
        b.did(back ? 'find-prev' : 'find-next', back ? 'Previous match' : 'Next match');
    } else if (key.length === 1 || key === 'Space') b.finding.query += key === 'Space' ? ' ' : key;
    else return false;
    return true;
}

function press(b: Browser, key: string): void {
    b.note = '';
    if (key === 'Escape') {
        if (b.panel) b.panel = null;
        else if (b.finding) b.finding = null;
        else if (b.focus !== 'page') b.focus = 'page';
        else b.devtools = null;
        return;
    }
    if (findBox(b, key)) return;
    const digit = /^C-([1-9])$/.exec(key)?.[1];
    if (digit) {
        b.active = digit === '9' ? b.tabs.length - 1 : Math.min(Number(digit), b.tabs.length) - 1;
        b.did(digit === '9' ? 'last-tab' : 'jump-tab', `Tab ${b.active + 1}`);
        return;
    }
    if (b.focus === 'omnibox' && omnibox(b, key)) return;
    (COMMANDS[key] ?? PAGE[key])?.(b);
}

function render(b: Browser, send: (key: string) => void): Node[] {
    const tabs = el('div', 'vs-tabs');
    if (!b.fullscreen) {
        b.tabs.forEach((t, i) => {
            tabs.append(el('span', i === b.active ? 'vs-tab active' : 'vs-tab', t.title));
        });
    }
    const bar = el('div', b.focus === 'omnibox' ? 'sm-omnibox active' : 'sm-omnibox');
    const address = b.focus === 'omnibox' ? b.typed : b.tab.url;
    bar.append(el('span', '', '← → ⟳'), el('span', b.selected ? 'sm-field selected' : 'sm-field', address || ' '));
    bar.append(el('span', '', `${b.zoom}% · ${b.windows} window${b.windows === 1 ? '' : 's'}`));
    const nodes: Node[] = [tabs, bar];
    if (b.bookmarksBar || b.focus === 'bookmarks') {
        nodes.push(el('div', b.focus === 'bookmarks' ? 'sm-row active' : 'sm-row', `★ ${b.bookmarks.join('  ★ ')}`));
    }

    const body = el('div', `sm-body sm-dock-${b.devtools?.dock ?? 'bottom'}`);
    const page = el('div', 'sm-page');
    page.style.fontSize = `${b.zoom}%`;
    if (b.devtools?.device) page.classList.add('sm-device');
    page.append(el('strong', '', `${b.tab.title}${b.caret ? ' ▏' : ''}`));
    const link = el('span', 'sm-link', 'Read the article ↗');
    link.addEventListener('mousedown', event => {
        event.preventDefault();
        const mods = `${event.ctrlKey ? 'C-' : ''}${event.shiftKey ? 'S-' : ''}`;
        if (event.button === 1) send('C-Click');
        else if (mods) send(`${mods}Click`);
    });
    page.append(link);
    for (let i = b.scroll; i < b.scroll + 4; i++) page.append(el('div', 'sm-dim', `Section ${i + 1} of the page`));
    body.append(page);
    if (b.devtools) body.append(el('div', 'sm-devtools', `DevTools · ${b.devtools.panel}`));
    nodes.push(body);

    if (b.finding) nodes.push(el('div', 'sm-row active', `Find: ${b.finding.query}▏`));
    if (b.focus === 'omnibox' && b.suggestions.length) nodes.push(popup('Suggestions', b.suggestions, b.suggestion));
    if (b.panel) nodes.push(popup(b.panel.title, b.panel.lines));
    return nodes;
}

const all =
    (...events: string[]) =>
    (b: Browser): boolean =>
        b.saw(...events);
const inTools = (b: Browser): void => {
    openTools(b, 'Elements', 'setup', '');
};

export const CHROME_TASKS: Record<string, Task<Browser>> = {
    'ch-1': task('Open a new tab, then close it («Ctrl+T», «Ctrl+W»).', '<C-t><C-w>', all('new-tab', 'close-tab')),
    'ch-2': task('You closed a tab by mistake. Bring it back («Ctrl+Shift+T»).', '<C-S-t>', all('reopen'), b => {
        closeTab(b);
    }),
    'ch-3': task(
        'Go to the next tab, then back again («Ctrl+Tab», «Ctrl+Shift+Tab»).',
        '<C-Tab><C-S-Tab>',
        all('next-tab', 'prev-tab')
    ),
    'ch-4': task(
        'Jump to the third tab, then to the rightmost one («Ctrl+3», «Ctrl+9»).',
        '<C-3><C-9>',
        all('jump-tab', 'last-tab')
    ),
    'ch-4b': task(
        'Move the current tab right, then back left («Ctrl+Shift+PgDn», «Ctrl+Shift+PgUp»).',
        '<C-S-PageDown><C-S-PageUp>',
        all('move-left', 'move-right')
    ),
    'ch-5': task('Search across your open and closed tabs («Ctrl+Shift+A»).', '<C-S-a>', all('tab-search')),
    'ch-5b': task(
        'Duplicate this tab using only the keyboard («Ctrl+L», then «Alt+Enter»).',
        '<C-l><A-Enter>',
        all('duplicate')
    ),
    'ch-6': task(
        'Open the article link in a background tab, a foreground tab and a new window («Ctrl», «Ctrl+Shift», «Shift» + click).',
        '<C-Click><C-S-Click><S-Click>',
        all('background-tab', 'foreground-tab', 'link-window')
    ),
    'ch-7': task('Highlight the address bar from the page («Ctrl+L»).', '<C-l>', all('omnibox')),
    'ch-7b': task('Get the address bar ready for a web search («Ctrl+K»).', '<C-k>', all('search-bar')),
    'ch-7c': task(
        'Go to the address bar, type youtube and open it as www.youtube.com («Ctrl+Enter»).',
        '<C-l>youtube<C-Enter>',
        b => b.tab.url === 'www.youtube.com'
    ),
    'ch-7d': task(
        'Type wikipedia.org in the address bar and open it in a NEW tab («Alt+Enter»).',
        '<C-l>wikipedia.org<A-Enter>',
        b => b.saw('open-new-tab') && b.tab.url === 'wikipedia.org'
    ),
    'ch-7e': task(
        'Remove the typo suggestion from the dropdown («Down», «Shift+Delete»).',
        '<Down><S-Delete>',
        b => !b.suggestions.some(s => s.includes('typo')),
        b => {
            focusBar(b);
        }
    ),
    'ch-7f': task(
        'Cycle keyboard focus forwards through the browser, then back once («F6», «Shift+F6»).',
        '<F6><F6><S-F6>',
        all('cycle', 'cycle-back')
    ),
    'ch-8': task(
        'Go back a page, then forward again («Alt+Left», «Alt+Right»).',
        '<A-Left><A-Right>',
        all('back', 'forward')
    ),
    'ch-9': task(
        'Reload, then reload bypassing the cache («Ctrl+R», «Ctrl+Shift+R»).',
        '<C-r><C-S-r>',
        all('reload', 'hard-reload')
    ),
    'ch-10': task(
        'Scroll a screen down and up, then jump to the bottom and the top («Space», «Shift+Space», «End», «Home»).',
        '<Space><S-Space><End><Home>',
        all('page-down', 'page-up', 'bottom', 'top')
    ),
    'ch-10b': task(
        'Find "page" on the page, go to the next match, then the previous one («Ctrl+F», «Enter», «Shift+Enter»).',
        '<C-f>page<Enter><S-Enter>',
        all('find-next', 'find-prev')
    ),
    'ch-10c': task(
        'Zoom in, zoom out, then reset («Ctrl +», «Ctrl -», «Ctrl 0»).',
        '<C-+><C--><C-0>',
        all('zoom-in', 'zoom-out', 'zoom-reset')
    ),
    'ch-10d': task(
        'Open the print dialog, the save dialog and the page source («Ctrl+P», «Ctrl+S», «Ctrl+U»).',
        '<C-p><Escape><C-s><Escape><C-u>',
        all('print', 'save', 'source')
    ),
    'ch-10e': task(
        'Turn fullscreen on and off, then toggle caret browsing («F11», «F7»).',
        '<F11><F11><F7>',
        all('fullscreen', 'fullscreen-off', 'caret')
    ),
    'ch-11': task(
        'Open a new window, then a private one («Ctrl+N», «Ctrl+Shift+N»).',
        '<C-n><C-S-n>',
        all('window', 'incognito')
    ),
    'ch-11b': task(
        "See which tab eats the memory in the browser's own task manager («Shift+Esc»).",
        '<S-Escape>',
        all('task-manager')
    ),
    'ch-11c': task(
        'Open the profile menu, close it, then close the whole window («Ctrl+Shift+M», «Ctrl+Shift+W»).',
        '<C-S-m><Escape><C-S-w>',
        all('profile', 'close-window')
    ),
    'ch-12': task(
        'Bookmark this tab, then all open tabs («Ctrl+D», «Ctrl+Shift+D»).',
        '<C-d><C-S-d>',
        all('bookmark', 'bookmark-all')
    ),
    'ch-12b': task(
        'Show the bookmarks bar, then open the bookmark manager, history and downloads («Ctrl+Shift+B», «Ctrl+Shift+O», «Ctrl+H», «Ctrl+J»).',
        '<C-S-b><C-S-o><C-h><C-j>',
        all('bookmarks-bar', 'bookmark-manager', 'history', 'downloads')
    ),
    'ch-13': task(
        'Open DevTools, then jump straight to the console («F12», «Ctrl+Shift+J»).',
        '<F12><C-S-j>',
        all('devtools', 'console')
    ),
    'ch-14': task('Start the element picker («Ctrl+Shift+C»).', '<C-S-c>', all('inspect')),
    'ch-15': task(
        'DevTools is open. Run its command palette («Ctrl+Shift+P»).',
        '<C-S-p>',
        all('command-palette'),
        inTools
    ),
    'ch-15b': task(
        'Toggle the mobile device view and change where DevTools is docked («Ctrl+Shift+M», «Ctrl+Shift+D»).',
        '<C-S-m><C-S-d>',
        all('device', 'dock'),
        inTools
    ),
    'ch-16': task('Open the dialog that clears browsing data («Ctrl+Shift+Delete»).', '<C-S-Delete>', all('clear-data'))
};

export const CHROME_KIT: Kit = makeKit({
    name: 'Browser practice',
    help: 'Watch it, reveal the keys with Alt+R, then try them in your real browser',
    demo: true,
    careful: {
        'ch-1': 'Careful: for real, closing a tab may close the one you are studying in. Open a new one first.',
        'ch-11c': 'Careful: for real, this closes the whole window, including this page.',
        'ch-16': 'Careful: opening the dialog is safe, but confirming it deletes your real browsing data.'
    },
    tasks: CHROME_TASKS,
    create: () => new Browser(),
    press,
    render
});
