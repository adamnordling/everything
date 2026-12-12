/** The dialog for experience outside the CV: paste on the left, edit and delete what is saved on the right. */
import { copyText, el, req } from '../../../core/dom';
import { addNotes, type BankItem, type BankKind } from './bank';
import { loadDefaultProfile } from './defaults';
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
            <select class="handbook-select" id="cv-bank-kind" aria-label="What the pasted text is">
                <option value="">What are you importing?</option>
                ${options}
            </select>
            <select class="handbook-select" id="cv-bank-lang" aria-label="Language of the pasted text">
                <option value="sv">The text is in Swedish</option>
                <option value="en">The text is in English</option>
            </select>
            <textarea class="cv-area" id="cv-bank-paste" rows="12" aria-label="Text to import" placeholder="Java:&#10;Built database-backed desktop systems with JavaFX and JDBC.&#10;&#10;Web applications | Node.js, Express&#10;2022&#10;Built a real-time chat with WebSockets"></textarea>
            <button type="button" class="btn-action-primary" id="cv-bank-import">Import</button>
            <button type="button" class="btn-action-pill" id="cv-bank-default">Load my default profile</button>
            <p class="cv-note" role="status" id="cv-bank-status"></p>
        </div>
        <div class="cv-bank-col">
            <p class="cv-note" id="cv-bank-count"></p>
            <button type="button" class="btn-action-pill" id="cv-bank-translate" hidden>Translate what is missing</button>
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
    /** Null when you decline to send the text away. */
    translate: (lines: string[], from: CvLang, to: CvLang) => Promise<string[] | null>;
    /** Puts the imports on the CV and reports what happened. */
    build: () => string;
    /** Sets the profile and education that belong to the default lists. */
    profile: () => void;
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

export function mountBank(root: ParentNode, bank: BankItem[], hooks: BankHooks): void {
    const paste = req<HTMLTextAreaElement>('#cv-bank-paste', root);
    const status = req('#cv-bank-status', root);
    const translate = req<HTMLButtonElement>('#cv-bank-translate', root);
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

    /** Items written in one language only. */
    const missing = (from: CvLang, to: CvLang): BankItem[] =>
        bank.filter(i => i.text[from].trim() && !i.text[to].trim());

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
        translate.hidden = !missing('sv', 'en').length && !missing('en', 'sv').length;
        req('#cv-bank-list', root).replaceChildren(...KIND_IDS.map(group));
    }

    const language = req<HTMLSelectElement>('#cv-bank-lang', root);
    language.value = hooks.lang();

    const copy = req<HTMLButtonElement>('#cv-bank-copy', root);
    copy.addEventListener('click', () => {
        copyText(asText(bank), copy);
    });
    const WARNING = 'The CV’s skills and projects are rewritten, and the example’s job and grades are removed.';
    const PROFILE_WARNING = 'The profile and education texts are replaced too.';
    req('#cv-bank-build', root).addEventListener('click', () => {
        if (window.confirm(`Put your imports on the CV? ${WARNING}`)) status.textContent = hooks.build();
    });

    req('#cv-bank-default', root).addEventListener('click', () => {
        if (!window.confirm(`Replace everything saved here with your default profile? ${WARNING} ${PROFILE_WARNING}`)) return;
        void loadDefaultProfile()
            .then(items => {
                // Replaced in place: the editor saves this same list
                bank.splice(0, bank.length, ...items);
                render();
                hooks.profile();
                status.textContent = hooks.build();
                hooks.changed();
            })
            .catch(() => {
                status.textContent = 'The default profile could not be read.';
            });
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
        const kind = req<HTMLSelectElement>('#cv-bank-kind', root).value as BankKind | '';
        if (!kind) {
            status.textContent = 'First choose what you are importing: skills, projects or courses.';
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

    translate.addEventListener('click', () => {
        const run = async (from: CvLang, to: CvLang): Promise<void> => {
            const items = missing(from, to);
            if (!items.length) return;
            const lines = items.flatMap(i => [i.title[from], ...i.text[from].split('\n')]);
            const out = await hooks.translate(lines, from, to);
            if (!out) return;
            let at = 0;
            for (const item of items) {
                const count = item.text[from].split('\n').length;
                // A skill's name is the same in both languages
                const title = item.kind === 'skill' ? item.title[from] : (out[at] ?? '');
                const text = out.slice(at + 1, at + 1 + count).join('\n');
                at += count + 1;
                // Nothing typed in the meantime is overwritten
                item.title[to] ||= title;
                item.text[to] ||= text;
            }
        };
        translate.disabled = true;
        status.textContent = 'Translating…';
        void run('sv', 'en')
            .then(() => run('en', 'sv'))
            .then(() => {
                status.textContent = 'Translated by machine, so read it through.';
            })
            .catch(() => {
                status.textContent = 'The translation failed. Try again in a minute.';
            })
            .finally(() => {
                translate.disabled = false;
                render();
                hooks.changed();
            });
    });

    render();
}
