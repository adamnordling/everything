// The one-line menus and their small drawings.

const SHAPES: Partial<Record<string, string>> = {
    // Equipment
    all: 'M3 12l4 4 7-8M13 16l1 0 7-8',
    pullup: 'M3 21V4h18v17M3 7h18M9 7v4M15 7v4',
    bands: 'M7 4c-6 4-6 12 0 16M17 4c6 4 6 12 0 16M7 4h10M7 20h10',
    dumbbell: 'M4 8v8M7 6v12M17 6v12M20 8v8M7 12h10',
    bench: 'M3 11h18v3H3zM6 14v6M18 14v6',
    barbell: 'M2 12h20M5 7v10M8 5v14M16 5v14M19 7v10',
    rack: 'M6 3v18M18 3v18M3 21h6M15 21h6M3 9h18',
    cable: 'M5 3h14M12 3v11M8 14h8M9 14v4h6v-4',
    machine: 'M5 21V3h10v5M5 12h9v5h6M14 17v4M9 7h.01',
    // Splits
    auto: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
    full: 'M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5 10h14M12 9v6M8 21l4-6 4 6',
    upperlower: 'M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5',
    ppl: 'M4 8h13l-4-4M20 16H7l4 4M4 12h16'
};

/** Decoration only: the button's text already names it. */
export const icon = (name: string): string =>
    `<svg class="wp-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${SHAPES[name] ?? ''}" /></svg>`;

/** A row that scrolls sideways, on a line shared with the underline of what is chosen. */
export const menu = (id: string, chips: string): string =>
    `<div class="wp-menu"><div class="wp-strip scroll-strip" data-strip="${id}">${chips}</div></div>`;

/** On phones, folds away the optional cards of the list it ends; hidden elsewhere. */
export const moreButton = (key: string, label: string, open: Set<string>): string =>
    `<button type="button" class="wp-more" data-wp="alt:${key}" data-more="${label}" aria-expanded="${String(open.has(`alt:${key}`))}">${open.has(`alt:${key}`) ? 'Hide' : label}</button>`;
