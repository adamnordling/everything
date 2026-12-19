import type { BankItem } from './bank';
import { escapeHtml } from '../../../core/dom';
import { encodeQr } from '../../qrCodeGenerator/qrCode';
import type { Redact } from './redact';

export type DocKind = 'cv' | 'letter';
export type CvLang = 'en' | 'sv';
export type SectionKey = 'experience' | 'education' | 'projects';

/** The CV sections that can be moved, with the names the editor shows. */
export const SECTION_NAMES = {
    summary: 'Summary',
    experience: 'Experience',
    education: 'Education',
    projects: 'Projects',
    skills: 'Skills',
    languages: 'Languages',
    license: 'Driving licence'
} as const;

export type SectionId = keyof typeof SECTION_NAMES;

export const SECTION_IDS = Object.keys(SECTION_NAMES) as SectionId[];

/**
 * `help` says who a style is for and `why` what it rests on. Choosing one applies its settings: no photo, and a QR
 * code only where `qr` is set. No study has compared styles by interviews won, so none claims to be proven.
 */
export const TEMPLATES = [
    {
        id: 'modern',
        label: 'Recommended',
        help: 'For nearly every online application.',
        why: 'Eye-tracking favours one column, clear headings, bold titles and bullets. Calibri-style 11 pt is familiar and easy to read. No photo, which can only add bias, and no QR code, since links are clickable.'
    },
    {
        id: 'fair',
        label: 'Job fair (printed)',
        style: 'modern',
        qr: true,
        help: 'For paper you hand to someone.',
        why: 'The recommended layout with a QR code, because nobody can click paper. It opens your LinkedIn unless you give another link.'
    },
    {
        id: 'classic',
        label: 'Classic',
        help: 'For finance, law, consulting and research.',
        why: 'The layout university career offices teach: centred name, ruled headings, a serif. Conservative fields expect it.'
    },
    {
        id: 'latex',
        label: 'Tech',
        help: 'For developer roles when you have a lot to show.',
        why: 'Imitates the LaTeX resumes common among developers and fits the most text on a page. A convention, not a tested advantage.'
    },
    {
        id: 'minimal',
        label: 'Minimal',
        help: 'For a short CV.',
        why: 'More white space, which eye-tracking favours over clutter. The light grey headings are a style choice.'
    },
    {
        id: 'elegant',
        label: 'Elegant',
        help: 'For culture, hospitality and similar fields.',
        why: 'A matter of taste. Nothing suggests it performs better or worse than Classic.'
    },
    {
        id: 'banner',
        label: 'Banner',
        help: 'For creative and marketing roles.',
        why: 'Stands out. Colour blocks can print poorly in black and white, and conservative employers may not like it.'
    }
] as const;

export const templateStyle = (id: TemplateId): string => {
    const template = TEMPLATES.find(t => t.id === id);
    return template && 'style' in template ? template.style : id;
};

/** Popular CV typefaces from Google Fonts. Carlito and Arimo share Calibri's and Arial's measurements. */
export const FONTS = [
    { id: 'carlito', label: 'Carlito (Calibri look)', family: "'Carlito', Calibri, sans-serif" },
    { id: 'arimo', label: 'Arimo (Arial look)', family: "'Arimo', Arial, sans-serif" },
    { id: 'lato', label: 'Lato', family: "'Lato', Arial, sans-serif" },
    { id: 'source-sans', label: 'Source Sans', family: "'Source Sans 3', Arial, sans-serif" },
    { id: 'inter', label: 'Inter', family: "'Inter', Arial, sans-serif" },
    { id: 'garamond', label: 'EB Garamond', family: "'EB Garamond', Garamond, Georgia, serif" },
    { id: 'source-serif', label: 'Source Serif', family: "'Source Serif 4', Cambria, Georgia, serif" }
] as const;

export const FONT_STYLESHEET = `https://fonts.googleapis.com/css2?${[
    'Carlito',
    'Arimo',
    'Lato',
    'Source+Sans+3',
    'Inter',
    'EB+Garamond',
    'Source+Serif+4'
]
    .map(name => `family=${name}:ital,wght@0,400;0,700;1,400`)
    .join('&')}&display=swap`;

export type TemplateId = (typeof TEMPLATES)[number]['id'];

export interface Entry {
    title: string;
    org: string;
    place: string;
    period: string;
    /** Education only, and only if you have one. */
    gpa: string;
    /** One bullet per line. */
    text: string;
}

export const TEXT_FIELDS = [
    'name',
    'headline',
    'email',
    'phone',
    'city',
    'links',
    'summary',
    'skills',
    'languages',
    'license',
    'references',
    'company',
    'role',
    'recipient',
    'greeting',
    'body',
    'closing'
] as const;

export type TextField = (typeof TEXT_FIELDS)[number];

/** The part of a CV that is written in one language. */
export interface CvContent {
    fields: Record<TextField, string>;
    experience: Entry[];
    education: Entry[];
    projects: Entry[];
}

/** `source` marks the other language's text this one was last paired with. */
export interface CvVersion {
    content: CvContent;
}

export interface CvData extends CvContent {
    /** Private details to blur out of the finished document. */
    redact: Redact;
    /** Courses and experience that are not on the CV. */
    bank: BankItem[];
    /** The saved job the letter is written for, or empty. */
    jobId: string;
    /** The letter for every other job, and under '' the general one, so switching loses nothing. */
    letters: Record<string, Record<string, string>>;
    /** Your own answers per job and language. */
    answers: Record<string, Record<string, string>>;
    /** Skills you have switched off, per job. */
    skipped: Record<string, string[]>;
    versions: Partial<Record<CvLang, CvVersion>>;
    doc: DocKind;
    lang: CvLang;
    template: TemplateId;
    /** A FONTS id, or empty for the template's own. */
    font: string;
    /** Null follows the recommendation. */
    order: SectionId[] | null;
    compact: boolean;
    showPhoto: boolean;
    /** A small JPEG data URL. */
    photo: string;
    showQr: boolean;
    qrUrl: string;
}

export const HEADINGS = {
    en: {
        summary: 'Summary',
        experience: 'Experience',
        education: 'Education',
        projects: 'Relevant projects',
        skills: 'Technical skills',
        languages: 'Languages',
        license: 'Driving licence',
        greeting: 'Dear hiring manager,',
        closing: 'Kind regards,',
        application: 'Application:',
        locale: 'en-GB'
    },
    sv: {
        summary: 'Profil',
        experience: 'Arbetslivserfarenhet',
        education: 'Utbildning',
        projects: 'Relevanta projekt',
        skills: 'Tekniska kompetenser',
        languages: 'Språk',
        license: 'Körkort',
        greeting: 'Hej,',
        closing: 'Med vänliga hälsningar,',
        application: 'Ansökan:',
        locale: 'sv-SE'
    }
} as const;

const paragraphs = (text: string): string =>
    text
        .split(/\n\s*\n/)
        .filter(p => p.trim())
        .map(p => `<p>${escapeHtml(p.trim()).replace(/\n/g, '<br>')}</p>`)
        .join('');

const lines = (text: string): string[] =>
    text
        .split('\n')
        .map(l => l.trim())
        .filter(Boolean);

const bullets = (text: string): string => {
    const items = lines(text).map(l => `<li>${escapeHtml(l.replace(/^[-–•*]\s*/, ''))}</li>`);
    return items.length ? `<ul>${items.join('')}</ul>` : '';
};

/** A clickable address without the noise in front of it. */
function link(value: string): string {
    const href = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    const shown = value.replace(/^https?:\/\/(www\.)?/i, '');
    return `<a href="${escapeHtml(href)}">${escapeHtml(shown)}</a>`;
}

function qrSvg(url: string): string {
    try {
        const { size, modules } = encodeQr(url, 'M');
        const path = modules.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join('');
        return `<svg class="qr" viewBox="-2 -2 ${size + 4} ${size + 4}" role="img" aria-label="QR code to ${escapeHtml(url)}"><rect x="-2" y="-2" width="${size + 4}" height="${size + 4}" fill="#fff"/><path d="${path}"/></svg>`;
    } catch {
        // Too long to encode: the written link still shows
        return '';
    }
}

function header(data: CvData): string {
    const f = data.fields;
    const url = data.showQr ? data.qrUrl.trim() : '';
    const row = (items: string[]): string =>
        items.length ? `<p class="contact">${items.map(v => `<span>${v}</span>`).join('')}</p>` : '';

    const direct = [
        f.phone.trim() && escapeHtml(f.phone.trim()),
        f.email.trim() && `<a href="mailto:${escapeHtml(f.email.trim())}">${escapeHtml(f.email.trim())}</a>`,
        f.city.trim() && escapeHtml(f.city.trim())
    ].filter(Boolean);
    // The QR address is written out too, so it is not lost on a screen or in an applicant system
    const links = [...new Set([...lines(f.links), ...(url ? [url] : [])])].map(link);

    const photo =
        data.showPhoto && data.photo.startsWith('data:image/')
            ? `<img class="photo" src="${escapeHtml(data.photo)}" alt="Photo of ${escapeHtml(f.name)}">`
            : '';
    const media = `${url ? qrSvg(url) : ''}${photo}`;

    return `<header${media ? ' class="has-media"' : ''}>
        <div class="who">
            <h1>${escapeHtml(f.name || 'Your Name')}</h1>
            ${f.headline ? `<p class="headline">${escapeHtml(f.headline)}</p>` : ''}
            ${row(direct)}${row(links)}
        </div>
        ${media ? `<div class="media">${media}</div>` : ''}
    </header>`;
}

/** Two halves of a line, one left and one right. Empty when both are. */
const split = (left: string, right: string): string =>
    left || right ? `<div class="line"><div>${left}</div><div class="right">${right}</div></div>` : '';

function entry(kind: SectionKey, e: Entry): string {
    const [title, org, place, period] = [e.title, e.org, e.place, e.period].map(v => escapeHtml(v.trim())) as [
        string,
        string,
        string,
        string
    ];
    const tag = (name: string, value: string): string => (value ? `<${name}>${value}</${name}>` : '');

    let head: string;
    if (kind === 'education') {
        head = split(tag('h3', org || title), place) + split(org ? tag('em', title) : '', tag('em', period));
    } else if (kind === 'experience') {
        head = split(tag('h3', title || org), period) + split(title ? tag('em', org) : '', tag('em', place));
    } else {
        head = split(`${tag('h3', title)}${org ? ` <em class="tech">| ${org}</em>` : ''}`, period);
    }
    const gpa = kind === 'education' && e.gpa.trim() ? `<p>GPA: ${escapeHtml(e.gpa.trim())}</p>` : '';
    return `<div class="entry">${head}${gpa}${bullets(e.text)}</div>`;
}

/** Experience leads once there is some; until then education does. */
export function sectionOrder(data: CvData): SectionId[] {
    if (data.order) return data.order;
    return data.experience.some(e => e.title || e.org)
        ? ['summary', 'experience', 'projects', 'education', 'skills', 'languages', 'license']
        : ['summary', 'education', 'skills', 'projects', 'experience', 'languages', 'license'];
}

function cv(data: CvData): string {
    const h = HEADINGS[data.lang];
    const f = data.fields;
    const section = (title: string, content: string): string =>
        content ? `<section><h2>${title}</h2>${content}</section>` : '';
    const entries = (kind: SectionKey): string =>
        section(
            h[kind],
            data[kind]
                .filter(e => e.title || e.org || e.text)
                .map(e => entry(kind, e))
                .join('')
        );
    const skills = section(
        h.skills,
        lines(f.skills)
            .map(l => `<p>${escapeHtml(l).replace(/^([^:]{2,40}):/, '<strong>$1</strong>:')}</p>`)
            .join('')
    );

    const line = (value: string): string => (value.trim() ? `<p>${escapeHtml(value.trim())}</p>` : '');

    const blocks: Record<SectionId, string> = {
        summary: section(h.summary, paragraphs(f.summary)),
        experience: entries('experience'),
        education: entries('education'),
        projects: entries('projects'),
        skills,
        languages: section(h.languages, line(f.languages)),
        license: section(h.license, line(f.license))
    };

    return [
        ...sectionOrder(data).map(id => blocks[id]),
        line(f.references) && `<section>${line(f.references)}</section>`
    ].join('');
}

function letter(data: CvData): string {
    const h = HEADINGS[data.lang];
    const f = data.fields;
    const date = new Date().toLocaleDateString(h.locale, { day: 'numeric', month: 'long', year: 'numeric' });
    // The company is already named above
    const subject = escapeHtml(f.role.trim() || f.company.trim());
    const recipient = f.recipient.trim();
    const to = [recipient, f.company.trim()].filter(Boolean).map(escapeHtml).join('<br>');
    // A named person is greeted by first name
    const greeting = recipient ? `${data.lang === 'sv' ? 'Hej' : 'Dear'} ${recipient.split(' ')[0]},` : h.greeting;
    return `<div class="letter">
        <p class="date">${date}</p>
        ${to ? `<p class="to">${to}</p>` : ''}
        ${subject ? `<p class="subject">${h.application} ${subject}</p>` : ''}
        <p>${escapeHtml(f.greeting || greeting)}</p>
        ${paragraphs(f.body)}
        <p class="sign">${escapeHtml(f.closing || h.closing)}<br>${escapeHtml(f.name)}</p>
    </div>`;
}

export const documentBody = (data: CvData): string => header(data) + (data.doc === 'cv' ? cv(data) : letter(data));

/** The word people call a company by: "Agile Resources AB" is Agile, "Växjö kommun" stays whole. */
function shortName(company: string): string {
    const words = company
        .replace(/[\\/:*?"<>|,.()]/g, ' ')
        .split(/\s+/)
        .filter(w => w && !/^(ab|hb|as|inc|ltd|llc|gmbh|the)$/i.test(w));
    const [first = '', second = ''] = words;
    const paired =
        /^(region|svenska|nordic|stiftelsen|länsstyrelsen|first|new)$/i.test(first) || /^(kommun|län)$/i.test(second);
    return paired && second ? `${first}_${second}` : first;
}

/** The suggested PDF file name; underscores survive uploads where spaces turn into %20. */
export const documentTitle = (data: CvData, company: string): string =>
    [
        data.fields.name.trim() || 'My',
        data.doc === 'cv' ? 'CV' : data.lang === 'sv' ? 'Personligt brev' : 'Cover letter',
        shortName(company)
    ]
        .filter(Boolean)
        .join('_')
        .replace(/\s+/g, '_');

/** Advice a parser cannot give: only what needs attention is returned. */
export function cvTips(data: CvData, pages: number): string[] {
    const f = data.fields;
    const tips: string[] = [];
    const check = (ok: boolean, tip: string): void => {
        if (!ok) tips.push(tip);
    };
    const count = (value: string): number => value.split(/\s+/).filter(Boolean).length;
    if (data.doc === 'letter') {
        check(Boolean(f.company.trim() && f.role.trim()), 'Name the company and the role.');
        const words = count(f.body);
        check(words >= 150 && words <= 400, `The letter is ${words} words; 150 to 400 reads well.`);
        const body = f.body.toLowerCase();
        check(
            !f.company.trim() || body.includes(f.company.trim().split(' ')[0]?.toLowerCase() ?? ''),
            'Say the company’s name in the text and why it interests you.'
        );
        check(/\d/.test(f.body), 'Give one real example with a number in it.');
        const cliche =
            /stresstålig|utåtriktad|social och|driven person|hårt arbetande|team ?player|hard.?working|self.?starter|think outside|passionate/i.exec(
                f.body
            )?.[0];
        check(!cliche, `Replace “${cliche ?? ''}” with something you have done that shows it.`);
        check(
            /intervju|samtal|träffa|höra av|interview|discuss|meet|talk|hear from|call/i.test(f.body),
            'End with a next step, such as a talk or an interview.'
        );
        check(!/\[[^\]]+\]/.test(f.body), 'Replace the text in [brackets] with your own words.');
        const unsure = /en gång|kanske|lite grann|tror jag|maybe|kind of|a little/i.exec(f.body)?.[0];
        check(!unsure, `“${unsure ?? ''}” sounds unsure. State what you did.`);
        check(
            !/to whom it may concern|till den det berör/i.test(`${f.greeting} ${f.body}`),
            'Greet a person or the team, not “to whom it may concern”.'
        );
        check(pages <= 1, `The letter is ${pages} pages; keep it to one.`);
        return tips;
    }

    const words = count(f.summary);
    const work = [...data.experience, ...data.projects].flatMap(e => lines(e.text));
    check(pages <= 2, `The CV is ${pages} pages; keep it to one or two.`);
    check(words >= 25 && words <= 90, `The profile is ${words} words; 25 to 90 reads well.`);
    check(work.length >= 3, 'Write at least three bullets under experience or projects.');
    check(
        work.some(l => /\d/.test(l)),
        'Put a number on a result: users, percent, time saved.'
    );
    check(/linkedin\./i.test(f.links), 'Add your LinkedIn, once the profile is filled in.');
    check(lines(f.links).length <= 3, 'Keep to three links.');
    check(
        !f.languages.trim() || /\(.+\)|native|fluent|modersmål|flytande|\b[ABC][12]\b/i.test(f.languages),
        'Give each language a level.'
    );
    check(!data.showPhoto, 'Leave the photo out unless the employer asks for one.');
    return tips;
}

const stack = (id: (typeof FONTS)[number]['id']): string => FONTS.find(f => f.id === id)?.family ?? 'sans-serif';

/**
 * Every template is the same single column of real text with ordinary headings, which applicant tracking systems
 * read reliably; only the styling differs. The page has its own styles, so nothing from the site leaks into the PDF.
 */
export const DOCUMENT_CSS = `
    /* No page margin leaves the browser no room to print its date and address into the file */
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { --accent: #000; --font: ${stack('carlito')}; font-family: var(--font); font-size: 10.5pt; line-height: 1.4; color: #1b1b1f; background: #fff; font-kerning: normal; text-wrap: pretty; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { padding: 16mm 18mm; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
    a { color: inherit; text-decoration: none; overflow-wrap: anywhere; }
    header { display: flex; align-items: flex-start; gap: 14px; }
    .who { flex: 1; min-width: 0; }
    .media { display: flex; gap: 10px; align-items: flex-start; }
    .photo { width: 27mm; height: 36mm; object-fit: cover; border-radius: 3px; }
    .qr { width: 21mm; height: 21mm; fill: #000; }
    h1 { font-size: 22pt; line-height: 1.15; color: var(--accent); }
    .headline { font-size: 12pt; margin-top: 2px; }
    .contact { display: flex; flex-wrap: wrap; margin-top: 3px; font-size: 9.5pt; }
    .contact span + span::before { content: '|'; margin: 0 8px; color: #999; }
    section { margin-top: 13px; }
    h2 { font-size: 10.5pt; text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent); margin-bottom: 6px; padding-bottom: 1px; break-after: avoid; }
    h3 { display: inline; font-size: inherit; }
    .entry { margin-bottom: 8px; break-inside: avoid; }
    .line { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
    .right { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
    ul { margin-top: 2px; padding-left: 17px; list-style: none; }
    li { position: relative; margin-bottom: 1px; }
    /* A drawn list marker is not text in a PDF; this bullet is, so parsers see where each point starts */
    li::before { content: '•'; position: absolute; left: -12px; }
    section p + p { margin-top: 3px; }
    .letter { margin-top: 22px; max-width: 165mm; line-height: 1.5; }
    .letter p { margin-bottom: 10px; }
    .date { text-align: right; }
    .subject { font-weight: 700; }
    .sign { margin-top: 20px; }
    .letter .to { margin-bottom: 14px; }

    /* Centred templates keep the name in the middle of the page when a photo or code sits beside it */
    .t-classic header, .t-latex header, .t-elegant header { position: relative; justify-content: center; text-align: center; }
    .t-classic .contact, .t-latex .contact, .t-elegant .contact { justify-content: center; }
    /* Photo on the right; the QR code moves to the left when there is a photo too, which keeps the name balanced */
    .t-classic .media, .t-latex .media, .t-elegant .media { display: contents; }
    .t-classic :is(.photo, .qr), .t-latex :is(.photo, .qr), .t-elegant :is(.photo, .qr) { position: absolute; top: 0; right: 0; }
    .t-classic .qr:not(:only-child), .t-latex .qr:not(:only-child), .t-elegant .qr:not(:only-child) { right: auto; left: 0; }
    .t-classic .has-media, .t-latex .has-media, .t-elegant .has-media { min-height: 36mm; }
    .t-classic .has-media .who, .t-latex .has-media .who, .t-elegant .has-media .who { padding: 0 34mm; }

    .t-classic { --font: ${stack('garamond')}; font-size: 11pt; line-height: 1.3; color: #000; }
    .t-classic h1 { font-size: 23pt; letter-spacing: 0.02em; }
    .t-classic h2 { font-size: 11pt; border-bottom: 1px solid #000; }
    .t-classic .contact { font-size: 10pt; }

    .t-latex { --font: ${stack('source-serif')}; font-size: 9.5pt; line-height: 1.35; color: #000; }
    .t-latex h1 { font-size: 23pt; margin-bottom: 3px; }
    .t-latex h2 { font-size: 12.5pt; font-weight: 400; font-variant: small-caps; text-transform: none; letter-spacing: 0.02em; border-bottom: 0.8px solid #000; }
    .t-latex .contact { font-size: 9pt; }
    .t-latex .contact a { text-decoration: underline; }
    .t-latex .entry { padding-left: 10px; }

    .t-modern { --accent: #111; font-size: 11pt; line-height: 1.32; }
    .t-modern header { padding-bottom: 10px; border-bottom: 2.5px solid var(--accent); }
    .t-modern h1 { font-size: 25pt; letter-spacing: -0.01em; }
    .t-modern h2 { border-bottom: 1px solid #ccc; }

    .t-minimal { --accent: #111; --font: ${stack('inter')}; font-size: 9.5pt; line-height: 1.55; }
    .t-minimal h1 { font-weight: 400; font-size: 24pt; letter-spacing: -0.02em; }
    .t-minimal h2 { color: #6b6b70; letter-spacing: 0.18em; font-size: 8.5pt; }
    .t-minimal .contact { color: #555; font-size: 9pt; }
    .t-minimal section { margin-top: 18px; }

    .t-elegant { --accent: #6e1f2e; --font: ${stack('garamond')}; font-size: 11pt; line-height: 1.35; }
    .t-elegant h1 { font-weight: 400; font-size: 27pt; letter-spacing: 0.05em; }
    .t-elegant header { padding-bottom: 10px; border-bottom: 3px double var(--accent); }
    .t-elegant h2 { text-align: center; letter-spacing: 0.2em; }

    .t-banner { --accent: #17263f; --font: ${stack('source-sans')}; font-size: 10.5pt; }
    .t-banner header { padding: 16px 18px; border-radius: 6px; background: var(--accent); color: #fff; }
    .t-banner h1 { color: #fff; }
    .t-banner .contact span + span::before { color: #7f93b5; }
    .t-banner h2 { border-left: 4px solid #2f6fd0; padding-left: 8px; }

    body.compact { font-size: 9.5pt; line-height: 1.22; }
    body.compact section { margin-top: 8px; }
    body.compact .entry { margin-bottom: 4px; }
    body.compact h1 { font-size: 20pt; }
    body.compact h2 { margin-bottom: 3px; }
`;
