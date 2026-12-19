/** Every clickable settings.json choice. Claude Code rejects comments in that file, so the explanations live here. */

export type Ctx7Mode = 'global' | 'npx' | 'none';

export interface Toggle {
    id: string;
    group: string;
    label: string;
    help: string;
    set?: Record<string, unknown>;
    env?: Record<string, string>;
    allow?: string[];
    ask?: string[];
    deny?: string[];
    permissions?: Record<string, unknown>;
}

export interface Choice {
    id: string;
    label: string;
    help: string;
    /** First entry leaves the key out, so Claude Code's own default applies. */
    values: [value: string, label: string][];
}

const git = (commands: string[]): string[] => commands.map(c => `Bash(git ${c} *)`);
const bash = (commands: string[]): string[] => commands.map(c => `Bash(${c} *)`);

export const CHOICES: Choice[] = [
    {
        id: 'model',
        label: 'model',
        help: 'Which model new sessions start with.',
        values: [
            ['', 'Account default'],
            ['sonnet', 'Sonnet'],
            ['opus', 'Opus'],
            ['haiku', 'Haiku']
        ]
    },
    {
        id: 'effortLevel',
        label: 'effortLevel',
        help: 'How hard Claude thinks. Higher is slower and costs more. A level saved per model with /effort wins over this.',
        values: [
            ['', 'Default'],
            ['low', 'Low'],
            ['medium', 'Medium'],
            ['high', 'High'],
            ['xhigh', 'Extra high']
        ]
    },
    {
        id: 'permissions.defaultMode',
        label: 'permissions.defaultMode',
        help: 'The permission mode new sessions open in.',
        values: [
            ['', 'Default'],
            ['plan', 'Plan first'],
            ['acceptEdits', 'Accept edits'],
            ['auto', 'Auto'],
            ['dontAsk', 'Only pre-approved']
        ]
    },
    {
        id: 'theme',
        label: 'theme',
        help: 'Terminal colours.',
        values: [
            ['', 'Default'],
            ['dark', 'Dark'],
            ['light', 'Light'],
            ['auto', 'Match terminal'],
            ['dark-daltonized', 'Dark, colour-blind'],
            ['light-daltonized', 'Light, colour-blind']
        ]
    },
    {
        id: 'autoUpdatesChannel',
        label: 'autoUpdatesChannel',
        help: 'Stable is about a week behind and skips releases with major regressions.',
        values: [
            ['', 'Default'],
            ['latest', 'Latest'],
            ['stable', 'Stable']
        ]
    },
    {
        id: 'cleanupPeriodDays',
        label: 'cleanupPeriodDays',
        help: 'Days session transcripts stay on disk before they are deleted. Claude Code keeps 30.',
        values: [
            ['', 'Default'],
            ['7', '7 days'],
            ['90', '90 days'],
            ['180', '180 days'],
            ['365', '1 year']
        ]
    },
    {
        id: 'tui',
        label: 'tui',
        help: 'The terminal renderer. Fullscreen does not flicker and has its own scrollback.',
        values: [
            ['', 'Automatic'],
            ['fullscreen', 'Fullscreen'],
            ['default', 'Classic']
        ]
    },
    {
        id: 'viewMode',
        label: 'viewMode',
        help: 'How much of each turn you see. Focus needs the fullscreen renderer.',
        values: [
            ['', 'Default'],
            ['default', 'Normal'],
            ['verbose', 'Verbose'],
            ['focus', 'Focus']
        ]
    },
    {
        id: 'editorMode',
        label: 'editorMode',
        help: 'Key bindings in the prompt input.',
        values: [
            ['', 'Default'],
            ['normal', 'Normal'],
            ['vim', 'Vim']
        ]
    },
    {
        id: 'language',
        label: 'language',
        help: 'The language Claude replies in.',
        values: [
            ['', 'English'],
            ['swedish', 'Swedish'],
            ['german', 'German'],
            ['french', 'French'],
            ['spanish', 'Spanish'],
            ['japanese', 'Japanese']
        ]
    },
    {
        id: 'timeFormat',
        label: 'timeFormat',
        help: 'The clock used for times shown in the terminal.',
        values: [
            ['', 'Default'],
            ['24-hour', '24-hour'],
            ['12-hour', '12-hour']
        ]
    },
    {
        id: 'env.EDITOR',
        label: 'env.EDITOR',
        help: 'The editor Claude Code opens for long prompts.',
        values: [
            ['', 'System default'],
            ['code --wait', 'VS Code'],
            ['cursor --wait', 'Cursor'],
            ['zed --wait', 'Zed'],
            ['vim', 'Vim'],
            ['nvim', 'Neovim']
        ]
    }
];

export const TOGGLES: Toggle[] = [
    {
        id: 'no-attribution',
        group: 'Behaviour',
        label: 'No AI attribution',
        help: 'Removes the co-author line and session link from commits and pull requests.',
        set: { attribution: { commit: '', pr: '', sessionUrl: false } }
    },
    {
        id: 'no-git-instructions',
        group: 'Behaviour',
        label: 'No built-in git instructions',
        help: 'Leaves out the built-in commit and pull request guidance and the git status snapshot.',
        set: { includeGitInstructions: false }
    },
    {
        id: 'no-bundled-skills',
        group: 'Behaviour',
        label: 'No bundled skills',
        help: 'Removes the skills and workflows that ship with Claude Code. Commands like /init can still be typed, and your own skills still load.',
        set: { disableBundledSkills: true }
    },
    {
        id: 'no-synced-skills',
        group: 'Behaviour',
        label: 'No claude.ai skills',
        help: 'Stops downloading your claude.ai skills and moves already synced ones to ~/.claude/skills/.trash.',
        set: { syncClaudeAiSkills: false }
    },
    {
        id: 'no-connectors',
        group: 'Behaviour',
        label: 'No claude.ai connectors',
        help: 'Turns off the MCP connectors from your claude.ai account.',
        set: { disableClaudeAiConnectors: true }
    },
    {
        id: 'no-artifacts',
        group: 'Behaviour',
        label: 'No artifacts',
        help: 'Turns off the tool that publishes session output as a private web page on claude.ai.',
        set: { enableArtifact: false }
    },
    {
        id: 'no-memory',
        group: 'Behaviour',
        label: 'No auto memory',
        help: 'Claude stops saving and reading its own notes between sessions.',
        set: { autoMemoryEnabled: false }
    },
    {
        id: 'no-tips',
        group: 'Behaviour',
        label: 'No spinner tips',
        help: 'Hides the tips shown while Claude works.',
        set: { spinnerTipsEnabled: false }
    },
    {
        id: 'thinking-summaries',
        group: 'Behaviour',
        label: 'Show thinking summaries',
        help: 'Ctrl+O then shows a summary of the thinking instead of a collapsed stub.',
        set: { showThinkingSummaries: true }
    },
    {
        id: 'no-suggestions',
        group: 'Behaviour',
        label: 'No prompt suggestions',
        help: 'Hides the greyed-out guess of your next prompt. CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION=false is set too, because it wins over /config.',
        set: { promptSuggestionEnabled: false },
        env: { CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION: 'false' }
    },
    {
        id: 'no-recap',
        group: 'Behaviour',
        label: 'No session recap',
        help: 'No one-line summary when you come back after a few minutes away. CLAUDE_CODE_ENABLE_AWAY_SUMMARY=0 is set too, so /config cannot turn it back on.',
        set: { awaySummaryEnabled: false },
        env: { CLAUDE_CODE_ENABLE_AWAY_SUMMARY: '0' }
    },
    {
        id: 'no-duration',
        group: 'Behaviour',
        label: 'No turn duration',
        help: 'Hides the "Cooked for 1m 6s" line after each reply.',
        set: { showTurnDuration: false }
    },
    {
        id: 'reduced-motion',
        group: 'Behaviour',
        label: 'Reduce motion',
        help: 'Calms the spinner, shimmer and flash animations.',
        set: { prefersReducedMotion: true }
    },
    {
        id: 'no-auto-compact',
        group: 'Behaviour',
        label: 'No automatic compaction',
        help: 'The conversation is not summarized when context fills up. You run /compact yourself.',
        set: { autoCompactEnabled: false }
    },
    {
        id: 'no-idle-compact',
        group: 'Behaviour',
        label: 'No idle compaction',
        help: 'A long conversation left idle is not summarised in the background. Needs Claude Code 2.1.290 or later.',
        set: { idleCompaction: false }
    },
    {
        id: 'no-remote',
        group: 'Behaviour',
        label: 'No Remote Control',
        help: 'This computer cannot be steered from claude.ai or the phone app.',
        set: { disableRemoteControl: true }
    },
    {
        id: 'statusline',
        group: 'Behaviour',
        label: 'Status line with model and limits',
        help: 'A line under the prompt: model, context used, the 5-hour window with time to reset, and the weekly limit. Installs ~/.claude/statusline.mjs, which needs Node.',
        set: { statusLine: { type: 'command', command: 'node ~/.claude/statusline.mjs' } }
    },
    {
        id: 'model-effort',
        group: 'Behaviour',
        label: 'Medium effort on Sonnet and Opus',
        help: 'modelSettings: each model starts at medium effort, whichever model you switch to.',
        set: {
            modelSettings: {
                'claude-sonnet-5-5': { effortLevel: 'medium' },
                'claude-opus-5-5': { effortLevel: 'medium' }
            }
        }
    },
    {
        id: 'tool-search',
        group: 'Environment',
        label: 'Load tools on demand',
        help: 'ENABLE_TOOL_SEARCH: MCP tool definitions are fetched only when needed. Usually the default already.',
        env: { ENABLE_TOOL_SEARCH: 'true' }
    },
    {
        id: 'no-fast-mode',
        group: 'Environment',
        label: 'No fast mode',
        help: 'CLAUDE_CODE_DISABLE_FAST_MODE: fast mode cannot be turned on by accident.',
        env: { CLAUDE_CODE_DISABLE_FAST_MODE: '1' }
    },
    {
        id: 'no-survey',
        group: 'Environment',
        label: 'No feedback surveys',
        help: 'CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY: no "how is Claude doing" prompts.',
        env: { CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY: '1' }
    },
    {
        id: 'no-cron',
        group: 'Environment',
        label: 'No scheduled tasks',
        help: 'CLAUDE_CODE_DISABLE_CRON: turns off /loop and scheduled prompts.',
        env: { CLAUDE_CODE_DISABLE_CRON: '1' }
    },
    {
        id: 'no-summaries',
        group: 'Environment',
        label: 'No subagent progress summaries',
        help: 'CLAUDE_CODE_DISABLE_AGENT_PROGRESS_SUMMARIES: skips the extra requests that write them.',
        env: { CLAUDE_CODE_DISABLE_AGENT_PROGRESS_SUMMARIES: '1' }
    },
    {
        id: 'glob-gitignore',
        group: 'Environment',
        label: 'File search respects .gitignore',
        help: 'CLAUDE_CODE_GLOB_NO_IGNORE=false: ignored files stay out of file searches.',
        env: { CLAUDE_CODE_GLOB_NO_IGNORE: 'false' }
    },
    {
        id: 'no-powershell-tool',
        group: 'Environment',
        label: 'No PowerShell tool',
        help: 'CLAUDE_CODE_USE_POWERSHELL_TOOL=0: on Windows, Claude runs commands through Bash only.',
        env: { CLAUDE_CODE_USE_POWERSHELL_TOOL: '0' }
    },
    {
        id: 'no-telemetry',
        group: 'Environment',
        label: 'No telemetry',
        help: 'DISABLE_TELEMETRY and DISABLE_ERROR_REPORTING: no usage data or crash reports. Also stops feature flags, so some newer features are unavailable.',
        env: { DISABLE_TELEMETRY: '1', DISABLE_ERROR_REPORTING: '1' }
    },
    {
        id: 'allow-git-read',
        group: 'Permissions',
        label: 'Allow read-only git',
        help: 'status, diff, log, show and branch run without asking.',
        allow: [
            'Bash(git status)',
            'Bash(git status *)',
            'Bash(git diff *)',
            'Bash(git log *)',
            'Bash(git show *)',
            'Bash(git branch)'
        ]
    },
    {
        id: 'ask-delete',
        group: 'Permissions',
        label: 'Ask before deleting',
        help: 'rm, rmdir, unlink, del, Remove-Item and git rm always prompt you.',
        ask: bash(['rm', 'rmdir', 'unlink', 'del', 'Remove-Item', 'git rm'])
    },
    {
        id: 'deny-recursive-delete',
        group: 'Permissions',
        label: 'Block mass deletion',
        help: 'rm -rf and find -delete are refused outright.',
        deny: ['Bash(rm -rf *)', 'Bash(rm -fr *)', 'Bash(find * -delete*)']
    },
    {
        id: 'deny-windows-delete',
        group: 'Permissions',
        label: 'Block Windows delete commands',
        help: 'del, rd, erase, Remove-Item and their PowerShell aliases are refused outright.',
        deny: [
            ...bash(['del', 'rd', 'erase', 'Remove-Item']),
            ...['Remove-Item', 'rm', 'rmdir', 'del', 'rd', 'ri', 'erase'].map(c => `PowerShell(${c} *)`)
        ]
    },
    {
        id: 'protect-settings',
        group: 'Permissions',
        label: 'Protect settings files',
        help: 'Claude cannot edit or write settings.json and settings.local.json, or touch them from the shell.',
        deny: [
            'Edit(~/.claude/settings*.json)',
            'Write(~/.claude/settings*.json)',
            'Edit(**/.claude/settings*.json)',
            'Write(**/.claude/settings*.json)',
            ...['Bash', 'PowerShell'].flatMap(tool => [
                `${tool}(*settings.json*)`,
                `${tool}(*settings.local.json*)`
            ])
        ]
    },
    {
        id: 'deny-git-write',
        group: 'Permissions',
        label: 'Block git changes',
        help: 'Claude is refused git add, commit, push, reset, rebase, switch and the like. You do git yourself.',
        deny: [
            ...git([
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
                'stash',
                'branch -D',
                'branch -d'
            ])
        ]
    },
    {
        id: 'deny-js',
        group: 'Permissions',
        label: 'Block JavaScript tooling',
        help: 'npm, npx, pnpm, yarn, bun, eslint and tsc. You run the checks yourself.',
        deny: bash(['npm', 'npx', 'pnpm', 'yarn', 'bun', 'eslint', 'tsc'])
    },
    {
        id: 'deny-python',
        group: 'Permissions',
        label: 'Block Python tooling',
        help: 'uv, pip, pytest, ruff and mypy.',
        deny: bash(['uv', 'pip', 'pytest', 'ruff', 'mypy'])
    },
    {
        id: 'deny-native',
        group: 'Permissions',
        label: 'Block Rust and Go tooling',
        help: 'cargo and go.',
        deny: bash(['cargo', 'go'])
    },
    {
        id: 'deny-unused-tools',
        group: 'Permissions',
        label: 'Remove rarely used tools',
        help: 'Notebook editing, monitors, notifications, remote triggers and MCP resources leave the context.',
        deny: [
            'NotebookEdit',
            'Monitor',
            'PushNotification',
            'RemoteTrigger',
            'SendFeedback',
            'ListMcpResourcesTool',
            'ReadMcpResourceTool'
        ]
    },
    {
        id: 'deny-secrets',
        group: 'Permissions',
        label: 'Block secret files',
        help: 'Claude cannot open .env files, .pem and .key files or anything in ~/.ssh.',
        deny: ['Read(**/.env)', 'Read(**/.env.*)', 'Read(**/*.pem)', 'Read(**/*.key)', 'Read(~/.ssh/**)']
    },
    {
        id: 'deny-lockfiles',
        group: 'Permissions',
        label: 'Skip lock files',
        help: 'Claude does not read package-lock.json, pnpm-lock.yaml, yarn.lock or any .lock file.',
        deny: ['Read(**/package-lock.json)', 'Read(**/pnpm-lock.yaml)', 'Read(**/yarn.lock)', 'Read(**/*.lock)']
    },
    {
        id: 'deny-noise',
        group: 'Permissions',
        label: 'Skip dependencies and build output',
        help: 'Claude does not open node_modules, dist, .next or repomix dumps.',
        deny: ['Read(**/repomix-*.xml)', 'Read(**/node_modules/**/*)', 'Read(**/dist/**/*)', 'Read(**/.next/**/*)']
    },
    {
        id: 'block-outside-writes',
        group: 'Permissions',
        label: 'No writes outside the project',
        help: 'blockWritesOutsideWorkingDirectories: the edit tools refuse paths outside your project. Shell commands are not covered.',
        permissions: { blockWritesOutsideWorkingDirectories: true }
    },
    {
        id: 'no-bypass',
        group: 'Permissions',
        label: 'Disable bypass mode',
        help: 'disableBypassPermissionsMode: nobody can skip every permission check.',
        permissions: { disableBypassPermissionsMode: 'disable' }
    }
];

export interface Profile {
    label: string;
    help: string;
    toggles: string[];
    choices: Record<string, string>;
}

const SAFE = ['allow-git-read', 'ask-delete', 'deny-recursive-delete', 'deny-secrets', 'no-bypass'];

export const PROFILES: Profile[] = [
    {
        label: 'My pick',
        help: 'My own setup: quiet, lean, private, and Claude never touches git or runs my JavaScript, Python or Go tools.',
        toggles: [
            'no-attribution',
            'no-git-instructions',
            'no-bundled-skills',
            'no-synced-skills',
            'no-connectors',
            'no-artifacts',
            'no-tips',
            'no-suggestions',
            'no-recap',
            'reduced-motion',
            'no-idle-compact',
            'no-remote',
            'statusline',
            'model-effort',
            'tool-search',
            'no-fast-mode',
            'no-survey',
            'no-cron',
            'no-summaries',
            'glob-gitignore',
            'no-powershell-tool',
            'no-telemetry',
            'allow-git-read',
            'deny-windows-delete',
            'protect-settings',
            'deny-git-write',
            'deny-js',
            'deny-python',
            'deny-native',
            'deny-unused-tools',
            'deny-secrets',
            'deny-lockfiles',
            'deny-noise',
            'block-outside-writes',
            'no-bypass'
        ],
        choices: {
            model: 'sonnet',
            effortLevel: 'medium',
            'permissions.defaultMode': 'auto',
            theme: 'dark',
            autoUpdatesChannel: 'stable',
            cleanupPeriodDays: '180',
            timeFormat: '24-hour',
            'env.EDITOR': 'zed --wait'
        }
    },
    {
        label: 'Safe start',
        help: 'For a first setup: Claude keeps its normal behaviour but asks before deleting and cannot read secrets.',
        toggles: SAFE,
        choices: {}
    },
    {
        label: 'Careful',
        help: 'For work code: plan first, no git changes, no writes outside the project.',
        toggles: [...SAFE, 'deny-git-write', 'deny-noise', 'block-outside-writes'],
        choices: { 'permissions.defaultMode': 'plan', autoUpdatesChannel: 'stable' }
    },
    {
        label: 'Private',
        help: 'No telemetry, surveys, attribution, account sync or remote access.',
        toggles: [
            ...SAFE,
            'no-telemetry',
            'no-survey',
            'no-attribution',
            'no-synced-skills',
            'no-connectors',
            'no-artifacts',
            'no-remote'
        ],
        choices: { cleanupPeriodDays: '7' }
    },
    {
        label: 'Lean context',
        help: 'Fewer tools, skills and files in the context, so sessions cost less and last longer.',
        toggles: [
            ...SAFE,
            'no-git-instructions',
            'no-bundled-skills',
            'no-connectors',
            'no-artifacts',
            'deny-unused-tools',
            'deny-noise',
            'glob-gitignore'
        ],
        choices: { effortLevel: 'medium' }
    },
    { label: 'Clear all', help: 'Every option off, so Claude Code uses its defaults.', toggles: [], choices: {} }
];

/** In npx mode the lookup itself needs npx, and a deny rule would beat the allow rule. */
export const npxBlocksCtx7 = (toggles: ReadonlySet<string>, ctx7: Ctx7Mode): boolean =>
    ctx7 === 'npx' && toggles.has('deny-js');

export function buildSettings(toggles: ReadonlySet<string>, choices: Record<string, string>, ctx7: Ctx7Mode): string {
    const allow: string[] = [];
    const ask: string[] = [];
    let deny: string[] = [];
    const env: Record<string, string> = {};
    const permissions: Record<string, unknown> = {};
    const root: Record<string, unknown> = {};

    if (ctx7 !== 'none') {
        allow.push('Skill(find-docs)', ctx7 === 'npx' ? 'Bash(npx ctx7@latest *)' : 'Bash(ctx7 *)');
    }
    for (const t of TOGGLES) {
        if (!toggles.has(t.id)) continue;
        Object.assign(root, t.set);
        Object.assign(env, t.env);
        Object.assign(permissions, t.permissions);
        allow.push(...(t.allow ?? []));
        ask.push(...(t.ask ?? []));
        deny.push(...(t.deny ?? []));
    }
    if (npxBlocksCtx7(toggles, ctx7)) deny = deny.filter(rule => rule !== 'Bash(npx *)');

    for (const { id } of CHOICES) {
        const value = choices[id];
        if (!value) continue;
        if (id === 'env.EDITOR') env['EDITOR'] = value;
        else if (id === 'permissions.defaultMode') permissions['defaultMode'] = value;
        else root[id] = id === 'cleanupPeriodDays' ? Number(value) : value;
    }

    const lists = Object.entries({ allow, deny, ask }).filter(([, rules]) => rules.length > 0);
    const allPermissions = { ...Object.fromEntries(lists), ...permissions };

    return `${JSON.stringify(
        {
            $schema: 'https://json.schemastore.org/claude-code-settings.json',
            ...root,
            ...(Object.keys(env).length > 0 && { env }),
            ...(Object.keys(allPermissions).length > 0 && { permissions: allPermissions })
        },
        null,
        2
    )}\n`;
}
