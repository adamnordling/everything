/** Every clickable Gemini CLI choice: settings.json, and the command rules in policies/setup.toml. */

import type { Notes } from './notes';

/** A settings.json value, addressed by its dotted path. */
type Setting = readonly [path: string, value: unknown];

export interface Choice {
    /** The settings.json path, such as `general.defaultApprovalMode`. */
    id: string;
    help: string;
    /** First entry leaves the key out, so Gemini CLI's own default applies. */
    values: [value: string, label: string][];
    /** The value is JSON (a number, boolean or list), not text. */
    raw?: boolean;
    note: Notes;
}

export const CHOICES: Choice[] = [
    {
        id: 'general.defaultApprovalMode',
        help: 'How new sessions treat tool calls. Plan is read-only until you approve a plan.',
        values: [
            ['', 'Default'],
            ['default', 'Ask every time'],
            ['auto_edit', 'Accept edits'],
            ['plan', 'Plan first']
        ],
        note: {
            pro: 'Accept edits is the closest to Claude Code’s auto mode: file edits go through, but shell commands still need your OK. Plan first stops wrong turns before anything changes.',
            con: 'Ask every time means many prompts. Plan first adds a step to small edits. YOLO (approve everything) can only be started from the command line, and is blocked below if you tick it.'
        }
    },
    {
        id: 'billing.overageStrategy',
        help: 'What happens when your quota runs out and you have AI credits.',
        values: [
            ['', 'Default'],
            ['ask', 'Ask'],
            ['always', 'Always use credits'],
            ['never', 'Never use credits']
        ],
        note: {
            pro: 'Never means you cannot be charged by accident when the free or plan limit ends. Ask lets you decide each time.',
            con: 'Never stops the work when the limit is reached, and Always can spend credits during a long unattended task.'
        }
    },
    {
        id: 'general.sessionRetention.maxAge',
        help: 'How long saved sessions stay on disk before they are deleted. Gemini CLI keeps 30 days.',
        values: [
            ['', 'Default'],
            ['7d', '7 days'],
            ['90d', '90 days'],
            ['180d', '180 days'],
            ['365d', '1 year']
        ],
        note: {
            pro: 'Longer lets you resume and search old sessions.',
            con: 'Longer keeps more of your conversations, including anything you typed or pasted, on disk. Shorter deletes old sessions for good.'
        }
    },
    {
        id: 'model.compressionThreshold',
        help: 'How full the context gets before Gemini CLI summarises the conversation.',
        raw: true,
        values: [
            ['', 'Default (50%)'],
            ['0.3', '30%'],
            ['0.4', '40%'],
            ['0.5', '50%'],
            ['0.7', '70%']
        ],
        note: {
            pro: 'Lower keeps the context small, so each message costs less and sessions last longer.',
            con: 'Each summary costs a request and loses detail, and a lower value does it more often. Needs a restart.'
        }
    },
    {
        id: 'model.maxSessionTurns',
        help: 'The most turns kept in one session.',
        raw: true,
        values: [
            ['', 'Unlimited'],
            ['20', '20'],
            ['50', '50'],
            ['100', '100']
        ],
        note: {
            pro: 'A cap stops a session that has drifted from running up a large bill of requests.',
            con: 'A long task can hit the cap and stop in the middle, and the session has to be restarted.'
        }
    },
    {
        id: 'tools.sandbox',
        help: 'Runs the whole CLI inside a container or the Windows sandbox, so commands cannot touch the rest of your machine.',
        values: [
            ['', 'Off'],
            ['docker', 'Docker'],
            ['podman', 'Podman'],
            ['windows-native', 'Windows native']
        ],
        note: {
            pro: 'A wrong command can only damage what is inside the sandbox. This is the strongest protection on this page.',
            con: 'Docker or Podman must be installed, startup is slower, and tools on your machine are not available inside. Needs a restart.'
        }
    },
    {
        id: 'tools.sandboxNetworkAccess',
        help: 'Whether the sandbox can use the network. Only matters when a sandbox is on.',
        raw: true,
        values: [
            ['', 'Default (blocked)'],
            ['false', 'Blocked'],
            ['true', 'Allowed']
        ],
        note: {
            pro: 'Blocked means a command cannot download or upload anything.',
            con: 'Installing packages or calling an API from a command then fails.'
        }
    },
    {
        id: 'ui.inlineThinkingMode',
        help: 'Whether the model’s thinking is shown in the chat.',
        values: [
            ['', 'Default'],
            ['off', 'Hidden'],
            ['full', 'Shown']
        ],
        note: {
            pro: 'Shown lets you see why it chose an approach, so you can stop a wrong one early.',
            con: 'More text to read. Hidden gives a quieter screen but you cannot see the reasoning.'
        }
    },
    {
        id: 'ui.loadingPhrases',
        help: 'What is shown while Gemini CLI works.',
        values: [
            ['', 'Default'],
            ['off', 'Nothing'],
            ['tips', 'Tips'],
            ['witty', 'Jokes'],
            ['all', 'Both']
        ],
        note: {
            pro: 'Nothing is the quietest. Purely cosmetic: no effect on speed or tokens.',
            con: 'You miss the hints that tips give about features.'
        }
    },
    {
        id: 'ui.errorVerbosity',
        help: 'Whether errors the CLI recovers from by itself are shown.',
        values: [
            ['', 'Default'],
            ['low', 'Hide recovered errors'],
            ['full', 'Show everything']
        ],
        note: {
            pro: 'Hiding keeps the screen to what matters. Showing everything helps when something keeps going wrong.',
            con: 'Hidden errors, such as repeated retries, can explain slow replies and you will not see them.'
        }
    },
    {
        id: 'general.notificationMethod',
        help: 'How Gemini CLI gets your attention in the terminal.',
        values: [
            ['', 'Default'],
            ['auto', 'Automatic'],
            ['osc9', 'Desktop notification (OSC 9)'],
            ['osc777', 'Desktop notification (OSC 777)'],
            ['bell', 'Terminal bell']
        ],
        note: {
            pro: 'Pick the one your terminal supports, so notifications actually reach you.',
            con: 'A terminal that ignores the method shows nothing. Only matters when Notifications is on below.'
        }
    },
    {
        id: 'general.preferredEditor',
        help: 'The editor Gemini CLI opens files in. Unset uses $VISUAL or $EDITOR.',
        values: [
            ['', 'System default'],
            ['vscode', 'VS Code'],
            ['cursor', 'Cursor'],
            ['zed', 'Zed'],
            ['windsurf', 'Windsurf'],
            ['antigravity', 'Antigravity'],
            ['vim', 'Vim'],
            ['neovim', 'Neovim']
        ],
        note: {
            pro: 'Files and diffs open in your own editor, with its shortcuts.',
            con: 'The editor must be installed and on your PATH, or opening a file does nothing.'
        }
    },
    {
        id: 'context.fileName',
        help: 'Which instructions files Gemini CLI reads. By default only GEMINI.md.',
        raw: true,
        values: [
            ['', 'GEMINI.md'],
            ['["GEMINI.md","AGENTS.md"]', 'GEMINI.md and AGENTS.md'],
            ['["AGENTS.md"]', 'AGENTS.md only']
        ],
        note: {
            pro: 'Reading AGENTS.md lets one instructions file serve Codex and Gemini CLI in the same project.',
            con: 'If both files exist, both are sent with every request, so repeated rules cost tokens twice.'
        }
    }
];

export interface Toggle {
    id: string;
    group: string;
    label: string;
    help: string;
    set: Setting[];
    note: Notes;
}

export const TOGGLES: Toggle[] = [
    {
        id: 'no-subagents',
        group: 'Behaviour',
        label: 'No subagents',
        help: 'Gemini CLI cannot hand parts of a task to helper agents.',
        set: [['experimental.enableAgents', false]],
        note: {
            pro: 'Removes the helper-agent tools from every request, and nothing runs in the background using your quota.',
            con: 'Big tasks cannot be split up, so they take longer. Needs a restart.'
        }
    },
    {
        id: 'no-todos',
        group: 'Behaviour',
        label: 'No to-do list tool',
        help: 'Gemini CLI does not keep a visible task list while it works.',
        set: [['useWriteTodos', false]],
        note: {
            pro: 'One tool less in every request, and no extra calls to update the list.',
            con: 'On a long task you cannot see which steps are done and which are left.'
        }
    },
    {
        id: 'no-narration',
        group: 'Behaviour',
        label: 'No progress narration',
        help: 'Turns off the topic and progress updates Gemini CLI writes while it works.',
        set: [['general.topicUpdateNarration', false]],
        note: {
            pro: 'Less text between steps, and fewer tokens spent describing what it is about to do.',
            con: 'You see less of what it is doing while a long task runs.'
        }
    },
    {
        id: 'no-context-tree',
        group: 'Behaviour',
        label: 'No directory tree in the first request',
        help: 'The first message does not include a listing of your project folders.',
        set: [['context.includeDirectoryTree', false]],
        note: {
            pro: 'Saves tokens at the start of every session, most in a large project.',
            con: 'Gemini starts without knowing your layout, so it searches for files itself.'
        }
    },
    {
        id: 'auto-memory',
        group: 'Behaviour',
        label: 'Automatic memory',
        help: 'Gemini CLI learns from sessions in the background and proposes notes and skills. Changes are held for your review.',
        set: [['experimental.autoMemory', true]],
        note: {
            pro: 'It remembers your preferences, so you explain them less often. Nothing is saved without you reviewing it. This is like Claude Code’s auto memory.',
            con: 'It spends some requests in the background, and the feature is marked experimental. Needs a restart.'
        }
    },
    {
        id: 'checkpoints',
        group: 'Behaviour',
        label: 'Checkpoints',
        help: 'Saves a restore point before files are changed, so you can go back.',
        set: [['general.checkpointing.enabled', true]],
        note: {
            pro: 'A bad edit can be undone even if your project is not in git.',
            con: 'Uses disk space, and a restore point only covers what Gemini CLI itself changed. Needs a restart.'
        }
    },
    {
        id: 'vim-mode',
        group: 'Terminal',
        label: 'Vim keys in the prompt',
        help: 'The prompt box uses Vim key bindings.',
        set: [['general.vimMode', true]],
        note: {
            pro: 'Editing a prompt is fast if you already use Vim.',
            con: 'If you do not know Vim, keys act as commands (press i to type), which is confusing.'
        }
    },
    {
        id: 'notify',
        group: 'Terminal',
        label: 'Notifications',
        help: 'Tells you when Gemini CLI needs approval or has finished.',
        set: [['general.enableNotifications', true]],
        note: {
            pro: 'You can look away while a long task runs and get pinged when it needs you.',
            con: 'A ping can interrupt other work. Which kind you get depends on your terminal.'
        }
    },
    {
        id: 'footer-context',
        group: 'Terminal',
        label: 'Show context used in the footer',
        help: 'The footer shows the model and how full the context is. This is the nearest thing to a status line here: Gemini CLI has no status line script.',
        set: [['ui.footer.hideContextPercentage', false]],
        note: {
            pro: 'You see at a glance when a session is getting full, so you can start a new one before quality drops.',
            con: 'One more number on screen. The footer cannot show your quota or time to reset, which a Claude Code status line can.'
        }
    },
    {
        id: 'model-in-chat',
        group: 'Terminal',
        label: 'Show the model on each reply',
        help: 'The model name is printed above every answer.',
        set: [['ui.showModelInfoInChat', true]],
        note: {
            pro: 'Gemini CLI can switch between a Pro and a Flash model by itself, and this shows which one answered.',
            con: 'A line more on every reply.'
        }
    },
    {
        id: 'alt-buffer',
        group: 'Terminal',
        label: 'Alternate screen',
        help: 'Draws in a separate screen that keeps your shell history intact.',
        set: [['ui.useAlternateBuffer', true]],
        note: {
            pro: 'Less flicker, and your terminal’s scrollback is untouched afterwards.',
            con: 'Scrolling and copying work differently inside it. Needs a restart.'
        }
    },
    {
        id: 'no-tips',
        group: 'Terminal',
        label: 'No tips',
        help: 'Hides the tips shown on screen.',
        set: [['ui.hideTips', true]],
        note: {
            pro: 'A quieter screen. Purely cosmetic: no effect on speed or tokens.',
            con: 'You miss hints about features you may not know.'
        }
    },
    {
        id: 'no-banner',
        group: 'Terminal',
        label: 'No startup banner',
        help: 'Hides the logo at the top.',
        set: [['ui.hideBanner', true]],
        note: {
            pro: 'More room on screen. No effect on speed or tokens.',
            con: 'None worth mentioning.'
        }
    },
    {
        id: 'no-spinner',
        group: 'Terminal',
        label: 'No spinner',
        help: 'Hides the spinner shown while Gemini CLI works.',
        set: [['ui.showSpinner', false]],
        note: {
            pro: 'Calmer on the eyes and better if you are sensitive to motion. No effect on speed or tokens.',
            con: 'A slow step can look frozen.'
        }
    },
    {
        id: 'no-usage-stats',
        group: 'Privacy',
        label: 'No usage statistics',
        help: 'Stops Gemini CLI collecting usage statistics, and keeps telemetry off.',
        set: [
            ['privacy.usageStatisticsEnabled', false],
            ['telemetry.enabled', false]
        ],
        note: {
            pro: 'Nothing about how you use the CLI is sent for statistics.',
            con: 'Google sees less about what works for you. It does not stop the model requests themselves, and your prompts still go to Google.'
        }
    },
    {
        id: 'hide-identity',
        group: 'Privacy',
        label: 'Hide my login on screen',
        help: 'The email you signed in with is not shown.',
        set: [['ui.showUserIdentity', false]],
        note: {
            pro: 'Safe to screen-share or record without showing your address.',
            con: 'You cannot see which account is active, which matters if you use more than one.'
        }
    },
    {
        id: 'no-auto-update',
        group: 'Privacy',
        label: 'No automatic updates',
        help: 'Gemini CLI does not update itself or tell you about updates.',
        set: [
            ['general.enableAutoUpdate', false],
            ['general.enableAutoUpdateNotification', false]
        ],
        note: {
            pro: 'A new release cannot change behaviour in the middle of a project.',
            con: 'You stay on an old version, with its bugs, until you update by hand.'
        }
    },
    {
        id: 'no-yolo',
        group: 'Safety',
        label: 'Disable YOLO mode',
        help: 'security.disableYoloMode: nobody can start the mode that approves every tool call.',
        set: [['security.disableYoloMode', true]],
        note: {
            pro: 'A rushed flag on the command line cannot remove all your guards.',
            con: 'You cannot run it fully hands-off, even inside a safe container. Needs a restart.'
        }
    },
    {
        id: 'no-always-allow',
        group: 'Safety',
        label: 'No “always allow”',
        help: 'The approval prompt no longer offers to allow a tool for good.',
        set: [['security.disableAlwaysAllow', true]],
        note: {
            pro: 'You cannot approve something for the whole session by one click, so every risky call is judged on its own.',
            con: 'More prompts for commands you run all the time. Needs a restart.'
        }
    },
    {
        id: 'redact-env',
        group: 'Safety',
        label: 'Hide secrets in environment variables',
        help: 'Variables that look like keys, tokens or passwords are not passed to the commands Gemini CLI runs.',
        set: [['security.environmentVariableRedaction.enabled', true]],
        note: {
            pro: 'A command, or a script Gemini writes, cannot read or print your API keys. This is the nearest thing to blocking secret files.',
            con: 'A command that needs one of those variables will not find it. It does not stop Gemini reading .env files in your project. Needs a restart.'
        }
    },
    {
        id: 'no-git-extensions',
        group: 'Safety',
        label: 'No extensions from git',
        help: 'Extensions cannot be installed or loaded from a git repository.',
        set: [['security.blockGitExtensions', true]],
        note: {
            pro: 'An extension is code that runs with your permissions, so this stops one being pulled in from a repository by accident.',
            con: 'Extensions that are only published as git repositories cannot be used. Needs a restart.'
        }
    }
];

export interface Block {
    id: string;
    label: string;
    help: string;
    decision: 'allow' | 'ask_user' | 'deny';
    /** A command is matched when it starts with one of these. A trailing space keeps `go ` from matching `gofmt`. */
    prefixes: string[];
    note: Notes;
}

/** A higher number wins, so a refusal beats a prompt, and a prompt beats an allow. */
const PRIORITY = { allow: 100, ask_user: 200, deny: 300 } as const;

export const BLOCKS: Block[] = [
    {
        id: 'git-write',
        label: 'No git changes',
        help: 'Gemini CLI can read history but not commit, push or rewrite it.',
        decision: 'deny',
        prefixes: [
            'git add',
            'git commit',
            'git push',
            'git pull',
            'git fetch',
            'git reset',
            'git rebase',
            'git merge',
            'git cherry-pick',
            'git clean',
            'git checkout',
            'git switch',
            'git restore',
            'git stash',
            'git branch -D',
            'git branch -d'
        ],
        note: {
            pro: 'You decide exactly what enters your history, and nothing is pushed or reset by accident.',
            con: 'Gemini CLI cannot save work for you, even a tiny fix. How commands chained with && are checked is not fully documented, so test it once.'
        }
    },
    {
        id: 'ask-delete',
        label: 'Ask before deleting',
        help: 'rm, rmdir, unlink, del, rd, erase, Remove-Item and git rm always prompt you.',
        decision: 'ask_user',
        prefixes: ['rm ', 'rmdir ', 'unlink ', 'del ', 'rd ', 'erase ', 'Remove-Item ', 'git rm '],
        note: {
            pro: 'Gemini CLI must ask before removing files, so a wrong delete is caught by you first.',
            con: 'More confirmation prompts when it tidies up many files. In a non-interactive run a prompt counts as a refusal.'
        }
    },
    {
        id: 'recursive-delete',
        label: 'No recursive delete',
        help: 'Refuses rm -rf and rm -fr. Other ways to delete still work.',
        decision: 'deny',
        prefixes: ['rm -rf', 'rm -fr'],
        note: {
            pro: 'Blocks the command that erases a whole folder in one go. One wrong path can destroy a project.',
            con: 'Gemini CLI cannot clear out a folder itself. Other spellings, such as rm -r -f, are not matched.'
        }
    },
    {
        id: 'windows-delete',
        label: 'Block Windows delete commands',
        help: 'del, rd, erase and Remove-Item are refused outright.',
        decision: 'deny',
        prefixes: ['del ', 'rd ', 'erase ', 'Remove-Item ', 'ri '],
        note: {
            pro: 'Closes the Windows ways of erasing files, so a wrong path cannot delete anything.',
            con: 'Gemini CLI cannot clean up files itself. Only commands that start with these words are matched.'
        }
    },
    {
        id: 'js-tools',
        label: 'No JavaScript tools',
        help: 'No npm, npx, pnpm, yarn, bun, eslint or tsc. You run the checks yourself.',
        decision: 'deny',
        prefixes: ['npm ', 'npx ', 'pnpm ', 'yarn ', 'bun ', 'eslint ', 'tsc '],
        note: {
            pro: 'Nothing downloads or changes unexpectedly, and replies finish sooner without long test output.',
            con: 'Gemini CLI cannot test its own work, so mistakes reach you first. The Context7 server is started by Gemini CLI itself, so it still works.'
        }
    },
    {
        id: 'python-tools',
        label: 'No Python tools',
        help: 'No uv, pip, pytest, ruff or mypy.',
        decision: 'deny',
        prefixes: ['uv ', 'pip ', 'pytest ', 'ruff ', 'mypy '],
        note: {
            pro: 'Only matters in Python projects. Gemini CLI never changes your Python setup on its own, and tasks finish sooner.',
            con: 'It cannot see its own errors, so bugs a test run would have caught reach you. Pointless if you do not use Python.'
        }
    },
    {
        id: 'native-tools',
        label: 'No Rust and Go tools',
        help: 'No cargo or go.',
        decision: 'deny',
        prefixes: ['cargo ', 'go '],
        note: {
            pro: 'Only matters in Rust or Go projects. Stops builds and downloads you did not choose, and skips slow compiler output.',
            con: 'Gemini CLI cannot compile to see if its change builds, so errors reach you first.'
        }
    },
    {
        id: 'allow-git-read',
        label: 'Allow read-only git',
        help: 'git status, diff, log and show run without asking.',
        decision: 'allow',
        prefixes: ['git status', 'git diff', 'git log', 'git show'],
        note: {
            pro: 'Gemini CLI can check what changed without asking every time, so you click fewer prompts.',
            con: 'In a large repository a big diff or log is pulled into the context and uses tokens. The match is on the start of the command, so git diff --output=file would also pass.'
        }
    }
];

export interface Profile {
    label: string;
    help: string;
    choices: Record<string, string>;
    toggles: string[];
    blocks: string[];
}

export const PROFILES: Profile[] = [
    {
        label: 'My pick',
        help: 'Mirrors my Claude Code setup: accepts edits but asks for commands, stays quiet and private, and never touches git or the JavaScript, Python and Rust or Go tools.',
        choices: {
            'general.defaultApprovalMode': 'auto_edit',
            'general.sessionRetention.maxAge': '180d',
            'general.preferredEditor': 'zed'
        },
        toggles: [
            'no-context-tree',
            'no-narration',
            'auto-memory',
            'footer-context',
            'no-tips',
            'no-spinner',
            'no-usage-stats',
            'no-yolo',
            'redact-env'
        ],
        blocks: ['allow-git-read', 'git-write', 'windows-delete', 'js-tools', 'python-tools', 'native-tools']
    },
    {
        label: 'Safe start',
        help: 'For a first setup: Gemini CLI keeps its normal behaviour but asks before deleting, refuses rm -rf and hides secrets from commands.',
        choices: {},
        toggles: ['no-yolo', 'redact-env'],
        blocks: ['ask-delete', 'recursive-delete']
    },
    {
        label: 'Careful',
        help: 'For work code: plan first, restore points, no git changes, no “always allow”.',
        choices: { 'general.defaultApprovalMode': 'plan' },
        toggles: ['checkpoints', 'no-yolo', 'no-always-allow', 'redact-env', 'no-git-extensions'],
        blocks: ['git-write', 'ask-delete', 'recursive-delete']
    },
    {
        label: 'Private',
        help: 'No usage statistics, identity on screen or automatic updates, and short-lived sessions.',
        choices: { 'general.sessionRetention.maxAge': '7d' },
        toggles: ['no-usage-stats', 'hide-identity', 'no-auto-update', 'no-yolo', 'redact-env'],
        blocks: ['ask-delete', 'recursive-delete']
    },
    {
        label: 'Lean context',
        help: 'Fewer tools and less up-front text in the context, so sessions cost less and last longer.',
        choices: { 'model.compressionThreshold': '0.4' },
        toggles: ['no-context-tree', 'no-subagents', 'no-todos', 'no-narration'],
        blocks: ['ask-delete', 'recursive-delete']
    },
    {
        label: 'Gemini CLI defaults',
        help: 'Sets nothing, so Gemini CLI behaves as it ships.',
        choices: {},
        toggles: [],
        blocks: []
    }
];

export type Ctx7 = 'mcp' | 'none';

function setPath(root: Record<string, unknown>, path: string, value: unknown): void {
    const keys = path.split('.');
    const last = keys.pop() as string;
    let node = root;
    for (const key of keys) {
        const next = node[key];
        node = typeof next === 'object' && next !== null ? (next as Record<string, unknown>) : (node[key] = {});
    }
    node[last] = value;
}

export function buildSettings(choices: Record<string, string>, toggles: readonly string[], ctx7: Ctx7): string {
    const root: Record<string, unknown> = {};
    for (const c of CHOICES) {
        const value = choices[c.id];
        if (value) setPath(root, c.id, c.raw ? (JSON.parse(value) as unknown) : value);
    }
    for (const t of TOGGLES) if (toggles.includes(t.id)) for (const [path, value] of t.set) setPath(root, path, value);
    if (ctx7 === 'mcp') {
        setPath(root, 'mcpServers.context7', { command: 'npx', args: ['-y', '@upstash/context7-mcp'] });
    }
    return `${JSON.stringify(root, null, 2)}\n`;
}

/** The policy file: one `[[rule]]` per checked block. */
export function buildPolicy(blocks: readonly string[]): string {
    return BLOCKS.filter(b => blocks.includes(b.id))
        .map(b =>
            [
                '[[rule]]',
                'toolName = "run_shell_command"',
                `commandPrefix = [${b.prefixes.map(p => JSON.stringify(p)).join(', ')}]`,
                `decision = "${b.decision}"`,
                `priority = ${PRIORITY[b.decision]}`,
                ...(b.decision === 'deny'
                    ? [`denyMessage = ${JSON.stringify(`${b.label}: ask the user to run this themselves.`)}`]
                    : [])
            ].join('\n')
        )
        .join('\n\n');
}
