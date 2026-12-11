import { readRecord, writeJson } from '../../core/storage';
import { copyText } from '../../core/dom';
import { parseScan } from '../windowsOptimization/detect';
import { GPU_FAMILIES } from '../windowsOptimization/hardwareData';
import { mountScanBox } from '../windowsOptimization/scanBox';
import { APPS, CATEGORIES } from './apps';
import {
    type Profile,
    EMPTY_PROFILE,
    GPU_NAMES,
    OS_NAMES,
    RAM_NAMES,
    availableOn,
    hardwareSummary,
    ranked,
    renderApp,
    renderCategories,
    renderHardware,
    renderTiles
} from './guide';
import template from './appOptimizationView.html?raw';
// The layout, scan box and chips are the same as the optimization guides
import '../windowsOptimization/windowsOptimization.css';
import '../linuxOptimization/linuxOptimization.css';
import '../phoneOptimization/phoneOptimization.css';
import './appOptimization.css';

const STORAGE_KEY = 'everything:app-optimization:v1';

/** The profile change for a clicked chip or tile; empty when the value is not a known one. */
function pick(kind: string, value: string, os: Profile['os']): Partial<Profile> {
    if (kind === 'os' && Object.hasOwn(OS_NAMES, value)) return { os: value as Profile['os'] };
    if (kind === 'gpu' && Object.hasOwn(GPU_NAMES, value)) return { gpu: value as Profile['gpu'] };
    if (kind === 'ram' && Object.hasOwn(RAM_NAMES, value)) return { ram: Number(value) };
    if (kind === 'app' && APPS.some(a => a.id === value)) return { app: value };
    // Choosing a kind of program opens its best one
    if (kind === 'category' && Object.hasOwn(CATEGORIES, value)) {
        const best = ranked(value as keyof typeof CATEGORIES, os)[0];
        return best ? { app: best.id } : {};
    }
    return {};
}

function loadProfile(): Profile {
    const profile: Profile = { ...EMPTY_PROFILE };
    const saved: Record<string, unknown> = readRecord(STORAGE_KEY);
    // Only accept known options: the value may come from an imported backup
    for (const key of ['os', 'gpu', 'ram', 'app'] as const) {
        Object.assign(profile, pick(key, String(saved[key]), profile.os));
    }
    return profile;
}

/** What the apps care about from a Windows or Linux scan line; null when it is not one. */
function readScan(raw: string): Partial<Profile> | null {
    const parsed = parseScan(raw);
    if (!parsed) return null;
    const ram = parsed.ram >= 32 ? 32 : parsed.ram >= 16 ? 16 : parsed.ram ? 8 : 0;
    return {
        gpu: GPU_FAMILIES[parsed.gpu].vendor,
        ram,
        os: /windows/i.test(parsed.scan['OS'] ?? '') ? 'windows' : 'linux'
    };
}

export function initAppOptimization(view: HTMLElement): void {
    view.innerHTML = template;
    const profile = loadProfile();

    const el = (id: string): HTMLElement | null => view.querySelector<HTMLElement>(`#${id}`);
    const fill = (id: string, html: string): void => {
        const node = el(id);
        if (node) node.innerHTML = html;
    };
    mountScanBox(el('ao-scan-mount'), 'windows');

    function render(): void {
        const summary = el('ao-summary');
        if (summary) summary.textContent = hardwareSummary(profile);
        fill('ao-hardware-mount', renderHardware(profile));
        fill('ao-categories-mount', renderCategories(profile));
        fill('ao-tiles-mount', renderTiles(profile));
        fill('ao-app-mount', renderApp(profile));
    }

    /** Drops the chosen program when the system no longer runs it, keeping its kind if another fits. */
    function settle(): void {
        const chosen = APPS.find(a => a.id === profile.app);
        if (!chosen || availableOn(chosen, profile.os)) return;
        profile.app = ranked(chosen.category, profile.os)[0]?.id ?? '';
    }

    function save(): void {
        settle();
        writeJson(STORAGE_KEY, profile);
        render();
    }

    view.addEventListener('click', e => {
        const target = e.target as HTMLElement;
        const copy = target.closest<HTMLButtonElement>('.copy-btn-trigger');
        if (copy?.dataset['copy']) copyText(copy.dataset['copy'], copy);

        const action = target.closest<HTMLButtonElement>('[data-pick]')?.dataset['pick'];
        if (!action) return;
        const [kind = '', value = ''] = action.split(':');
        Object.assign(profile, pick(kind, value, profile.os));
        save();
        // Rendering replaced the button, so give keyboard users their place back
        view.querySelector<HTMLButtonElement>(`[data-pick="${action}"]`)?.focus();
    });

    const input = view.querySelector<HTMLInputElement>('#ao-scan-input');
    const status = el('ao-scan-status');
    function applyScan(): void {
        if (!input?.value.trim() || !status) return;
        const found = readScan(input.value);
        if (!found) {
            status.textContent = 'That is not the scan output. Run the command above and paste the whole line.';
            return;
        }
        Object.assign(profile, found);
        save();
        status.textContent = '✓ Saved. Check that the choices below match your PC.';
        input.value = '';
    }
    el('ao-scan-btn')?.addEventListener('click', applyScan);
    input?.addEventListener('keydown', e => {
        if (e.key === 'Enter') applyScan();
    });
    input?.addEventListener('paste', () => setTimeout(applyScan));

    settle();
    render();
}
