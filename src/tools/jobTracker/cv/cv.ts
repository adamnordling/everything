import { debounce, el, escapeHtml, req } from '../../../core/dom';
import { readRecord, writeJson } from '../../../core/storage';
import {
    DOCUMENT_CSS,
    FONTS,
    FONT_STYLESHEET,
    SECTION_IDS,
    SECTION_NAMES,
    sectionOrder,
    TEMPLATES,
    TEXT_FIELDS,
    cvTips,
    documentBody,
    documentTitle,
    templateStyle,
    type CvContent,
    type CvData,
    type CvLang,
    type Entry,
    type SectionId,
    type SectionKey,
    type TextField
} from './cvDocument';
import { EXAMPLES } from './cvExample';
import { language, parseCheck, readResume, type ParsedField } from './parser';
import { previewLines, readPdfLines } from './pdfLines';
import { translateLines } from './translate';
import { readBank } from './bank';
import { BANK_DIALOG, mountBank } from './bankDialog';
import { buildFromImports, builtFromImports } from './fromImports';
import { parseDetails, writeDetails } from './profile';
import { checkSpelling } from './spelling';
import { redact } from './redact';
import {
    ANSWER_KEYS,
    LETTER_KEYS,
    matchSkills,
    questions,
    tailorCv,
    tailorLetter,
    type Answers,
    type Letter,
    type Question
} from './tailor';
import type { Job } from '../types';
import './cv.css';

const STORAGE_KEY = 'everything:cv:v1';
/** A4 width at 96 dpi, the size the preview is laid out in before scaling. */
const PAGE_WIDTH = 794;
const PAGE_HEIGHT = 1123;
/** Printable height of one page, and the preview's top and bottom padding, in the same pixels. */
const PAGE_CONTENT = 1002;
const PAGE_PADDING = 121;
const SECTIONS: { key: SectionKey; label: string; title: string; org: string }[] = [
    { key: 'experience', label: 'Experience', title: 'Job title', org: 'Company' },
    { key: 'projects', label: 'Projects', title: 'Project', org: 'Tech or link' },
    { key: 'education', label: 'Education', title: 'Degree or course', org: 'School' }
];

/** Every word of the content, in a fixed order, so two versions can be compared. */
const contentOf = (d: CvContent): string =>
    JSON.stringify([
        TEXT_FIELDS.map(k => d.fields[k]),
        ...[d.experience, d.education, d.projects].map(list =>
            list.map(e => [e.title, e.org, e.place, e.period, e.gpa, e.text])
        )
    ]);

const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const blankEntry = (): Entry => ({ title: '', org: '', place: '', period: '', gpa: '', text: '' });

function readContent(saved: Record<string, unknown>): CvContent {
    const rawFields = (saved['fields'] ?? {}) as Record<string, unknown>;
    const entries = (v: unknown): Entry[] =>
        Array.isArray(v)
            ? v.map(raw => {
                  const e = (raw ?? {}) as Record<string, unknown>;
                  return {
                      title: text(e['title']),
                      org: text(e['org']),
                      place: text(e['place']),
                      period: text(e['period']),
                      gpa: text(e['gpa']),
                      text: text(e['text'])
                  };
              })
            : [blankEntry()];

    return {
        fields: Object.fromEntries(TEXT_FIELDS.map(k => [k, text(rawFields[k])])) as Record<TextField, string>,
        experience: entries(saved['experience']),
        education: entries(saved['education']),
        projects: entries(saved['projects'])
    };
}

/** A saved order with unknown entries dropped and new sections added at the end. */
function readOrder(v: unknown): SectionId[] | null {
    if (!Array.isArray(v)) return null;
    const known = SECTION_IDS.filter(id => v.includes(id)).sort((a, b) => v.indexOf(a) - v.indexOf(b));
    return [...known, ...SECTION_IDS.filter(id => !v.includes(id))];
}

function load(): CvData {
    const saved = readRecord(STORAGE_KEY);
    const versions: CvData['versions'] = {};
    const rawVersions = (saved['versions'] ?? {}) as Record<string, Record<string, unknown> | undefined>;
    (['en', 'sv'] as const).forEach(lang => {
        const version = rawVersions[lang];
        if (!version) return;
        const content = readContent((version['content'] ?? {}) as Record<string, unknown>);
        versions[lang] = { content };
    });

    const letters: CvData['letters'] = {};
    Object.entries((saved['letters'] ?? {}) as Record<string, Record<string, unknown> | undefined>).forEach(
        ([id, v]) => {
            letters[id] = Object.fromEntries(LETTER_KEYS.map(k => [k, text(v?.[k])]));
        }
    );

    const answers: CvData['answers'] = {};
    Object.entries((saved['answers'] ?? {}) as Record<string, Record<string, unknown> | undefined>).forEach(
        ([key, v]) => {
            answers[key] = Object.fromEntries(ANSWER_KEYS.map(k => [k, text(v?.[k])]));
        }
    );

    const skipped: CvData['skipped'] = {};
    Object.entries((saved['skipped'] ?? {}) as Record<string, unknown>).forEach(([key, v]) => {
        skipped[key] = Array.isArray(v) ? v.map(text).filter(Boolean) : [];
    });

    return {
        ...readContent(saved),
        skipped,
        bank: readBank(saved['bank']),
        versions,
        letters,
        answers,
        jobId: text(saved['jobId']),
        doc: saved['doc'] === 'letter' ? 'letter' : 'cv',
        lang: saved['lang'] === 'en' ? 'en' : 'sv',
        template: TEMPLATES.find(t => t.id === saved['template'])?.id ?? 'modern',
        font: text(saved['font']),
        order: readOrder(saved['order']),
        compact: saved['compact'] === true,
        showPhoto: saved['showPhoto'] === true,
        photo: text(saved['photo']),
        showQr: saved['showQr'] === true,
        qrUrl: text(saved['qrUrl']),
        redact: readRedact(saved['redact'])
    };
}

function readRedact(value: unknown): CvData['redact'] {
    const saved = (typeof value === 'object' && value ? value : {}) as Record<string, unknown>;
    return { email: saved['email'] === true, phone: saved['phone'] === true };
}

const input = (field: TextField, label: string, placeholder = ''): string => `
    <label class="jt-field"><span>${label}</span>
        <input type="text" class="handbook-input" data-cv-field="${field}" placeholder="${placeholder}" />
    </label>`;

const area = (field: TextField, label: string, rows: number, placeholder = ''): string => `
    <label class="jt-field"><span>${label}</span>
        <textarea class="cv-area" data-cv-field="${field}" rows="${rows}" placeholder="${placeholder}"></textarea>
    </label>`;

const TEMPLATE = `
    <div class="cv-bar">
        <div class="tool-tabs">
            <button type="button" class="section-tab-btn" data-cv-doc="cv">CV</button>
            <button type="button" class="section-tab-btn" data-cv-doc="letter">Personal letter</button>
        </div>
        <div class="cv-actions">
            <select class="handbook-select cv-lang" id="cv-lang" aria-label="Document language">
                <option value="sv">Svenska</option>
                <option value="en">English</option>
            </select>
            <button type="button" class="btn-action-pill" id="cv-bank-open">Import experience</button>
            <button type="button" class="btn-action-primary" id="cv-print">Download PDF</button>
        </div>
    </div>
    ${BANK_DIALOG}
    <div class="tool-tabs" id="cv-templates">
        ${TEMPLATES.map(t => `<button type="button" class="section-tab-btn" data-cv-template="${t.id}">${t.label}</button>`).join('')}
    </div>
    <div class="cv-note">
        <p id="cv-template-help"></p>
        <p id="cv-template-why"></p>
    </div>
    <div class="cv-layout">
        <div class="cv-column">
        <div class="cv-form">
            <fieldset class="cv-group">
                <legend>Options</legend>
                <span class="cv-note">Tailor to one of your saved jobs</span>
                <div class="cv-jobs" id="cv-jobs"></div>
                <p class="cv-note" id="cv-match"></p>
                <div id="cv-picks"></div>
                <p class="cv-note" role="status" id="cv-status"></p>
                <button type="button" class="btn-action-pill" id="cv-example">Fill with an example</button>
            </fieldset>

            <details class="cv-setup" id="cv-setup" open>
            <summary>Options and your details</summary>
            <fieldset class="cv-group">
                <select class="handbook-select" id="cv-font" aria-label="Font">
                    <option value="">Font: the style's own</option>
                    ${FONTS.map(f => `<option value="${f.id}">${f.label}</option>`).join('')}
                </select>
                <label class="cv-check"><input type="checkbox" class="task-check-custom" id="cv-compact" /> Compact spacing</label>
                <div class="cv-order" data-cv-only="cv">
                    <span>Section order</span>
                    <ol id="cv-order"></ol>
                    <button type="button" class="btn-text-link" id="cv-order-reset">Use the recommended order</button>
                </div>
                <label class="cv-check"><input type="checkbox" class="task-check-custom" id="cv-show-photo" /> Photo</label>
                <div id="cv-photo-row" class="cv-row">
                    <input type="file" id="cv-photo" accept="image/*" aria-label="Choose a photo" />
                </div>
                <label class="cv-check"><input type="checkbox" class="task-check-custom" id="cv-show-qr" /> QR code</label>
                <input type="url" id="cv-qr-url" class="handbook-input" aria-label="Link for the QR code" placeholder="Link the QR code opens, e.g. your portfolio" />
                <label class="cv-check"><input type="checkbox" class="task-check-custom" id="cv-blur-email" /> Blur email</label>
                <label class="cv-check"><input type="checkbox" class="task-check-custom" id="cv-blur-phone" /> Blur phone number</label>
                <p class="cv-note" id="cv-redact-status" role="status"></p>
            </fieldset>

            <fieldset class="cv-group">
                <legend>About you</legend>
                ${input('name', 'Name')}
                ${input('headline', 'Headline', 'Frontend developer')}
                ${input('email', 'Email')}
                ${input('phone', 'Phone')}
                ${input('city', 'City')}
                <div class="cv-only" data-cv-only="cv">
                    ${input('languages', 'Languages', 'Swedish (native), English (fluent)')}
                    ${input('license', 'Driving licence', 'B')}
                    ${input('references', 'References', 'Leave empty if you have none')}
                </div>
                ${area('links', 'Links, one per line (LinkedIn, then GitHub or portfolio)', 2, 'linkedin.com/in/you')}
            </fieldset>
            </details>

            <div class="cv-only" data-cv-only="cv">
                <fieldset class="cv-group">
                    <legend>Profile and skills</legend>
                    ${area('summary', 'Short profile', 6, 'Two or three sentences on what you do and what you want next.')}
                    ${area('skills', 'Skills, one group per line', 7, 'Programming: TypeScript, Python, SQL')}
                </fieldset>
                <div id="cv-sections"></div>
            </div>

            <fieldset class="cv-group" data-cv-only="letter">
                <legend>The letter</legend>
                <div id="cv-answers"></div>
                ${input('company', 'Company')}
                ${input('role', 'Role')}
                ${input('recipient', 'Contact person', 'First name, if the ad gives one')}
                ${input('greeting', 'Greeting', 'Left empty, a standard one is used')}
                ${area('body', 'Text, with an empty line between paragraphs', 12, 'Why this company, what you bring, one concrete example, and what you hope happens next.')}
                <p class="cv-note">
                    Four short paragraphs, 150 to 400 words: why this job, what you bring with one real example,
                    why this company, and a next step. Do not repeat the CV.
                </p>
                ${input('closing', 'Sign-off', 'Left empty, a standard one is used')}
                <button type="button" class="btn-action-pill" data-cv-spell>Check spelling and grammar</button>
                <ul class="cv-spell-list" aria-live="polite"></ul>
            </fieldset>
        </div>
        </div>

        <div class="cv-side">
            <details class="cv-parser">
                <summary id="cv-parser-summary">Parser check</summary>
                <p class="cv-note" role="status" id="cv-parser-source"></p>
                <ul id="cv-parser-list"></ul>
                <button type="button" class="btn-action-pill" data-cv-spell>Check spelling and grammar</button>
                <ul class="cv-spell-list" aria-live="polite"></ul>
                <label class="cv-row cv-note">
                    Scan a PDF instead, ours or from anywhere. It is read from the file alone and stays in this browser.
                    <input type="file" id="cv-scan" accept="application/pdf" />
                </label>
                <p class="cv-note">
                    ✓ any parser should read it · ~ read with Swedish rules, missed by strict US ones · ! missing.
                    No parser speaks for every employer's system.
                </p>
            </details>
            <div class="cv-preview" id="cv-preview">
                <iframe id="cv-frame" title="Document preview" sandbox="allow-same-origin allow-modals"></iframe>
            </div>
        </div>
    </div>`;

export function mountCv(root: HTMLElement): { setJobs: (jobs: Job[]) => void } {
    root.innerHTML = TEMPLATE;
    const data = load();
    // Set by a backup import that brought experience but not a finished CV
    if (readRecord(STORAGE_KEY)['pendingBuild'] === true) {
        const { skills } = data.fields;
        const projects = data.projects;
        buildFromImports(data);
        // What the backup already wrote is kept; only the gaps are filled
        if (skills.trim()) data.fields.skills = skills;
        if (projects.some(p => p.title.trim())) data.projects = projects;
        writeJson(STORAGE_KEY, data);
    }
    let jobs: Job[] = [];
    const selected = (): Job | undefined => jobs.find(j => j.id === data.jobId);

    /** With imported experience the button fills from it; the example is for an empty start. */
    const exampleLabel = (): string =>
        `${data.bank.length ? 'Fill with my information' : 'Fill with an example'}${selected() ? ' (tailored)' : ''}`;

    const frame = req<HTMLIFrameElement>('#cv-frame', root);
    const wrap = req('#cv-preview', root);
    const sections = req('#cv-sections', root);

    const fit = (): void => {
        const body = frame.contentDocument?.body;
        if (!body || !wrap.clientWidth) return;
        const scale = Math.min(1, wrap.clientWidth / PAGE_WIDTH);
        const height = Math.max(PAGE_HEIGHT, body.scrollHeight);
        frame.style.height = `${height}px`;
        frame.style.transform = `scale(${scale})`;
        wrap.style.height = `${height * scale}px`;
    };

    /** Set while a scanned file is shown, until the next change to the document. */
    let scanned = '';
    const row = (state: ParsedField['state'], label: string, value: string, fix?: string): HTMLElement => {
        const item = el('li', `is-${state}`);
        const icons = { ok: '✓', local: '~', missing: '!' };
        item.append(el('b', '', `${icons[state]} ${label}`), el('span', '', value));
        if (fix) item.append(el('small', '', fix));
        return item;
    };
    const showResults = (results: ParsedField[], tips: string[] = []): void => {
        const count = (state: ParsedField['state']): number => results.filter(r => r.state === state).length;
        const passed = count('ok');
        const summary = req('#cv-parser-summary', root);
        summary.textContent = `Parser check ${passed}/${results.length}`;
        summary.className = passed === results.length && !tips.length ? 'is-ok' : 'is-missing';
        req('#cv-parser-source', root).textContent =
            `${scanned || 'This document'}: ${count('local')} only with Swedish rules, ${count('missing')} missing.`;
        // What needs fixing comes first
        const order = { missing: 0, local: 1, ok: 2 };
        req('#cv-parser-list', root).replaceChildren(
            ...[...results]
                .sort((a, b) => order[a.state] - order[b.state])
                .map(r => row(r.state, r.label, r.value, r.fix)),
            ...tips.map(tip => row('missing', 'Tip', tip))
        );
    };
    const showError = (message: string): void => {
        req('#cv-parser-summary', root).textContent = 'Parser check';
        req('#cv-parser-source', root).textContent = message;
        req('#cv-parser-list', root).replaceChildren();
    };
    const runParser = (): void => {
        const body = frame.contentDocument?.body;
        if (scanned || !body) return;
        // The blurred copy has none of the details the check looks for
        const shown = body.innerHTML;
        const swap = (data.redact.email || data.redact.phone) && plain !== '';
        if (swap) body.innerHTML = plain;
        const pages = Math.max(1, Math.ceil((body.scrollHeight - PAGE_PADDING) / PAGE_CONTENT));
        const found = previewLines(body);
        if (swap) body.innerHTML = shown;
        showResults(parseCheck(found, data), cvTips(data, pages));
    };

    const scan = req<HTMLInputElement>('#cv-scan', root);
    scan.addEventListener('change', () => {
        const file = scan.files?.[0];
        // Cleared so a new download with the same name can be scanned again
        scan.value = '';
        if (!file) return;
        scanned = file.name;
        req('#cv-parser-source', root).textContent = 'Reading the PDF…';
        void readPdfLines(file)
            .then(lines => {
                if (lines.trim()) showResults(readResume(lines));
                else showError('No text found. This PDF is a picture, which systems cannot read.');
            })
            .catch(() => {
                showError('That file could not be read as a PDF.');
            });
    });

    let spellingAllowed = false;
    root.querySelectorAll<HTMLButtonElement>('[data-cv-spell]').forEach(button => {
        // Each button reports in the list right after it
        const list = button.nextElementSibling as HTMLElement;
        const report = (lines: string[], state: 'ok' | 'missing'): void => {
            list.replaceChildren(...lines.map(line => el('li', `is-${state}`, line)));
        };
        button.addEventListener('click', () => {
            spellingAllowed ||= window.confirm(
                'Send the written text of your CV or letter (not your name or contact details) to languagetool.org to check it?'
            );
            if (!spellingAllowed) return;
            report(['Checking…'], 'ok');
            void checkSpelling(data, data.lang, data.doc)
                .then(found => {
                    if (found.length) report(found, 'missing');
                    else report(['✓ No mistakes found. Still let someone else read it.'], 'ok');
                })
                .catch(() => {
                    report(['The spelling service could not be reached. Try again in a minute.'], 'missing');
                });
        });
    });

    /** The document as written, and what is still found in the blurred one that is shown. */
    let plain = '';
    let leaks: string[] = [];

    const draw = (): void => {
        const body = frame.contentDocument?.body;
        if (!body) return;
        body.className = `t-${templateStyle(data.template)}${data.compact ? ' compact' : ''}`;
        body.lang = data.lang;
        // Lets the browser underline mistakes in the right language while you type
        req('.cv-form', root).lang = data.lang;
        const family = FONTS.find(f => f.id === data.font)?.family;
        if (family) body.style.setProperty('--font', family);
        else body.style.removeProperty('--font');
        const job = selected();
        plain = documentBody(job && data.doc === 'cv' ? tailorCv(job, data).data : data);
        body.innerHTML = plain;
        // The checks below read the document as written; what is shown and printed is the blurred one
        runParser();
        leaks = redact(body, data);
        req('#cv-redact-status', root).textContent = leaks.length
            ? 'The email or number could still be found in the document, so it cannot be downloaded.'
            : '';
        fit();
        // The photo changes the height once it has decoded
        body.querySelector('img')?.addEventListener('load', fit);
    };

    const save = (): void => {
        if (!writeJson(STORAGE_KEY, data)) {
            req('#cv-status', root).textContent = 'Browser storage is full or blocked, so your changes are not saved.';
        }
    };
    /** A job whose letter waits to be rebuilt from what is being typed. */
    let stale: Job | undefined;
    const redraw = debounce(() => {
        if (stale && stale === selected()) redraft(stale);
        stale = undefined;
        renderOrder();
        renderMatch();
        scanned = '';
        // Old findings would point at text that has changed
        root.querySelectorAll('.cv-spell-list').forEach(list => {
            list.replaceChildren();
        });
        draw();
        save();
    }, 200);

    function renderOrder(): void {
        const order = sectionOrder(data);
        const arrow = (id: SectionId, step: number, off: boolean): string =>
            `<button type="button" data-cv-move="${id}" data-cv-step="${step}" aria-label="Move ${SECTION_NAMES[id]} ${step < 0 ? 'up' : 'down'}"${off ? ' disabled' : ''}>${step < 0 ? '↑' : '↓'}</button>`;
        req('#cv-order', root).innerHTML = order
            .map(
                (id, i) =>
                    `<li><span>${SECTION_NAMES[id]}</span>${arrow(id, -1, i === 0)}${arrow(id, 1, i === order.length - 1)}</li>`
            )
            .join('');
    }

    const letterNow = (): Letter => Object.fromEntries(LETTER_KEYS.map(k => [k, data.fields[k]])) as Letter;
    const writeLetter = (letter: Record<string, string>): void => {
        LETTER_KEYS.forEach(k => {
            data.fields[k] = letter[k] ?? '';
        });
    };

    function renderJobs(): void {
        const holder = req('#cv-jobs', root);
        holder.replaceChildren(
            ...jobs.map(job => {
                const button = el('button', `cv-job${job.id === data.jobId ? ' active' : ''}`);
                button.type = 'button';
                button.dataset['cvJob'] = job.id;
                button.setAttribute('aria-pressed', String(job.id === data.jobId));
                button.append(el('strong', '', job.title), el('span', '', job.company));
                return button;
            })
        );
        if (!jobs.length) holder.append(el('p', 'cv-note', 'No saved jobs yet. Save one under Find jobs or My jobs.'));
    }

    function renderMatch(): void {
        const job = selected();
        const note = req('#cv-match', root);
        const picks = req('#cv-picks', root);
        if (!job) {
            note.textContent = '';
            picks.replaceChildren();
            return;
        }
        const { have, off, lack, unshown } = matchSkills(job, data);
        // The list is rebuilt after every tick, so the keyboard keeps its place
        const focused = (document.activeElement as HTMLElement | null)?.dataset['cvSkill'];
        picks.replaceChildren(
            ...[...have, ...off].sort().map(skill => {
                const label = el('label', 'cv-check');
                const box = el('input', 'task-check-custom');
                box.type = 'checkbox';
                box.checked = have.includes(skill);
                box.dataset['cvSkill'] = skill;
                label.append(box, ` ${skill}`);
                return label;
            })
        );
        if (focused) picks.querySelector<HTMLElement>(`[data-cv-skill="${CSS.escape(focused)}"]`)?.focus();
        const changes = data.doc === 'cv' ? tailorCv(job, data).changes : [];
        const written = language(job.text);
        note.textContent = [
            changes.length ? `Tailored: ${changes.join(', ')}.` : '',
            have.length || off.length
                ? 'Ticked skills are used for this job, and the letter names each of them.'
                : 'No skills from the ad are in your CV yet.',
            unshown.length
                ? `Only listed, no job or project shows it: ${unshown.join(', ')}. Add where you used it.`
                : '',
            lack.length ? `Asked for, not in your CV: ${lack.join(', ')}. Add only what you really know.` : '',
            written && written !== data.lang
                ? `The ad is in ${written === 'sv' ? 'Swedish' : 'English'}: consider switching the language.`
                : ''
        ]
            .filter(Boolean)
            .join(' ');
    }

    req('#cv-picks', root).addEventListener('change', event => {
        const box = event.target as HTMLInputElement;
        const skill = box.dataset['cvSkill'];
        const job = selected();
        if (!skill || !job) return;
        const rest = (data.skipped[job.id] ?? []).filter(s => s !== skill);
        data.skipped[job.id] = box.checked ? rest : [...rest, skill];
        if (data.doc === 'letter' && untouched(job)) stale = job;
        redraw();
    });

    /** Answers are kept per language, so a Swedish sentence never lands in an English letter. */
    const answersFor = (job: Job): Answers =>
        (data.answers[`${job.id}:${data.lang}`] ??= { why: '', role: '', extra: '', draft: '', title: '' }) as Answers;
    const untouched = (job: Job): boolean =>
        !data.fields.body.trim() ||
        (['sv', 'en'] as const).some(l => data.fields.body === data.answers[`${job.id}:${l}`]?.['draft']);

    /** Rebuilds the letter's text. `whole` also resets greeting, contact person and sign-off. */
    function redraft(job: Job, whole = false): void {
        const answers = answersFor(job);
        const draft = tailorLetter(job, data, data.lang, answers);
        answers.draft = draft.body;
        if (whole) writeLetter(draft);
        else {
            data.fields.company = draft.company;
            data.fields.role = draft.role;
            data.fields.body = draft.body;
        }
        fillFields();
    }

    function renderQuestions(): void {
        const job = selected();
        const holder = req('#cv-answers', root);
        if (!job) {
            holder.replaceChildren();
            return;
        }
        const answers = answersFor(job);
        const { have } = matchSkills(job, data);
        const block = (q: Question): HTMLElement => {
            const label = el('label', 'jt-field');
            const area = el('textarea', 'cv-area');
            area.rows = 3;
            area.placeholder = q.placeholder;
            area.value = answers[q.key];
            area.dataset['cvAnswer'] = q.key;
            label.append(el('span', '', q.label), el('small', 'cv-stem', `${q.stem} …`), area);
            if (q.tips.length) {
                const tips = el('ul', 'cv-tips');
                tips.append(...q.tips.map(tip => el('li', '', tip)));
                label.append(el('small', '', 'From the ad:'), tips);
            }
            return label;
        };
        const note = have.length
            ? 'Just finish each sentence with what you feel; the letter updates as you type. All three are optional.'
            : 'Nothing the ad asks for shows in your CV. Write what comes closest in the last box, or consider whether this job is for you.';
        const facts = [
            job.contact ? `Contact: ${job.contact}` : 'No contact person in this ad.',
            job.deadline ? `Apply by ${job.deadline}.` : ''
        ];
        const ad = el('details', 'cv-ad');
        ad.append(el('summary', '', 'Read the whole ad'), el('div', '', job.text || 'The ad text was not saved.'));
        holder.replaceChildren(
            el('p', 'cv-note', facts.filter(Boolean).join(' ')),
            ad,
            el('p', 'cv-note', note),
            ...questions(job, data, data.lang).map(block)
        );
    }

    /** Picking the chosen job again goes back to the general letter. */
    function pickJob(id: string): void {
        data.letters[data.jobId] = letterNow();
        data.jobId = data.jobId === id ? '' : id;
        const job = selected();
        const stored = data.letters[data.jobId];
        if (stored) writeLetter(stored);
        if (job && !stored) redraft(job, true);
        else if (job && untouched(job)) redraft(job);
        else if (!job && !stored) writeLetter({});
        fillFields();
        sync();
        redraw();
        if (job) void retitle(job);
    }

    /** The ad's title may need translating, which is only known a moment later. */
    async function retitle(job: Job): Promise<void> {
        await translateTitle(job);
        if (job !== selected() || !answersFor(job).title || !untouched(job)) return;
        redraft(job);
        redraw();
    }

    /** Which document the fold was last set for, so your own open or close is kept. */
    let folded = '';
    const sync = (): void => {
        if (folded !== data.doc) {
            folded = data.doc;
            const setup = req<HTMLDetailsElement>('#cv-setup', root);
            // The letter's own boxes should be in view; the CV needs everything
            setup.open = data.doc === 'cv';
            setup.classList.toggle('is-fixed', data.doc === 'cv');
        }
        root.querySelectorAll<HTMLElement>('[data-cv-doc]').forEach(b => {
            b.classList.toggle('active', b.dataset['cvDoc'] === data.doc);
        });
        root.querySelectorAll<HTMLElement>('[data-cv-only]').forEach(n => {
            n.hidden = n.dataset['cvOnly'] !== data.doc;
        });
        root.querySelectorAll<HTMLElement>('[data-cv-template]').forEach(b => {
            b.classList.toggle('active', b.dataset['cvTemplate'] === data.template);
        });
        const template = TEMPLATES.find(t => t.id === data.template);
        req('#cv-template-help', root).textContent = template
            ? `${template.help} Sets: no photo, ${'qr' in template ? 'QR code on' : 'no QR code'}.`
            : '';
        req('#cv-template-why', root).textContent = template?.why ?? '';
        req<HTMLInputElement>('#cv-show-photo', root).checked = data.showPhoto;
        req<HTMLInputElement>('#cv-show-qr', root).checked = data.showQr;
        req<HTMLInputElement>('#cv-compact', root).checked = data.compact;
        req<HTMLSelectElement>('#cv-font', root).value = data.font;
        renderOrder();
        renderJobs();
        renderQuestions();
        req('#cv-jobs', root).classList.toggle('is-more', jobs.length > 2);
        renderMatch();
        req('#cv-example', root).textContent = exampleLabel();
        req<HTMLInputElement>('#cv-qr-url', root).value = data.qrUrl;
        req('#cv-photo-row', root).hidden = !data.showPhoto;
        req('#cv-qr-url', root).hidden = !data.showQr;
        req<HTMLInputElement>('#cv-blur-email', root).checked = data.redact.email;
        req<HTMLInputElement>('#cv-blur-phone', root).checked = data.redact.phone;
    };

    function renderSections(): void {
        sections.innerHTML = SECTIONS.map(
            s => `
            <fieldset class="cv-group">
                <legend>${s.label}</legend>
                ${data[s.key]
                    .map(
                        (e, i) => `
                    <div class="cv-entry" data-cv-section="${s.key}" data-cv-index="${i}">
                        <input class="handbook-input" data-cv-key="title" placeholder="${s.title}" aria-label="${s.title}" value="${escapeHtml(e.title)}" />
                        <input class="handbook-input" data-cv-key="org" placeholder="${s.org}" aria-label="${s.org}" value="${escapeHtml(e.org)}" />
                        ${s.key === 'projects' ? '' : `<input class="handbook-input" data-cv-key="place" placeholder="City" aria-label="City" value="${escapeHtml(e.place)}" />`}
                        <input class="handbook-input" data-cv-key="period" placeholder="${s.key === 'projects' ? 'Year or course code' : '2023 – now'}" aria-label="Period" value="${escapeHtml(e.period)}" />
                        ${s.key === 'education' ? `<input class="handbook-input" data-cv-key="gpa" placeholder="GPA, only if you have one" aria-label="GPA" value="${escapeHtml(e.gpa)}" />` : ''}
                        <textarea class="cv-area" data-cv-key="text" rows="5" placeholder="One achievement per line" aria-label="Details">${escapeHtml(e.text)}</textarea>
                        <button type="button" class="btn-text-link" data-cv-remove>Remove</button>
                    </div>`
                    )
                    .join('')}
                <button type="button" class="btn-action-pill" data-cv-add="${s.key}">Add ${s.label.toLowerCase()}</button>
            </fieldset>`
        ).join('');
    }

    root.addEventListener('input', event => {
        const target = event.target as HTMLInputElement;
        const field = target.dataset['cvField'] as TextField | undefined;
        const key = target.dataset['cvKey'] as keyof Entry | undefined;
        const answerKey = target.dataset['cvAnswer'] as Question['key'] | undefined;
        const job = selected();
        if (answerKey && job) {
            const rebuild = untouched(job);
            answersFor(job)[answerKey] = target.value;
            if (rebuild) stale = job;
            else {
                req('#cv-status', root).textContent =
                    'You have edited the letter yourself. Press “Fill with an example (tailored)” to rebuild it from the boxes.';
            }
        } else if (field) data.fields[field] = target.value;
        else if (key) {
            const row = target.closest<HTMLElement>('[data-cv-section]');
            const entry = row && data[row.dataset['cvSection'] as SectionKey][Number(row.dataset['cvIndex'])];
            if (entry) entry[key] = target.value;
        } else if (target.id === 'cv-qr-url') data.qrUrl = target.value;
        else return;
        redraw();
    });

    root.addEventListener('click', event => {
        const target = (event.target as Element).closest<HTMLElement>('button');
        if (!target) return;
        const doc = target.dataset['cvDoc'];
        const add = target.dataset['cvAdd'] as SectionKey | undefined;
        const template = TEMPLATES.find(t => t.id === target.dataset['cvTemplate']);
        if (target.dataset['cvJob']) {
            pickJob(target.dataset['cvJob']);
            return;
        }
        if (template) {
            data.template = template.id;
            // Each style comes with its recommended settings; the chosen photo and link are kept for later
            data.showPhoto = false;
            data.showQr = 'qr' in template;
            data.font = '';
            data.compact = false;
            // Another style keeps an order you chose yourself; the recommended one resets it
            if (template.id === 'modern') data.order = null;
            if (data.showQr && !data.qrUrl) {
                const linkedIn =
                    data.fields.links
                        .split('\n')
                        .find(l => /linkedin\./i.test(l))
                        ?.trim() ?? '';
                data.qrUrl = linkedIn && !/^https?:/i.test(linkedIn) ? `https://${linkedIn}` : linkedIn;
            }
            sync();
        } else if (target.dataset['cvMove']) {
            const order = [...sectionOrder(data)];
            const from = order.indexOf(target.dataset['cvMove'] as SectionId);
            const to = from + Number(target.dataset['cvStep']);
            if (from < 0 || to < 0 || to >= order.length) return;
            [order[from], order[to]] = [order[to] as SectionId, order[from] as SectionId];
            data.order = order;
            renderOrder();
        } else if (target.id === 'cv-order-reset') {
            data.order = null;
            renderOrder();
        } else if (doc) {
            data.doc = doc === 'letter' ? 'letter' : 'cv';
            const job = selected();
            // The CV may have changed since the draft was written
            if (job && data.doc === 'letter' && untouched(job)) redraft(job);
            sync();
        } else if (add) {
            data[add].push(blankEntry());
            renderSections();
        } else if (target.hasAttribute('data-cv-remove')) {
            const row = target.closest<HTMLElement>('[data-cv-section]');
            const section = row?.dataset['cvSection'] as SectionKey;
            const index = Number(row?.dataset['cvIndex']);
            const entry = data[section][index];
            const filled = entry && Object.values(entry).some(Boolean);
            if (filled && !window.confirm('Remove this entry?')) return;
            data[section].splice(index, 1);
            renderSections();
        } else return;
        redraw();
    });

    const check = (id: string, key: 'showPhoto' | 'showQr'): void => {
        const box = req<HTMLInputElement>(id, root);
        box.addEventListener('change', () => {
            data[key] = box.checked;
            sync();
            redraw();
        });
    };
    check('#cv-show-photo', 'showPhoto');
    check('#cv-show-qr', 'showQr');

    const photoInput = req<HTMLInputElement>('#cv-photo', root);
    photoInput.addEventListener('change', () => {
        const file = photoInput.files?.[0];
        if (!file) return;
        void createImageBitmap(file)
            .then(image => {
                // Cropped to 3:4 and shrunk, so it fits in browser storage
                const canvas = el('canvas');
                canvas.width = 360;
                canvas.height = 480;
                const scale = Math.max(canvas.width / image.width, canvas.height / image.height);
                const w = image.width * scale;
                const h = image.height * scale;
                canvas.getContext('2d')?.drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
                image.close();
                data.photo = canvas.toDataURL('image/jpeg', 0.85);
                redraw();
            })
            .catch(() => {
                req('#cv-status', root).textContent = 'This browser could not read that image.';
            });
    });

    const lang = req<HTMLSelectElement>('#cv-lang', root);
    lang.value = data.lang;
    lang.addEventListener('change', () => {
        void switchLanguage(lang.value === 'en' ? 'en' : 'sv');
    });

    const apply = (content: CvContent): void => {
        Object.assign(data, structuredClone(content));
        fillFields();
        renderSections();
    };
    const say = (message: string): void => {
        req('#cv-status', root).textContent = message;
    };

    /**
     * Nothing is machine translated: each language has its own saved text, and the profile, skills, education and
     * projects come from what you wrote and imported in that language.
     */
    async function switchLanguage(next: CvLang): Promise<void> {
        const from = data.lang;
        if (next === from) return;
        const job = selected();
        const rebuild = job ? untouched(job) : false;
        const managed = builtFromImports(data);
        const example = contentOf(data) === contentOf(EXAMPLES[from]);
        const { name, email, phone, city, links } = data.fields;
        data.versions[from] = {
            content: structuredClone({
                fields: data.fields,
                experience: data.experience,
                education: data.education,
                projects: data.projects
            })
        };
        data.lang = next;

        const saved = example ? EXAMPLES[next] : data.versions[next]?.content;
        // Contact details are the same in every language, so the latest ones follow along
        if (saved) apply(example ? saved : { ...saved, fields: { ...saved.fields, name, email, phone, city, links } });
        if (managed) {
            buildFromImports(data);
            // A skill list already written in this language wins over the generated one
            if (saved?.fields.skills) data.fields.skills = saved.fields.skills;
        }
        fillFields();
        renderSections();
        say(example ? '' : 'Text you wrote yourself has its own version per language: check it.');

        if (job) {
            await translateTitle(job);
            // A saved version may carry the letter for another job
            if (rebuild || data.fields.company !== job.company.trim()) redraft(job, true);
        }
        sync();
        redraw();
    }

    /** Only the browser's own translator is used; without it the ad's title is quoted as it is. */
    async function translateTitle(job: Job): Promise<void> {
        const answers = answersFor(job);
        const from = language(job.text);
        if (answers.title || !from || from === data.lang) return;
        const out = await translateLines([job.title], from, data.lang);
        answers.title = out?.[0] ?? '';
    }

    req('#cv-print', root).addEventListener('click', () => {
        const unfinished = data.doc === 'letter' && /\[[^\]]+\]/.test(data.fields.body);
        if (unfinished && !window.confirm('The letter still has text in [brackets]. Download anyway?')) return;
        draw();
        if (leaks.length) {
            window.alert('The email or number could still be found in the document, so it was not downloaded.');
            return;
        }
        // Browsers suggest the page title as the PDF's file name
        const previous = document.title;
        document.title = documentTitle(data, data.doc === 'letter' ? data.fields.company : (selected()?.company ?? ''));
        if (frame.contentDocument) frame.contentDocument.title = document.title;
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
        document.title = previous;
    });

    req('#cv-bank-open', root).addEventListener('click', () => {
        req<HTMLDialogElement>('#cv-bank', root).showModal();
    });

    /** The text of one language: what is on screen, or its saved version. */
    const contentFor = (l: CvLang): CvContent => {
        if (l === data.lang) return data;
        const saved = (data.versions[l] ??= {
            content: {
                fields: Object.fromEntries(TEXT_FIELDS.map(k => [k, ''])) as Record<TextField, string>,
                experience: [],
                education: [],
                projects: []
            }
        });
        return saved.content;
    };

    /** Puts the imports on the CV and says what happened. */
    const buildNow = (): string => {
        const job = selected();
        const rebuild = job ? untouched(job) : false;
        const projects = buildFromImports(data);
        if (projects === null) return `Nothing is imported in ${data.lang === 'sv' ? 'Swedish' : 'English'} yet.`;
        if (job && rebuild) stale = job;
        fillFields();
        renderSections();
        redraw();
        return `Done: the CV has your skills and ${projects} projects. A selected job picks the best ones.`;
    };

    const renderBank = mountBank(root, data.bank, {
        lang: () => data.lang,
        details: l => writeDetails(contentFor(l)),
        setDetails: (pasted, l) => {
            const { fields, education } = parseDetails(pasted);
            if (!Object.keys(fields).length && !education)
                return 'Found no details. Start lines with “Name:”, “City:”, “Bio:” or “Education:”.';
            const target = contentFor(l);
            Object.assign(target.fields, fields);
            if (education) target.education = education;
            // Contact details are shared by both languages
            for (const k of ['name', 'email', 'phone', 'city', 'links'] as const) {
                if (fields[k]) data.fields[k] = fields[k];
            }
            fillFields();
            renderSections();
            redraw();
            return `Saved ${Object.keys(fields).length} details${education ? ` and ${education.length} schools` : ''} in the ${l === 'sv' ? 'Swedish' : 'English'} CV.`;
        },
        changed: () => {
            const job = selected();
            if (job && data.doc === 'letter' && untouched(job)) stale = job;
            req('#cv-example', root).textContent = exampleLabel();
            redraw();
        },
        build: () => buildNow()
    });

    const fillFields = (): void => {
        root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-cv-field]').forEach(node => {
            node.value = data.fields[node.dataset['cvField'] as TextField];
        });
    };
    fillFields();

    req('#cv-example', root).addEventListener('click', () => {
        const job = data.doc === 'letter' ? selected() : undefined;
        if (job) {
            // The draft is built from the CV, so an empty one gets the example first
            if (!data.fields.name.trim()) Object.assign(data, structuredClone(EXAMPLES[data.lang]));
            if (!untouched(job) && !window.confirm('Replace your edited letter with a new draft?')) return;
            redraft(job);
            renderSections();
            redraw();
            return;
        }
        // Your own information is never swapped for the example: it is put on the CV, details and schools untouched
        if (data.bank.length) {
            say(buildNow());
            return;
        }
        const typed =
            Object.values(data.fields).some(Boolean) ||
            [...data.experience, ...data.education, ...data.projects].some(e => Object.values(e).some(Boolean));
        if (typed && !window.confirm('Replace what you have written, contact details included, with the example?'))
            return;
        Object.assign(data, structuredClone(EXAMPLES[data.lang]));
        const chosen = selected();
        if (chosen) {
            data.letters[''] = letterNow();
            redraft(chosen, true);
        }
        fillFields();
        renderSections();
        redraw();
    });

    for (const kind of ['email', 'phone'] as const) {
        const box = req<HTMLInputElement>(`#cv-blur-${kind}`, root);
        box.addEventListener('change', () => {
            data.redact[kind] = box.checked;
            redraw();
        });
    }

    const compact = req<HTMLInputElement>('#cv-compact', root);
    compact.addEventListener('change', () => {
        data.compact = compact.checked;
        redraw();
    });
    const font = req<HTMLSelectElement>('#cv-font', root);
    font.addEventListener('change', () => {
        data.font = font.value;
        redraw();
    });
    renderSections();
    sync();

    // Saved in another tab: without its changes, the next save here would undo them.
    // Only draws, since two tabs that save in answer to each other would never stop
    window.addEventListener('storage', e => {
        if (e.key !== STORAGE_KEY) return;
        const { bank, ...rest } = load();
        Object.assign(data, rest);
        // Replaced in place: the list of experience holds on to this same array
        data.bank.splice(0, data.bank.length, ...bank);
        lang.value = data.lang;
        renderBank();
        fillFields();
        renderSections();
        sync();
        draw();
    });

    frame.addEventListener('load', () => {
        // Web fonts change the page height when they arrive
        frame.contentDocument?.fonts.addEventListener('loadingdone', () => {
            fit();
            runParser();
        });
        draw();
    });
    frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${FONT_STYLESHEET}"><style>${DOCUMENT_CSS}</style></head><body></body></html>`;
    let wasShown = false;
    new ResizeObserver(() => {
        fit();
        if (wasShown || !plain || !wrap.clientWidth) return;
        wasShown = true;
        // Drawn while out of sight, the lines had no size for the check to read them by
        runParser();
    }).observe(wrap);

    return {
        setJobs: (next: Job[]): void => {
            jobs = next;
            // A removed job hands the page back to the general letter
            if (data.jobId && !selected()) pickJob(data.jobId);
            sync();
            redraw();
        }
    };
}
