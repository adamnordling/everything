/** The Codex side of the setup page: AGENTS.md, config.toml, blocked commands, Context7 and one install script. */

import { el, req } from '../../core/dom';
import { readRecord, writeJson } from '../../core/storage';
import { PRESETS, RULES, claudeMd, type PresetId } from './generate';
import findDocs from './presets/find-docs.md?raw';
import { button, commandBlocks, option, preview, repoLink, type Preview } from './ui';
import template from './codexView.html?raw';

const STORAGE_KEY = 'everything:claude-code-setup:codex:v1';

const INSTALL: [title: string, command: string][] = [
    ['macOS / Linux', 'curl -fsSL https://chatgpt.com/codex/install.sh | sh'],
    ['Windows', 'powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"'],
    ['npm (any system)', 'npm install -g @openai/codex']
];

interface Choice {
    /** The config.toml key. */
    id: string;
    help: string;
    values: string[];
}

const CHOICES: Choice[] = [
    {
        id: 'model_reasoning_effort',
        help: 'How hard Codex thinks. Higher is slower and costs more.',
        values: ['low', 'medium', 'high', 'xhigh']
    },
    {
        id: 'approval_policy',
        help: 'on-request lets Codex ask before going further; never means it does not ask.',
        values: ['on-request', 'never']
    },
    {
        id: 'sandbox_mode',
        help: 'What commands may touch. read-only is the safest, danger-full-access removes the sandbox.',
        values: ['read-only', 'workspace-write', 'danger-full-access']
    },
    {
        id: 'web_search',
        help: 'cached uses stored results, live fetches fresh ones.',
        values: ['disabled', 'cached', 'live']
    },
    { id: 'model_verbosity', help: 'How long the answers are.', values: ['low', 'medium', 'high'] },
    { id: 'file_opener', help: 'Which editor file links open in.', values: ['vscode', 'cursor', 'windsurf', 'none'] }
];

interface Toggle {
    id: string;
    label: string;
    help: string;
    /** A top-level line, or one under a table. */
    line: string;
    table?: string;
}

const TOGGLES: Toggle[] = [
    {
        id: 'no-update-check',
        label: 'No update check',
        help: 'Skips the check at startup.',
        line: 'check_for_update_on_startup = false'
    },
    {
        id: 'hide-reasoning',
        label: 'Hide reasoning',
        help: 'Keeps the thinking out of the output.',
        line: 'hide_agent_reasoning = true'
    },
    {
        id: 'no-history',
        label: 'No saved history',
        help: 'Prompts are not written to disk.',
        line: 'persistence = "none"',
        table: 'history'
    },
    {
        id: 'notify',
        label: 'Notifications',
        help: 'Tells you when Codex is waiting.',
        line: 'notifications = true',
        table: 'tui'
    }
];

interface Block {
    id: string;
    label: string;
    help: string;
    /** The command, then the words after it that are refused; empty refuses the command itself. */
    commands: string[];
    then: string[];
}

const BLOCKS: Block[] = [
    {
        id: 'git-write',
        label: 'No git changes',
        help: 'Codex can read history but not commit, push or rewrite it.',
        commands: ['git'],
        then: [
            'add',
            'commit',
            'push',
            'pull',
            'reset',
            'rebase',
            'merge',
            'checkout',
            'switch',
            'restore',
            'stash',
            'clean'
        ]
    },
    {
        id: 'recursive-delete',
        label: 'No recursive delete',
        help: 'Refuses rm -rf and rm -fr. Other ways to delete still work.',
        commands: ['rm'],
        then: ['-rf', '-fr']
    },
    {
        id: 'js-tools',
        label: 'No JavaScript tools',
        help: 'No package managers, linters or type checks.',
        commands: ['npm', 'npx', 'pnpm', 'yarn', 'bun', 'eslint', 'tsc'],
        then: []
    }
];

interface Profile {
    label: string;
    help: string;
    choices: Record<string, string>;
    toggles: string[];
    blocks: string[];
}

const PROFILES: Profile[] = [
    {
        label: 'My pick',
        help: 'Works inside the project, asks when it needs more, and never touches git or JavaScript tools.',
        choices: {
            model_reasoning_effort: 'medium',
            approval_policy: 'on-request',
            sandbox_mode: 'workspace-write',
            web_search: 'cached'
        },
        toggles: ['notify'],
        blocks: ['git-write', 'recursive-delete', 'js-tools']
    },
    {
        label: 'Careful',
        help: 'For work code: reads freely, asks before changing anything.',
        choices: { approval_policy: 'on-request', sandbox_mode: 'read-only', web_search: 'disabled' },
        toggles: ['no-history'],
        blocks: ['git-write', 'recursive-delete']
    },
    {
        label: 'Codex defaults',
        help: 'Sets nothing, so Codex behaves as it ships.',
        choices: {},
        toggles: [],
        blocks: []
    }
];

type Ctx7 = 'mcp' | 'skill' | 'none';

const CTX7_HELP: Record<Ctx7, string> = {
    mcp: 'Adds the Context7 server to config.toml. Codex starts it with npx when needed.',
    skill: 'Installs the ctx7 command and a find-docs skill in ~/.agents/skills. Codex may ask before it uses the network.',
    none: 'No documentation lookup.'
};

interface State {
    preset: PresetId;
    rules: string[];
    choices: Record<string, string>;
    toggles: string[];
    blocks: string[];
    ctx7: Ctx7;
    platform: 'bash' | 'powershell';
}

/** Storage may hold anything, so only values the page offers are taken from it. */
function loadState(): State {
    const saved = readRecord(STORAGE_KEY);
    const mine = PROFILES[0] as Profile;
    const known = (value: unknown, all: string[], fallback: string[]): string[] =>
        Array.isArray(value) ? all.filter(id => value.includes(id)) : [...fallback];
    const choices = saved['choices'] as Record<string, unknown> | null | undefined;
    return {
        preset: PRESETS.find(p => p.id === saved['preset'])?.id ?? 'combined',
        rules: known(
            saved['rules'],
            RULES.map(r => r.id),
            RULES.map(r => r.id)
        ),
        choices: choices
            ? Object.fromEntries(
                  CHOICES.flatMap<[string, string]>(c => {
                      const value = c.values.find(v => v === choices[c.id]);
                      return value ? [[c.id, value]] : [];
                  })
              )
            : { ...mine.choices },
        toggles: known(
            saved['toggles'],
            TOGGLES.map(t => t.id),
            mine.toggles
        ),
        blocks: known(
            saved['blocks'],
            BLOCKS.map(b => b.id),
            mine.blocks
        ),
        ctx7: saved['ctx7'] === 'skill' || saved['ctx7'] === 'none' ? saved['ctx7'] : 'mcp',
        platform:
            saved['platform'] === 'bash' || saved['platform'] === 'powershell'
                ? saved['platform']
                : navigator.userAgent.includes('Windows')
                  ? 'powershell'
                  : 'bash'
    };
}

function agentsMd(state: State): string {
    const preset = PRESETS.find(p => p.id === state.preset) as (typeof PRESETS)[number];
    const text = claudeMd(preset, state.rules, state.ctx7 === 'none' ? 'none' : 'global').replaceAll(
        'CLAUDE.md',
        'AGENTS.md'
    );
    return state.ctx7 === 'mcp' ? text.replace('with `ctx7`', 'with Context7') : text;
}

function configToml(state: State): string {
    const on = TOGGLES.filter(t => state.toggles.includes(t.id));
    const lines = [
        ...CHOICES.flatMap(c => (state.choices[c.id] ? [`${c.id} = "${state.choices[c.id] ?? ''}"`] : [])),
        ...on.filter(t => !t.table).map(t => t.line)
    ];
    // Tables come last: every line after a header belongs to it
    for (const t of on) if (t.table) lines.push('', `[${t.table}]`, t.line);
    if (state.ctx7 === 'mcp') {
        lines.push('', '[mcp_servers.context7]', 'command = "npx"', 'args = ["-y", "@upstash/context7-mcp"]');
    }
    return lines.join('\n').trim();
}

const list = (words: string[]): string => `[${words.map(w => `"${w}"`).join(', ')}]`;

function rulesFile(state: State): string {
    return BLOCKS.filter(b => state.blocks.includes(b.id))
        .map(b => {
            const first = b.commands.length > 1 ? list(b.commands) : `"${b.commands.join()}"`;
            const pattern = b.then.length ? `[${first}, ${list(b.then)}]` : `[${first}]`;
            return `prefix_rule(\n    pattern = ${pattern},\n    decision = "forbidden",\n    justification = "${b.label}",\n)`;
        })
        .join('\n\n');
}

interface SetupFile {
    /** Under the Codex folder, or under `~/.agents` for skills. */
    root: 'codex' | 'agents';
    path: string;
    content: string;
}

const END = 'CODEX_SETUP_EOF';

/** A script that writes the files, keeping a timestamped copy of anything it replaces. */
function buildScript(files: SetupFile[], ctx7: Ctx7, platform: State['platform']): string {
    const body = (content: string): string => content.replace(/\r\n/g, '\n').replace(/\n$/, '');
    if (platform === 'powershell') {
        return [
            `$ErrorActionPreference = "Stop"`,
            `$codex = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $HOME ".codex" }`,
            `$agents = Join-Path $HOME ".agents"`,
            `$stamp = Get-Date -Format "yyyyMMdd-HHmmss"`,
            `function Save-File($path, $content) {`,
            `    New-Item -ItemType Directory -Force -Path (Split-Path $path) | Out-Null`,
            `    if (Test-Path $path) { Copy-Item $path "$path.bak-$stamp" }`,
            `    [IO.File]::WriteAllText($path, $content + "\`n")`,
            `    Write-Host "Wrote $path"`,
            `}`,
            ...(ctx7 === 'skill' ? ['npm install -g ctx7'] : []),
            ...files.map(f => `Save-File (Join-Path $${f.root} "${f.path}") @'\n${body(f.content)}\n'@`)
        ].join('\n');
    }
    return [
        `#!/usr/bin/env bash`,
        `set -euo pipefail`,
        `codex="\${CODEX_HOME:-$HOME/.codex}"`,
        `agents="$HOME/.agents"`,
        `stamp="$(date +%Y%m%d-%H%M%S)"`,
        `save() {`,
        `    mkdir -p "$(dirname "$1")"`,
        `    if [ -f "$1" ]; then cp "$1" "$1.bak-$stamp"; fi`,
        `    cat > "$1"`,
        `    echo "Wrote $1"`,
        `}`,
        ...(ctx7 === 'skill' ? ['npm install -g ctx7'] : []),
        ...files.map(f => `save "$${f.root}/${f.path}" << '${END}'\n${body(f.content)}\n${END}`)
    ].join('\n');
}

const matches = (state: State, profile: Profile): boolean => {
    const same = (a: string[], b: string[]): boolean => a.length === b.length && a.every(x => b.includes(x));
    const keys = Object.keys(profile.choices);
    return (
        same(state.toggles, profile.toggles) &&
        same(state.blocks, profile.blocks) &&
        Object.values(state.choices).filter(Boolean).length === keys.length &&
        keys.every(k => state.choices[k] === profile.choices[k])
    );
};

export function initCodexSetup(stage: HTMLElement): void {
    stage.innerHTML = template;
    const state = loadState();

    const agents = preview(stage, 'agents', '~/.codex/AGENTS.md');
    const config = preview(stage, 'config', '~/.codex/config.toml');
    const rules = preview(stage, 'rules', '~/.codex/rules/setup.rules');
    const skill = preview(stage, 'skill', '~/.agents/skills/find-docs/SKILL.md');
    const script = preview(stage, 'script', 'Install script');

    function markActive(selector: string, attribute: string, value: string): void {
        stage.querySelectorAll<HTMLButtonElement>(`${selector} button`).forEach(btn => {
            const active = btn.getAttribute(attribute) === value;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', String(active));
        });
    }

    function show({ root, text }: Preview, content: string): void {
        root.hidden = content === '';
        if (text.value !== content) {
            text.value = content;
            text.scrollTop = 0;
        }
    }

    function render(): void {
        const preset = PRESETS.find(p => p.id === state.preset) as (typeof PRESETS)[number];
        const files: SetupFile[] = [
            { root: 'codex' as const, path: 'AGENTS.md', content: agentsMd(state) },
            { root: 'codex' as const, path: 'config.toml', content: configToml(state) },
            { root: 'codex' as const, path: 'rules/setup.rules', content: rulesFile(state) },
            {
                root: 'agents' as const,
                path: 'skills/find-docs/SKILL.md',
                content: state.ctx7 === 'skill' ? findDocs : ''
            }
        ];
        [agents, config, rules, skill].forEach((target, i) => {
            show(target, files[i]?.content ?? '');
        });
        // An emptied rules file is still written, so that rules switched off stop applying
        show(
            script,
            buildScript(
                files.filter(f => f.content || f.path.startsWith('rules/')),
                state.ctx7,
                state.platform
            )
        );

        req('#cx-preset-help', stage).textContent = preset.help.replaceAll('CLAUDE.md', 'AGENTS.md');
        req('#cx-preset-repos', stage).replaceChildren(...preset.repos.map(repoLink));
        req('#cx-rules', stage).hidden = preset.id !== 'combined';
        req('#cx-ctx7-help', stage).textContent = CTX7_HELP[state.ctx7];
        const profile = PROFILES.findIndex(p => matches(state, p));
        req('#cx-profile-help', stage).textContent = PROFILES[profile]?.help ?? 'Your own mix.';
        markActive('#cx-profiles', 'data-profile', String(profile));
        markActive('#cx-presets', 'data-preset', state.preset);
        markActive('#cx-ctx7', 'data-ctx7', state.ctx7);
        markActive('#cx-platforms', 'data-platform', state.platform);
    }

    function update(): void {
        writeJson(STORAGE_KEY, state);
        render();
    }

    const flip = (ids: string[], id: string, on: boolean): string[] => (on ? [...ids, id] : ids.filter(x => x !== id));

    function renderControls(): void {
        req('#cx-choices', stage).replaceChildren(
            ...CHOICES.map(choice => {
                const field = el('div', 'selector-field');
                const label = el('label', undefined, choice.id);
                const select = el('select', 'handbook-select');
                select.id = `cx-${choice.id}`;
                label.htmlFor = select.id;
                select.append(new Option('Default', ''), ...choice.values.map(v => new Option(v, v)));
                select.value = state.choices[choice.id] ?? '';
                select.addEventListener('change', () => {
                    state.choices[choice.id] = select.value;
                    update();
                });
                const wrapper = el('div', 'select-wrapper');
                wrapper.append(select);
                field.append(label, wrapper, el('span', 'cas-help', choice.help));
                return field;
            })
        );
        req('#cx-toggles', stage).replaceChildren(
            ...TOGGLES.map(t =>
                option(t.label, t.help, state.toggles.includes(t.id), on => {
                    state.toggles = flip(state.toggles, t.id, on);
                    update();
                })
            )
        );
        req('#cx-blocks', stage).replaceChildren(
            ...BLOCKS.map(b =>
                option(b.label, b.help, state.blocks.includes(b.id), on => {
                    state.blocks = flip(state.blocks, b.id, on);
                    update();
                })
            )
        );
    }

    req('#cx-install', stage).append(...commandBlocks(INSTALL));
    req('#cx-presets', stage).append(
        ...PRESETS.map(preset => {
            const btn = button('section-tab-btn', preset.label, () => {
                state.preset = preset.id;
                update();
            });
            btn.dataset['preset'] = preset.id;
            return btn;
        })
    );
    req('#cx-profiles', stage).append(
        ...PROFILES.map((profile, index) => {
            const btn = button('section-tab-btn', profile.label, () => {
                state.choices = { ...profile.choices };
                state.toggles = [...profile.toggles];
                state.blocks = [...profile.blocks];
                renderControls();
                update();
            });
            btn.dataset['profile'] = String(index);
            return btn;
        })
    );
    req('#cx-rules', stage).append(
        ...RULES.map(rule =>
            option(rule.label, rule.help.replace('Claude', 'Codex'), state.rules.includes(rule.id), on => {
                state.rules = flip(state.rules, rule.id, on);
                update();
            })
        )
    );
    stage.querySelectorAll<HTMLButtonElement>('#cx-ctx7 button').forEach(btn => {
        btn.addEventListener('click', () => {
            state.ctx7 = btn.dataset['ctx7'] as Ctx7;
            update();
        });
    });
    stage.querySelectorAll<HTMLButtonElement>('#cx-platforms button').forEach(btn => {
        btn.addEventListener('click', () => {
            state.platform = btn.dataset['platform'] as State['platform'];
            update();
        });
    });

    renderControls();
    render();
}
