/** A list of matches under a text field, filtered as you type. Anything typed can still be added as it is. */
import { el } from '../../core/dom';

const SHOWN = 60;

/** Names that start with the text come first, then names with a word that does, then the rest that contain it. */
function matches(all: string[], typed: string): string[] {
    const ranked: [string[], string[], string[]] = [[], [], []];
    for (const name of all) {
        const low = name.toLowerCase();
        const at = low.indexOf(typed);
        if (at < 0) continue;
        ranked[at === 0 ? 0 : low.includes(` ${typed}`) || low.includes(`/${typed}`) ? 1 : 2].push(name);
    }
    return ranked.flat().slice(0, SHOWN);
}

/** `pick` gets the chosen name, or the typed text when Enter is pressed with nothing highlighted. */
export function attachSuggest(
    input: HTMLInputElement,
    source: () => Promise<string[]>,
    pick: (value: string) => void
): void {
    const box = el('div', 'jt-combo');
    const list = el('ul', 'jt-options');
    list.id = `${input.id}-options`;
    list.setAttribute('role', 'listbox');
    list.hidden = true;
    input.replaceWith(box);
    box.append(input, list);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-controls', list.id);
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');

    let found: string[] = [];
    let active = -1;

    const close = (): void => {
        found = [];
        active = -1;
        list.hidden = true;
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
    };
    const choose = (value: string): void => {
        input.value = '';
        close();
        pick(value);
    };
    const highlight = (next: number): void => {
        active = next;
        [...list.children].forEach((item, i) => {
            item.setAttribute('aria-selected', String(i === active));
        });
        const current = list.children[active];
        if (current) input.setAttribute('aria-activedescendant', current.id);
        else input.removeAttribute('aria-activedescendant');
        current?.scrollIntoView({ block: 'nearest' });
    };

    const option = (name: string, typed: string, i: number): HTMLElement => {
        const item = el('li');
        item.id = `${list.id}-${String(i)}`;
        item.setAttribute('role', 'option');
        const at = name.toLowerCase().indexOf(typed);
        item.append(name.slice(0, at), el('b', '', name.slice(at, at + typed.length)), name.slice(at + typed.length));
        item.addEventListener('click', () => {
            choose(name);
        });
        return item;
    };

    const update = async (): Promise<void> => {
        const typed = input.value.trim().toLowerCase();
        if (!typed) {
            close();
            return;
        }
        const all = await source();
        // Typed on, or left the field, while the list was loading
        if (input.value.trim().toLowerCase() !== typed || document.activeElement !== input) return;
        found = matches(all, typed);
        list.replaceChildren(...found.map((name, i) => option(name, typed, i)));
        list.hidden = !found.length;
        list.scrollTop = 0;
        input.setAttribute('aria-expanded', String(found.length > 0));
        // Highlighted only when the text is the start of it, so "developer" is searched as written
        highlight(found[0]?.toLowerCase().startsWith(typed) ? 0 : -1);
    };

    input.addEventListener('input', () => void update());
    input.addEventListener('focus', () => void update());
    input.addEventListener('blur', close);
    // Keeps the focus in the field while an option or the scrollbar is pressed
    list.addEventListener('mousedown', e => {
        e.preventDefault();
    });
    input.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            if (!found.length) return;
            e.preventDefault();
            const step = e.key === 'ArrowDown' ? 1 : -1;
            highlight(active < 0 && step < 0 ? found.length - 1 : (active + step + found.length) % found.length);
        } else if (e.key === 'Escape') {
            close();
        } else if (e.key === 'Enter') {
            const value = found[active] ?? input.value.trim();
            if (value) choose(value);
        }
    });
}
