import { escapeHtml } from '../../../core/dom';
import { encodeQr } from '../../qrCodeGenerator/qrCode';

export type DocKind = 'cv' | 'letter';
export type CvLang = 'en' | 'sv';
export type SectionKey = 'experience' | 'education' | 'projects';

export interface Entry {
    title: string;
    org: string;
    period: string;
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
    'company',
    'role',
    'greeting',
    'body',
    'closing'
] as const;

export type TextField = (typeof TEXT_FIELDS)[number];

export interface CvData {
    doc: DocKind;
    lang: CvLang;
    fields: Record<TextField, string>;
    experience: Entry[];
    education: Entry[];
    projects: Entry[];
    showPhoto: boolean;
    /** A small JPEG data URL. */
    photo: string;
    showQr: boolean;
    qrUrl: string;
}

export const HEADINGS = {
    en: {
        summary: 'Profile',
        experience: 'Experience',
        education: 'Education',
        projects: 'Projects',
        skills: 'Skills',
        languages: 'Languages',
        greeting: 'Dear hiring manager,',
        closing: 'Kind regards,',
        application: 'Application for',
        locale: 'en-GB'
    },
    sv: {
        summary: 'Profil',
        experience: 'Arbetslivserfarenhet',
        education: 'Utbildning',
        projects: 'Projekt',
        skills: 'Kompetenser',
        languages: 'Språk',
        greeting: 'Hej,',
        closing: 'Med vänliga hälsningar,',
        application: 'Ansökan till',
        locale: 'sv-SE'
    }
} as const;

const paragraphs = (text: string): string =>
    text
        .split(/\n\s*\n/)
        .filter(p => p.trim())
        .map(p => `<p>${escapeHtml(p.trim()).replace(/\n/g, '<br>')}</p>`)
        .join('');

const bullets = (text: string): string => {
    const lines = text
        .split('\n')
        .map(l => l.replace(/^\s*[-•*]\s*/, '').trim())
        .filter(Boolean);
    return lines.length ? `<ul>${lines.map(l => `<li>${escapeHtml(l)}</li>`).join('')}</ul>` : '';
};

function qrSvg(url: string): string {
    try {
        const { size, modules } = encodeQr(url, 'M');
        const path = modules
            .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')))
            .join('');
        return `<svg class="qr" viewBox="-2 -2 ${size + 4} ${size + 4}" role="img" aria-label="QR code to ${escapeHtml(url)}"><path d="${path}"/></svg>`;
    } catch {
        // Too long to encode: the written link still shows
        return '';
    }
}

function header(data: CvData): string {
    const f = data.fields;
    const url = data.showQr ? data.qrUrl.trim() : '';
    const contact = [f.email, f.phone, f.city, ...f.links.split('\n'), url]
        .map(v => v.trim())
        .filter(Boolean);
    const unique = [...new Set(contact)];
    const photo =
        data.showPhoto && data.photo.startsWith('data:image/')
            ? `<img class="photo" src="${escapeHtml(data.photo)}" alt="Photo of ${escapeHtml(f.name)}">`
            : '';
    return `<header>
        <div class="who">
            <h1>${escapeHtml(f.name || 'Your Name')}</h1>
            ${f.headline ? `<p class="headline">${escapeHtml(f.headline)}</p>` : ''}
            <p class="contact">${unique.map(v => `<span>${escapeHtml(v)}</span>`).join('')}</p>
        </div>
        ${url ? qrSvg(url) : ''}${photo}
    </header>`;
}

function cv(data: CvData): string {
    const h = HEADINGS[data.lang];
    const f = data.fields;
    const section = (title: string, content: string): string =>
        content ? `<section><h2>${title}</h2>${content}</section>` : '';
    const entries = (list: Entry[]): string =>
        list
            .filter(e => e.title || e.org || e.text)
            .map(
                e => `<div class="entry">
                    <div class="line"><h3>${escapeHtml(e.title)}${e.org ? `<span>, ${escapeHtml(e.org)}</span>` : ''}</h3><time>${escapeHtml(e.period)}</time></div>
                    ${bullets(e.text)}
                </div>`
            )
            .join('');
    const inline = (value: string): string => (value.trim() ? `<p>${escapeHtml(value.trim())}</p>` : '');

    return [
        section(h.summary, paragraphs(f.summary)),
        section(h.experience, entries(data.experience)),
        section(h.projects, entries(data.projects)),
        section(h.education, entries(data.education)),
        section(h.skills, inline(f.skills)),
        section(h.languages, inline(f.languages))
    ].join('');
}

function letter(data: CvData): string {
    const h = HEADINGS[data.lang];
    const f = data.fields;
    const date = new Date().toLocaleDateString(h.locale, { day: 'numeric', month: 'long', year: 'numeric' });
    const subject = [f.role, f.company].filter(Boolean).map(escapeHtml).join(', ');
    return `<div class="letter">
        <p class="date">${date}</p>
        ${subject ? `<p class="subject">${h.application} ${subject}</p>` : ''}
        <p>${escapeHtml(f.greeting || h.greeting)}</p>
        ${paragraphs(f.body)}
        <p class="sign">${escapeHtml(f.closing || h.closing)}<br>${escapeHtml(f.name)}</p>
    </div>`;
}

export const documentBody = (data: CvData): string => header(data) + (data.doc === 'cv' ? cv(data) : letter(data));

export const documentTitle = (data: CvData): string =>
    `${data.fields.name || 'My'} - ${data.doc === 'cv' ? 'CV' : data.lang === 'sv' ? 'Personligt brev' : 'Cover letter'}`;

/**
 * One column of real text with ordinary headings, which applicant tracking systems read reliably.
 * The page has its own styles, so nothing from the site leaks into the PDF.
 */
export const DOCUMENT_CSS = `
    @page { size: A4; margin: 16mm 18mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font: 10.5pt/1.45 Calibri, Carlito, Arial, sans-serif; color: #1b1b1f; background: #fff; }
    @media screen { body { padding: 16mm 18mm; } }
    header { display: flex; align-items: flex-start; gap: 14px; padding-bottom: 10px; border-bottom: 2px solid #1f3a68; }
    .who { flex: 1; min-width: 0; }
    h1 { font-size: 22pt; line-height: 1.15; color: #1f3a68; }
    .headline { font-size: 12pt; }
    .contact { display: flex; flex-wrap: wrap; column-gap: 14px; margin-top: 5px; font-size: 9.5pt; color: #444; overflow-wrap: anywhere; }
    .photo { width: 27mm; height: 36mm; object-fit: cover; border-radius: 3px; }
    .qr { width: 22mm; height: 22mm; fill: #000; }
    section { margin-top: 13px; }
    h2 { font-size: 10.5pt; text-transform: uppercase; letter-spacing: 0.08em; color: #1f3a68; border-bottom: 1px solid #c9d1df; margin-bottom: 6px; break-after: avoid; }
    .entry { margin-bottom: 8px; break-inside: avoid; }
    .line { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
    h3 { font-size: 10.5pt; }
    h3 span { font-weight: 400; }
    time { font-size: 9.5pt; color: #555; white-space: nowrap; }
    ul { padding-left: 16px; }
    section p + p { margin-top: 6px; }
    .letter { margin-top: 18px; }
    .letter p { margin-bottom: 10px; }
    .date { text-align: right; color: #555; }
    .subject { font-weight: 700; }
    .sign { margin-top: 18px; }
`;
