import type { GeneratedFile, ScaffolderState } from '../types';
import { jsPm } from './js';

/** Commands for the project's stack, used in CLAUDE.md and the permission allowlist. */
function stackCommands(state: ScaffolderState): { rows: [string, string][]; denyTools: string[] } {
    const l = state.languages;
    const pm = jsPm(state);
    if (l.includes('typescript') || l.includes('javascript')) {
        const run = pm === 'npm' ? 'npm run' : pm;
        const rows: [string, string][] = [
            ['Install', `${pm} install`],
            ['Dev', `${run} dev`],
            ['Build', `${run} build`]
        ];
        if (state.linter !== 'none') rows.push(['Lint', `${run} lint`]);
        if (state.languages.includes('typescript')) rows.push(['Typecheck', `${run} typecheck`]);
        if (state.testFramework === 'vitest') rows.push(['Test', `${run} test`]);
        if (state.testFramework === 'playwright') rows.push(['E2E tests', `${run} test:e2e`]);
        return { rows, denyTools: ['npm', 'npx', 'pnpm', 'yarn', 'bun', 'eslint', 'tsc'] };
    }
    if (l.includes('python')) {
        return {
            rows: [
                ['Install', 'uv sync'],
                ['Run', 'uv run python -m app'],
                ['Test', 'uv run pytest'],
                ['Lint', 'uv run ruff check .']
            ],
            denyTools: ['uv', 'pip', 'pytest', 'ruff', 'mypy']
        };
    }
    if (l.includes('rust')) {
        return {
            rows: [
                ['Build', 'cargo build'],
                ['Test', 'cargo test'],
                ['Lint', 'cargo clippy']
            ],
            denyTools: ['cargo']
        };
    }
    if (l.includes('go')) {
        return {
            rows: [
                ['Build', 'go build ./...'],
                ['Test', 'go test ./...']
            ],
            denyTools: ['go']
        };
    }
    return {
        rows: [
            ['Build', '<build command>'],
            ['Test', '<test command>']
        ],
        denyTools: []
    };
}

const GIT_WRITE = [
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
];
const SECRET_FILES = ['**/.env', '**/.env.*', '**/*.pem', '**/*.key', '**/*secret*', '**/*credential*', '~/.ssh/**'];
const NOISE = ['node_modules', '.git', 'dist', 'build', 'target', '__pycache__', '.venv', 'vendor'];

const list = (items: string[], indent: string): string => items.map(i => `${indent}"${i}"`).join(',\n');

export function generateClaudeFiles(state: ScaffolderState): GeneratedFile[] {
    const { rows, denyTools } = stackCommands(state);
    const langs = state.languages.length > 0 ? state.languages.join(', ') : 'not specified';
    const stack = [state.framework, state.buildEngine, state.database].filter(v => v && v !== 'none');

    const claudeMd = `# ${state.projectName}

<!-- Keep this short: Claude reads it at the start of every session. -->

## Overview

Describe what this project does in two or three sentences.

## Tech stack

- Type: ${state.archetype}
- Languages: ${langs}
${stack.length > 0 ? `- Tooling: ${stack.join(', ')}\n` : ''}
## Commands

${rows.map(([k, v]) => `- ${k}: \`${v}\``).join('\n')}

## Working rules

- Read the relevant code before changing it; ask when the request is ambiguous.
- Smallest change that solves the problem. Reuse existing helpers; avoid new dependencies.
- Do not refactor or reformat unrelated code. Mention unrelated problems instead.
- Fix root causes: check every caller of a function you change.
- Never commit, push or rewrite history unless asked.
- Never hardcode secrets; read them from the environment.
`;

    const denyBash = [...GIT_WRITE.map(g => `Bash(git ${g} *)`), ...denyTools.map(t => `Bash(${t} *)`)];
    const denyRead = [
        ...SECRET_FILES,
        ...NOISE.map(n => `**/${n}/**`),
        '**/*.lock',
        '**/package-lock.json',
        '**/*.min.js',
        '**/*.map'
    ].map(g => `Read(${g})`);

    const settings = `{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",

  "permissions": {
    // Read-only git is always fine.
    "allow": [
      "Bash(git status)",
      "Bash(git status *)",
      "Bash(git diff *)",
      "Bash(git log *)",
      "Bash(git show *)"
    ],
    // Claude cannot change git or run your build tools (you verify yourself).
    // Delete the lines you do not want blocked.
    "deny": [
${list(denyBash, '      ')},
      // Secrets and noise it should never open.
${list(denyRead, '      ')}
    ]
  }

  // ------------------------------------------------------------------
  // RECOMMENDED ADD-ONS (not installed by this file, run them yourself)
  //
  // Context7: current docs for any library, so Claude stops guessing.
  //   claude mcp add context7 -- npx -y @upstash/context7-mcp
  //
  // Frontend design / Impeccable: better UI output.
  //   run /plugin and search "frontend-design" or "impeccable"
  //
  // ihaveadhd: search for it in /plugin and add it from there.
  //
  // Handy built-ins: /init, /permissions, /hooks, /agents, /memory, /compact
  // ------------------------------------------------------------------
}
`;

    return [
        {
            path: '.claude/CLAUDE.md',
            description: 'Project memory for Claude Code: commands, stack and working rules',
            badge: 'Markdown',
            content: claudeMd
        },
        {
            path: '.claude/settings.json',
            description: 'Claude Code permissions (secret/git safety) with comments and recommended add-ons',
            badge: 'JSONC',
            content: settings
        }
    ];
}
