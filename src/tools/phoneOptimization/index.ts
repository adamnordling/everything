import { readRecord, writeJson } from '../../core/storage';
import { copyText } from '../../core/dom';
import { wireStepNav } from '../windowsOptimization/ui';
import { type Goal, type Profile, AGES, BRANDS, EMPTY_PROFILE, GOALS, LEVELS } from './data';
import {
    renderApps,
    renderBattery,
    renderBloat,
    renderBrands,
    renderDeveloper,
    renderExtras,
    renderPicker,
    renderPrepare,
    renderPrivacy,
    renderSecurity,
    renderSpeed,
    syncBrands
} from './guide';
import { MODELS } from './models';
import template from './phoneOptimizationView.html?raw';
// The layout and chips are the same as the other optimization guides
import '../windowsOptimization/windowsOptimization.css';
import '../linuxOptimization/linuxOptimization.css';
import './phoneOptimization.css';

const STORAGE_KEY = 'everything:phone-optimization:v1';

const SECTIONS: Record<string, (p: Profile) => string> = {
    'po-picker-mount': renderPicker,
    'po-prepare-mount': renderPrepare,
    'po-bloat-mount': renderBloat,
    'po-battery-mount': renderBattery,
    'po-speed-mount': renderSpeed,
    'po-privacy-mount': renderPrivacy,
    'po-security-mount': renderSecurity,
    'po-developer-mount': renderDeveloper,
    'po-apps-mount': renderApps,
    'po-extras-mount': renderExtras
};

function loadProfile(): Profile {
    const profile: Profile = { ...EMPTY_PROFILE };
    // An iPhone can be told apart from the browser; Android hides its make
    if (/iPhone/.test(navigator.userAgent)) profile.brand = 'iphone';
    const saved = readRecord(STORAGE_KEY) as Partial<Profile>;
    // Only accept known options: the value may come from an imported backup
    if (saved.brand && Object.hasOwn(BRANDS, saved.brand)) profile.brand = saved.brand;
    if (saved.level && Object.hasOwn(LEVELS, saved.level)) profile.level = saved.level;
    if (MODELS[profile.brand].some(m => m.id === saved.model)) profile.model = saved.model ?? '';
    if (saved.age && Object.hasOwn(AGES, saved.age)) profile.age = saved.age;
    if (Array.isArray(saved.goals)) profile.goals = saved.goals.filter((g): g is Goal => Object.hasOwn(GOALS, g));
    return profile;
}

/** The profile change for a clicked chip. */
function pick(p: Profile, action: string): Partial<Profile> {
    const [kind, value = ''] = action.split(':');
    // A model belongs to one make, so changing make clears it
    if (kind === 'brand' && Object.hasOwn(BRANDS, value)) return { brand: value as Profile['brand'], model: '' };
    if (kind === 'model' && (!value || MODELS[p.brand].some(m => m.id === value))) return { model: value };
    if (kind === 'level' && Object.hasOwn(LEVELS, value)) return { level: value as Profile['level'] };
    if (kind === 'age' && Object.hasOwn(AGES, value)) return { age: value as Profile['age'] };
    if (kind === 'goal' && Object.hasOwn(GOALS, value)) {
        const goal = value as Goal;
        return { goals: p.goals.includes(goal) ? p.goals.filter(g => g !== goal) : [...p.goals, goal] };
    }
    return {};
}

export function initPhoneOptimization(view: HTMLElement): void {
    view.innerHTML = template;
    const profile = loadProfile();
    /** The make whose model list is showing. */
    let open: Profile['brand'] | null = null;
    const brands = view.querySelector<HTMLElement>('#po-brands-mount');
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

        const action = target.closest<HTMLButtonElement>('[data-pick]')?.dataset['pick'];
        if (!action) return;
        const [kind, value] = action.split(':');
        // A brand opens its list, and closes it on a second click; choosing a model closes it too
        if (kind === 'brand') open = open === value ? null : (value as Profile['brand']);
        const cell = target.closest<HTMLElement>('[data-cell]');
        if (kind === 'model') open = null;
        // A model button sits in the cell of its make, which may not be the selected one yet
        const brand = cell?.dataset['cell'];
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

    wireStepNav(view, 'po');
    render();
}
