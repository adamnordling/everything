/** Every clickable Codex choice: config.toml settings, and the command rules in rules/setup.rules. */

import type { Notes } from './notes';

/** A config.toml line: the table it sits in (empty for the top level), its key and its TOML value. */
type Entry = readonly [table: string, key: string, value: string];

const on = (table: string, key: string): Entry => [table, key, 'true'];
const off = (table: string, key: string): Entry => [table, key, 'false'];

export interface Choice {
    /** The config.toml key. A dot puts it in a table, as in `tui.theme`. */
    id: string;
    help: string;
    /** First entry leaves the key out, so Codex's own default applies. */
    values: [value: string, label: string][];
    /** Numbers and booleans are written without quotes. */
    raw?: boolean;
    note: Notes;
}

export const CHOICES: Choice[] = [
    {
        id: 'model_reasoning_effort',
        help: 'How hard Codex thinks. Higher is slower and costs more. Pick the model itself inside Codex with /model.',
        values: [
            ['', 'Default'],
            ['low', 'Low'],
            ['medium', 'Medium'],
            ['high', 'High'],
            ['xhigh', 'Extra high']
        ],
        note: {
            pro: 'Medium is a good balance: faster answers and less usage than high.',
            con: 'Lower effort can miss subtle bugs on hard tasks. Higher is slower and uses more of your limit. Which levels exist depends on the model.'
        }
    },
    {
        id: 'model_reasoning_summary',
        help: 'How much of its thinking Codex summarises for you.',
        values: [
            ['', 'Default'],
            ['auto', 'Automatic'],
            ['concise', 'Concise'],
            ['detailed', 'Detailed'],
            ['none', 'None']
        ],
        note: {
            pro: 'Detailed shows why Codex chose an approach, so you can stop a wrong one early. None keeps the screen quiet.',
            con: 'Detailed is more text to read. None hides the reasoning you could have used to catch a mistake.'
        }
    },
    {
        id: 'model_verbosity',
        help: 'How long the answers are.',
        values: [
            ['', 'Default'],
            ['low', 'Low'],
            ['medium', 'Medium'],
            ['high', 'High']
        ],
        note: {
            pro: 'Low gives short answers, which are quicker to read and use fewer output tokens.',
            con: 'Short answers can leave out the explanation you wanted. Only some models support this.'
        }
    },
    {
        id: 'approval_policy',
        help: 'When Codex stops to ask you. on-request: it works inside the sandbox and asks when it needs more. never: it does not ask.',
        values: [
            ['', 'Default'],
            ['on-request', 'Ask when needed'],
            ['never', 'Never ask']
        ],
        note: {
            pro: 'Asking when needed keeps you in control of anything that leaves the sandbox, such as network access or edits outside the project.',
            con: 'More prompts, which slow long tasks. Never ask is quiet, but anything the sandbox blocks just fails, and with a full-access sandbox nothing stops a bad command.'
        }
    },
    {
        id: 'approvals_reviewer',
        help: 'Who answers the approval requests: you, or an automatic reviewer.',
        values: [
            ['', 'Default'],
            ['user', 'You'],
            ['auto_review', 'Automatic review']
        ],
        note: {
            pro: 'Automatic review is the nearest thing to Claude Code’s auto mode: routine requests are handled for you, so you click far fewer prompts.',
            con: 'A model, not you, decides on those requests, and each one costs an extra request. Keep it on You if you want to see every escalation.'
        }
    },
    {
        id: 'sandbox_mode',
        help: 'What commands may touch. read-only is the safest, danger-full-access removes the sandbox.',
        values: [
            ['', 'Default'],
            ['read-only', 'Read-only'],
            ['workspace-write', 'Project folder'],
            ['danger-full-access', 'No sandbox']
        ],
        note: {
            pro: 'Project folder lets Codex edit your project and nothing else, which is the same idea as Claude Code’s “no writes outside the project”.',
            con: 'Read-only cannot change files without asking. No sandbox lets a command touch your whole machine, so only use it in a throwaway container.'
        }
    },
    {
        id: 'sandbox_workspace_write.network_access',
        help: 'Whether commands in the project-folder sandbox can use the network.',
        raw: true,
        values: [
            ['', 'Default'],
            ['false', 'Blocked'],
            ['true', 'Allowed']
        ],
        note: {
            pro: 'Blocked means a command cannot download or upload anything, so nothing leaks out and no unexpected package is installed.',
            con: 'Blocked commands that need the network, like installing packages or calling an API, fail or need your approval. Only applies to the project-folder sandbox.'
        }
    },
    {
        id: 'windows.sandbox',
        help: 'The sandbox Codex uses on Windows. Ignored elsewhere.',
        values: [
            ['', 'Default'],
            ['elevated', 'Elevated'],
            ['unelevated', 'Unelevated'],
            ['mxc', 'MXC']
        ],
        note: {
            pro: 'Elevated sets the sandbox up with administrator rights once, which gives it stronger isolation.',
            con: 'It needs the administrator prompt. Unelevated works without one but isolates less. Only matters on Windows.'
        }
    },
    {
        id: 'shell_environment_policy.inherit',
        help: 'Which environment variables the commands Codex runs can see.',
        values: [
            ['', 'Default'],
            ['all', 'Everything'],
            ['core', 'Basic ones only'],
            ['none', 'Nothing']
        ],
        note: {
            pro: 'Basic only hides your API keys and tokens from commands, so nothing Codex runs can read or print them.',
            con: 'A command that needs a variable you set, like a token or a custom path, will not find it. Nothing is the strictest and can break most commands.'
        }
    },
    {
        id: 'web_search',
        help: 'cached uses stored results, indexed searches an index, live fetches fresh pages.',
        values: [
            ['', 'Default'],
            ['disabled', 'Off'],
            ['cached', 'Cached'],
            ['indexed', 'Indexed'],
            ['live', 'Live']
        ],
        note: {
            pro: 'Cached or off keeps outside text away from Codex, which is safer against instructions hidden in web pages. Off also saves tokens.',
            con: 'Cached results can be old. Live is current but pulls untrusted web content into the conversation. Off means no lookups at all.'
        }
    },
    {
        id: 'model_post_turn_compact_threshold_percent',
        help: 'Summarises the conversation after a reply once this much of the context is used.',
        raw: true,
        values: [
            ['', 'Off'],
            ['70', '70%'],
            ['80', '80%'],
            ['90', '90%']
        ],
        note: {
            pro: 'The chat is shrunk between replies, not in the middle of one, so long sessions keep going and cost less per message.',
            con: 'Each summary costs a request and loses detail. Codex also compacts on its own near the limit, so Off is fine for most work.'
        }
    },
    {
        id: 'agents.max_concurrent_threads_per_session',
        help: 'How many helper agents can run at the same time.',
        raw: true,
        values: [
            ['', 'Default'],
            ['1', '1'],
            ['2', '2'],
            ['4', '4'],
            ['8', '8']
        ],
        note: {
            pro: 'Fewer at once uses less of your limit and keeps the output easy to follow.',
            con: 'Big tasks that split into parts finish slower. It does nothing if helper agents are switched off.'
        }
    },
    {
        id: 'cli_auth_credentials_store',
        help: 'Where your Codex login is kept.',
        values: [
            ['', 'Default'],
            ['file', 'File in ~/.codex'],
            ['keyring', 'System keychain'],
            ['auto', 'Keychain if possible'],
            ['ephemeral', 'Memory only']
        ],
        note: {
            pro: 'The keychain keeps the login out of a plain file that any program you run could read. Memory only leaves nothing on disk.',
            con: 'Memory only means you sign in every time. Keychain can fail on a server or container without one.'
        }
    },
    {
        id: 'tui.notification_method',
        help: 'How Codex gets your attention in the terminal.',
        values: [
            ['', 'Default'],
            ['auto', 'Automatic'],
            ['osc9', 'Desktop notification'],
            ['bel', 'Terminal bell']
        ],
        note: {
            pro: 'Pick the one your terminal supports, so notifications actually reach you.',
            con: 'A terminal that ignores desktop notifications shows nothing. Only matters when Notifications is on below.'
        }
    },
    {
        id: 'tui.notification_condition',
        help: 'When a notification is sent.',
        values: [
            ['', 'Default'],
            ['unfocused', 'Only when the terminal is in the background'],
            ['always', 'Always']
        ],
        note: {
            pro: 'In the background only means no pings while you are watching the screen.',
            con: 'Always gets noisy. Only matters when Notifications is on below.'
        }
    },
    {
        id: 'tui.alternate_screen',
        help: 'Whether Codex takes over the whole terminal window or draws inside your scrollback.',
        values: [
            ['', 'Default'],
            ['auto', 'Automatic'],
            ['always', 'Always'],
            ['never', 'Never']
        ],
        note: {
            pro: 'Never keeps Codex’s output in your normal scrollback, so you can scroll and copy it like any other terminal text.',
            con: 'Always gives a cleaner full-screen view but your scrollback is empty afterwards.'
        }
    },
    {
        id: 'tui.resume_cwd',
        help: 'Which folder Codex works in when you resume or fork a session.',
        values: [
            ['', 'Ask'],
            ['current', 'The folder you are in'],
            ['session', 'The folder the session used']
        ],
        note: {
            pro: 'Setting it removes one question every time you resume.',
            con: 'Resuming from the wrong folder can send Codex to edit a different project, so Ask is safer if you hop between projects.'
        }
    },
    {
        id: 'file_opener',
        help: 'Which editor file links in the output open in.',
        values: [
            ['', 'Default'],
            ['vscode', 'VS Code'],
            ['vscode-insiders', 'VS Code Insiders'],
            ['cursor', 'Cursor'],
            ['windsurf', 'Windsurf'],
            ['none', 'None']
        ],
        note: {
            pro: 'Clicking a path in a reply jumps straight to that file in your editor.',
            con: 'The editor must be installed and registered for its links, or the click does nothing. Only affects links.'
        }
    }
];

export interface Toggle {
    id: string;
    group: string;
    label: string;
    help: string;
    set: Entry[];
    note: Notes;
}

export const TOGGLES: Toggle[] = [
    {
        id: 'hide-reasoning',
        group: 'Behaviour',
        label: 'Hide reasoning',
        help: 'Keeps the thinking out of the output.',
        set: [on('', 'hide_agent_reasoning')],
        note: {
            pro: 'A quieter screen with only the actions and the answer.',
            con: 'You cannot see why Codex chose an approach, so a wrong one is harder to catch early.'
        }
    },
    {
        id: 'no-goals',
        group: 'Behaviour',
        label: 'No goals',
        help: 'Turns off saved goals that Codex keeps working towards between turns.',
        set: [off('features', 'goals')],
        note: {
            pro: 'Codex only does what you ask in each prompt, and does not carry on by itself using up your limit.',
            con: 'You lose long-running tasks that continue without a new prompt from you.'
        }
    },
    {
        id: 'no-multi-agent',
        group: 'Behaviour',
        label: 'No helper agents',
        help: 'Codex cannot start sub-agents for parts of a task.',
        set: [off('features', 'multi_agent')],
        note: {
            pro: 'Removes the tools for helper agents from every request, and nothing runs in parallel using your limit behind your back.',
            con: 'Big tasks cannot be split up and run side by side, so they take longer.'
        }
    },
    {
        id: 'no-fast-mode',
        group: 'Behaviour',
        label: 'No fast mode',
        help: 'Fast and ultrafast mode cannot be turned on by accident.',
        set: [off('features', 'fast_mode'), off('features', 'ultrafast_mode')],
        note: {
            pro: 'Those modes answer quicker at a higher cost. Blocking them means you cannot switch one on and pay more by mistake.',
            con: 'You cannot use them when you are in a hurry.'
        }
    },
    {
        id: 'no-apps',
        group: 'Behaviour',
        label: 'No apps and connectors',
        help: 'Turns off the app integrations linked to your ChatGPT account.',
        set: [off('features', 'apps')],
        note: {
            pro: 'Each connector adds its tools to every request. Off saves tokens, and Codex cannot touch those accounts by accident.',
            con: 'Codex cannot read or act on anything in those services.'
        }
    },
    {
        id: 'no-bundled-skills',
        group: 'Behaviour',
        label: 'No bundled skills',
        help: 'Removes the skills that ship with Codex. Your own skills still load.',
        set: [off('skills.bundled', 'enabled')],
        note: {
            pro: 'Each skill’s description is sent with every request. Removing them frees space, so replies cost a little less and long sessions last longer.',
            con: 'Codex stops using those ready-made workflows by itself.'
        }
    },
    {
        id: 'memories',
        group: 'Behaviour',
        label: 'Memories',
        help: 'Codex saves notes from your sessions and uses them in later ones. Off by default.',
        set: [on('features', 'memories')],
        note: {
            pro: 'Codex remembers your preferences and the project, so you explain them less often. This is like Claude Code’s auto memory.',
            con: 'An old or wrong note can mislead it, and notes about you are stored on disk. It also spends some requests writing them.'
        }
    },
    {
        id: 'memories-external',
        group: 'Behaviour',
        label: 'Keep web and tool sessions out of memory',
        help: 'Sessions that used MCP, web search or tool search are not turned into memories.',
        set: [on('memories', 'disable_on_external_context')],
        note: {
            pro: 'Text from web pages and outside tools, which could carry hidden instructions, never ends up in a memory.',
            con: 'Codex remembers less from those sessions. Only matters when Memories is on.'
        }
    },
    {
        id: 'notify',
        group: 'Terminal',
        label: 'Notifications',
        help: 'Tells you when Codex is waiting for you.',
        set: [on('tui', 'notifications')],
        note: {
            pro: 'You can look away while a long task runs and get pinged when it needs you.',
            con: 'A ping can interrupt other work. Which kind you get depends on your terminal.'
        }
    },
    {
        id: 'no-animations',
        group: 'Terminal',
        label: 'No animations',
        help: 'Turns off the welcome screen, shimmer and spinner animations.',
        set: [off('tui', 'animations')],
        note: {
            pro: 'Calmer on the eyes and better if you are sensitive to motion. No effect on speed or tokens.',
            con: 'A slow step can look frozen without the spinner.'
        }
    },
    {
        id: 'no-tooltips',
        group: 'Terminal',
        label: 'No tooltips',
        help: 'Hides the tips on the welcome screen.',
        set: [off('tui', 'show_tooltips')],
        note: {
            pro: 'A quieter start. Purely cosmetic: no effect on speed or tokens.',
            con: 'You miss hints about features you may not know.'
        }
    },
    {
        id: 'no-recap',
        group: 'Terminal',
        label: 'No automatic recap',
        help: 'No summary of what happened while the terminal was in the background.',
        set: [off('tui', 'auto_recap')],
        note: {
            pro: 'Saves the extra work of writing a recap every time you look away.',
            con: 'When you come back you read through the screen yourself to see where Codex stopped.'
        }
    },
    {
        id: 'collapse-details',
        group: 'Terminal',
        label: 'Fold finished tool activity',
        help: 'Completed commands and edits are folded under each prompt.',
        set: [on('tui', 'collapse_turn_details')],
        note: {
            pro: 'The screen shows prompts and answers, and the steps in between stay out of the way.',
            con: 'You have to expand a turn to check what Codex actually ran.'
        }
    },
    {
        id: 'vim-mode',
        group: 'Terminal',
        label: 'Vim keys in the prompt',
        help: 'The prompt box starts in Vim normal mode.',
        set: [on('tui', 'vim_mode_default')],
        note: {
            pro: 'Editing a prompt is fast if you already use Vim.',
            con: 'If you do not know Vim, keys act as commands (press i to type), which is confusing.'
        }
    },
    {
        id: 'no-analytics',
        group: 'Privacy',
        label: 'No usage analytics',
        help: 'Turns off the built-in usage metrics.',
        set: [off('analytics', 'enabled')],
        note: {
            pro: 'Nothing about how you use Codex is sent as analytics.',
            con: 'OpenAI sees less about what works for you. It does not stop the model requests themselves.'
        }
    },
    {
        id: 'no-feedback',
        group: 'Privacy',
        label: 'No /feedback command',
        help: 'Turns off sending feedback from inside Codex.',
        set: [off('feedback', 'enabled')],
        note: {
            pro: 'Nothing from your session can be sent as feedback, by you or by a slip.',
            con: 'You cannot report a problem from inside Codex.'
        }
    },
    {
        id: 'no-history',
        group: 'Privacy',
        label: 'No saved history',
        help: 'Prompts are not written to disk.',
        set: [['history', 'persistence', '"none"']],
        note: {
            pro: 'Anything you type or paste, such as a password in a prompt, is not left on disk.',
            con: 'You cannot press the up arrow to bring back an earlier prompt in a later session.'
        }
    },
    {
        id: 'no-update-check',
        group: 'Privacy',
        label: 'No update check',
        help: 'Skips the check for a new version at startup.',
        set: [off('', 'check_for_update_on_startup')],
        note: {
            pro: 'Starts without a network call, and a new release cannot surprise you mid-project.',
            con: 'You stay on an old version, with its bugs, until you update by hand.'
        }
    },
    {
        id: 'tight-sandbox',
        group: 'Sandbox',
        label: 'No temp folders in the sandbox',
        help: '/tmp and $TMPDIR are no longer writable in the project-folder sandbox.',
        set: [
            on('sandbox_workspace_write', 'exclude_slash_tmp'),
            on('sandbox_workspace_write', 'exclude_tmpdir_env_var')
        ],
        note: {
            pro: 'Commands can write inside the project and nowhere else, which is the nearest thing to Claude Code’s “no writes outside the project”.',
            con: 'Tools that keep scratch files in a temp folder, such as some compilers and test runners, can fail. Only applies to the project-folder sandbox.'
        }
    }
];

/** One command prefix. Each element is a word, or a list of words that may stand in that position. */
type Pattern = (string | string[])[];

export interface Block {
    id: string;
    label: string;
    help: string;
    decision: 'allow' | 'prompt' | 'forbidden';
    /** Each pattern is a rule of its own, with one example command that Codex checks it against when it loads. */
    patterns: { pattern: Pattern; example: string }[];
    note: Notes;
}

export const BLOCKS: Block[] = [
    {
        id: 'git-write',
        label: 'No git changes',
        help: 'Codex can read history but not commit, push or rewrite it.',
        decision: 'forbidden',
        patterns: [
            {
                pattern: [
                    'git',
                    [
                        'add',
                        'commit',
                        'push',
                        'pull',
                        'fetch',
                        'reset',
                        'rebase',
                        'merge',
                        'cherry-pick',
                        'clean',
                        'checkout',
                        'switch',
                        'restore',
                        'stash'
                    ]
                ],
                example: 'git commit -m "x"'
            },
            { pattern: ['git', 'branch', ['-D', '-d']], example: 'git branch -D old' }
        ],
        note: {
            pro: 'You decide exactly what enters your history, and nothing is pushed or reset by accident.',
            con: 'Codex cannot save work for you, even a tiny fix. It only matches git typed as a plain command, so a script that runs git is not caught.'
        }
    },
    {
        id: 'ask-delete',
        label: 'Ask before deleting',
        help: 'rm, rmdir, unlink and git rm always prompt you.',
        decision: 'prompt',
        patterns: [
            { pattern: [['rm', 'rmdir', 'unlink']], example: 'rm file.txt' },
            { pattern: ['git', 'rm'], example: 'git rm file.txt' }
        ],
        note: {
            pro: 'Codex must ask before removing files, so a wrong delete is caught by you first.',
            con: 'More confirmation prompts when it tidies up many files, which slows those tasks down.'
        }
    },
    {
        id: 'recursive-delete',
        label: 'No recursive delete',
        help: 'Refuses rm -rf and rm -fr. Other ways to delete still work.',
        decision: 'forbidden',
        patterns: [{ pattern: ['rm', ['-rf', '-fr']], example: 'rm -rf build' }],
        note: {
            pro: 'Blocks the command that erases a whole folder in one go. One wrong path can destroy a project.',
            con: 'Codex cannot clear out a folder itself. Other spellings, such as rm -r -f, are not matched.'
        }
    },
    {
        id: 'windows-delete',
        label: 'Block Windows delete commands',
        help: 'del, rd, erase and Remove-Item are refused outright.',
        decision: 'forbidden',
        patterns: [{ pattern: [['del', 'rd', 'erase', 'Remove-Item', 'ri']], example: 'Remove-Item file.txt' }],
        note: {
            pro: 'Closes the Windows ways of erasing files, so a wrong path cannot delete anything.',
            con: 'Codex cannot clean up files itself. Only plain commands are matched: Codex splits Bash scripts, but a command wrapped in powershell -Command is not looked into.'
        }
    },
    {
        id: 'js-tools',
        label: 'No JavaScript tools',
        help: 'No npm, npx, pnpm, yarn, bun, eslint or tsc. You run the checks yourself.',
        decision: 'forbidden',
        patterns: [{ pattern: [['npm', 'npx', 'pnpm', 'yarn', 'bun', 'eslint', 'tsc']], example: 'npm install' }],
        note: {
            pro: 'Nothing downloads or changes unexpectedly, and replies finish sooner without long test output.',
            con: 'Codex cannot test its own work, so mistakes reach you first. The Context7 MCP server is started by Codex itself, so it still works.'
        }
    },
    {
        id: 'python-tools',
        label: 'No Python tools',
        help: 'No uv, pip, pytest, ruff or mypy.',
        decision: 'forbidden',
        patterns: [{ pattern: [['uv', 'pip', 'pytest', 'ruff', 'mypy']], example: 'pytest -q' }],
        note: {
            pro: 'Only matters in Python projects. Codex never changes your Python setup on its own, and tasks finish sooner.',
            con: 'Codex cannot see its own errors, so bugs a test run would have caught reach you. Pointless if you do not use Python.'
        }
    },
    {
        id: 'native-tools',
        label: 'No Rust and Go tools',
        help: 'No cargo or go.',
        decision: 'forbidden',
        patterns: [{ pattern: [['cargo', 'go']], example: 'cargo build' }],
        note: {
            pro: 'Only matters in Rust or Go projects. Stops builds and downloads you did not choose, and skips slow compiler output.',
            con: 'Codex cannot compile to see if its change builds, so errors reach you first.'
        }
    },
    {
        id: 'allow-git-read',
        label: 'Allow read-only git',
        help: 'git status, diff, log and show run without asking, and outside the sandbox.',
        decision: 'allow',
        patterns: [{ pattern: ['git', ['status', 'diff', 'log', 'show']], example: 'git status' }],
        note: {
            pro: 'Codex can check what changed without asking every time, so you click fewer prompts.',
            con: 'Allowed commands run outside the sandbox, and git diff --output can still write a file, so this is riskier than the same choice in Claude Code.'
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
        help: 'Mirrors my Claude Code setup: works inside the project, reviews approvals automatically, stays quiet and private, and never touches git or the JavaScript, Python and Rust or Go tools.',
        choices: {
            model_reasoning_effort: 'medium',
            approval_policy: 'on-request',
            approvals_reviewer: 'auto_review',
            sandbox_mode: 'workspace-write',
            web_search: 'cached'
        },
        toggles: [
            'no-fast-mode',
            'no-apps',
            'no-bundled-skills',
            'memories',
            'no-animations',
            'no-tooltips',
            'no-recap',
            'no-analytics',
            'no-feedback'
        ],
        blocks: ['git-write', 'windows-delete', 'js-tools', 'python-tools', 'native-tools']
    },
    {
        label: 'Safe start',
        help: 'For a first setup: Codex keeps its normal behaviour but asks before deleting and refuses rm -rf.',
        choices: {},
        toggles: [],
        blocks: ['ask-delete', 'recursive-delete']
    },
    {
        label: 'Careful',
        help: 'For work code: reads freely, asks before changing anything, no git changes, no network.',
        choices: {
            approval_policy: 'on-request',
            sandbox_mode: 'read-only',
            web_search: 'disabled',
            'shell_environment_policy.inherit': 'core'
        },
        toggles: ['no-history', 'tight-sandbox'],
        blocks: ['git-write', 'ask-delete', 'recursive-delete']
    },
    {
        label: 'Private',
        help: 'No analytics, feedback, saved prompts, update check or web search, and your login in the keychain.',
        choices: {
            web_search: 'disabled',
            'shell_environment_policy.inherit': 'core',
            cli_auth_credentials_store: 'keyring'
        },
        toggles: ['no-analytics', 'no-feedback', 'no-history', 'no-update-check', 'no-apps'],
        blocks: ['ask-delete', 'recursive-delete']
    },
    {
        label: 'Lean context',
        help: 'Fewer tools, skills and helper agents in the context, so sessions cost less and last longer.',
        choices: { model_reasoning_effort: 'medium', model_post_turn_compact_threshold_percent: '80' },
        toggles: ['no-bundled-skills', 'no-apps', 'no-multi-agent', 'no-goals'],
        blocks: ['ask-delete', 'recursive-delete']
    },
    {
        label: 'Codex defaults',
        help: 'Sets nothing, so Codex behaves as it ships.',
        choices: {},
        toggles: [],
        blocks: []
    }
];

export type Ctx7 = 'mcp' | 'skill' | 'none';

/** The config.toml text: top-level keys first, then one section per table, because every line after a header belongs to it. */
export function configToml(choices: Record<string, string>, toggles: readonly string[], ctx7: Ctx7): string {
    const entries: Entry[] = [];
    for (const c of CHOICES) {
        const value = choices[c.id];
        if (!value) continue;
        const dot = c.id.lastIndexOf('.');
        entries.push([dot < 0 ? '' : c.id.slice(0, dot), c.id.slice(dot + 1), c.raw ? value : JSON.stringify(value)]);
    }
    for (const t of TOGGLES) if (toggles.includes(t.id)) entries.push(...t.set);
    if (ctx7 === 'mcp') {
        entries.push(
            ['mcp_servers.context7', 'command', '"npx"'],
            ['mcp_servers.context7', 'args', '["-y", "@upstash/context7-mcp"]']
        );
    }

    // Later entries for the same key win
    const tables = new Map<string, Map<string, string>>([['', new Map()]]);
    for (const [table, key, value] of entries) {
        const lines = tables.get(table) ?? new Map<string, string>();
        lines.set(key, value);
        tables.set(table, lines);
    }
    return [...tables]
        .filter(([, lines]) => lines.size > 0)
        .map(([table, lines]) =>
            [...(table ? [`[${table}]`] : []), ...[...lines].map(([k, v]) => `${k} = ${v}`)].join('\n')
        )
        .join('\n\n');
}

const word = (w: string | string[]): string =>
    typeof w === 'string' ? JSON.stringify(w) : `[${w.map(x => JSON.stringify(x)).join(', ')}]`;

/** The rules file. Each example is checked by Codex when it loads, so a rule that misses its own example is reported at once. */
export function rulesFile(blocks: readonly string[]): string {
    return BLOCKS.filter(b => blocks.includes(b.id))
        .flatMap(b =>
            b.patterns.map(
                ({ pattern, example }) =>
                    `prefix_rule(\n    pattern = [${pattern.map(word).join(', ')}],\n    decision = "${b.decision}",\n    justification = ${JSON.stringify(b.label)},\n    match = [${JSON.stringify(example)}],\n)`
            )
        )
        .join('\n\n');
}
