import { copyText, debounce, el, escapeHtml, req } from '../../../core/dom';
import { readRecord, writeJson } from '../../../core/storage';
import {
    DOCUMENT_CSS,
    TEXT_FIELDS,
    documentBody,
    documentTitle,
    type CvData,
    type Entry,
    type SectionKey,
    type TextField
} from './cvDocument';
import './cv.css';

const STORAGE_KEY = 'everything:cv:v1';
/** A4 width at 96 dpi, the size the preview is laid out in before scaling. */
const PAGE_WIDTH = 794;
const PAGE_HEIGHT = 1123;
const SECTIONS: { key: SectionKey; label: string; title: string; org: string }[] = [
    { key: 'experience', label: 'Experience', title: 'Job title', org: 'Company' },
    { key: 'projects', label: 'Projects', title: 'Project', org: 'Tech or link' },
    { key: 'education', label: 'Education', title: 'Degree or course', org: 'School' }
];

const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const blankEntry = (): Entry => ({ title: '', org: '', period: '', text: '' });

function load(): CvData {
    const saved = readRecord(STORAGE_KEY);
    const rawFields = (saved['fields'] ?? {}) as Record<string, unknown>;
    const entries = (v: unknown): Entry[] =>
        Array.isArray(v)
            ? v.map(raw => {
                  const e = (raw ?? {}) as Record<string, unknown>;
                  return { title: text(e['title']), org: text(e['org']), period: text(e['period']), text: text(e['text']) };
              })
            : [blankEntry()];

    return {
        doc: saved['doc'] === 'letter' ? 'letter' : 'cv',
        lang: saved['lang'] === 'en' ? 'en' : 'sv',
        fields: Object.fromEntries(TEXT_FIELDS.map(k => [k, text(rawFields[k])])) as Record<TextField, string>,
        experience: entries(saved['experience']),
        education: entries(saved['education']),
        projects: entries(saved['projects']),
        showPhoto: saved['showPhoto'] === true,
        photo: text(saved['photo']),
        showQr: saved['showQr'] === true,
        qrUrl: text(saved['qrUrl'])
    };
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
            <button type="button" class="btn-action-pill" id="cv-copy">Copy as text</button>
            <button type="button" class="btn-action-primary" id="cv-print">Download PDF</button>
        </div>
    </div>
    <p class="cv-note">
        In the print window choose <strong>Save as PDF</strong> and turn off <strong>Headers and footers</strong>.
        Everything stays in this browser.
    </p>

    <div class="cv-layout">
        <div class="cv-form">
            <fieldset class="cv-group">
                <legend>Options</legend>
                <label class="cv-check"><input type="checkbox" class="task-check-custom" id="cv-show-photo" /> Photo</label>
                <div id="cv-photo-row" class="cv-row">
                    <input type="file" id="cv-photo" accept="image/*" aria-label="Choose a photo" />
                </div>
                <label class="cv-check"><input type="checkbox" class="task-check-custom" id="cv-show-qr" /> QR code</label>
                <input type="url" id="cv-qr-url" class="handbook-input" aria-label="Link for the QR code" placeholder="Link the QR code opens, e.g. your portfolio" />
            </fieldset>

            <fieldset class="cv-group">
                <legend>About you</legend>
                ${input('name', 'Name')}
                ${input('headline', 'Headline', 'Frontend developer')}
                ${input('email', 'Email')}
                ${input('phone', 'Phone')}
                ${input('city', 'City')}
                ${area('links', 'Links, one per line', 2, 'github.com/you')}
            </fieldset>

            <div class="cv-only" data-cv-only="cv">
                <fieldset class="cv-group">
                    <legend>Profile and skills</legend>
                    ${area('summary', 'Short profile', 4, 'Two or three sentences on what you do and what you want next.')}
                    ${area('skills', 'Skills', 3, 'TypeScript, React, SQL, Docker')}
                    ${input('languages', 'Languages', 'Swedish (native), English (fluent)')}
                </fieldset>
                <div id="cv-sections"></div>
            </div>

            <fieldset class="cv-group" data-cv-only="letter">
                <legend>The letter</legend>
                ${input('company', 'Company')}
                ${input('role', 'Role')}
                ${input('greeting', 'Greeting', 'Left empty, a standard one is used')}
                ${area('body', 'Text, with an empty line between paragraphs', 12, 'Why this company, what you bring, one concrete example, and what you hope happens next.')}
                ${input('closing', 'Sign-off', 'Left empty, a standard one is used')}
            </fieldset>
        </div>

        <div class="cv-preview" id="cv-preview">
            <iframe id="cv-frame" title="Document preview" sandbox="allow-same-origin allow-modals"></iframe>
        </div>
    </div>`;

export function mountCv(root: HTMLElement): void {
    root.innerHTML = TEMPLATE;
    const data = load();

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

    const draw = (): void => {
        const body = frame.contentDocument?.body;
        if (!body) return;
        body.innerHTML = documentBody(data);
        fit();
        // The photo changes the height once it has decoded
        body.querySelector('img')?.addEventListener('load', fit);
    };

    const save = (): void => {
        if (!writeJson(STORAGE_KEY, data)) {
            req('.cv-note', root).textContent = 'Browser storage is full or blocked, so your changes are not saved.';
        }
    };
    const redraw = debounce(() => {
        draw();
        save();
    }, 200);

    const sync = (): void => {
        root.querySelectorAll<HTMLElement>('[data-cv-doc]').forEach(b => {
            b.classList.toggle('active', b.dataset['cvDoc'] === data.doc);
        });
        root.querySelectorAll<HTMLElement>('[data-cv-only]').forEach(n => {
            n.hidden = n.dataset['cvOnly'] !== data.doc;
        });
        req('#cv-photo-row', root).hidden = !data.showPhoto;
        req('#cv-qr-url', root).hidden = !data.showQr;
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
                        <input class="handbook-input" data-cv-key="period" placeholder="2023 – now" aria-label="Period" value="${escapeHtml(e.period)}" />
                        <textarea class="cv-area" data-cv-key="text" rows="3" placeholder="One achievement per line" aria-label="Details">${escapeHtml(e.text)}</textarea>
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
        if (field) data.fields[field] = target.value;
        else if (key) {
            const row = target.closest<HTMLElement>('[data-cv-section]');
            const entry = data[row?.dataset['cvSection'] as SectionKey]?.[Number(row?.dataset['cvIndex'])];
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
        if (doc) {
            data.doc = doc === 'letter' ? 'letter' : 'cv';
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
        box.checked = data[key];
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
                req('.cv-note', root).textContent = 'This browser could not read that image.';
            });
    });

    const lang = req<HTMLSelectElement>('#cv-lang', root);
    lang.value = data.lang;
    lang.addEventListener('change', () => {
        data.lang = lang.value === 'en' ? 'en' : 'sv';
        redraw();
    });

    req('#cv-print', root).addEventListener('click', () => {
        draw();
        // Browsers suggest the page title as the PDF's file name
        const previous = document.title;
        document.title = documentTitle(data);
        if (frame.contentDocument) frame.contentDocument.title = document.title;
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
        document.title = previous;
    });

    const copy = req('#cv-copy', root);
    copy.addEventListener('click', () => {
        draw();
        copyText(frame.contentDocument?.body.innerText ?? '', copy);
    });

    root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-cv-field]').forEach(node => {
        node.value = data.fields[node.dataset['cvField'] as TextField];
    });
    req<HTMLInputElement>('#cv-qr-url', root).value = data.qrUrl;
    renderSections();
    sync();

    frame.addEventListener('load', draw);
    frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>${DOCUMENT_CSS}</style></head><body></body></html>`;
    new ResizeObserver(fit).observe(wrap);
}
