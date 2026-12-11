// The make picker shared by the phone and TV guides: stacked columns whose model lists open in place.
const COLUMNS = 5;

export interface Column {
    id: string;
    name: string;
    logo: string;
    models: Array<{ id: string; name: string }>;
}

/** Brands stacked in columns, so an opened list only pushes down the ones under it. */
export function brandColumns(title: string, brands: Column[]): string {
    const cells = brands.map((b, i) => {
        const models = [...b.models, { id: '', name: 'Not sure / not listed' }];
        // `--i` restores reading order where the columns are dissolved on narrow screens
        return `<div class="po-cell" data-cell="${b.id}" style="--i: ${String(i)}">
            <button type="button" class="po-head" data-pick="brand:${b.id}" aria-expanded="false">
                <span class="po-brand">${b.logo}${b.name}</span>
                <span class="po-chosen"></span>
            </button>
            <div class="po-drop"><div class="po-clip"><div class="po-models">${models
                .map(m => `<button type="button" class="po-model" data-pick="model:${m.id}">${m.name}</button>`)
                .join('')}</div></div></div>
        </div>`;
    });
    const columns = Array.from({ length: COLUMNS }, (_, column) =>
        cells.filter((_cell, i) => i % COLUMNS === column).join('')
    );
    return `<span class="wo-step-title">${title}</span>
        <div class="po-columns">${columns.map(c => `<div class="po-column">${c}</div>`).join('')}</div>`;
}

/** Marks the chosen make and model, and which list is open. */
export function syncColumns(
    root: HTMLElement,
    chosen: { brand: string; model: string; name: string },
    open: string | null
): void {
    root.querySelectorAll<HTMLElement>('[data-cell]').forEach(cell => {
        const id = cell.dataset['cell'];
        const active = id === chosen.brand;
        cell.classList.toggle('is-active', active);
        cell.classList.toggle('is-open', id === open);
        cell.querySelector('.po-head')?.setAttribute('aria-expanded', String(id === open));
        const label = cell.querySelector('.po-chosen');
        if (label) label.textContent = active ? chosen.name : '';
        cell.querySelectorAll<HTMLElement>('.po-model').forEach(btn => {
            btn.setAttribute('aria-pressed', String(active && btn.dataset['pick'] === `model:${chosen.model}`));
        });
    });
}
