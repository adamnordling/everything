/** A mock shell with readline editing, job control and tmux. Commands print canned output. */
import { el } from '../../../core/dom';
import { Sim, makeKit, popup, task, type Kit, type Task } from './kit';

interface Tmux {
    name: string;
    windows: string[];
    window: number;
    panes: number;
    zoom: boolean;
    copy: boolean;
}

/** History that is there before the card starts, so it does not count as run. */
const SEEDED = ['git status', 'mkdir -p src/components'];

export class Shell extends Sim {
    screen: string[] = [];
    line = '';
    cursor = 0;
    cwd = '~/project';
    previous = '~';
    history = [...SEEDED];
    /** Where Up and Down are in the history. */
    recall = -1;
    killed = '';
    search: { query: string; skip: number } | null = null;
    /** The first half of Ctrl+X Ctrl+E, or of a tmux shortcut. */
    prefix = '';
    running = '';
    jobs: string[] = [];
    editor = false;
    closed = false;
    tmux: Tmux | null = null;
    sessions: string[] = [];
    renaming: string | null = null;

    get prompt(): string {
        return `dev@box:${this.cwd}$ `;
    }

    print(...lines: string[]): void {
        this.screen = [...this.screen, ...lines].slice(-60);
    }

    set(line: string, cursor = line.length): void {
        this.line = line;
        this.cursor = Math.max(0, Math.min(cursor, line.length));
    }

    /** Whether a command matching `pattern` has been run. */
    ran(pattern: RegExp): boolean {
        return this.history.slice(SEEDED.length).some(command => pattern.test(command));
    }
}

/** Longer running programs, and what they show while they run. */
const PROGRAMS: Array<[RegExp, string[]]> = [
    [/^tail\s+.*-\w*f/, ['12:00:01 GET /health 200', '12:00:02 GET /api/users 200']],
    [/^(sudo )?journalctl\b.*-\w*f/, ['nginx[812]: started', 'nginx[812]: ready']],
    [/^(htop|top)$/, ['PID  USER  CPU%  MEM%  COMMAND', '812  dev   42.0   3.1  node server.js', 'q to quit']],
    [/^(npm (run )?(dev|start)$|node \S+|sleep \d+|ping \S+)/, ['Server listening on :3000']]
];

const OUTPUT: Array<[RegExp, string[]]> = [
    [/^ls\b/, ['drwxr-xr-x  4.0K  .', '-rw-r--r--   220  .env', '-rw-r--r--  1.2K  app.log', 'drwxr-xr-x  4.0K  src']],
    [/^df\b/, ['Filesystem  Size  Used Avail Use%', '/dev/sda1   100G   42G   58G  42%']],
    [/^du\b/, ['4.0K  app.log', '220M  node_modules', '1.1M  src']],
    [/^find\b/, ['./src/main.ts', './src/util.ts']],
    [/^(rg|grep)\b/, ['src/main.ts:3: // TODO: handle errors']],
    [/^tail\b/, ['12:00:02 GET /api/users 200']],
    [/^(sudo )?(ss|lsof)\b/, ['tcp LISTEN 0.0.0.0:3000  users:(("node",pid=812))']],
    [/^curl\b/, ['HTTP/1.1 200 OK', 'content-type: text/html']],
    [/^(sudo )?systemctl\b/, ['● nginx.service - active (running)']],
    [/^git status/, ['On branch main, nothing to commit']]
];

function tmuxCommand(shell: Shell, args: string[]): void {
    const [verb = 'new'] = args;
    const flag = args.findIndex(arg => arg === '-s' || arg === '-t');
    const name = (flag >= 0 ? args[flag + 1] : undefined) ?? '0';
    if (verb === 'ls') {
        shell.print(...shell.sessions.map(session => `${session}: 1 windows`));
        return;
    }
    const attach = verb.startsWith('a');
    if (attach && !shell.sessions.includes(name)) {
        shell.print(`can't find session: ${name}`);
        return;
    }
    if (!shell.sessions.includes(name)) shell.sessions.push(name);
    shell.tmux = { name, windows: ['bash'], window: 0, panes: 1, zoom: false, copy: false };
    shell.did(attach ? 'tmux-attach' : 'tmux-new', `In tmux session ${name}`);
}

function job(shell: Shell, verb: 'fg' | 'bg'): void {
    const next = shell.jobs.pop();
    if (!next) {
        shell.print(`bash: ${verb}: no current job`);
        return;
    }
    if (verb === 'fg') shell.running = next.replace(/ &$/, '');
    else {
        shell.jobs.push(`${next} &`);
        shell.print(`[1]+ ${next} &`);
    }
    shell.did(verb, `${verb} ${next}`);
}

function execute(shell: Shell, typed: string): void {
    const last = shell.history.at(-1) ?? '';
    const lastArgument = last.split(/\s+/).at(-1) ?? '';
    const command = typed
        .replace(/!!/g, () => last)
        .replace(/!\$/g, () => lastArgument)
        .trim();
    shell.print(shell.prompt + typed);
    if (command !== typed.trim()) shell.print(command);
    shell.set('');
    shell.recall = -1;
    if (!command) return;
    shell.history.push(command);

    const [name = '', ...args] = command.split(/\s+/);
    if (name === 'cd') {
        const target = args[0] === '-' ? shell.previous : (args[0] ?? '~');
        shell.previous = shell.cwd;
        shell.cwd = target;
    } else if (name === 'clear') shell.screen = [];
    else if (name === 'exit') shell.closed = true;
    else if (name === 'jobs') shell.print(...shell.jobs.map((entry, i) => `[${i + 1}]  ${entry}`));
    else if (name === 'fg' || name === 'bg') job(shell, name);
    else if (name === 'tmux') tmuxCommand(shell, args);
    else {
        const program = PROGRAMS.find(([pattern]) => pattern.test(command));
        if (program) {
            shell.running = command;
            shell.print(...program[1]);
        } else shell.print(...(OUTPUT.find(([pattern]) => pattern.test(command))?.[1] ?? []));
    }
}

/** The key after Ctrl+B. */
function tmuxKey(shell: Shell, key: string): void {
    const tmux = shell.tmux;
    if (!tmux) return;
    const count = tmux.windows.length;
    if (key === '%' || key === '"') {
        tmux.panes++;
        shell.did(key === '%' ? 'split-v' : 'split-h', 'Pane split');
    } else if (key === 'c') {
        tmux.window = tmux.windows.push('bash') - 1;
        shell.did('window-new', 'New window');
    } else if (key === 'n' || key === 'p') {
        tmux.window = (tmux.window + (key === 'n' ? 1 : count - 1)) % count;
        shell.did(key === 'n' ? 'window-next' : 'window-prev', `Window ${tmux.window}`);
    } else if (key === ',') shell.renaming = '';
    else if (key === 'z') {
        tmux.zoom = !tmux.zoom;
        shell.did(tmux.zoom ? 'zoom' : 'unzoom', 'Pane zoom toggled');
    } else if (key === '[') {
        tmux.copy = true;
        shell.did('copy-mode', 'Scroll mode, q to leave');
    } else if (key === 'd') {
        shell.tmux = null;
        shell.print(`[detached (from session ${tmux.name})]`);
        shell.did('detach', 'Detached');
    }
}

const wordLeft = (line: string, at: number): number => line.slice(0, at).replace(/\w*\W*$/, '').length;
const wordRight = (line: string, at: number): number => at + (/^\W*\w*/.exec(line.slice(at))?.[0].length ?? 0);

function match(shell: Shell): string {
    const query = shell.search?.query;
    if (!query) return '';
    return shell.history.filter(command => command.includes(query)).reverse()[shell.search?.skip ?? 0] ?? '';
}

function kill(shell: Shell, from: number, to: number, event: string): void {
    shell.killed = shell.line.slice(from, to);
    shell.set(shell.line.slice(0, from) + shell.line.slice(to), from);
    shell.did(event, `Cut "${shell.killed}"`);
}

function insert(shell: Shell, text: string): void {
    const { line, cursor } = shell;
    shell.set(line.slice(0, cursor) + text + line.slice(cursor), cursor + text.length);
}

type Edit = (s: Shell) => void;

const back: Edit = s => {
    s.set(s.line, wordLeft(s.line, s.cursor));
    s.did('word-back', 'Back a word');
};
const forward: Edit = s => {
    s.set(s.line, wordRight(s.line, s.cursor));
    s.did('word-forward', 'Forward a word');
};

const EDITING: Record<string, Edit> = {
    'C-a': s => {
        s.set(s.line, 0);
        s.did('line-start', 'Start of line');
    },
    'C-e': s => {
        s.set(s.line);
        s.did('line-end', 'End of line');
    },
    'A-b': back,
    'A-f': forward,
    'C-Left': back,
    'C-Right': forward,
    'C-u': s => {
        kill(s, 0, s.cursor, 'cut-start');
    },
    'C-k': s => {
        kill(s, s.cursor, s.line.length, 'cut-end');
    },
    'C-w': s => {
        kill(s, s.line.slice(0, s.cursor).replace(/\S*\s*$/, '').length, s.cursor, 'delete-word');
    },
    'A-d': s => {
        kill(s, s.cursor, wordRight(s.line, s.cursor), 'delete-next-word');
    },
    'C-y': s => {
        insert(s, s.killed);
        s.did('yank', 'Pasted back');
    },
    'A-.': s => {
        insert(s, s.history.at(-1)?.split(/\s+/).at(-1) ?? '');
        s.did('last-arg', 'Last argument inserted');
    },
    'C-l': s => {
        s.screen = [];
        s.did('clear', 'Screen cleared');
    },
    'C-c': s => {
        s.print(`${s.prompt}${s.line}^C`);
        s.set('');
    },
    'C-d': s => {
        if (s.line) return;
        s.closed = true;
        s.did('eof', 'Shell closed (EOF)');
    },
    'C-r': s => {
        s.search = { query: '', skip: 0 };
        s.did('reverse-search', 'Reverse search');
    },
    Left: s => {
        s.set(s.line, s.cursor - 1);
    },
    Right: s => {
        s.set(s.line, s.cursor + 1);
    },
    Home: s => {
        s.set(s.line, 0);
    },
    End: s => {
        s.set(s.line);
    },
    Backspace: s => {
        if (s.cursor) s.set(s.line.slice(0, s.cursor - 1) + s.line.slice(s.cursor), s.cursor - 1);
    },
    Up: s => {
        s.recall = Math.min(s.history.length - 1, s.recall + 1);
        s.set(s.history.at(-1 - s.recall) ?? '');
    },
    Down: s => {
        s.recall = Math.max(-1, s.recall - 1);
        s.set(s.recall < 0 ? '' : (s.history.at(-1 - s.recall) ?? ''));
    },
    Enter: s => {
        execute(s, s.line);
    }
};

/** Ctrl+C, Ctrl+Z and q reach whatever is in the foreground. */
function foreground(shell: Shell, key: string): void {
    if (key === 'C-c' || (key === 'q' && /^(htop|top)$/.test(shell.running))) {
        shell.print(key === 'C-c' ? '^C' : '');
        shell.running = '';
        shell.did(key === 'C-c' ? 'interrupt' : 'quit-program', 'Program ended');
    } else if (key === 'C-z') {
        shell.jobs.push(shell.running);
        shell.print(`[${shell.jobs.length}]+  Stopped  ${shell.running}`);
        shell.running = '';
        shell.did('suspend', 'Suspended');
    }
}

function searchKey(shell: Shell, key: string): void {
    const search = shell.search;
    if (!search) return;
    if (key === 'C-r') search.skip++;
    else if (key === 'Backspace') search.query = search.query.slice(0, -1);
    else if (key.length === 1 || key === 'Space') search.query += key === 'Space' ? ' ' : key;
    else {
        if (key !== 'Escape' && key !== 'C-c') shell.set(match(shell));
        shell.search = null;
        if (key === 'Enter') execute(shell, shell.line);
    }
}

function renameKey(shell: Shell, key: string): void {
    if (!shell.tmux || shell.renaming === null) return;
    if (key === 'Enter') {
        shell.tmux.windows[shell.tmux.window] = shell.renaming;
        shell.renaming = null;
        shell.did('window-rename', 'Window renamed');
    } else if (key.length === 1) shell.renaming += key;
}

function press(shell: Shell, input: string): void {
    // Shift is often still down from the previous character
    const key = input === 'S-Space' ? 'Space' : input;
    shell.note = '';
    if (shell.closed) {
        shell.closed = false;
        shell.note = 'New shell';
    } else if (shell.editor) {
        if (key === 'Enter' || key === 'Escape') shell.editor = false;
    } else if (shell.renaming !== null) renameKey(shell, key);
    else if (shell.prefix === 'C-b') {
        shell.prefix = '';
        tmuxKey(shell, key);
    } else if (shell.tmux && key === 'C-b') {
        shell.prefix = key;
        shell.note = 'tmux prefix…';
    } else if (shell.tmux?.copy) {
        if (key !== 'q') return;
        shell.tmux.copy = false;
        shell.did('copy-exit', 'Left scroll mode');
    } else if (shell.running) foreground(shell, key);
    else if (shell.prefix === 'C-x') {
        shell.prefix = '';
        if (key !== 'C-e') return;
        shell.editor = true;
        shell.did('editor', 'Command line opened in $EDITOR');
    } else if (key === 'C-x') shell.prefix = key;
    else if (shell.search) searchKey(shell, key);
    else {
        const edit = EDITING[key];
        if (edit) edit(shell);
        else if (key === 'Space') insert(shell, ' ');
        else if (key.length === 1) insert(shell, key);
    }
}

function promptLine(shell: Shell): HTMLElement {
    const input = el('div', 'vs-line');
    const prompt = shell.search ? `(reverse-i-search)'${shell.search.query}': ` : shell.prompt;
    const text = shell.search ? match(shell) : shell.line;
    const at = shell.search ? text.length : shell.cursor;
    input.append(el('span', 'sm-prompt', prompt), el('span', '', text.slice(0, at)));
    input.append(el('span', 'vs-cursor', text[at] ?? ' '), el('span', '', text.slice(at + 1)));
    return input;
}

function render(shell: Shell): Node[] {
    const panes = el('div', 'sm-panes');
    const main = el('div', 'sm-terminal');
    for (const line of shell.screen.slice(-10)) main.append(el('div', 'vs-line', line));
    if (!shell.running) main.append(promptLine(shell));
    panes.append(main);
    const count = shell.tmux && !shell.tmux.zoom ? shell.tmux.panes : 1;
    for (let i = 1; i < count; i++) panes.append(el('div', 'sm-terminal sm-dim', `pane ${i + 1}`));

    const nodes: Node[] = [panes];
    const tmux = shell.tmux;
    if (tmux) {
        const windows = tmux.windows.map((name, i) => `${i}:${name}${i === tmux.window ? '*' : ''}`);
        nodes.push(el('div', 'sm-row active', `[${tmux.name}] ${windows.join('  ')}`));
    }
    if (shell.renaming !== null) nodes.push(popup('(rename-window)', [`${shell.renaming}▏`]));
    if (shell.editor) nodes.push(popup('$EDITOR', [shell.line, '', 'Enter or Esc to save and return']));
    if (shell.closed) nodes.push(popup('Shell closed', ['Press any key to reopen']));
    return nodes;
}

const all =
    (...events: string[]) =>
    (s: Shell): boolean =>
        s.saw(...events);
const ran =
    (...patterns: RegExp[]) =>
    (s: Shell): boolean =>
        patterns.every(pattern => s.ran(pattern));
const typed =
    (line: string, cursor?: number) =>
    (s: Shell): void => {
        s.set(line, cursor);
    };
const serving = (s: Shell): void => {
    execute(s, 'npm run dev');
};
const inTmux = (s: Shell): void => {
    tmuxCommand(s, ['new', '-s', 'work']);
};
/** A task solved by running commands, typed one after the other. */
const commands = (text: string, patterns: RegExp[], ...solution: string[]): Task<Shell> =>
    task(text, solution.map(command => `${command}<Enter>`).join(''), ran(...patterns));

export const LINUX_TASKS: Record<string, Task<Shell>> = {
    'sh-1': task(
        'Jump to the start of the line, then to the end («Ctrl+A», «Ctrl+E»).',
        '<C-a><C-e>',
        all('line-start', 'line-end'),
        typed('docker compose up --build', 8)
    ),
    'sh-1b': task(
        'Move back a word, then forward a word («Alt+B», «Alt+F»).',
        '<A-b><A-f>',
        all('word-back', 'word-forward'),
        typed('git commit --amend --no-edit')
    ),
    'sh-2': task(
        'Cut the whole line from the end, then paste it back («Ctrl+U», «Ctrl+Y»).',
        '<C-u><C-y>',
        all('cut-start', 'yank'),
        typed('npm install --save-dev vitest')
    ),
    'sh-3': task(
        'Delete the word before the cursor and the word after it («Ctrl+W», «Alt+D»).',
        '<C-w><A-d>',
        all('delete-word', 'delete-next-word'),
        typed('echo one two three', 9)
    ),
    'sh-3b': task(
        'This command is long. Open it in your editor («Ctrl+X», «Ctrl+E»).',
        '<C-x><C-e>',
        all('editor'),
        typed('docker run --rm -it -v "$PWD:/app" node:24 bash')
    ),
    'sh-4': task(
        'Search your history for "mkdir" and run it again («Ctrl+R»).',
        '<C-r>mkdir<Enter>',
        s => s.saw('reverse-search') && s.ran(/^mkdir/)
    ),
    'sh-4b': commands(
        'The last command made src/components. Enter that folder by reusing its argument. Then run "systemctl restart nginx" and repeat it with sudo («!$», «sudo !!»).',
        [/^cd src\/components$/, /^sudo systemctl restart nginx$/],
        'cd !$',
        'systemctl restart nginx',
        'sudo !!'
    ),
    'sh-5': task('Clear the screen but keep what you typed («Ctrl+L»).', '<C-l>', all('clear'), typed('rg "TODO" src')),
    'sh-6': task(
        'Stop the running server, then close the shell («Ctrl+C», «Ctrl+D»).',
        '<C-c><C-d>',
        all('interrupt', 'eof'),
        serving
    ),
    'sh-6b': task(
        'Suspend the server, continue it in the background, list jobs and bring it back («Ctrl+Z», «bg», «jobs», «fg»).',
        '<C-z>bg<Enter>jobs<Enter>fg<Enter>',
        s => s.saw('suspend', 'bg', 'fg') && s.ran(/^jobs$/),
        serving
    ),
    'sh-6c': task(
        'Open the process monitor, quit it, then force kill process 812 («htop», «q», «kill -9 812»).',
        'htop<Enter>qkill -9 812<Enter>',
        s => s.saw('quit-program') && s.ran(/^kill -(9|KILL) 812$/)
    ),
    'sh-9': commands(
        'Go to your home folder, then jump back where you were.',
        [/^cd( ~)?$/, /^cd -$/],
        'cd ~',
        'cd -'
    ),
    'sh-10': commands(
        'List every file, hidden ones too, with readable sizes.',
        [/^ls -(?=\w*l)(?=\w*a)(?=\w*h)\w+/],
        'ls -lah'
    ),
    'sh-11': commands(
        'Create the nested folders a/b/c in one go, then remove a and everything in it.',
        [/^mkdir -p a\/b\/c/, /^rm -(rf|fr) a\/?$/],
        'mkdir -p a/b/c',
        'rm -rf a'
    ),
    'sh-12': commands(
        'Find all .ts files by name, then search the code for TODO.',
        [/^find .*-name ["']\*\.ts["']/, /^(rg|grep -\w*r\w*) /],
        'find . -name "*.ts"',
        'rg "TODO"'
    ),
    'sh-13': task(
        'Follow app.log live, stop, then show its last 100 lines.',
        'tail -f app.log<Enter><C-c>tail -n 100 app.log<Enter>',
        s => s.saw('interrupt') && s.ran(/^tail -n ?100 app\.log/)
    ),
    'sh-14': commands(
        'Check free disk space, then the size of everything in this folder.',
        [/^df -\w*h/, /^du -(?=\w*s)(?=\w*h)\w+ \*/],
        'df -h',
        'du -sh *'
    ),
    'sh-15': commands(
        'Make a symbolic link called current that points to releases/v2.',
        [/^ln -s\w* releases\/v2\/? current$/],
        'ln -s releases/v2 current'
    ),
    'sh-16': commands(
        'Pack the folder src into out.tar.gz, then extract it.',
        [/^tar -(?=\w*c)(?=\w*z)\w*f out\.tar\.gz src/, /^tar -(?=\w*x)\w*f out\.tar\.gz/],
        'tar -czvf out.tar.gz src/',
        'tar -xzvf out.tar.gz'
    ),
    'sh-17': commands(
        'Write "a" into log.txt, append "b", then run a build and only test if it succeeds (npm run build, npm test).',
        [/(^|[^>])> ?log\.txt/, />> ?log\.txt/, /^npm run build && npm (run )?test/],
        'echo a > log.txt',
        'echo b >> log.txt',
        'npm run build && npm test'
    ),
    'sh-18': commands(
        'Make deploy.sh executable and lock ~/.ssh/id_ed25519 to you alone.',
        [/^chmod (\+x|u\+x|755) deploy\.sh/, /^chmod 600 ~\/\.ssh\/id_ed25519/],
        'chmod +x deploy.sh',
        'chmod 600 ~/.ssh/id_ed25519'
    ),
    'sh-19': commands(
        'Using numbers: give app.sh rwx for you and r-x for others, and notes.txt rw for you and read for others.',
        [/^chmod 755 app\.sh/, /^chmod 644 notes\.txt/],
        'chmod 755 app.sh',
        'chmod 644 notes.txt'
    ),
    'sh-20': task(
        'Check the nginx service, restart it, then follow its logs.',
        'systemctl status nginx<Enter>systemctl restart nginx<Enter>journalctl -u nginx -f<Enter>',
        ran(
            /^(sudo )?systemctl status nginx/,
            /^(sudo )?systemctl restart nginx/,
            /^(sudo )?journalctl (-u nginx -f|-fu nginx|-f -u nginx)/
        )
    ),
    'sh-21': commands(
        'List the listening ports, then look at the response headers of localhost:3000.',
        [/^(sudo )?(ss -\w*l\w*|lsof -i)/, /^curl -\w*I\w* /],
        'ss -tulnp',
        'curl -I http://localhost:3000'
    ),
    'sh-22': commands(
        'Forward your port 8080 to port 80 on user@host over SSH.',
        [/^ssh -L 8080:localhost:80 user@host/],
        'ssh -L 8080:localhost:80 user@host'
    ),
    'sh-23': task(
        'Start a tmux session called dev, detach, list the sessions and attach again.',
        'tmux new -s dev<Enter><C-b>dtmux ls<Enter>tmux attach -t dev<Enter>',
        s => s.saw('tmux-new', 'detach', 'tmux-attach') && s.ran(/^tmux ls/)
    ),
    'sh-7': task(
        'Split the pane side by side, then top and bottom («Prefix %», «Prefix "»; prefix is Ctrl+B).',
        '<C-b>%<C-b>"',
        all('split-v', 'split-h'),
        inTmux
    ),
    'sh-24': task(
        'Make a new tmux window, go to the next and previous one, and rename it api («Prefix c», «n», «p», «,»).',
        '<C-b>c<C-b>n<C-b>p<C-b>,api<Enter>',
        all('window-new', 'window-next', 'window-prev', 'window-rename'),
        inTmux
    ),
    'sh-25': task(
        'Zoom the pane and unzoom it, then enter scroll mode and leave it («Prefix z», «Prefix [», «q»).',
        '<C-b>z<C-b>z<C-b>[q',
        all('zoom', 'unzoom', 'copy-mode', 'copy-exit'),
        inTmux
    ),
    'sh-8': task('Detach from tmux and leave it running («Prefix d»).', '<C-b>d', all('detach'), inTmux)
};

export const LINUX_KIT: Kit = makeKit({
    name: 'Terminal practice',
    help: 'Hold § (left of 1) as Ctrl for Ctrl+W and other keys the browser keeps',
    standIn: 'C',
    tasks: LINUX_TASKS,
    create: () => new Shell(),
    press,
    render,
    idle: s => !s.line && !s.search && !s.tmux?.copy && s.renaming === null,
    claims: () => false
});
