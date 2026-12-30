/**
 * A part's field, looking and behaving like the job tracker's search: pressing it shows the recommended parts
 * under it, and typing narrows the whole catalogue.
 */
import { el } from '../../core/dom';
import { RECOMMENDED, findParts, isLoaded, preloadParts } from './search';
import type { Parts, Slot } from './data';

type Part = Parts[Slot];

/** The text with each searched word in bold. */
function marked(text: string, typed: string): (string | HTMLElement)[] {
    const words = typed
        .split(/\s+/)
        .filter(Boolean)
        .map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!words.length) return [text];
    // Splitting on a captured group puts the matches at the odd places
    return text.split(new RegExp(`(${words.join('|')})`, 'i')).map((part, i) => (i % 2 ? el('b', '', part) : part));
}

export function attachPartSearch(
    slot: Slot,
    input: HTMLInputElement,
    list: HTMLElement,
    detail: (part: Part) => string,
    pick: (part: Part) => void
): void {
    /** The chosen part's name, which the field shows while it is not being searched in. */
    const current = input.value;
    let found: Part[] = [];
    let active = -1;

    const isOpen = (): boolean => list.matches(':popover-open');
    /** The list lies on top of the page, so that the scrolling parts box cannot cut it off; it follows the field. */
    const place = (): void => {
        const field = input.getBoundingClientRect();
        const below = window.innerHeight - field.bottom - 12;
        const above = below < 220 && field.top > below;
        list.style.left = `${String(field.left)}px`;
        list.style.width = `${String(field.width)}px`;
        list.style.top = above ? 'auto' : `${String(field.bottom + 4)}px`;
        list.style.bottom = above ? `${String(window.innerHeight - field.top + 4)}px` : 'auto';
        list.style.maxHeight = `${String(Math.min(320, above ? field.top - 12 : below))}px`;
    };
    const follow = (): void => {
        if (!input.isConnected || !isOpen()) return;
        const field = input.getBoundingClientRect();
        const box = input.closest('.pc-parts')?.getBoundingClientRect();
        // Scrolled out of sight
        if (box && (field.bottom < box.top || field.top > box.bottom)) input.blur();
        else {
            place();
            requestAnimationFrame(follow);
        }
    };

    const close = (): void => {
        found = [];
        active = -1;
        if (isOpen()) list.hidePopover();
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
    };
    const choose = (part: Part): void => {
        close();
        // Leaving the field first, so that redrawing does not put the focus back and open the list again
        input.blur();
        pick(part);
    };
    const highlight = (next: number): void => {
        active = next;
        const items = list.querySelectorAll('[role="option"]');
        items.forEach((option, i) => {
            option.setAttribute('aria-selected', String(i === active));
        });
        const item = items[active];
        if (item) input.setAttribute('aria-activedescendant', item.id);
        else input.removeAttribute('aria-activedescendant');
        item?.scrollIntoView({ block: 'nearest' });
    };
    const show = (parts: Part[], typed: string, message = '', hint = ''): void => {
        found = parts;
        const options = parts.map((part, i) => {
            const item = el('li');
            item.id = `${list.id}-${String(i)}`;
            item.setAttribute('role', 'option');
            item.append(...marked(part.name, typed), el('small', '', ` · ${detail(part)}`));
            item.addEventListener('click', () => {
                choose(part);
            });
            return item;
        });
        const note = (text: string): HTMLElement[] => (text ? [el('li', 'pc-more', text)] : []);
        list.replaceChildren(...note(hint), ...options, ...note(message));
        if (!isOpen()) {
            list.showPopover();
            place();
            requestAnimationFrame(follow);
        }
        list.scrollTop = 0;
        input.setAttribute('aria-expanded', 'true');
        // Highlighted only when the name starts with the text, as in the job search
        highlight(typed && parts[0]?.name.toLowerCase().startsWith(typed.toLowerCase()) ? 0 : -1);
    };

    const update = async (): Promise<void> => {
        const typed = input.value === current ? '' : input.value.trim();
        if (!typed) {
            show(RECOMMENDED[slot], '', '', 'Type to search for your own. These are our recommendations.');
            return;
        }
        if (!isLoaded(slot)) show([], typed, 'Loading the parts list…');
        let result: { parts: Part[]; total: number } | undefined;
        try {
            result = await findParts(slot, typed);
        } catch {
            result = undefined;
        }
        // Typed on, or left the field, while the list was loading
        if (input.value.trim() !== typed || document.activeElement !== input) return;
        if (!result) show([], typed, 'The list could not be loaded. Keep typing to try again.');
        else {
            const more = result.total - result.parts.length;
            const message = !result.total ? 'Nothing matches.' : more ? `${String(more)} more. Type more.` : '';
            show(result.parts, typed, message);
        }
    };

    input.addEventListener('input', () => void update());
    input.addEventListener('pointerenter', () => {
        preloadParts(slot);
    });
    input.addEventListener('focus', () => {
        preloadParts(slot);
        input.select();
        void update();
    });
    // A press on the field that already has the focus, after Escape
    input.addEventListener('click', () => {
        if (!isOpen()) void update();
    });
    input.addEventListener('blur', () => {
        close();
        input.value = current;
    });
    // Keeps the focus in the field while an option or the scrollbar is pressed
    list.addEventListener('mousedown', event => {
        event.preventDefault();
    });
    input.addEventListener('keydown', event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            if (!isOpen()) void update();
            else if (found.length) {
                const step = event.key === 'ArrowDown' ? 1 : -1;
                highlight(active < 0 && step < 0 ? found.length - 1 : (active + step + found.length) % found.length);
            }
        } else if (event.key === 'Escape') {
            event.preventDefault();
            input.value = current;
            close();
        } else if (event.key === 'Enter') {
            const part = found[active] ?? (input.value === current ? undefined : found[0]);
            if (part) choose(part);
        }
    });
}
