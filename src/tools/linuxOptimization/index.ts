import { readRecord, writeJson } from '../../core/storage';
import { copyText, escapeHtml as esc } from '../../core/dom';
import { mountScanBox } from '../windowsOptimization/scanBox';
import { wireStepNav } from '../windowsOptimization/ui';
import {
    type Field,
    type Profile,
    type Use,
    EMPTY_PROFILE,
    EXPERIENCE,
    FIELDS,
    LABELS,
    LOOKS,
    UPDATES,
    USES
} from './data';
import { parseScan } from './detect';
import { applyFinder, renderFinder } from './finder';
import {
    renderAdvisories,
    renderApps,
    renderCleanup,
    renderDesktop,
    renderDrivers,
    renderFinish,
    renderFirmware,
    renderInstall,
    renderPrepare,
    renderTweaks
} from './guide';
import template from './linuxOptimizationView.html?raw';
// The layout is the same as Windows Optimization, so its stylesheet is shared
import '../windowsOptimization/windowsOptimization.css';
import './linuxOptimization.css';

const STORAGE_KEY = 'everything:linux-optimization:v1';
const FIELD_KEYS = Object.keys(FIELDS) as Field[];

const SECTIONS: Record<string, (p: Profile) => string> = {
    'lo-finder-mount': renderFinder,
    'lo-advisory-banner': renderAdvisories,
    'lo-prepare-mount': renderPrepare,
    'lo-firmware-mount': renderFirmware,
    'lo-install-mount': renderInstall,
    'lo-drivers-mount': renderDrivers,
    'lo-apps-mount': renderApps,
    'lo-tweaks-mount': renderTweaks,
    'lo-desktop-mount': renderDesktop,
    'lo-cleanup-mount': renderCleanup,
    'lo-finish-mount': renderFinish
};

const emptyProfile = (): Profile => ({ ...EMPTY_PROFILE, scan: {} });

function loadProfile(): Profile {
    const profile = emptyProfile();
    const saved = readRecord(STORAGE_KEY) as Partial<Profile>;
    // Only accept known options: the value may come from an imported backup
    for (const key of FIELD_KEYS) {
        if (FIELDS[key].some(([v]) => v === String(saved[key]))) Object.assign(profile, { [key]: saved[key] });
    }
    profile.hybrid = saved.hybrid === true;
    if (Array.isArray(saved.uses)) profile.uses = saved.uses.filter((u): u is Use => Object.hasOwn(USES, u));
    if (saved.experience && Object.hasOwn(EXPERIENCE, saved.experience)) profile.experience = saved.experience;
    if (saved.look && Object.hasOwn(LOOKS, saved.look)) profile.look = saved.look;
    if (saved.updates && Object.hasOwn(UPDATES, saved.updates)) profile.updates = saved.updates;
    for (const [k, v] of Object.entries(saved.scan ?? {})) {
        if (typeof v === 'string') profile.scan[k] = v;
    }
    return profile;
}

function renderSpecs(p: Profile): string {
    const rows = Object.entries(p.scan);
    if (!rows.length)
        return '<div class="exact-setup-hint">Nothing yet. Run the scan above and paste the result.</div>';
    return rows
        .map(
            ([k, v]) =>
                `<div class="exact-spec-row"><span class="exact-spec-k">${esc(k)}</span><span class="exact-spec-v">${esc(v)}</span></div>`
        )
        .join('');
}

export function initLinuxOptimization(view: HTMLElement): void {
    view.innerHTML = template;

    const el = (id: string): HTMLElement | null => view.querySelector<HTMLElement>(`#${id}`);
    const fill = (id: string, html: string): void => {
        const node = el(id);
        if (node) node.innerHTML = html;
    };

    let profile = loadProfile();

    fill(
        'lo-selectors',
        FIELD_KEYS.map(key => {
            const options = FIELDS[key].map(([v, text]) => `<option value="${v}">${esc(text)}</option>`).join('');
            return `<div class="selector-field"><label for="lo-${key}-select">${LABELS[key]}</label><select id="lo-${key}-select" class="winopt-select" data-field="${key}">${options}</select></div>`;
        }).join('')
    );
    mountScanBox(el('lo-scan-mount'), 'linux');

    function render(): void {
        view.querySelectorAll<HTMLSelectElement>('[data-field]').forEach(select => {
            select.value = String(profile[select.dataset['field'] as Field]);
        });
        fill('lo-specs-list', renderSpecs(profile));
        for (const [id, section] of Object.entries(SECTIONS)) fill(id, section(profile));
    }

    function save(): void {
        writeJson(STORAGE_KEY, profile);
    }

    view.addEventListener('change', e => {
        const select = (e.target as HTMLElement).closest<HTMLSelectElement>('[data-field]');
        if (!select) return;
        const key = select.dataset['field'] as Field;
        Object.assign(profile, { [key]: key === 'ram' ? Number(select.value) : select.value });
        if (key === 'gpu') profile.hybrid = false;
        save();
        render();
    });

    const input = view.querySelector<HTMLInputElement>('#lo-spec-paste-input');
    const status = el('lo-spec-parse-status');

    function applyScan(): void {
        if (!input?.value.trim() || !status) return;
        const parsed = parseScan(input.value, profile);
        if (!parsed) {
            status.textContent = 'That is not the scan output. Run the command above and paste the whole line.';
            return;
        }
        profile = parsed;
        save();
        render();
        const missing = [
            parsed.scan['DISTRO'] && parsed.distro === 'unknown' && 'distro',
            parsed.gpu === 'unknown' && 'graphics card'
        ]
            .filter(Boolean)
            .join(' and ');
        status.textContent = missing
            ? `Saved, but the ${missing} was not recognised. Choose it below.`
            : '✓ Saved. Check that the choices below match your PC.';
        input.value = '';
    }

    el('lo-spec-parse-btn')?.addEventListener('click', applyScan);
    input?.addEventListener('keydown', e => {
        if (e.key === 'Enter') applyScan();
    });
    input?.addEventListener('paste', () => setTimeout(applyScan));

    const exactCopy = view.querySelector<HTMLButtonElement>('#lo-exact-copy-btn');
    exactCopy?.addEventListener('click', () => {
        const scan = Object.entries(profile.scan);
        const rows = scan.length ? scan : FIELD_KEYS.map(k => [k.toUpperCase(), String(profile[k])]);
        copyText(rows.map(([k, v]) => `${k}: ${v}`).join(' | '), exactCopy);
    });
    el('lo-exact-clear-btn')?.addEventListener('click', () => {
        profile = emptyProfile();
        if (status) status.textContent = '';
        save();
        render();
    });

    view.addEventListener('click', e => {
        const copy = (e.target as HTMLElement).closest<HTMLButtonElement>('.copy-btn-trigger');
        if (copy?.dataset['copy']) copyText(copy.dataset['copy'], copy);

        const action = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-finder]')?.dataset['finder'];
        if (!action) return;
        Object.assign(profile, applyFinder(profile, action));
        save();
        render();
        // Rendering replaced the button, so give keyboard users their place back
        view.querySelector<HTMLButtonElement>(`[data-finder="${action}"]`)?.focus();
    });

    wireStepNav(view, 'lo');
    render();
}
