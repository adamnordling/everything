import { readRecord, writeJson } from '../../core/storage';
import { copyText, el, req } from '../../core/dom';
import { CHOICES, PROFILES, TOGGLES, buildSettings, npxBlocksCtx7, type Ctx7Mode, type Profile } from './options';
import { PRESETS, buildFiles, buildScript, type PresetId } from './generate';
import template from './claudeCodeSetupView.html?raw';
import '../projectScaffolder/projectScaffolder.css';
import './claudeCodeSetup.css';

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
    url: string;
    commands: [title: string, command: string][];
}

const ADDONS: Addon[] = [
    {
        name: 'Impeccable',
        about: 'Better interfaces. Commands such as /impeccable critique, audit and polish review and fix your UI, and a detector catches typical AI design habits. Run /impeccable init once in each project.',
        url: 'https://github.com/pbakaus/impeccable',
        commands: [
            ['In your terminal, with the design hook', 'npx impeccable install'],
            ['Or as a plugin in Claude Code, then install it from /plugin', '/plugin marketplace add pbakaus/impeccable']
        ]
    },
    {
        name: 'Frontend design',
        about: "Anthropic's own plugin. A skill that steers new UI towards a deliberate design instead of the generic AI look. Lighter than Impeccable: nothing to run, it applies when Claude builds frontend.",
        url: 'https://github.com/anthropics/claude-plugins-official',
        commands: [['In Claude Code', '/plugin install frontend-design@claude-plugins-official']]
    },
    {
        name: 'Ponytail',
        about: 'Makes Claude write the least code that solves the task. The plugin adds intensity levels and commands. Skip it if your CLAUDE.md already covers this.',
        url: 'https://github.com/DietrichGebert/ponytail',
        commands: [
            ['In Claude Code', '/plugin marketplace add DietrichGebert/ponytail\n/plugin install ponytail@ponytail']
        ]
    },
    {
        name: 'i-have-adhd',
        about: 'Shapes replies so they are easy to act on: next action first, numbered steps, no filler. Turn it on with /i-have-adhd. Skip it if your CLAUDE.md already covers this.',
        url: 'https://github.com/ayghri/i-have-adhd',
        commands: [
            ['In Claude Code', '/plugin marketplace add ayghri/i-have-adhd\n/plugin install i-have-adhd@i-have-adhd']
        ]
    },
    {
        name: 'Karpathy skills',
        about: 'The Karpathy guidelines as a plugin instead of a CLAUDE.md. Skip it if you picked them above.',
        url: 'https://github.com/multica-ai/andrej-karpathy-skills',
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
    toggles: string[];
    choices: Record<string, string>;
}

/** Storage may hold anything, so only values the page offers are taken from it. */
function loadState(): State {
    const saved = readRecord(STORAGE_KEY);
    const full = PROFILES[0] as Profile;
    const savedChoices = saved['choices'] as Record<string, unknown> | null | undefined;
    const savedToggles = saved['toggles'];

    return {
        preset: PRESETS.find(p => p.id === saved['preset'])?.id ?? 'combined',
        ctx7: saved['ctx7'] === 'npx' || saved['ctx7'] === 'none' ? saved['ctx7'] : 'global',
        platform:
            saved['platform'] === 'bash' || saved['platform'] === 'powershell'
                ? saved['platform']
                : navigator.userAgent.includes('Windows')
                  ? 'powershell'
                  : 'bash',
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
            : { ...full.choices }
    };
}

function button(className: string, text: string, onClick: () => void): HTMLButtonElement {
    const node = el('button', className, text);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
}

function commandBlocks(commands: [string, string][]): HTMLElement[] {
    return commands.map(([title, command]) => {
        const block = el('div', 'ccs-command');
        const copy = button('btn-action-pill', 'Copy', () => {
            copyText(command, copy);
        });
        copy.setAttribute('aria-label', `Copy: ${title}`);
        block.append(el('strong', undefined, title), el('pre', undefined, command), copy);
        return block;
    });
}

function externalLink(text: string, url: string): HTMLAnchorElement {
    const link = el('a', undefined, text);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
}

function addonCard(addon: Addon): HTMLElement {
    const card = el('article', 'ccs-addon');
    const about = el('p', 'ps-desc', `${addon.about} `);
    about.append(externalLink('GitHub', addon.url));
    const commands = el('div', 'ccs-commands');
    commands.append(...commandBlocks(addon.commands));
    card.append(el('h3', undefined, addon.name), about, commands);
    return card;
}

interface Preview {
    root: HTMLElement;
    text: HTMLTextAreaElement;
}

/** A read-only code window with a copy button, placed in `[data-preview="name"]`. */
function preview(stage: HTMLElement, name: string, title: string): Preview {
    const root = req(`[data-preview="${name}"]`, stage);
    root.className = 'terminal-code-window';
    const text = el('textarea', 'terminal-code-area ccs-preview');
    text.readOnly = true;
    text.spellcheck = false;
    text.setAttribute('aria-label', title);
    const bar = el('div', 'terminal-bar');
    const badge = el('div', 'terminal-badge');
    badge.append(el('span', 'terminal-dot'), el('span', 'terminal-title', title));
    const copy = button('btn-action-pill', 'Copy', () => {
        copyText(text.value, copy);
    });
    copy.setAttribute('aria-label', `Copy ${title}`);
    bar.append(badge, copy);
    root.append(bar, text);
    return { root, text };
}

export function initClaudeCodeSetup(stage: HTMLElement): void {
    stage.innerHTML = template;

    const state = loadState();

    const script = preview(stage, 'script', 'Install script');
    const previews = ['CLAUDE.md', 'settings.json', 'skills/find-docs/SKILL.md'].map(
        path => [path, preview(stage, path, `~/.claude/${path}`)] as const
    );
    const presetHelp = req('#ccs-preset-help', stage);
    const ctx7Install = req('#ccs-ctx7-install', stage);
    const ctx7Note = req('#ccs-ctx7-note', stage);
    const npxWarning = req('#ccs-npx-warning', stage);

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
        const files = buildFiles(preset, buildSettings(toggles, state.choices, state.ctx7), state.ctx7);

        for (const [path, target] of previews) show(target, files.find(f => f.path === path)?.content);
        show(script, buildScript(files, state.ctx7, state.platform));

        ctx7Install.replaceChildren(...(state.ctx7 === 'none' ? [] : commandBlocks(CTX7_INSTALL[state.ctx7])));
        ctx7Note.hidden = state.ctx7 === 'none';
        npxWarning.hidden = !npxBlocksCtx7(toggles, state.ctx7);

        presetHelp.replaceChildren(
            preset.help,
            ...preset.sources.flatMap(([name, url]) => [' · ', externalLink(name, url)])
        );
        markActive('#ccs-presets', 'data-preset', state.preset);
        markActive('#ccs-ctx7', 'data-ctx7', state.ctx7);
        markActive('#ccs-platforms', 'data-platform', state.platform);
    }

    function update(): void {
        writeJson(STORAGE_KEY, state);
        render();
    }

    function renderSettingsControls(): void {
        req('#ccs-choices', stage).replaceChildren(
            ...CHOICES.map(choice => {
                const field = el('div', 'selector-field');
                const label = el('label', undefined, choice.label);
                const select = el('select', 'handbook-select');
                select.id = `ccs-${choice.id.replace('.', '-')}`;
                label.htmlFor = select.id;
                select.append(...choice.values.map(([value, text]) => new Option(text, value)));
                select.value = state.choices[choice.id] ?? '';
                select.addEventListener('change', () => {
                    state.choices[choice.id] = select.value;
                    update();
                });
                const wrapper = el('div', 'select-wrapper');
                wrapper.append(select);
                field.append(label, wrapper, el('span', 'ccs-help', choice.help));
                return field;
            })
        );

        const groups = [...new Set(TOGGLES.map(t => t.group))];
        req('#ccs-toggles', stage).replaceChildren(
            ...groups.flatMap(group => {
                const list = el('div', 'ccs-options');
                list.append(
                    ...TOGGLES.filter(t => t.group === group).map(toggle => {
                        const row = el('label', 'ccs-option');
                        const box = el('input', 'task-check-custom');
                        box.type = 'checkbox';
                        box.checked = state.toggles.includes(toggle.id);
                        box.addEventListener('change', () => {
                            state.toggles = box.checked
                                ? [...state.toggles, toggle.id]
                                : state.toggles.filter(id => id !== toggle.id);
                            update();
                        });
                        const text = el('span', undefined, toggle.label);
                        text.append(el('small', undefined, toggle.help));
                        row.append(box, text);
                        return row;
                    })
                );
                return [el('h3', 'ccs-group', group), list];
            })
        );
    }

    req('#ccs-install', stage).append(...commandBlocks(INSTALL));
    req('#ccs-addons', stage).append(...ADDONS.map(addonCard));

    req('#ccs-presets', stage).append(
        ...PRESETS.map(preset => {
            const btn = button('section-tab-btn', preset.label, () => {
                state.preset = preset.id;
                update();
            });
            btn.dataset['preset'] = preset.id;
            return btn;
        })
    );

    req('#ccs-profiles', stage).append(
        ...PROFILES.map(profile =>
            button('btn-action-pill', profile.label, () => {
                state.toggles = [...profile.toggles];
                state.choices = { ...profile.choices };
                renderSettingsControls();
                update();
            })
        )
    );

    stage.querySelectorAll<HTMLButtonElement>('#ccs-ctx7 button').forEach(btn => {
        btn.addEventListener('click', () => {
            state.ctx7 = btn.dataset['ctx7'] as Ctx7Mode;
            update();
        });
    });
    stage.querySelectorAll<HTMLButtonElement>('#ccs-platforms button').forEach(btn => {
        btn.addEventListener('click', () => {
            state.platform = btn.dataset['platform'] as State['platform'];
            update();
        });
    });

    renderSettingsControls();
    render();
}
