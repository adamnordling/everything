import { readRecord, writeJson } from '../../core/storage';
import { copyText } from '../../core/dom';
import { wireStepNav } from '../windowsOptimization/ui';
import { type Profile, BRANDS, EMPTY_PROFILE, LEVELS } from './data';
import {
    progressText,
    renderBrands,
    renderInstall,
    renderPicker,
    renderRemove,
    renderSettings,
    syncBrands
} from './guide';
import { MODELS } from './models';
import template from './tvOptimizationView.html?raw';
// The layout, chips and brand columns are the same as the other optimization guides
import '../windowsOptimization/windowsOptimization.css';
import '../linuxOptimization/linuxOptimization.css';
import '../phoneOptimization/phoneOptimization.css';
import './tvOptimization.css';

const STORAGE_KEY = 'everything:tv-optimization:v1';

const SECTIONS: Record<string, (p: Profile) => string> = {
    'tv-picker-mount': renderPicker,
    'tv-settings-mount': renderSettings,
    'tv-remove-mount': renderRemove,
    'tv-install-mount': renderInstall
};

function loadProfile(): Profile {
    const profile: Profile = { ...EMPTY_PROFILE };
    const saved = readRecord(STORAGE_KEY) as Partial<Profile>;
    // Only accept known options: the value may come from an imported backup
    if (saved.brand && Object.hasOwn(BRANDS, saved.brand)) profile.brand = saved.brand;
    if (saved.level && Object.hasOwn(LEVELS, saved.level)) profile.level = saved.level;
    if (MODELS[profile.brand].some(m => m.id === saved.model)) profile.model = saved.model ?? '';
    const done: unknown = saved.done;
    if (Array.isArray(done)) profile.done = done.filter((key): key is string => typeof key === 'string');
    return profile;
}

/** The profile change for a clicked chip. */
function pick(p: Profile, action: string): Partial<Profile> {
    const [kind, value = ''] = action.split(':');
    // A model belongs to one make, so changing make clears it
    if (kind === 'brand' && Object.hasOwn(BRANDS, value)) return { brand: value as Profile['brand'], model: '' };
    if (kind === 'model' && (!value || MODELS[p.brand].some(m => m.id === value))) return { model: value };
    if (kind === 'level' && Object.hasOwn(LEVELS, value)) return { level: value as Profile['level'] };
    return {};
}

export function initTvOptimization(view: HTMLElement): void {
    view.innerHTML = template;
    const profile = loadProfile();
    /** The make whose model list is showing. */
    let open: Profile['brand'] | null = null;
    const brands = view.querySelector<HTMLElement>('#tv-brands-mount');
    if (brands) brands.innerHTML = renderBrands();

    function render(): void {
        if (brands) syncBrands(brands, profile, open);
        for (const [id, section] of Object.entries(SECTIONS)) {
            const node = view.querySelector<HTMLElement>(`#${id}`);
            if (node) node.innerHTML = section(profile);
        }
    }

    view.addEventListener('click', e => {
        const target = e.target as HTMLElement;
        const copy = target.closest<HTMLButtonElement>('.copy-btn-trigger');
        if (copy?.dataset['copy']) copyText(copy.dataset['copy'], copy);

        if (target.closest('[data-reset]')) {
            profile.done = [];
            writeJson(STORAGE_KEY, profile);
            render();
            return;
        }

        const action = target.closest<HTMLButtonElement>('[data-pick]')?.dataset['pick'];
        if (!action) return;
        const [kind, value] = action.split(':');
        // A brand opens its list, and closes it on a second click; choosing a model closes it too
        if (kind === 'brand') open = open === value ? null : (value as Profile['brand']);
        if (kind === 'model') open = null;
        // A model button sits in the cell of its make, which may not be the selected one yet
        const brand = target.closest<HTMLElement>('[data-cell]')?.dataset['cell'];
        if (kind === 'model' && brand && brand !== profile.brand)
            Object.assign(profile, pick(profile, `brand:${brand}`));
        // Reopening the selected make keeps its model
        if (kind !== 'brand' || value !== profile.brand) Object.assign(profile, pick(profile, action));
        writeJson(STORAGE_KEY, profile);
        render();
        // Rendering replaced the button, or its list closed: give keyboard users their place back
        const focus = kind === 'model' ? `brand:${profile.brand}` : action;
        view.querySelector<HTMLButtonElement>(`[data-pick="${focus}"]`)?.focus();
    });

    // Ticking only saves and recounts, so the list does not move under the pointer
    view.addEventListener('change', e => {
        const box = e.target as HTMLInputElement;
        const key = box.dataset['done'];
        if (!key) return;
        profile.done = box.checked ? [...profile.done, key] : profile.done.filter(k => k !== key);
        writeJson(STORAGE_KEY, profile);
        const progress = view.querySelector('#tv-progress');
        if (progress) progress.textContent = progressText(profile);
    });

    wireStepNav(view, 'tv');
    render();
}
