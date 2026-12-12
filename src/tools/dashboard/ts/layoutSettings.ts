import { COMPACT_LAYOUT } from '../../../core/dom';
import { readJson, writeJson } from '../../../core/storage';

// =============================================================================
// DASHBOARD SETTINGS: WHICH BLOCKS SHOW ON PHONES AND TABLETS, AND IN WHAT ORDER
// =============================================================================

const STORAGE_KEY = 'everything:dashboard:v1';
/** Matches the layouts that have the mobile top bar, which holds the settings button */
const TOUCH_LAYOUT = '(max-width: 1024px)';

const BLOCKS = [
    { id: 'clock', label: 'Clock', selector: '.clock-top-bar, .clock-ambient-stack, .converter-stacked-module' },
    { id: 'year', label: 'Year progress', selector: '.year-progress-module' },
    { id: 'telemetry', label: 'Telemetry & speed test', selector: '.telemetry-block' },
    { id: 'weather', label: 'Weather', selector: '.weather-block' },
    { id: 'news', label: 'Tech news', selector: '.news-block' },
    { id: 'calendar', label: 'Calendar', selector: '.calendar-agenda-item' },
    { id: 'deadlines', label: 'Deadlines', selector: '.deadlines-agenda-item' },
    { id: 'tasks', label: 'Tasks', selector: '.tasks-agenda-item' },
    { id: 'water', label: 'Water', selector: '.water-agenda-item' },
    { id: 'routine', label: 'Routine', selector: '.habits-agenda-item' }
] as const;

/** Parts inside a block that can be switched off one by one */
const DETAILS = [
    { block: 'clock', id: 'time', label: 'Time', selector: '#clock-large' },
    { block: 'clock', id: 'date', label: 'Date and week', selector: '#clock-date-sub' },
    { block: 'clock', id: 'session', label: 'Session timer', selector: '#session-counter-badge' },
    { block: 'clock', id: 'epoch', label: 'Unix timestamp', selector: '#clock-epoch-btn' },
    { block: 'clock', id: 'dst', label: 'Daylight saving', selector: '#clock-dst-card' },
    { block: 'clock', id: 'sunrise', label: 'Sunrise', selector: '#clock-sunrise-card' },
    { block: 'clock', id: 'sunset', label: 'Sunset', selector: '#clock-sunset-card' },
    { block: 'clock', id: 'converter', label: 'Time converter', selector: '.converter-stacked-module' },
    { block: 'telemetry', id: 'network', label: 'IP, ISP and DNS', selector: '.telemetry-network-block' },
    { block: 'telemetry', id: 'speedtest', label: 'Speed test', selector: '#speedtest-box' },
    { block: 'telemetry', id: 'hardware', label: 'Device list', selector: '.telemetry-vertical-hud' }
] as const;

const WEATHER_SIZES = [
    { id: 'small', label: 'Small' },
    { id: 'normal', label: 'Normal' },
    { id: 'big', label: 'Big' }
] as const;

type DetailId = (typeof DETAILS)[number]['id'];
type WeatherSize = (typeof WEATHER_SIZES)[number]['id'];

export type BlockId = (typeof BLOCKS)[number]['id'];

interface Layout {
    order: BlockId[];
    hidden: BlockId[];
    /** Only the user's own choices; anything missing follows the screen's default */
    details: Partial<Record<DetailId, boolean>>;
    weather: WeatherSize;
}

// What a new visitor starts with, and what "Reset to default" restores
const DEFAULT_ORDER: BlockId[] = [
    'clock',
    'year',
    'weather',
    'news',
    'calendar',
    'telemetry',
    'deadlines',
    'tasks',
    'water',
    'routine'
];
const DEFAULT_HIDDEN: BlockId[] = ['telemetry', 'deadlines', 'tasks'];
const DEFAULT_OFF: DetailId[] = ['session', 'dst', 'converter', 'network', 'speedtest'];
const isBlockId = (value: unknown): value is BlockId => DEFAULT_ORDER.includes(value as BlockId);

function readLayout(): Layout {
    const saved = (readJson(STORAGE_KEY) ?? {}) as Partial<Layout>;
    const ids = (list: unknown): BlockId[] => (Array.isArray(list) ? [...new Set(list.filter(isBlockId))] : []);
    const order = ids(saved.order);
    // Blocks added after the layout was saved go last
    return {
        order: [...order, ...DEFAULT_ORDER.filter(id => !order.includes(id))],
        hidden: Array.isArray(saved.hidden) ? ids(saved.hidden) : [...DEFAULT_HIDDEN],
        details: { ...saved.details },
        weather: WEATHER_SIZES.find(size => size.id === saved.weather)?.id ?? 'normal'
    };
}

/**
 * Applies the saved layout and wires the settings dialog.
 * Each loader runs once, the first time its block or part is visible, so hidden ones never start.
 */
export function initDashboardLayout(loaders: Partial<Record<BlockId | DetailId, () => void>>): void {
    const media = window.matchMedia(TOUCH_LAYOUT);
    const button = document.getElementById('btn-mobile-home');
    const modal = document.getElementById('modal-dashboard-settings');
    const list = document.getElementById('dashboard-settings-list');
    const loaded = new Set<BlockId | DetailId>();
    const layout = readLayout();

    // Phones also leave the Unix timestamp out unless asked for
    const isShown = (id: DetailId): boolean =>
        layout.details[id] ?? (!DEFAULT_OFF.includes(id) && (id !== 'epoch' || !matchMedia(COMPACT_LAYOUT).matches));
    const isHidden = (id: BlockId): boolean => media.matches && layout.hidden.includes(id);

    const isPartHidden = ({ block, id }: (typeof DETAILS)[number]): boolean =>
        media.matches && (!isShown(id) || isHidden(block));

    const start = (id: BlockId | DetailId): void => {
        const load = loaders[id];
        if (!load || loaded.has(id)) return;
        loaded.add(id);
        try {
            load();
        } catch (err) {
            console.error(`Dashboard block "${id}" failed to start:`, err);
        }
    };

    const apply = (): void => {
        const weather = document.querySelector('.weather-block');
        for (const { id } of WEATHER_SIZES) {
            weather?.classList.toggle(`wx-${id}`, media.matches && layout.weather === id);
        }

        for (const { id, selector } of BLOCKS) {
            for (const element of document.querySelectorAll<HTMLElement>(selector)) {
                element.classList.toggle('is-hidden', isHidden(id));
                // Inline, so the saved order beats the default one in the stylesheet
                if (media.matches) element.style.setProperty('order', String(layout.order.indexOf(id) + 1));
                else element.style.removeProperty('order');
            }
            if (!isHidden(id)) start(id);
        }

        // After the blocks, which would otherwise unhide a switched-off part that shares their selector
        for (const detail of DETAILS) {
            const hidden = isPartHidden(detail);
            document.querySelector(detail.selector)?.classList.toggle('is-hidden', hidden);
            if (!hidden) start(detail.id);
        }
        document.getElementById('view-dashboard')?.setAttribute('data-layout-ready', '');
    };

    const save = (): void => {
        writeJson(STORAGE_KEY, layout);
        apply();
        render();
    };

    const move = (id: BlockId, step: -1 | 1): void => {
        const from = layout.order.indexOf(id);
        const to = from + step;
        const other = layout.order[to];
        if (!other) return;
        layout.order[to] = id;
        layout.order[from] = other;
        save();
    };

    /** Sections whose options are unfolded in the dialog */
    const expanded = new Set<BlockId>();

    const create = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] => {
        const element = document.createElement(tag);
        element.className = className;
        return element;
    };

    /** `key` lets focus return to the same control after the list is rebuilt */
    const createButton = (className: string, key: string, text: string, onClick: () => void): HTMLButtonElement => {
        const element = create('button', className);
        element.type = 'button';
        element.textContent = text;
        element.dataset['key'] = key;
        element.addEventListener('click', onClick);
        return element;
    };

    const createSwitch = (
        key: string,
        text: string,
        checked: boolean,
        onChange: (checked: boolean) => void
    ): HTMLLabelElement => {
        const label = create('label', 'dash-settings-toggle');
        const check = create('input', 'dash-switch');
        check.type = 'checkbox';
        check.checked = checked;
        check.dataset['key'] = key;
        check.addEventListener('change', () => {
            onChange(check.checked);
            save();
        });
        label.append(text, check);
        return label;
    };

    const weatherSizes = (): HTMLDivElement => {
        const group = create('div', 'dash-segmented');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', 'Weather size');
        for (const size of WEATHER_SIZES) {
            const option = createButton('', `size:${size.id}`, size.label, () => {
                layout.weather = size.id;
                save();
            });
            option.setAttribute('aria-pressed', String(size.id === layout.weather));
            group.append(option);
        }
        return group;
    };

    const sectionRow = (id: BlockId, index: number): HTMLLIElement => {
        const name = BLOCKS.find(block => block.id === id)?.label ?? id;
        const details = DETAILS.filter(detail => detail.block === id);
        const hasOptions = details.length > 0 || id === 'weather';
        const row = create('li', 'dash-settings-section');
        const head = create('div', 'dash-settings-row');

        // Rows without options keep an empty slot, so the names stay in one column
        if (hasOptions) {
            const open = expanded.has(id);
            const expand = createButton('dash-settings-icon', `expand:${id}`, open ? '▾' : '▸', () => {
                if (!expanded.delete(id)) expanded.add(id);
                render();
            });
            expand.setAttribute('aria-expanded', String(open));
            expand.setAttribute('aria-label', `${name} options`);
            head.append(expand);
        } else {
            head.append(create('span', 'dash-settings-icon'));
        }

        for (const step of [-1, 1] as const) {
            const arrow = createButton('dash-settings-icon', `move:${id}:${step}`, step < 0 ? '↑' : '↓', () => {
                move(id, step);
            });
            arrow.setAttribute('aria-label', `Move ${name} ${step < 0 ? 'up' : 'down'}`);
            arrow.disabled = !layout.order[index + step];
            head.append(arrow);
        }
        const toggle = createSwitch(`block:${id}`, name, !layout.hidden.includes(id), checked => {
            layout.hidden = checked ? layout.hidden.filter(other => other !== id) : [...layout.hidden, id];
            // Switching a section on brings all of its parts with it
            if (checked) for (const detail of details) layout.details[detail.id] = true;
        });
        head.insertBefore(toggle, head.children[1] ?? null);
        row.append(head);

        if (hasOptions && expanded.has(id)) {
            const options = create('div', 'dash-settings-options');
            if (id === 'weather') options.append(weatherSizes());
            options.append(
                ...details.map(detail =>
                    createSwitch(`detail:${detail.id}`, detail.label, isShown(detail.id), checked => {
                        layout.details[detail.id] = checked;
                    })
                )
            );
            row.append(options);
        }
        return row;
    };

    const render = (): void => {
        if (!list) return;
        const active = document.activeElement;
        const key = active instanceof HTMLElement && list.contains(active) ? active.dataset['key'] : undefined;
        const scrolled = list.scrollTop;
        list.replaceChildren(...layout.order.map(sectionRow));
        list.scrollTop = scrolled;
        if (key) list.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus();
    };

    const close = (): void => {
        if (!modal || modal.style.display !== 'flex') return;
        modal.style.display = 'none';
        // A block that already started keeps its timers and requests until the page is reloaded
        const stale =
            [...loaded].some(id => layout.hidden.includes(id as BlockId) && media.matches) ||
            DETAILS.some(detail => loaded.has(detail.id) && isPartHidden(detail));
        if (stale) location.reload();
    };

    button?.addEventListener('click', () => {
        // On other views the same button is "home", which the router handles
        if (!button.classList.contains('is-settings') || !modal) return;
        render();
        modal.style.display = 'flex';
    });
    document.getElementById('modal-dashboard-settings-close')?.addEventListener('click', close);
    document.getElementById('btn-dashboard-done')?.addEventListener('click', close);
    document.getElementById('btn-dashboard-reset')?.addEventListener('click', () => {
        layout.order = [...DEFAULT_ORDER];
        layout.hidden = [...DEFAULT_HIDDEN];
        layout.details = {};
        layout.weather = 'normal';
        save();
    });
    modal?.addEventListener('click', e => {
        if (e.target === modal) close();
    });
    window.addEventListener('keydown', e => {
        if (e.key === 'Escape') close();
    });

    media.addEventListener('change', apply);
    apply();
}
