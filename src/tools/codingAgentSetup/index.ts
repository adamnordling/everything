import { readRecord, writeJson } from '../../core/storage';
import { el, req } from '../../core/dom';
import { createSectionRail } from '../../core/sectionRail';
import { button, commandBlocks, notes, option, preview, repoLink, type Preview } from './ui';
import { initCodexSetup } from './codex';
import { initGeminiSetup } from './gemini';
import { CHOICES, PROFILES, TOGGLES, buildSettings, npxBlocksCtx7, type Ctx7Mode, type Profile } from './options';
import { NOTES } from './notes';
import { PRESETS, RULES, buildFiles, buildScript, claudeMd, type PresetId } from './generate';
import template from './codingAgentSetupView.html?raw';
import '../projectScaffolder/projectScaffolder.css';
import './codingAgentSetup.css';

const STORAGE_KEY = 'everything:claude-code-setup:v1';
const INSTALL: [title: string, command: string][] = [
    ['macOS / Linux / WSL', 'curl -fsSL https://claude.ai/install.sh | bash'],
    ['Windows PowerShell', 'irm https://claude.ai/install.ps1 | iex'],
    ['npm (any system)', 'npm install -g @anthropic-ai/claude-code']
];

const CTX7_INSTALL: Record<Exclude<Ctx7Mode, 'none'>, [string, string][]> = {
    global: [['Install once, then set up', 'npm install -g ctx7\nctx7 setup --cli --claude']],
    npx: [['Set up (nothing installed)', 'npx ctx7@latest setup --cli --claude']]
};

interface Addon {
    name: string;
    about: string;
    repo: string;
    commands: [title: string, command: string][];
}

const ADDONS: Addon[] = [
    {
        name: 'Context7',
        about: 'Looks up current library documentation, so Claude does not rely on what it remembers from training. It installs a find-docs skill that Claude uses on its own.',
        repo: 'upstash/context7',
        // Its commands depend on the version picked, so they sit in the ctx7 panel
        commands: []
    },
    {
        name: 'Impeccable',
        about: 'Better interfaces. Commands such as /impeccable critique, audit and polish review and fix your UI, and a detector catches typical AI design habits. Run /impeccable init once in each project.',
        repo: 'pbakaus/impeccable',
        commands: [
            ['In your terminal, with the design hook', 'npx impeccable install'],
            [
                'Or as a plugin in Claude Code, then install it from /plugin',
                '/plugin marketplace add pbakaus/impeccable'
            ]
        ]
    },
    {
        name: 'Frontend design',
        about: "Anthropic's own plugin. A skill that steers new UI towards a deliberate design instead of the generic AI look. Lighter than Impeccable: nothing to run, it applies when Claude builds frontend.",
        repo: 'anthropics/claude-plugins-official',
        commands: [['In Claude Code', '/plugin install frontend-design@claude-plugins-official']]
    },
    {
        name: 'Ponytail',
        about: 'Makes Claude write the least code that solves the task. The plugin adds intensity levels and commands. Skip it if your CLAUDE.md already covers this.',
        repo: 'DietrichGebert/ponytail',
        commands: [
            ['In Claude Code', '/plugin marketplace add DietrichGebert/ponytail\n/plugin install ponytail@ponytail']
        ]
    },
    {
        name: 'i-have-adhd',
        about: 'Shapes replies so they are easy to act on: next action first, numbered steps, no filler. Turn it on with /i-have-adhd. Skip it if your CLAUDE.md already covers this.',
        repo: 'ayghri/i-have-adhd',
        commands: [
            ['In Claude Code', '/plugin marketplace add ayghri/i-have-adhd\n/plugin install i-have-adhd@i-have-adhd']
        ]
    },
    {
        name: 'Karpathy skills',
        about: 'The Karpathy guidelines as a plugin instead of a CLAUDE.md. Skip it if you picked them above.',
        repo: 'multica-ai/andrej-karpathy-skills',
        commands: [
            [
                'In Claude Code',
                '/plugin marketplace add forrestchang/andrej-karpathy-skills\n/plugin install andrej-karpathy-skills@karpathy-skills'
            ]
        ]
    }
];

interface State {
    preset: PresetId;
    ctx7: Ctx7Mode;
    platform: 'bash' | 'powershell';
    /** Which assistant's setup is on screen. */
    agent: 'claude' | 'codex' | 'gemini';
    toggles: string[];
    choices: Record<string, string>;
    /** Ids of the optional CLAUDE.md rules that are on. */
    rules: string[];
}

/** Storage may hold anything, so only values the page offers are taken from it. */
function loadState(): State {
    const saved = readRecord(STORAGE_KEY);
    const full = PROFILES[0] as Profile;
    const savedChoices = saved['choices'] as Record<string, unknown> | null | undefined;
    const savedToggles = saved['toggles'];
    const savedRules = saved['rules'];

    return {
        preset: PRESETS.find(p => p.id === saved['preset'])?.id ?? 'combined',
        ctx7: saved['ctx7'] === 'npx' || saved['ctx7'] === 'none' ? saved['ctx7'] : 'global',
        platform:
            saved['platform'] === 'bash' || saved['platform'] === 'powershell'
                ? saved['platform']
                : navigator.userAgent.includes('Windows')
                  ? 'powershell'
                  : 'bash',
        agent: saved['agent'] === 'codex' ? 'codex' : saved['agent'] === 'gemini' ? 'gemini' : 'claude',
        toggles: Array.isArray(savedToggles)
            ? TOGGLES.filter(t => savedToggles.includes(t.id)).map(t => t.id)
            : [...full.toggles],
        choices: savedChoices
            ? Object.fromEntries(
                  CHOICES.flatMap<[string, string]>(c => {
                      const value = c.values.find(([v]) => v === savedChoices[c.id])?.[0];
                      return value ? [[c.id, value]] : [];
                  })
              )
            : { ...full.choices },
        rules: RULES.map(r => r.id).filter(id => !Array.isArray(savedRules) || savedRules.includes(id))
    };
}

/** True when the clicked options are exactly the profile's. */
function matches(state: State, profile: Profile): boolean {
    const keys = Object.keys(profile.choices);
    return (
        state.toggles.length === profile.toggles.length &&
        profile.toggles.every(id => state.toggles.includes(id)) &&
        Object.values(state.choices).filter(Boolean).length === keys.length &&
        keys.every(key => state.choices[key] === profile.choices[key])
    );
}

/** A section's heading without its number, short enough for the rail. */
const railLabel = (heading: string): string =>
    heading
        .replace(/^\d+\.\s*/, '')
        .replace(/^Install script$/, 'Script')
        .replace(/^Install .*/, 'Install')
        .replace(/^Blocked commands$/, 'Blocked')
        .replace(/^Context7 docs$/, 'Context7');

export function initCodingAgentSetup(stage: HTMLElement): void {
    stage.innerHTML = template;

    const state = loadState();

    const script = preview(stage, 'script', 'Install script');
    const previews = ['CLAUDE.md', 'settings.json', 'statusline.mjs', 'skills/find-docs/SKILL.md'].map(
        path => [path, preview(stage, path, `~/.claude/${path}`)] as const
    );
    const presetHelp = req('#cas-preset-help', stage);
    const presetRepos = req('#cas-preset-repos', stage);
    const rules = req('#cas-rules', stage);
    const profileHelp = req('#cas-profile-help', stage);
    const addonAbout = req('#cas-addon-about', stage);
    const addonRepo = req('#cas-addon-repo', stage);
    const addonCommands = req('#cas-addon-commands', stage);
    const ctx7Panel = req('#cas-ctx7-panel', stage);
    const ctx7Install = req('#cas-ctx7-install', stage);
    const ctx7Note = req('#cas-ctx7-note', stage);
    const npxWarning = req('#cas-npx-warning', stage);

    function markActive(selector: string, attribute: string, value: string): void {
        stage.querySelectorAll<HTMLButtonElement>(`${selector} button`).forEach(btn => {
            const active = btn.getAttribute(attribute) === value;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', String(active));
        });
    }

    /** Keeps the scroll position unless the text changed. */
    function show({ root, text }: Preview, content: string | undefined): void {
        root.hidden = content === undefined;
        if (content !== undefined && text.value !== content) {
            text.value = content;
            text.scrollTop = 0;
        }
    }

    function render(): void {
        const toggles = new Set(state.toggles);
        const preset = PRESETS.find(p => p.id === state.preset) as (typeof PRESETS)[number];
        const markdown = claudeMd(preset, state.rules, state.ctx7);
        const files = buildFiles(
            markdown,
            buildSettings(toggles, state.choices, state.ctx7),
            state.ctx7,
            toggles.has('statusline')
        );

        for (const [path, target] of previews) show(target, files.find(f => f.path === path)?.content);
        show(script, buildScript(files, state.ctx7, state.platform));

        ctx7Install.replaceChildren(...(state.ctx7 === 'none' ? [] : commandBlocks(CTX7_INSTALL[state.ctx7])));
        ctx7Note.hidden = state.ctx7 === 'none';
        npxWarning.hidden = !npxBlocksCtx7(toggles, state.ctx7);

        presetHelp.textContent = preset.help;
        presetRepos.replaceChildren(...preset.repos.map(repoLink));
        rules.hidden = preset.id !== 'combined';

        const profile = PROFILES.findIndex(p => matches(state, p));
        profileHelp.textContent = PROFILES[profile]?.help ?? 'Your own mix.';
        markActive('#cas-profiles', 'data-profile', String(profile));
        markActive('#cas-presets', 'data-preset', state.preset);
        markActive('#cas-ctx7', 'data-ctx7', state.ctx7);
        markActive('#cas-platforms', 'data-platform', state.platform);
    }

    function showAddon(index: number): void {
        const addon = ADDONS[index] as Addon;
        addonAbout.textContent = addon.about;
        addonRepo.replaceChildren(repoLink(addon.repo));
        addonCommands.replaceChildren(...commandBlocks(addon.commands));
        addonCommands.hidden = addon.commands.length === 0;
        ctx7Panel.hidden = index !== 0;
        markActive('#cas-addon-tabs', 'data-addon', String(index));
    }

    function update(): void {
        writeJson(STORAGE_KEY, state);
        render();
    }

    function renderSettingsControls(): void {
        req('#cas-choices', stage).replaceChildren(
            ...CHOICES.map(choice => {
                const field = el('div', 'selector-field');
                const label = el('label', undefined, choice.label);
                const select = el('select', 'handbook-select');
                select.id = `cas-${choice.id.replace('.', '-')}`;
                label.htmlFor = select.id;
                select.append(...choice.values.map(([value, text]) => new Option(text, value)));
                select.value = state.choices[choice.id] ?? '';
                select.addEventListener('change', () => {
                    state.choices[choice.id] = select.value;
                    update();
                });
                const wrapper = el('div', 'select-wrapper');
                wrapper.append(select);
                field.append(label, wrapper, el('span', 'cas-help', choice.help));
                const note = NOTES[choice.id];
                if (note) field.append(notes(note));
                return field;
            })
        );

        const groups = [...new Set(TOGGLES.map(t => t.group))];
        req('#cas-toggles', stage).replaceChildren(
            ...groups.flatMap(group => {
                const list = el('div', 'cas-options');
                list.append(
                    ...TOGGLES.filter(t => t.group === group).map(toggle =>
                        option(
                            toggle.label,
                            toggle.help,
                            state.toggles.includes(toggle.id),
                            checked => {
                                state.toggles = checked
                                    ? [...state.toggles, toggle.id]
                                    : state.toggles.filter(id => id !== toggle.id);
                                update();
                            },
                            NOTES[toggle.id]
                        )
                    )
                );
                return [el('h3', 'cas-group', group), list];
            })
        );
    }

    req('#cas-install', stage).append(...commandBlocks(INSTALL));
    req('#cas-addon-tabs', stage).append(
        ...ADDONS.map((addon, index) => {
            const btn = button('section-tab-btn', addon.name, () => {
                showAddon(index);
            });
            btn.dataset['addon'] = String(index);
            return btn;
        })
    );

    req('#cas-presets', stage).append(
        ...PRESETS.map(preset => {
            const btn = button('section-tab-btn', preset.label, () => {
                state.preset = preset.id;
                update();
            });
            btn.dataset['preset'] = preset.id;
            return btn;
        })
    );

    req('#cas-profiles', stage).append(
        ...PROFILES.map((profile, index) => {
            const btn = button('section-tab-btn', profile.label, () => {
                state.toggles = [...profile.toggles];
                state.choices = { ...profile.choices };
                renderSettingsControls();
                update();
            });
            btn.dataset['profile'] = String(index);
            return btn;
        })
    );

    rules.append(
        ...RULES.map(rule =>
            option(
                rule.label,
                rule.help,
                state.rules.includes(rule.id),
                checked => {
                    state.rules = checked ? [...state.rules, rule.id] : state.rules.filter(id => id !== rule.id);
                    update();
                },
                NOTES[rule.id]
            )
        )
    );

    stage.querySelectorAll<HTMLButtonElement>('#cas-ctx7 button').forEach(btn => {
        btn.addEventListener('click', () => {
            state.ctx7 = btn.dataset['ctx7'] as Ctx7Mode;
            update();
        });
    });
    stage.querySelectorAll<HTMLButtonElement>('#cas-platforms button').forEach(btn => {
        btn.addEventListener('click', () => {
            state.platform = btn.dataset['platform'] as State['platform'];
            update();
        });
    });

    const setRail = createSectionRail(stage, stage, 'Steps');

    function showAgent(): void {
        req('#cas-claude', stage).hidden = state.agent !== 'claude';
        req('#cas-codex', stage).hidden = state.agent !== 'codex';
        req('#cas-gemini', stage).hidden = state.agent !== 'gemini';
        markActive('#cas-agents', 'data-agent', state.agent);
        setRail(
            [...stage.querySelectorAll<HTMLElement>('.cas-agent:not([hidden]) > section')].map(target => ({
                label: railLabel(target.querySelector('h2')?.textContent ?? ''),
                target
            }))
        );
    }

    stage.querySelectorAll<HTMLButtonElement>('#cas-agents button').forEach(btn => {
        btn.addEventListener('click', () => {
            state.agent = btn.dataset['agent'] as State['agent'];
            writeJson(STORAGE_KEY, state);
            showAgent();
        });
    });

    renderSettingsControls();
    render();
    showAddon(0);
    initCodexSetup(req('#cas-codex', stage));
    initGeminiSetup(req('#cas-gemini', stage));
    showAgent();
}
