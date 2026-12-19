/** The Gemini CLI side of the setup page: GEMINI.md, settings.json, blocked commands, Context7 and one install script. */

import { el, req } from '../../core/dom';
import { readRecord, writeJson } from '../../core/storage';
import { PRESETS, RULES, claudeMd, type PresetId } from './generate';
import { button, commandBlocks, notes, option, preview, repoLink, type Preview } from './ui';
import {
    BLOCKS,
    CHOICES,
    PROFILES,
    TOGGLES,
    buildPolicy,
    buildSettings,
    type Ctx7,
    type Profile
} from './geminiOptions';
import template from './geminiView.html?raw';

const STORAGE_KEY = 'everything:claude-code-setup:gemini:v1';

const INSTALL: [title: string, command: string][] = [
    ['npm (any system)', 'npm install -g @google/gemini-cli'],
    ['Without installing', 'npx @google/gemini-cli'],
    ['macOS / Linux with Homebrew', 'brew install gemini-cli']
];

const CTX7_HELP: Record<Ctx7, string> = {
    mcp: 'Adds the Context7 server to settings.json. Gemini CLI starts it with npx when needed.',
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
                      const value = c.values.find(([v]) => v === choices[c.id])?.[0];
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
        ctx7: saved['ctx7'] === 'none' ? 'none' : 'mcp',
        platform:
            saved['platform'] === 'bash' || saved['platform'] === 'powershell'
                ? saved['platform']
                : navigator.userAgent.includes('Windows')
                  ? 'powershell'
                  : 'bash'
    };
}

function geminiMd(state: State): string {
    const preset = PRESETS.find(p => p.id === state.preset) as (typeof PRESETS)[number];
    const text = claudeMd(preset, state.rules, state.ctx7 === 'none' ? 'none' : 'global').replaceAll(
        'CLAUDE.md',
        'GEMINI.md'
    );
    return state.ctx7 === 'mcp' ? text.replace('with `ctx7`', 'with Context7') : text;
}

interface SetupFile {
    /** Relative to `~/.gemini`. */
    path: string;
    content: string;
}

const END = 'GEMINI_SETUP_EOF';

/** A script that writes the files, keeping a timestamped copy of anything it replaces. */
function buildScript(files: SetupFile[], platform: State['platform']): string {
    const body = (content: string): string => content.replace(/\r\n/g, '\n').replace(/\n$/, '');
    if (platform === 'powershell') {
        return [
            `$ErrorActionPreference = "Stop"`,
            `$dir = Join-Path $HOME ".gemini"`,
            `$stamp = Get-Date -Format "yyyyMMdd-HHmmss"`,
            `function Save-File($name, $content) {`,
            `    $path = Join-Path $dir $name`,
            `    New-Item -ItemType Directory -Force -Path (Split-Path $path) | Out-Null`,
            `    if (Test-Path $path) { Copy-Item $path "$path.bak-$stamp" }`,
            `    [IO.File]::WriteAllText($path, $content + "\`n")`,
            `    Write-Host "Wrote $path"`,
            `}`,
            ...files.map(f => `Save-File "${f.path}" @'\n${body(f.content)}\n'@`)
        ].join('\n');
    }
    return [
        `#!/usr/bin/env bash`,
        `set -euo pipefail`,
        `dir="$HOME/.gemini"`,
        `stamp="$(date +%Y%m%d-%H%M%S)"`,
        `save() {`,
        `    mkdir -p "$(dirname "$dir/$1")"`,
        `    if [ -f "$dir/$1" ]; then cp "$dir/$1" "$dir/$1.bak-$stamp"; fi`,
        `    cat > "$dir/$1"`,
        `    echo "Wrote $dir/$1"`,
        `}`,
        ...files.map(f => `save "${f.path}" << '${END}'\n${body(f.content)}\n${END}`)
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

export function initGeminiSetup(stage: HTMLElement): void {
    stage.innerHTML = template;
    const state = loadState();

    const instructions = preview(stage, 'md', '~/.gemini/GEMINI.md');
    const settings = preview(stage, 'settings', '~/.gemini/settings.json');
    const policy = preview(stage, 'policy', '~/.gemini/policies/setup.toml');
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
            { path: 'GEMINI.md', content: geminiMd(state) },
            { path: 'settings.json', content: buildSettings(state.choices, state.toggles, state.ctx7) },
            { path: 'policies/setup.toml', content: buildPolicy(state.blocks) }
        ];
        [instructions, settings, policy].forEach((target, i) => {
            show(target, files[i]?.content ?? '');
        });
        // An emptied policy file is still written, so that rules switched off stop applying
        show(
            script,
            buildScript(
                files.filter(f => f.content || f.path.startsWith('policies/')),
                state.platform
            )
        );

        req('#gm-preset-help', stage).textContent = preset.help.replaceAll('CLAUDE.md', 'GEMINI.md');
        req('#gm-preset-repos', stage).replaceChildren(...preset.repos.map(repoLink));
        req('#gm-rules', stage).hidden = preset.id !== 'combined';
        req('#gm-ctx7-help', stage).textContent = CTX7_HELP[state.ctx7];
        const profile = PROFILES.findIndex(p => matches(state, p));
        req('#gm-profile-help', stage).textContent = PROFILES[profile]?.help ?? 'Your own mix.';
        markActive('#gm-profiles', 'data-profile', String(profile));
        markActive('#gm-presets', 'data-preset', state.preset);
        markActive('#gm-ctx7', 'data-ctx7', state.ctx7);
        markActive('#gm-platforms', 'data-platform', state.platform);
    }

    function update(): void {
        writeJson(STORAGE_KEY, state);
        render();
    }

    const flip = (ids: string[], id: string, on: boolean): string[] => (on ? [...ids, id] : ids.filter(x => x !== id));

    function renderControls(): void {
        req('#gm-choices', stage).replaceChildren(
            ...CHOICES.map(choice => {
                const field = el('div', 'selector-field');
                const label = el('label', undefined, choice.id);
                const select = el('select', 'handbook-select');
                select.id = `gm-${choice.id.replaceAll('.', '-')}`;
                label.htmlFor = select.id;
                select.append(...choice.values.map(([value, text]) => new Option(text, value)));
                select.value = state.choices[choice.id] ?? '';
                select.addEventListener('change', () => {
                    state.choices[choice.id] = select.value;
                    update();
                });
                const wrapper = el('div', 'select-wrapper');
                wrapper.append(select);
                field.append(label, wrapper, el('span', 'cas-help', choice.help), notes(choice.note));
                return field;
            })
        );
        const groups = [...new Set(TOGGLES.map(t => t.group))];
        req('#gm-toggles', stage).replaceChildren(
            ...groups.flatMap(group => {
                const items = el('div', 'cas-options');
                items.append(
                    ...TOGGLES.filter(t => t.group === group).map(t =>
                        option(
                            t.label,
                            t.help,
                            state.toggles.includes(t.id),
                            on => {
                                state.toggles = flip(state.toggles, t.id, on);
                                update();
                            },
                            t.note
                        )
                    )
                );
                return [el('h3', 'cas-group', group), items];
            })
        );
        req('#gm-blocks', stage).replaceChildren(
            ...BLOCKS.map(b =>
                option(
                    b.label,
                    b.help,
                    state.blocks.includes(b.id),
                    on => {
                        state.blocks = flip(state.blocks, b.id, on);
                        update();
                    },
                    b.note
                )
            )
        );
    }

    req('#gm-install', stage).append(...commandBlocks(INSTALL));
    req('#gm-presets', stage).append(
        ...PRESETS.map(preset => {
            const btn = button('section-tab-btn', preset.label, () => {
                state.preset = preset.id;
                update();
            });
            btn.dataset['preset'] = preset.id;
            return btn;
        })
    );
    req('#gm-profiles', stage).append(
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
    req('#gm-rules', stage).append(
        ...RULES.map(rule =>
            option(rule.label, rule.help.replace('Claude', 'Gemini'), state.rules.includes(rule.id), on => {
                state.rules = flip(state.rules, rule.id, on);
                update();
            })
        )
    );
    stage.querySelectorAll<HTMLButtonElement>('#gm-ctx7 button').forEach(btn => {
        btn.addEventListener('click', () => {
            state.ctx7 = btn.dataset['ctx7'] as Ctx7;
            update();
        });
    });
    stage.querySelectorAll<HTMLButtonElement>('#gm-platforms button').forEach(btn => {
        btn.addEventListener('click', () => {
            state.platform = btn.dataset['platform'] as State['platform'];
            update();
        });
    });

    renderControls();
    render();
}
