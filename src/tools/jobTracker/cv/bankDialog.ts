/** The dialog for experience outside the CV: paste on the left, edit and delete what is saved on the right. */
import { copyText, el, req } from '../../../core/dom';
import { addNotes, type BankItem, type BankKind } from './bank';
import { EXAMPLE_BANK } from './cvExample';
import type { CvLang } from './cvDocument';

const NAMES: Record<CvLang, string> = { sv: 'Swedish', en: 'English' };
const KINDS: Record<BankKind, string> = { skill: 'Skills', project: 'Projects', course: 'Courses' };
const KIND_IDS = Object.keys(KINDS) as BankKind[];
const options = KIND_IDS.map(k => `<option value="${k}">${KINDS[k]}</option>`).join('');

export const BANK_DIALOG = `<dialog class="modal-dialog cv-bank" id="cv-bank" aria-labelledby="cv-bank-title">
    <div class="modal-header">
        <span class="modal-title" id="cv-bank-title">Courses and experience not on your CV</span>
        <form method="dialog"><button class="btn-action-pill">Done</button></form>
    </div>
    <div class="cv-bank-cols">
        <div class="cv-bank-col">
            <p class="cv-note">
                Choose the language of what you paste, one language at a time. Leave an empty line between entries, none
                inside one. First line is the name ("Java:", a course name with a colon, or "Name | tools"), then what you did, one sentence each
                with a period. Use the same name in Swedish and English so the two become one entry.
            </p>
            <p class="cv-note">
                My details: lines like "Name: …", "Headline:", "Email:", "Phone:", "City:", "Links:", "Languages:" and
                "Bio:", then "Education:" with one block per school, its first line "Degree | School | Period | City".
                They go in the CV of the language you choose.
            </p>
            <select class="handbook-select" id="cv-bank-kind" aria-label="What the pasted text is">
                <option value="">What are you importing?</option>
                ${options}
                <option value="me">My details and schools</option>
            </select>
            <select class="handbook-select" id="cv-bank-lang" aria-label="Language of the pasted text">
                <option value="sv">The text is in Swedish</option>
                <option value="en">The text is in English</option>
            </select>
            <textarea class="cv-area" id="cv-bank-paste" rows="12" aria-label="Text to import" placeholder="Java:&#10;Built database-backed desktop systems with JavaFX and JDBC.&#10;&#10;Web applications | Node.js, Express&#10;2022&#10;Built a real-time chat with WebSockets"></textarea>
            <button type="button" class="btn-action-primary" id="cv-bank-import">Import</button>
            <button type="button" class="btn-action-pill" id="cv-bank-default">Load example profile</button>
            <p class="cv-note" role="status" id="cv-bank-status"></p>
        </div>
        <div class="cv-bank-col">
            <p class="cv-note" id="cv-bank-count"></p>
            <div id="cv-bank-list"></div>
            <div class="cv-bank-actions">
                <button type="button" class="btn-action-pill" id="cv-bank-build">Use these on my CV</button>
                <button type="button" class="btn-action-pill" id="cv-bank-copy">Copy all</button>
                <button type="button" class="btn-text-link" id="cv-bank-clear">Delete all</button>
            </div>
        </div>
    </div>
</dialog>`;

export interface BankHooks {
    /** The document's language, preselected for the next paste. */
    lang: () => CvLang;
    changed: () => void;
    /** Your details and schools in the chosen language, as text, and the way back. */
    details: (lang: CvLang) => string;
    setDetails: (text: string, lang: CvLang) => string;
    /** Puts the imports on the CV and reports what happened. */
    build: () => string;
}

/** Everything as text in the import format, one language and kind at a time. */
function asText(bank: BankItem[]): string {
    return (['sv', 'en'] as const)
        .flatMap(lang =>
            KIND_IDS.map(kind => {
                const entries = bank
                    .filter(i => i.kind === kind && i.text[lang].trim())
                    .map(i => {
                        const head = i.org ? `${i.title[lang]} | ${i.org}` : `${i.title[lang]}:`;
                        return [head, i.period, i.text[lang]].filter(Boolean).join('\n');
                    });
                return entries.length ? `=== ${KINDS[kind]}, ${NAMES[lang]} ===\n\n${entries.join('\n\n')}` : '';
            })
        )
        .filter(Boolean)
        .join('\n\n');
}

/** Returns a redraw, for when the list was changed from outside. */
export function mountBank(root: ParentNode, bank: BankItem[], hooks: BankHooks): () => void {
    const paste = req<HTMLTextAreaElement>('#cv-bank-paste', root);
    const status = req('#cv-bank-status', root);
    const opened = new WeakSet<BankItem>();
    const openGroups = new Set<BankKind>();

    const heading = (item: BankItem): string => {
        const has = (['sv', 'en'] as const).filter(l => item.text[l].trim()).map(l => NAMES[l]);
        return `${item.title.sv || item.title.en || 'No name'} · ${has.join(' and ') || 'no text yet'}`;
    };

    function row(item: BankItem): HTMLElement {
        const box = el('details', 'cv-bank-item');
        box.open = opened.has(item);
        const summary = el('summary', '', heading(item));
        box.addEventListener('toggle', () => {
            if (box.open) opened.add(item);
            else opened.delete(item);
        });

        const field = (
            label: string,
            control: HTMLInputElement | HTMLTextAreaElement,
            value: string,
            set: (v: string) => void
        ): HTMLElement => {
            const wrap = el('label', 'jt-field');
            control.value = value;
            control.addEventListener('input', () => {
                set(control.value);
                summary.textContent = heading(item);
                hooks.changed();
            });
            wrap.append(el('span', '', label), control);
            return wrap;
        };
        const input = (): HTMLInputElement => el('input', 'handbook-input');

        box.append(summary);
        for (const lang of ['sv', 'en'] as const) {
            const area = el('textarea', 'cv-area');
            area.rows = 3;
            box.append(
                field(`Name, ${NAMES[lang]}`, input(), item.title[lang], v => (item.title[lang] = v)),
                field(`What you did, ${NAMES[lang]}`, area, item.text[lang], v => (item.text[lang] = v))
            );
        }
        box.append(
            field('Tools, for a project', input(), item.org, v => (item.org = v)),
            field('Year', input(), item.period, v => (item.period = v))
        );

        const kind = el('select', 'handbook-select');
        kind.setAttribute('aria-label', 'Kind');
        kind.append(...KIND_IDS.map(k => new Option(KINDS[k], k, false, k === item.kind)));
        kind.addEventListener('change', () => {
            item.kind = kind.value as BankKind;
            openGroups.add(item.kind);
            render();
            hooks.changed();
        });

        const remove = el('button', 'btn-text-link', 'Delete');
        remove.type = 'button';
        remove.addEventListener('click', () => {
            if (!window.confirm(`Delete “${item.title.sv || item.title.en}”?`)) return;
            bank.splice(bank.indexOf(item), 1);
            render();
            hooks.changed();
        });
        box.append(kind, remove);
        return box;
    }

    function group(kind: BankKind): HTMLElement {
        const items = bank.filter(i => i.kind === kind);
        const box = el('details', 'cv-bank-group');
        box.open = openGroups.has(kind);
        box.addEventListener('toggle', () => {
            if (box.open) openGroups.add(kind);
            else openGroups.delete(kind);
        });
        box.append(el('summary', '', `${KINDS[kind]} (${items.length})`), ...items.map(row));
        return box;
    }

    function render(): void {
        req('#cv-bank-count', root).textContent = bank.length
            ? `${bank.length} saved. Press one to change or delete it.`
            : 'Nothing saved yet.';
        for (const id of ['#cv-bank-clear', '#cv-bank-copy', '#cv-bank-build']) req(id, root).hidden = !bank.length;
        req('#cv-bank-list', root).replaceChildren(...KIND_IDS.map(group));
    }

    const language = req<HTMLSelectElement>('#cv-bank-lang', root);
    language.value = hooks.lang();

    const copy = req<HTMLButtonElement>('#cv-bank-copy', root);
    copy.addEventListener('click', () => {
        const lang = language.value === 'en' ? 'en' : 'sv';
        const details = hooks.details(lang);
        copyText(
            [details && `=== My details, ${NAMES[lang]} ===\n\n${details}`, asText(bank)].filter(Boolean).join('\n\n'),
            copy
        );
    });
    req('#cv-bank-build', root).addEventListener('click', () => {
        const question =
            'Put your imports on the CV? Its skills and projects are rewritten, and the example’s job is removed.';
        if (window.confirm(question)) status.textContent = hooks.build();
    });

    req('#cv-bank-default', root).addEventListener('click', () => {
        if (bank.length && !window.confirm(`Replace the ${bank.length} saved entries with the example profile?`))
            return;
        // Replaced in place: the editor saves this same list
        bank.splice(0, bank.length, ...structuredClone(EXAMPLE_BANK));
        status.textContent = 'The example profile is loaded.';
        render();
        hooks.changed();
    });

    req('#cv-bank-clear', root).addEventListener('click', () => {
        if (!window.confirm(`Delete all ${bank.length} saved entries? This cannot be undone.`)) return;
        // Emptied in place: the editor saves this same list
        bank.length = 0;
        status.textContent = 'Everything was deleted.';
        render();
        hooks.changed();
    });

    req('#cv-bank-import', root).addEventListener('click', () => {
        const kind = req<HTMLSelectElement>('#cv-bank-kind', root).value as BankKind | 'me' | '';
        if (!kind) {
            status.textContent = 'First choose what you are importing: skills, projects, courses or your details.';
            return;
        }
        if (kind === 'me') {
            status.textContent = paste.value.trim()
                ? hooks.setDetails(paste.value, language.value === 'en' ? 'en' : 'sv')
                : 'Paste some text first.';
            return;
        }
        const read = addNotes(bank, paste.value, language.value === 'en' ? 'en' : 'sv', kind);
        openGroups.add(kind);
        status.textContent = read ? `Imported ${read}. It is saved in this browser.` : 'Paste some text first.';
        if (!read) return;
        paste.value = '';
        render();
        hooks.changed();
    });

    render();
    return render;
}
