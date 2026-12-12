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
        help: 'How long Claude thinks before answering. Higher is slower and costs more.',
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
            ['auto', 'Auto']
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
        help: 'How long session transcripts are kept on disk.',
        values: [
            ['', 'Default'],
            ['7', '7 days'],
            ['90', '90 days'],
            ['180', '180 days'],
            ['365', '1 year']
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
        help: 'Drops the built-in commit and PR guidance from the system prompt, saving context.',
        set: { includeGitInstructions: false }
    },
    {
        id: 'no-bundled-skills',
        group: 'Behaviour',
        label: 'No bundled skills',
        help: 'Removes the skills that ship with Claude Code. Your own skills still load.',
        set: { disableBundledSkills: true }
    },
    {
        id: 'no-synced-skills',
        group: 'Behaviour',
        label: 'No claude.ai skills',
        help: 'Stops downloading the skills on your claude.ai account.',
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
        help: 'Turns off the tool that publishes artifact pages.',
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
        id: 'tool-search',
        group: 'Environment',
        label: 'Load tools on demand',
        help: 'ENABLE_TOOL_SEARCH: tool definitions are fetched only when needed, saving context.',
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
        id: 'no-telemetry',
        group: 'Environment',
        label: 'No telemetry',
        help: 'DISABLE_TELEMETRY and DISABLE_ERROR_REPORTING: no usage data or crash reports.',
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
        id: 'deny-git-write',
        group: 'Permissions',
        label: 'Block git changes',
        help: 'Claude cannot add, commit, push, reset, rebase or switch branches. You do git yourself.',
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
        help: '.env files, keys, certificates and ~/.ssh are never read.',
        deny: ['Read(**/.env)', 'Read(**/.env.*)', 'Read(**/*.pem)', 'Read(**/*.key)', 'Read(~/.ssh/**)']
    },
    {
        id: 'deny-noise',
        group: 'Permissions',
        label: 'Skip dependencies and build output',
        help: 'node_modules, dist, .next and repomix dumps are never read, saving context.',
        deny: ['Read(**/repomix-*.xml)', 'Read(**/node_modules/**/*)', 'Read(**/dist/**/*)', 'Read(**/.next/**/*)']
    },
    {
        id: 'block-outside-writes',
        group: 'Permissions',
        label: 'No writes outside the project',
        help: 'blockWritesOutsideWorkingDirectories: edits stay inside the folders you opened.',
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
    toggles: string[];
    choices: Record<string, string>;
}

export const PROFILES: Profile[] = [
    {
        label: 'Full setup',
        toggles: [
            'no-attribution',
            'no-git-instructions',
            'no-bundled-skills',
            'no-synced-skills',
            'no-connectors',
            'no-artifacts',
            'no-tips',
            'tool-search',
            'no-fast-mode',
            'no-survey',
            'no-cron',
            'no-summaries',
            'glob-gitignore',
            'allow-git-read',
            'ask-delete',
            'deny-recursive-delete',
            'deny-git-write',
            'deny-js',
            'deny-unused-tools',
            'deny-secrets',
            'deny-noise',
            'block-outside-writes'
        ],
        choices: {
            model: 'sonnet',
            effortLevel: 'medium',
            theme: 'dark',
            autoUpdatesChannel: 'latest',
            cleanupPeriodDays: '180',
            'env.EDITOR': 'zed --wait'
        }
    },
    {
        label: 'Safety only',
        toggles: ['allow-git-read', 'ask-delete', 'deny-recursive-delete', 'deny-secrets', 'no-bypass'],
        choices: {}
    },
    { label: 'Clear all', toggles: [], choices: {} }
];

/** In npx mode the lookup itself needs npx, and a deny rule would beat the allow rule. */
export const npxBlocksCtx7 = (toggles: ReadonlySet<string>, ctx7: Ctx7Mode): boolean =>
    ctx7 === 'npx' && toggles.has('deny-js');

export function buildSettings(
    toggles: ReadonlySet<string>,
    choices: Record<string, string>,
    ctx7: Ctx7Mode
): string {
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
