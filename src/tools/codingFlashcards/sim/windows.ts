/** A mock Windows 11 desktop: window snapping, menus, the Run box and File Explorer. */
import { el } from '../../../core/dom';
import { Sim, makeKit, popup, task, type Kit, type Task } from './kit';

interface Win {
    title: string;
    place: string;
    desktop: number;
    monitor: number;
    minimized: boolean;
}

interface Explorer {
    path: string[];
    files: string[];
    selected: number;
    preview: boolean;
    pathBar: boolean;
    renaming: string | null;
}

export class Desktop extends Sim {
    /** The last one is on top. */
    windows: Win[] = [];
    desktops = 1;
    desktop = 0;
    menu: { title: string; lines: string[]; id: string } | null = null;
    run: string | null = null;
    locked = false;
    explorer: Explorer = {
        path: ['This PC', 'Documents', 'Projects'],
        files: ['notes.txt', 'report.docx', 'old.log'],
        selected: 0,
        preview: false,
        pathBar: false,
        renaming: null
    };

    open(title: string): void {
        this.windows = this.windows.filter(w => w.title !== title);
        this.windows.push({ title, place: 'float', desktop: this.desktop, monitor: 1, minimized: false });
    }

    get active(): Win | undefined {
        return [...this.windows].reverse().find(w => !w.minimized && w.desktop === this.desktop);
    }

    show(id: string, title: string, ...lines: string[]): void {
        this.menu = { id, title, lines };
        this.did(id, title);
    }

    launch(event: string, title: string): void {
        this.menu = null;
        this.open(title);
        this.did(event, `Opened ${title}`);
    }
}

/** What the Run box knows how to open. */
const PROGRAMS: Record<string, string> = {
    'devmgmt.msc': 'Device Manager',
    'diskmgmt.msc': 'Disk Management',
    'services.msc': 'Services',
    'appwiz.cpl': 'Programs and Features',
    'ncpa.cpl': 'Network Connections',
    'mmsys.cpl': 'Sound',
    'sysdm.cpl': 'System Properties',
    systempropertiesperformance: 'Performance Options',
    systempropertiesprotection: 'System Protection',
    'rundll32 sysdm.cpl,editenvironmentvariables': 'Environment Variables',
    'shell:startup': 'Startup folder',
    'shell:common startup': 'Common Startup folder',
    '%localappdata%': 'AppData Local',
    '%appdata%': 'AppData Roaming',
    '%temp%': 'Temp folder',
    regedit: 'Registry Editor',
    resmon: 'Resource Monitor',
    'eventvwr.msc': 'Event Viewer',
    msinfo32: 'System Information',
    wt: 'Windows Terminal',
    powershell: 'PowerShell',
    cmd: 'Command Prompt',
    'powercfg.cpl': 'Power Options',
    'main.cpl': 'Mouse Properties'
};

const X_MENU = [
    'A  Terminal (Admin)',
    'M  Device Manager',
    'K  Disk Management',
    'V  Event Viewer',
    'U  Shut down or sign out'
];
const X_PICKS: Record<string, [string, string]> = {
    a: ['admin-terminal', 'Terminal (Admin)'],
    m: ['device-manager', 'Device Manager'],
    k: ['disk-management', 'Disk Management'],
    v: ['event-viewer', 'Event Viewer']
};
const POWER: Record<string, string> = { u: 'shutdown', r: 'restart', s: 'sleep' };
const TASKBAR = ['File Explorer', 'Brave', 'Terminal', 'VS Code'];

function snap(d: Desktop, key: string): void {
    const win = d.active;
    if (!win) return;
    const sideways = win.place === 'left' || win.place === 'right';
    if (key === 'Left' || key === 'Right') {
        win.place = key.toLowerCase();
        d.did(`snap-${win.place}`, `Snapped ${win.place}`);
    } else if (key === 'Up') {
        win.place = sideways ? `top-${win.place}` : 'max';
        d.did(win.place === 'max' ? 'maximize' : 'snap-quarter', 'Snapped up');
    } else if (win.place === 'float') {
        win.minimized = true;
        d.did('minimize', 'Minimized');
    } else {
        win.place = sideways ? `bottom-${win.place}` : 'float';
        d.did(sideways ? 'snap-quarter' : 'restore', 'Snapped down');
    }
}

function switchApp(d: Desktop, delta: number): void {
    const here = d.windows.filter(w => w.desktop === d.desktop);
    const next = delta > 0 ? here.at(-2) : here[0];
    if (!next) return;
    next.minimized = false;
    d.windows = [...d.windows.filter(w => w !== next), next];
    d.did(delta > 0 ? 'alt-tab' : 'alt-shift-tab', `Switched to ${next.title}`);
}

function switchDesktop(d: Desktop, delta: number): void {
    const to = d.desktop + delta;
    if (to < 0 || to >= d.desktops) return;
    d.desktop = to;
    d.did('desktop-switch', `Desktop ${to + 1}`);
}

function closeDesktop(d: Desktop): void {
    if (d.desktops === 1) return;
    const gone = d.desktop;
    d.desktops--;
    d.desktop = Math.max(0, gone - 1);
    for (const win of d.windows) if (win.desktop >= gone) win.desktop = Math.max(0, win.desktop - 1);
    d.did('desktop-close', 'Desktop closed');
}

function monitor(d: Desktop, to: number): void {
    const win = d.active;
    if (!win) return;
    win.monitor = to;
    d.did(to === 1 ? 'monitor-left' : 'monitor-right', `Moved to monitor ${to}`);
}

type Command = (d: Desktop) => void;

const emoji: Command = d => {
    d.show('emoji', 'Emoji and symbols', '😀 🎉 ✓', '→ — λ ∑');
};

const COMMANDS: Record<string, Command> = {
    'M-x': d => {
        d.show('x-menu', 'Win+X', ...X_MENU);
    },
    'C-S-Escape': d => {
        d.launch('task-manager', 'Task Manager');
    },
    'M-r': d => {
        d.menu = null;
        d.run = '';
        d.did('run-box', 'Run');
    },
    'C-S-M-b': d => {
        d.did('gpu-reset', 'Screen flickers: graphics driver restarted');
    },
    'M-l': d => {
        d.menu = null;
        d.locked = true;
        d.did('lock', 'Locked');
    },
    'M-i': d => {
        d.launch('settings', 'Settings');
    },
    'M-a': d => {
        d.show('quick-settings', 'Quick Settings', 'Wi-Fi', 'Bluetooth', 'Volume');
    },
    'M-p': d => {
        d.show('project', 'Project', 'PC screen only', 'Duplicate', 'Extend', 'Second screen only');
    },
    'M-v': d => {
        d.show('clipboard', 'Clipboard history', 'const x = 1;', 'https://example.com', '📌 my signature');
    },
    'S-M-s': d => {
        d.show('snip', 'Snipping Tool', 'Drag to select a region');
    },
    'M-PrintScreen': d => {
        d.did('screenshot', 'Saved to Pictures\\Screenshots');
    },
    'M-.': emoji,
    'M-;': emoji,
    'M-h': d => {
        d.show('voice', 'Voice typing', '🎤 Listening…');
    },
    'M-g': d => {
        d.show('game-bar', 'Xbox Game Bar', 'Capture', 'Performance');
    },
    'M-d': d => {
        for (const win of d.windows) win.minimized = true;
        d.did('show-desktop', 'Desktop shown');
    },
    'M-z': d => {
        d.show('snap-layouts', 'Snap layouts', '▌▐  Halves', '▌▀  Three', '▚  Quarters');
    },
    'S-M-Left': d => {
        monitor(d, 1);
    },
    'S-M-Right': d => {
        monitor(d, 2);
    },
    'A-Tab': d => {
        switchApp(d, 1);
    },
    'A-S-Tab': d => {
        switchApp(d, -1);
    },
    'M-Home': d => {
        const keep = d.active;
        for (const win of d.windows) if (win !== keep) win.minimized = true;
        d.did('minimize-others', 'Other windows minimized');
    },
    'M-Tab': d => {
        d.show('task-view', 'Task View', ...Array.from({ length: d.desktops }, (_, i) => `Desktop ${i + 1}`));
    },
    'C-M-d': d => {
        d.desktop = d.desktops++;
        d.did('desktop-new', 'New virtual desktop');
    },
    'C-M-Left': d => {
        switchDesktop(d, -1);
    },
    'C-M-Right': d => {
        switchDesktop(d, 1);
    },
    'C-M-F4': closeDesktop,
    'M-e': d => {
        d.launch('explorer', 'File Explorer');
    }
};

/** Keys that File Explorer takes while it is in front. */
function explorerKey(d: Desktop, key: string): boolean {
    const files = d.explorer;
    const name = files.files[files.selected] ?? '';
    if (files.renaming !== null) {
        if (key === 'Enter') {
            files.files[files.selected] = files.renaming || name;
            files.renaming = null;
            d.did('renamed', 'Renamed');
        } else if (key === 'Backspace') files.renaming = files.renaming.slice(0, -1);
        else if (key === 'Escape') files.renaming = null;
        else if (key.length === 1) files.renaming += key;
        return true;
    }
    switch (key) {
        case 'Up':
        case 'Down':
            files.selected = Math.max(0, Math.min(files.files.length - 1, files.selected + (key === 'Up' ? -1 : 1)));
            break;
        case 'A-d':
        case 'C-l':
            files.pathBar = true;
            d.did('path-bar', 'Path bar focused');
            break;
        case 'A-Up':
            files.pathBar = false;
            if (files.path.length > 1) files.path.pop();
            d.did('up-folder', 'Up one folder');
            break;
        case 'F2':
            files.renaming = '';
            d.note = 'Type the new name';
            break;
        case 'A-Enter':
            d.show('properties', `${name} Properties`, 'Type: File', 'Size: 4 KB');
            break;
        case 'S-Delete':
            d.show('confirm-delete', 'Permanently delete this file?', name, 'Yes   No');
            break;
        case 'C-S-n':
            files.files.push('New folder');
            d.did('new-folder', 'New folder');
            break;
        case 'A-p':
            files.preview = !files.preview;
            d.did('preview', 'Preview pane toggled');
            break;
        case 'C-S-c':
            d.did('copy-path', `Copied "${files.path.join('\\')}\\${name}"`);
            break;
        default:
            return false;
    }
    return true;
}

/** True when the open menu used the key. */
function menuKey(d: Desktop, key: string): boolean {
    const id = d.menu?.id;
    if (id === 'confirm-delete' && key === 'Enter') {
        d.explorer.files.splice(d.explorer.selected, 1);
        d.explorer.selected = 0;
        d.menu = null;
        d.did('deleted', 'Deleted for good');
        return true;
    }
    if (id === 'x-menu') {
        if (key === 'u') {
            d.show('power-menu', 'Shut down or sign out', 'U  Shut down', 'R  Restart', 'S  Sleep');
            return true;
        }
        const pick = X_PICKS[key];
        if (pick) d.launch(...pick);
        return Boolean(pick);
    }
    const action = id === 'power-menu' ? POWER[key] : undefined;
    if (!action) return false;
    d.menu = null;
    d.did(action, `The PC would ${action} now`);
    return true;
}

function runBox(d: Desktop, key: string): void {
    const text = d.run ?? '';
    if (key === 'Escape') d.run = null;
    else if (key === 'Backspace') d.run = text.slice(0, -1);
    else if (key === 'Space') d.run = `${text} `;
    else if (key.length === 1) d.run = text + key;
    else if (key === 'Enter' || key === 'C-S-Enter') {
        const command = text.trim().toLowerCase();
        const title = PROGRAMS[command];
        d.run = null;
        if (!title) {
            d.note = `Windows cannot find "${text}"`;
            return;
        }
        const admin = key === 'C-S-Enter';
        d.launch(`run:${command}`, admin ? `${title} (Admin)` : title);
        if (admin) d.log.add(`admin:${command}`);
    }
}

function press(d: Desktop, key: string): void {
    d.note = '';
    if (d.locked) {
        d.locked = false;
        d.note = 'Unlocked';
        return;
    }
    if (d.run !== null) {
        runBox(d, key);
        return;
    }
    if (menuKey(d, key)) return;
    if (key === 'Escape') {
        d.menu = null;
        d.explorer.pathBar = false;
    }
    if (d.active?.title === 'File Explorer' && explorerKey(d, key)) return;

    const taskbar = /^(C-S-)?M-([1-9])$/.exec(key);
    if (taskbar) {
        const app = TASKBAR[Number(taskbar[2]) - 1] ?? `App ${taskbar[2] ?? ''}`;
        d.launch(taskbar[1] ? 'taskbar-admin' : 'taskbar', taskbar[1] ? `${app} (Admin)` : app);
        return;
    }
    const arrow = /^M-(Left|Right|Up|Down)$/.exec(key)?.[1];
    if (arrow) snap(d, arrow);
    else COMMANDS[key]?.(d);
}

function explorerView(files: Explorer): Node[] {
    const nodes: Node[] = [el('div', files.pathBar ? 'sm-field selected' : 'sm-field', files.path.join(' › '))];
    files.files.forEach((file, i) => {
        const label = i === files.selected && files.renaming !== null ? `${files.renaming}▏` : file;
        nodes.push(el('div', i === files.selected ? 'sm-row active' : 'sm-row', label));
    });
    if (files.preview) nodes.push(el('div', 'sm-dim', 'Preview pane'));
    return nodes;
}

function render(d: Desktop): Node[] {
    if (d.locked) return [el('div', 'sm-lock', '🔒  12:00 · press any key to unlock')];
    const screen = el('div', 'sm-screen');
    for (const win of d.windows) {
        if (win.minimized || win.desktop !== d.desktop) continue;
        const node = el('div', `sm-window sm-${win.place}${win === d.active ? ' active' : ''}`);
        node.append(el('div', 'sm-titlebar', `${win.title}${win.monitor === 2 ? ' · monitor 2' : ''}`));
        if (win.title === 'File Explorer') node.append(...explorerView(d.explorer));
        screen.append(node);
    }
    const bar = el('div', 'sm-taskbar');
    bar.append(el('span', '', `⊞  Desktop ${d.desktop + 1}/${d.desktops}`));
    for (const win of d.windows) if (win.desktop === d.desktop) bar.append(el('span', 'sm-app', win.title));
    const nodes: Node[] = [screen, bar];
    // What is typed into Run and the letters in the menus are the answers to their cards
    if (d.run !== null) nodes.push(popup('Run', [`Open: ${d.revealed ? d.run : '•'.repeat(d.run.length)}▏`]));
    if (d.menu) {
        const lines = d.revealed ? d.menu.lines : d.menu.lines.map(line => line.replace(/^[A-Z] {2}/, ''));
        nodes.push(popup(d.menu.title, lines));
    }
    return nodes;
}

const all =
    (...events: string[]) =>
    (d: Desktop): boolean =>
        d.saw(...events);
const two = (d: Desktop): void => {
    d.open('Brave');
    d.open('VS Code');
};
const inExplorer = (d: Desktop): void => {
    d.open('File Explorer');
};
/** Run box tasks: open every command, one after the other. */
const viaRun = (text: string, ...programs: string[]): Task<Desktop> =>
    task(
        `${text} Use the Run box («Win+R»: «${programs.join('», «')}»).`,
        programs.map(program => `<M-r>${program}<Enter>`).join(''),
        all(...programs.map(program => `run:${program.toLowerCase()}`))
    );

export const WINDOWS_TASKS: Record<string, Task<Desktop>> = {
    'win-1': task('Open the Power User menu («Win+X»).', '<M-x>', all('x-menu')),
    'win-x-admin': task('Open an admin terminal the fastest way («Win+X», «A»).', '<M-x>a', all('admin-terminal')),
    'win-x-tools': task(
        'Open Device Manager, Disk Management and Event Viewer from the same menu («Win+X» then «M», «K», «V»).',
        '<M-x>m<M-x>k<M-x>v',
        all('device-manager', 'disk-management', 'event-viewer')
    ),
    'win-x-power': task('Put the PC to sleep without the mouse («Win+X», «U», «S»).', '<M-x>us', all('sleep')),
    'win-2': task('Open Task Manager directly («Ctrl+Shift+Esc»).', '<C-S-Escape>', all('task-manager')),
    'win-3': task(
        'Open the Run box, type cmd and run it as administrator («Win+R», «Ctrl+Shift+Enter»).',
        '<M-r>cmd<C-S-Enter>',
        all('admin:cmd')
    ),
    'win-4': task('The screen froze. Restart the graphics driver («Win+Ctrl+Shift+B»).', '<C-S-M-b>', all('gpu-reset')),
    'win-4b': task(
        'Open Settings, Quick Settings and Project, then lock the PC («Win+I», «Win+A», «Win+P», «Win+L»).',
        '<M-i><M-a><M-p><M-l>',
        all('settings', 'quick-settings', 'project', 'lock')
    ),
    'win-5': task('Open the clipboard history («Win+V»).', '<M-v>', all('clipboard')),
    'win-6': task(
        'Snip a region, then save a full screenshot to Pictures («Win+Shift+S», «Win+PrtScn»).',
        '<S-M-s><Escape><M-PrintScreen>',
        all('snip', 'screenshot')
    ),
    'win-6b': task('Open the emoji and symbol picker («Win+.»).', '<M-.>', all('emoji')),
    'win-6c': task(
        'Start voice typing, then open the Game Bar («Win+H», «Win+G»).',
        '<M-h><Escape><M-g>',
        all('voice', 'game-bar')
    ),
    'win-6d': task(
        'Launch the second taskbar app, then the third as admin («Win+2», «Win+Ctrl+Shift+3»).',
        '<M-2><C-S-M-3>',
        all('taskbar', 'taskbar-admin')
    ),
    'win-7': task(
        'Snap the window left, then into a quarter, then show the desktop («Win+Left», «Win+Up», «Win+D»).',
        '<M-Left><M-Up><M-d>',
        all('snap-left', 'snap-quarter', 'show-desktop'),
        two
    ),
    'win-7b': task('Open the Snap Layouts picker («Win+Z»).', '<M-z>', all('snap-layouts'), two),
    'win-7c': task(
        'Send the window to the right monitor and back («Win+Shift+Right», «Win+Shift+Left»).',
        '<S-M-Right><S-M-Left>',
        all('monitor-right', 'monitor-left'),
        two
    ),
    'win-7d': task(
        'Switch apps forwards and backwards, then minimize all other windows («Alt+Tab», «Alt+Shift+Tab», «Win+Home»).',
        '<A-Tab><A-S-Tab><M-Home>',
        all('alt-tab', 'alt-shift-tab', 'minimize-others'),
        two
    ),
    'win-8': task(
        'Open Task View, make a new desktop, switch back and forward, then close it («Win+Tab», «Win+Ctrl+D», «Win+Ctrl+Left/Right», «Win+Ctrl+F4»).',
        '<M-Tab><Escape><C-M-d><C-M-Left><C-M-Right><C-M-F4>',
        all('task-view', 'desktop-new', 'desktop-switch', 'desktop-close')
    ),
    'win-9': task(
        'Open File Explorer, focus the path bar and go up a folder («Win+E», «Alt+D», «Alt+Up»).',
        '<M-e><A-d><A-Up>',
        all('explorer', 'path-bar', 'up-folder')
    ),
    'win-9b': task(
        'Rename the file, view its properties, then delete it permanently («F2», «Alt+Enter», «Shift+Delete»).',
        '<F2>todo.txt<Enter><A-Enter><Escape><S-Delete><Enter>',
        all('renamed', 'properties', 'deleted'),
        inExplorer
    ),
    'win-9c': task(
        'Make a new folder, show the preview pane and copy a file path («Ctrl+Shift+N», «Alt+P», «Ctrl+Shift+C»).',
        '<C-S-n><A-p><C-S-c>',
        all('new-folder', 'preview', 'copy-path'),
        inExplorer
    ),
    'win-r1': viaRun(
        'Open Device Manager, Disk Management and Services.',
        'devmgmt.msc',
        'diskmgmt.msc',
        'services.msc'
    ),
    'win-r2': viaRun('Open the classic uninstaller.', 'appwiz.cpl'),
    'win-r3': viaRun('Open the network adapters and the Sound panel.', 'ncpa.cpl', 'mmsys.cpl'),
    'win-r4': viaRun(
        'Open System Properties, Visual Effects and System Restore.',
        'sysdm.cpl',
        'SystemPropertiesPerformance',
        'SystemPropertiesProtection'
    ),
    'win-r5': viaRun('Open the Environment Variables editor directly.', 'rundll32 sysdm.cpl,EditEnvironmentVariables'),
    'win-r6': viaRun('Open your Startup folder.', 'shell:startup'),
    'win-r7': viaRun('Jump to Local AppData, Roaming AppData and Temp.', '%localappdata%', '%appdata%', '%temp%'),
    'win-r8': viaRun(
        'Open the Registry Editor, Resource Monitor, Event Viewer and System Information.',
        'regedit',
        'resmon',
        'eventvwr.msc',
        'msinfo32'
    ),
    'win-r9': task(
        'Open Windows Terminal as administrator from Run («Win+R», «wt», «Ctrl+Shift+Enter»).',
        '<M-r>wt<C-S-Enter>',
        all('admin:wt')
    ),
    'win-r10': viaRun('Open Power Options and Mouse Properties.', 'powercfg.cpl', 'main.cpl')
};

export const WINDOWS_KIT: Kit = makeKit({
    name: 'Windows practice',
    help: 'Watch it, reveal the keys with Alt+R, then try them on your own PC',
    demo: true,
    careful: {
        'win-x-power': 'Careful: for real, this puts your PC to sleep.',
        'win-4': 'Careful: for real, the screen goes black for a moment.',
        'win-4b': 'Careful: for real, the last step locks your PC.',
        'win-9b': 'Careful: for real, a permanent delete cannot be undone. Try it on a file you made for this.'
    },
    tasks: WINDOWS_TASKS,
    create: () => new Desktop(),
    press,
    render
});
