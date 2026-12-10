import { copyText, escapeHtml as esc } from '../../core/dom';
import {
    type CttItemBlueprint,
    getCttAdvancedItems,
    getCttEssentialItems,
    getCttFeatureItems,
    getCttPreferenceItems
} from './cttBlueprint';
import { SCAN_SCRIPT, parseScan, unrecognised } from './detect';
import { renderDns } from './dnsTest';
import { renderDrivers } from './drivers';
import {
    CPU_NAMES,
    EMPTY_PROFILE,
    GPU_FAMILIES,
    MAKER_NAMES,
    type Profile,
    isReady,
    supportsWin11
} from './hardwareData';
import { renderBios, renderDownloads, renderInstall } from './setup';
import { renderTweaks } from './tweaks';
import { command, warn } from './ui';
import template from './windowsOptimizationView.html?raw';
import './windowsOptimization.css';

const STORAGE_KEY = 'everything:windows-optimization:v1';

type Field = 'form' | 'os' | 'cpu' | 'gpu' | 'maker' | 'ram' | 'sticks' | 'disk' | 'net';

const LABELS: Record<Field, string> = {
    form: 'Form factor',
    os: 'Windows to install',
    cpu: 'Processor',
    gpu: 'Graphics',
    maker: 'PC / board maker',
    ram: 'Memory',
    sticks: 'Memory modules',
    disk: 'Windows drive',
    net: 'Network'
};

const FIELDS: Record<Field, Array<[value: string, label: string]>> = {
    form: [
        ['unknown', 'Not set'],
        ['desktop', 'Desktop PC'],
        ['laptop', 'Laptop']
    ],
    os: [
        ['win11', 'Windows 11'],
        ['win10', 'Windows 10']
    ],
    cpu: Object.entries(CPU_NAMES),
    gpu: Object.entries(GPU_FAMILIES).map(([id, g]) => [id, g.name]),
    maker: Object.entries(MAKER_NAMES),
    ram: [
        ['0', 'Not set'],
        ['4', '4 GB or less'],
        ['8', '6–12 GB'],
        ['16', '16–24 GB'],
        ['32', '32–48 GB'],
        ['64', '64 GB or more']
    ],
    sticks: [
        ['0', 'Not set'],
        ['1', 'One'],
        ['2', 'Two or more']
    ],
    disk: [
        ['unknown', 'Not set'],
        ['nvme', 'NVMe SSD'],
        ['sata-ssd', 'SATA SSD'],
        ['hdd', 'Hard drive']
    ],
    net: [
        ['unknown', 'Not set'],
        ['ethernet', 'Ethernet'],
        ['wifi', 'Wi-Fi'],
        ['both', 'Both']
    ]
};

const FIELD_KEYS = Object.keys(FIELDS) as Field[];
const NUMERIC: Field[] = ['ram', 'sticks'];
/** Scan values that a manual choice makes stale. */
const SCAN_KEY: Partial<Record<Field, string>> = { cpu: 'CPU', gpu: 'GPU', maker: 'MAKER' };

function loadProfile(): Profile {
    const profile: Profile = { ...EMPTY_PROFILE, scan: {} };
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<Profile>;
        // Only accept known options: the value may come from an imported backup
        for (const key of FIELD_KEYS) {
            if (FIELDS[key].some(([v]) => v === String(saved[key]))) Object.assign(profile, { [key]: saved[key] });
        }
        profile.hybrid = saved.hybrid === true;
        for (const [k, v] of Object.entries(saved.scan ?? {})) {
            if (typeof v === 'string') profile.scan[k] = v;
        }
    } catch {
        // Corrupt or blocked storage: start empty
    }
    return profile;
}

function renderAdvisories(p: Profile): string {
    const alerts: string[] = [];
    const supported = supportsWin11(p.cpu);

    const unknown = unrecognised(p.scan);
    if (unknown.length) {
        const parts = unknown.map(k => `${k === 'GPU' ? 'graphics' : 'processor'} “${esc(p.scan[k] ?? '')}”`);
        alerts.push(
            warn(
                `<strong>We do not recognise your ${parts.join(' or your ')}.</strong> It is marked red above. Choose the closest match under <em>Your hardware</em>; if you are not sure, search the name on the maker’s website first. Do not guess: the wrong driver may not install.`,
                'danger'
            )
        );
    }

    if (!isReady(p)) {
        const missing = [
            p.form === 'unknown' && 'form factor',
            p.cpu === 'unknown' && 'processor',
            p.gpu === 'unknown' && 'graphics card'
        ]
            .filter(Boolean)
            .join(', ');
        alerts.push(
            warn(
                `<strong>Still needed: ${missing}.</strong> Run the scan or choose above. Hardware-specific steps stay hidden until then.`,
                'info'
            )
        );
    }
    if (p.os === 'win10') {
        const esu =
            'It is out of support: enrol in Extended Security Updates (Settings ➔ Windows Update), which end 12 October 2027.';
        let advice = `<strong>Windows 10 support has ended.</strong> ${esu}`;
        if (supported === false) {
            advice = `<strong>Windows 10 is the right choice for this PC.</strong> Your processor is not on the Windows 11 list, and drivers for hardware this age were made for 10. ${esu}`;
        } else if (supported && p.ram === 4) {
            advice = `<strong>Windows 10 is the lighter choice with 4 GB of memory.</strong> Windows 11 runs too, but more heavily. ${esu}`;
        } else if (supported) {
            advice = `<strong>Windows 11 is recommended for this PC.</strong> Windows 10 is out of support; if you keep it, enrol in Extended Security Updates (Settings ➔ Windows Update), which end 12 October 2027.`;
        }
        alerts.push(warn(advice));
    } else if (supported === false) {
        alerts.push(
            warn(
                '<strong>Your processor is not on the Windows 11 list.</strong> It can be installed with the Rufus bypass, but Microsoft does not support it, and very old chips (Core 2, Phenom) cannot start current versions at all. Windows 10 is the safer choice here.',
                'danger'
            )
        );
    }
    if (p.disk === 'hdd') {
        alerts.push(
            warn(
                '<strong>Windows is on a hard drive.</strong> Moving to an SSD helps far more than anything else on this page.',
                'info'
            )
        );
    }
    return alerts.join('');
}

function renderSpecs(p: Profile): string {
    const rows = Object.entries(p.scan);
    if (!rows.length)
        return '<div class="exact-setup-hint">Nothing yet. Run the scan above and paste the result.</div>';
    const unknown: string[] = unrecognised(p.scan);
    return rows
        .map(
            ([k, v]) =>
                `<div class="exact-spec-row${unknown.includes(k) ? ' is-unknown' : ''}"><span class="exact-spec-k">${esc(k)}</span><span class="exact-spec-v">${esc(v)}</span></div>`
        )
        .join('');
}

type BadgeText = Record<CttItemBlueprint['action'], string>;

const CTT_TONES: BadgeText = { CHECK: 'on', UNCHECK: 'off', OPTIONAL: 'opt' };
const CHECKBOX: BadgeText = { CHECK: '☑ Tick', UNCHECK: '☐ Don’t tick', OPTIONAL: '? Your choice' };
const SWITCH: BadgeText = { CHECK: 'Switch ON', UNCHECK: 'Switch OFF', OPTIONAL: '? Your choice' };

function renderCttRow(item: CttItemBlueprint, words: BadgeText): string {
    return `<div class="ctt-row-card"><div class="ctt-row-header"><span class="status-indicator ${CTT_TONES[item.action]}">${item.badge ?? words[item.action]}</span><span class="ctt-row-label">${item.label}</span></div><div class="ctt-row-why">${item.why}</div></div>`;
}

let isInitialized = false;

export function initWindowsOptimization(): void {
    const view = document.getElementById('view-tool-windows-optimization');
    if (!view || isInitialized) return;
    isInitialized = true;
    view.innerHTML = template;

    const el = (id: string): HTMLElement | null => view.querySelector<HTMLElement>(`#${id}`);
    const fill = (id: string, html: string): void => {
        const node = el(id);
        if (node) node.innerHTML = html;
    };

    let profile = loadProfile();

    fill(
        'wo-selectors',
        FIELD_KEYS.map(key => {
            const options = FIELDS[key].map(([v, text]) => `<option value="${v}">${esc(text)}</option>`).join('');
            return `<div class="selector-field"><label for="winopt-${key}-select">${LABELS[key]}</label><select id="winopt-${key}-select" class="winopt-select" data-field="${key}">${options}</select></div>`;
        }).join('')
    );
    fill(
        'wo-scan-mount',
        command('PowerShell (Administrator): reads your hardware, changes nothing', SCAN_SCRIPT, 'Copy scan')
    );

    function render(): void {
        view?.querySelectorAll<HTMLSelectElement>('[data-field]').forEach(select => {
            select.value = String(profile[select.dataset['field'] as Field]);
        });
        fill('winopt-exact-specs-list', renderSpecs(profile));
        fill('hw-advisory-banner', renderAdvisories(profile));
        fill('wo-downloads-mount', renderDownloads(profile));
        fill('wo-bios-mount', renderBios(profile));
        fill('wo-install-mount', renderInstall(profile));
        fill('wo-drivers-mount', renderDrivers(profile));
        fill('wo-tweaks-mount', renderTweaks(profile));
        fill('wo-dns-mount', renderDns(profile));
        const unknown = unrecognised(profile.scan);
        view?.querySelectorAll<HTMLSelectElement>('[data-field]').forEach(select => {
            const key = select.dataset['field'] === 'cpu' ? 'CPU' : select.dataset['field'] === 'gpu' ? 'GPU' : null;
            select.classList.toggle('is-missing', key !== null && unknown.includes(key));
        });

        const rows = (items: CttItemBlueprint[], words = CHECKBOX): string =>
            items.map(i => renderCttRow(i, words)).join('');
        fill('ctt-box-essential', rows(getCttEssentialItems(profile)));
        fill('ctt-box-advanced', rows(getCttAdvancedItems(profile)));
        fill('ctt-box-preferences', rows(getCttPreferenceItems(profile), SWITCH));
        fill('ctt-box-features', rows(getCttFeatureItems(profile)));
        view?.querySelectorAll<HTMLButtonElement>('.ctt-accordion-header').forEach(header => {
            const badge = header.querySelector('.pill-badge');
            if (badge) badge.textContent = `${el(header.dataset['target'] ?? '')?.childElementCount ?? 0} items`;
        });
    }

    function save(): void {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        } catch {
            // Storage unavailable: the page still works for this visit
        }
    }

    view.addEventListener('change', e => {
        const select = (e.target as HTMLElement).closest<HTMLSelectElement>('[data-field]');
        if (!select) return;
        const key = select.dataset['field'] as Field;
        Object.assign(profile, { [key]: NUMERIC.includes(key) ? Number(select.value) : select.value });
        const stale = SCAN_KEY[key];
        if (stale) profile.scan = Object.fromEntries(Object.entries(profile.scan).filter(([k]) => k !== stale));
        if (key === 'gpu') profile.hybrid = false;
        save();
        render();
    });

    const input = view.querySelector<HTMLInputElement>('#winopt-spec-paste-input');
    const status = el('winopt-spec-parse-status');

    function applyScan(): void {
        if (!input?.value.trim() || !status) return;
        const parsed = parseScan(input.value);
        if (!parsed) {
            status.textContent = 'That is not the scan output. Run the command above and paste the whole line.';
            return;
        }
        profile = parsed;
        save();
        render();
        const missing = [parsed.cpu === 'unknown' && 'processor', parsed.gpu === 'unknown' && 'graphics card']
            .filter(Boolean)
            .join(' and ');
        status.textContent = missing
            ? `Saved, but the ${missing} was not recognised. Choose it below.`
            : '✓ Saved. Check that the choices below match your PC.';
        input.value = '';
    }

    el('winopt-spec-parse-btn')?.addEventListener('click', applyScan);
    input?.addEventListener('keydown', e => {
        if (e.key === 'Enter') applyScan();
    });
    input?.addEventListener('paste', () => setTimeout(applyScan));

    const exactCopy = view.querySelector<HTMLButtonElement>('#winopt-exact-copy-btn');
    exactCopy?.addEventListener('click', () => {
        const scan = Object.entries(profile.scan);
        const rows = scan.length ? scan : FIELD_KEYS.map(k => [k.toUpperCase(), String(profile[k])]);
        copyText(rows.map(([k, v]) => `${k}: ${v}`).join(' | '), exactCopy);
    });
    el('winopt-exact-clear-btn')?.addEventListener('click', () => {
        profile = { ...EMPTY_PROFILE, scan: {} };
        if (status) status.textContent = '';
        save();
        render();
    });

    function setOpen(header: HTMLElement, open: boolean): void {
        const body = el(header.dataset['target'] ?? '');
        if (!body) return;
        body.style.display = open ? 'flex' : 'none';
        header.classList.toggle('open', open);
        const chevron = header.querySelector('.acc-chevron');
        if (chevron) chevron.textContent = open ? '▾' : '▸';
    }

    view.addEventListener('click', e => {
        const target = e.target as HTMLElement;
        const copy = target.closest<HTMLButtonElement>('.copy-btn-trigger');
        if (copy?.dataset['copy']) {
            copyText(copy.dataset['copy'], copy);
            return;
        }
        const header = target.closest<HTMLButtonElement>('.ctt-accordion-header');
        if (header) setOpen(header, !header.classList.contains('open'));
    });
    const toggleAll = el('wo-ctt-toggle-all');
    toggleAll?.addEventListener('click', () => {
        const headers = Array.from(view.querySelectorAll<HTMLButtonElement>('.ctt-accordion-header'));
        const open = !headers.some(h => h.classList.contains('open'));
        headers.forEach(h => {
            setOpen(h, open);
        });
        toggleAll.textContent = open ? 'Collapse all' : 'Expand all';
    });

    const setActive = (id: string): void => {
        view.querySelectorAll<HTMLElement>('[data-wo-jump]').forEach(btn => {
            btn.classList.toggle('is-in-view', btn.dataset['woJump'] === id);
        });
    };
    const observer = new IntersectionObserver(
        entries => {
            for (const entry of entries) {
                if (entry.isIntersecting) setActive(entry.target.id.replace('wo-section-', ''));
            }
        },
        { rootMargin: '-25% 0px -60% 0px', threshold: 0.01 }
    );
    view.querySelectorAll<HTMLButtonElement>('[data-wo-jump]').forEach(btn => {
        const id = btn.dataset['woJump'] ?? '';
        const section = el(`wo-section-${id}`);
        if (section) observer.observe(section);
        btn.addEventListener('click', () => {
            setActive(id);
            section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
    el('wo-rail-top-btn')?.addEventListener('click', () => {
        view.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    render();
}
