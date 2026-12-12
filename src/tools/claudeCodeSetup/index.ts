import { readRecord, writeJson } from '../../core/storage';
import { copyText, el, req } from '../../core/dom';
import { CHOICES, PROFILES, TOGGLES, buildSettings, npxBlocksCtx7, type Ctx7Mode, type Profile } from './options';
import { PRESETS, buildFiles, buildScript, type PresetId, type SetupFile } from './generate';
import template from './claudeCodeSetupView.html?raw';
import '../projectScaffolder/projectScaffolder.css';
import './claudeCodeSetup.css';

const STORAGE_KEY = 'everything:claude-code-setup:v1';

const INSTALL: [title: string, command: string][] = [
    ['macOS / Linux / WSL', 'curl -fsSL https://claude.ai/install.sh | bash'],
    ['Windows PowerShell', 'irm https://claude.ai/install.ps1 | iex'],
    ['npm (any system)', 'npm install -g @anthropic-ai/claude-code']
];

const ADDONS: [title: string, command: string][] = [
    [
        'Karpathy skills',
        '/plugin marketplace add forrestchang/andrej-karpathy-skills\n/plugin install andrej-karpathy-skills@karpathy-skills'
    ],
    ['Ponytail', '/plugin marketplace add DietrichGebert/ponytail\n/plugin install ponytail@ponytail'],
    ['i-have-adhd', '/plugin marketplace add ayghri/i-have-adhd\n/plugin install i-have-adhd@i-have-adhd']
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
        copy.setAttribute('aria-label', `Copy the ${title} command`);
        block.append(el('strong', undefined, title), el('pre', undefined, command), copy);
        return block;
    });
}

export function initClaudeCodeSetup(stage: HTMLElement): void {
    stage.innerHTML = template;

    const state = loadState();
    let files: SetupFile[] = [];
    let selectedPath = '';

    const script = req<HTMLTextAreaElement>('#ccs-script', stage);
    const fileContent = req<HTMLTextAreaElement>('#ccs-file-content', stage);
    const fileName = req('#ccs-file-name', stage);
    const fileList = req('#ccs-file-list', stage);
    const presetHelp = req('#ccs-preset-help', stage);
    const npxWarning = req('#ccs-npx-warning', stage);

    function markActive(selector: string, attribute: string, value: string): void {
        stage.querySelectorAll<HTMLButtonElement>(`${selector} button`).forEach(btn => {
            const active = btn.getAttribute(attribute) === value;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', String(active));
        });
    }

    function renderFiles(): void {
        const current = files.find(f => f.path === selectedPath) ?? (files[0] as SetupFile);
        selectedPath = current.path;
        fileName.textContent = `~/.claude/${current.path}`;
        fileContent.value = current.content;
        fileList.replaceChildren(
            ...files.map(f => {
                const active = f.path === selectedPath;
                const btn = button(active ? 'file-tree-btn active' : 'file-tree-btn', '', () => {
                    selectedPath = f.path;
                    renderFiles();
                });
                btn.append(el('span', 'file-name-line', f.path));
                return btn;
            })
        );
    }

    function render(): void {
        const toggles = new Set(state.toggles);
        const preset = PRESETS.find(p => p.id === state.preset) as (typeof PRESETS)[number];
        files = buildFiles(preset, buildSettings(toggles, state.choices, state.ctx7), state.ctx7);
        script.value = buildScript(files, state.ctx7, state.platform);
        npxWarning.hidden = !npxBlocksCtx7(toggles, state.ctx7);

        presetHelp.replaceChildren(
            preset.help,
            ...preset.sources.flatMap(([name, url]) => {
                const link = el('a', undefined, name);
                link.href = url;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                return [' · ', link];
            })
        );
        markActive('#ccs-presets', 'data-preset', state.preset);
        markActive('#ccs-ctx7', 'data-ctx7', state.ctx7);
        markActive('#ccs-platforms', 'data-platform', state.platform);
        renderFiles();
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
    req('#ccs-addons', stage).append(...commandBlocks(ADDONS));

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

    const copyScript = req('#ccs-copy-script', stage);
    copyScript.addEventListener('click', () => {
        copyText(script.value, copyScript);
    });
    const copyFile = req('#ccs-copy-file', stage);
    copyFile.addEventListener('click', () => {
        copyText(fileContent.value, copyFile);
    });

    renderSettingsControls();
    render();
}
