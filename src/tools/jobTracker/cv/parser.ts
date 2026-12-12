/**
 * A small resume parser in English and Swedish. It reads the finished document as plain lines, the way a
 * recruitment system reads a PDF, and only then compares what it understood with what was typed.
 *
 * Each field is tried twice: with the strict, US-centred patterns that public parsers such as OpenResume describe,
 * and with rules that also know Swedish. Only the strict pass counts as read by any parser.
 */
import type { CvData, CvLang, Entry } from './cvDocument';

export interface ParsedField {
    label: string;
    /** `local` is read by a parser that knows Swedish conventions, but missed by a strict US-style one. */
    state: 'ok' | 'local' | 'missing';
    /** What the parser read, or what is missing. */
    value: string;
    fix?: string;
}

type Section = 'header' | 'summary' | 'education' | 'experience' | 'projects' | 'skills' | 'languages' | 'license';

const HEADINGS: [Section, RegExp][] = [
    ['summary', /^(summary|professional summary|objective|profil|sammanfattning)$/i],
    ['education', /^(education|utbildning(ar)?)$/i],
    ['experience', /^((work |professional )?experience|employment|arbetslivserfarenhet|erfarenhet|anställningar)$/i],
    ['projects', /^((relevant |selected )?projects|(relevanta |utvalda )?projekt)$/i],
    ['skills', /^((technical )?skills|(tekniska )?(kompetenser|färdigheter))$/i],
    ['languages', /^(languages|språk)$/i],
    ['license', /^(driving licen[cs]e|körkort)$/i]
];

const EMAIL = /[^\s@|]+@[^\s@|]+\.[a-z]{2,}/i;
const PHONE = /(\+\d{1,3}[\s-]?)?\(?\d{1,4}\)?([\s-]?\d{2,4}){2,4}/;
const LINK = /(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?/i;
const YEAR = /(19|20)\d{2}/;

/** Strict patterns, then the wider ones. */
const STRICT = {
    phone: /\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{4}/,
    location: /^[A-Z][a-zA-Z\s-]+, [A-Z]{2}$/,
    url: /\S+\.[a-z]+\/\S+/i,
    school: /college|university|school/i,
    degree: /associate|bachelor|master|ph\.?d|\b[bm]\.?(sc|s|a)\b/i,
    title: /developer|engineer|intern|analyst|consultant|manager|assistant|designer|teacher|administrator|technician|specialist|architect|lead/i
};
const LOCAL = {
    school: /universit|college|school|institut|academy|högskol|gymnasi|skola|akademi|\bkth\b|chalmers/i,
    degree: /bachelor|master|degree|diploma|programme?\b|course|ph\.?d|[bm]\.?sc\b|examen|kandidat|magister|ingenjör|gymnasie|kurs/i,
    title: /utvecklare|ingenjör|konsult|assistent|lärare|chef|praktikant|säljare|tekniker|ansvarig|specialist|handledare|amanuens/i
};

/** Details that do not belong in a CV. */
const PRIVATE: [string, RegExp, string][] = [
    [
        'Personal identity number',
        /\b((19|20)?\d{6}[-+]\d{4}|(19|20)\d{10})\b/,
        'Remove it. No employer needs it at this stage.'
    ],
    [
        'Street address',
        /[\p{L}]*(gatan|vägen|gränden?|stigen|torget|allén|backen)\s+\d+|\b\d+\s+[A-Z]\w+\s+(Street|Road|Avenue|Lane)\b|\b\d{3} \d{2}\s+\p{L}{3,}/iu,
        'Town is enough; leave out street and postcode.'
    ],
    ['Salary', /salary|löneanspråk|lönekrav|önskad lön|månadslön/i, 'Talk about salary later, not in the CV.'],
    [
        'Marital status',
        /marital status|\bmarried\b|\bdivorced\b|civilstånd|(?<!\p{L})(gift|ogift|sambo|frånskild)(?!\p{L})/iu,
        'Leave it out.'
    ],
    [
        'Age or birth date',
        /date of birth|\bborn (in )?\d|födelsedatum|\bfödd \d|\d{2} (years old|år gammal)/i,
        'Leave it out.'
    ],
    [
        'No-references remark',
        /no references|inga referenser|saknar referenser/i,
        'Never write that you have none. Just leave references out.'
    ]
];

function privateDetails(text: string): ParsedField[] {
    const found = PRIVATE.flatMap(([label, pattern, fix]): ParsedField[] => {
        const hit = pattern.exec(text)?.[0];
        return hit ? [{ label, state: 'missing', value: `In the CV: ${hit}`, fix }] : [];
    });
    return found.length ? found : [{ label: 'Private details', state: 'ok', value: 'None found' }];
}

const segments = (lines: string[]): string[] =>
    lines
        .flatMap(l => l.split(/\s{2,}|\|/))
        .map(v => v.trim())
        .filter(Boolean);

const squash = (value: string): string => value.replace(/\s+/g, '').toLowerCase();

function split(text: string): Record<Section, string[]> {
    const sections: Record<Section, string[]> = {
        header: [],
        summary: [],
        education: [],
        experience: [],
        projects: [],
        skills: [],
        languages: [],
        license: []
    };
    let current: Section = 'header';
    for (const line of text.split('\n').map(l => l.trim())) {
        if (!line) continue;
        // A letter has no headings: its date ends the header, so the body is not read as contact details
        if (current === 'header' && /^\d{1,2} \p{L}+ \d{4}$/u.test(line)) break;
        const heading = HEADINGS.find(([, pattern]) => pattern.test(line));
        if (heading) current = heading[0];
        else sections[current].push(line);
    }
    return sections;
}

/** Guesses the language of free text from its most common words. Null when there is too little to tell. */
export function language(text: string): CvLang | null {
    const count = (pattern: RegExp): number => text.match(pattern)?.length ?? 0;
    const sv = count(/(?<!\p{L})(och|att|jag|med|för|som|inom|av|på)(?!\p{L})/giu);
    const en = count(/\b(and|the|with|of|for|to|in my|that)\b/gi);
    if (sv + en < 4) return null;
    return sv > en ? 'sv' : 'en';
}

export function parseCheck(text: string, data: CvData): ParsedField[] {
    const s = split(text);
    // Contact details that share a line are read one by one
    s.header = segments(s.header);
    const f = data.fields;
    const out: ParsedField[] = [];
    const add = (label: string, strict: boolean, value: string, fix?: string, local = false): void => {
        const state = strict ? 'ok' : local ? 'local' : 'missing';
        out.push(strict || !fix ? { label, state, value } : { label, state, value, fix });
    };
    const found = (value: string | undefined): string => value ?? 'Not found';

    const name = s.header[0];
    add(
        'Name',
        Boolean(name && /^[\p{L} .]+$/u.test(name) && name.includes(' ') && squash(name) === squash(f.name)),
        found(name),
        'Write your first and last name, with no titles or symbols.'
    );
    const email = s.header.map(l => EMAIL.exec(l)?.[0]).find(Boolean);
    add('Email', Boolean(email), found(email), 'Add an email address such as first.last@example.com.');

    const numbers = s.header.filter(l => !EMAIL.test(l) && !l.includes('/'));
    const strictPhone = numbers.map(l => STRICT.phone.exec(l)?.[0]).find(Boolean);
    const anyPhone = numbers.map(l => PHONE.exec(l)?.[0]).find(v => v && v.replace(/\D/g, '').length >= 7);
    add(
        'Phone',
        Boolean(strictPhone),
        found(strictPhone ?? anyPhone),
        'Group it 3, 3 and 4 digits, for example 070-123 4567.',
        Boolean(anyPhone)
    );

    const location = s.header.find(l => STRICT.location.test(l));
    const city = f.city.trim() ? s.header.find(l => squash(l) === squash(f.city)) : undefined;
    add(
        'Location',
        Boolean(location),
        found(location ?? city),
        /[^\x20-\x7e]/.test(f.city)
            ? 'Fine for Swedish employers. Strict US parsers cannot read å, ä or ö here.'
            : 'Write town and country code, for example Lund, SE.',
        Boolean(city)
    );

    const links = s.header.filter(l => !l.includes('@') && LINK.test(l));
    const typed = f.links.split('\n').filter(l => l.trim()).length;
    if (typed) {
        add(
            'Links',
            links.length >= typed && links.some(l => STRICT.url.test(l)),
            links.join(', ') || 'Not found',
            'Write each on its own line, including a profile address such as linkedin.com/in/you.',
            links.length >= typed
        );
    }

    if (data.doc === 'letter') {
        const body = squash(text);
        const paragraphs = f.body.split('\n').filter(l => l.trim());
        add(
            'Letter text',
            paragraphs.length > 0 && paragraphs.every(p => body.includes(squash(p))),
            paragraphs.length ? `${paragraphs.length} paragraphs read` : 'Empty',
            'Write the letter in the text box.'
        );
    } else {
        add(
            'Summary',
            s.summary.length > 0,
            s.summary.join(' ').slice(0, 90) || 'Not found',
            'Add a short profile. It is often the first thing read.'
        );

        const filled = (list: Entry[]): Entry[] => list.filter(e => e.title || e.org || e.text);
        const dates = (label: string, list: Entry[]): void => {
            const undated = list.filter(e => !YEAR.test(e.period));
            add(
                `${label} dates`,
                undated.length === 0,
                undated.length ? `No year on: ${undated.map(e => e.title || e.org).join(', ')}` : 'A year on each',
                'Add a year or a period, for example Aug. 2023 – Jun. 2026.'
            );
        };
        /** One line per entry must match, strictly or with Swedish words. */
        const words = (
            label: string,
            lines: string[],
            count: number,
            strict: RegExp,
            local: RegExp,
            fix: string
        ): void => {
            const sure = lines.filter(l => strict.test(l));
            const wide = lines.filter(l => strict.test(l) || local.test(l));
            add(
                label,
                count > 0 && sure.length >= count,
                wide.join(', ') || 'Not recognised',
                fix,
                count > 0 && wide.length >= count
            );
        };

        const education = filled(data.education);
        words(
            'Schools',
            s.education,
            education.length,
            STRICT.school,
            LOCAL.school,
            'Strict parsers know the words University, College and School, for example Linnaeus University.'
        );
        words(
            'Degrees',
            s.education,
            education.length,
            STRICT.degree,
            LOCAL.degree,
            'Name the degree in English too, for example Bachelor or B.Sc.'
        );
        if (education.length) dates('Education', education);
        const gpa = s.education.map(l => /\b[0-4]\.\d{1,2}\b/.exec(l)?.[0]).find(Boolean);
        // Swedish universities give no GPA, so it is only mentioned when there is one
        if (gpa) add('GPA', true, gpa);

        const experience = filled(data.experience);
        add(
            'Work experience',
            experience.length > 0,
            experience.length ? experience.map(e => e.title || e.org).join(', ') : 'None',
            'Add any job, internship, teaching or volunteer role. Systems sort candidates on this.'
        );
        if (experience.length) {
            words(
                'Job titles',
                experience.map(e => e.title),
                experience.length,
                STRICT.title,
                LOCAL.title,
                'Use a common title, for example Developer, Intern or Assistant.'
            );
            dates('Work', experience);
        }

        const projects = filled(data.projects);
        if (projects.length) {
            add('Projects', s.projects.length > 0, projects.map(e => e.title).join(', '));
            dates('Project', projects);
        }
        add(
            'Skills',
            s.skills.length > 0,
            s.skills.join(' · ').slice(0, 90) || 'Not found',
            'List your skills as words, one group per line.'
        );
        add('Languages', s.languages.length > 0, found(s.languages[0]), 'Add your languages with a level for each.');
    }

    const written = language([f.summary, f.body, ...[...data.experience, ...data.projects].map(e => e.text)].join(' '));
    if (written) {
        const names = { en: 'English', sv: 'Swedish' };
        add(
            'Language',
            written === data.lang,
            written === data.lang
                ? `${names[written]} headings and text`
                : `${names[data.lang]} headings, but the text looks ${names[written]}`,
            'The language switch changes headings only. Write the text in the same language.'
        );
    }

    return [...out, ...privateDetails(text)];
}

/** Text a browser adds when it prints its own header and footer. */
const PRINT_NOISE = /localhost|^https?:\/\/\S+#|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4},? \d{1,2}[:.]\d{2}/i;

/**
 * Reads any resume with no knowledge of the form or of our templates, so a PDF from anywhere is judged by the same
 * rules.
 */
export function readResume(text: string): ParsedField[] {
    const all = text.split('\n');
    const clean = all
        .filter(l => !PRINT_NOISE.test(l))
        // Widely spaced headings can come out as "S K I L L S"
        .map(l => (/^(\p{L} ){3,}\p{L}$/u.test(l.trim()) ? l.replace(/ /g, '') : l));
    const s = split(clean.join('\n'));
    const out: ParsedField[] = [];
    const add = (label: string, strict: string[], wide: string[], fix: string): void => {
        if (strict.length) out.push({ label, state: 'ok', value: strict.join(' · ').slice(0, 120) });
        else if (wide.length) out.push({ label, state: 'local', value: wide.join(' · ').slice(0, 120), fix });
        else out.push({ label, state: 'missing', value: 'Not found', fix });
    };

    const header = segments(s.header);
    const first = (pattern: RegExp, list = header): string[] => {
        const hit = list.map(v => pattern.exec(v)?.[0]).find(Boolean);
        return hit ? [hit] : [];
    };
    const numbers = header.filter(v => !EMAIL.test(v) && !v.includes('/'));
    const links = header.filter(v => !v.includes('@') && LINK.test(v));

    const name = header.find(v => /^[\p{L}.'-]+( [\p{L}.'-]+)+$/u.test(v));
    add('Name', name ? [name] : [], [], 'Put your name alone at the very top.');
    add('Email', first(EMAIL), [], 'Add an email address.');
    add(
        'Phone',
        first(STRICT.phone, numbers),
        first(PHONE, numbers).filter(v => v.replace(/\D/g, '').length >= 7),
        'Group it 3, 3 and 4 digits, for example 070-123 4567.'
    );
    add(
        'Location',
        header.filter(v => STRICT.location.test(v)).slice(0, 1),
        header.filter(v => /^\p{Lu}[\p{L} -]+(, [A-Z]{2})?$/u.test(v) && v !== name).slice(-1),
        'Strict US parsers want Town, SE, and cannot read å, ä or ö.'
    );
    add(
        'Links',
        links.filter(v => STRICT.url.test(v)),
        links,
        'Include a profile address such as linkedin.com/in/you.'
    );
    add('Summary', s.summary.length ? [s.summary.join(' ')] : [], [], 'Use a heading called Summary or Profil.');

    const matching = (lines: string[], pattern: RegExp): string[] => lines.filter(l => pattern.test(l));
    add(
        'Schools',
        matching(s.education, STRICT.school),
        matching(s.education, LOCAL.school),
        'Strict parsers know the words University, College and School.'
    );
    add(
        'Degrees',
        matching(s.education, STRICT.degree),
        matching(s.education, LOCAL.degree),
        'Name the degree in English too, for example Bachelor or B.Sc.'
    );
    add('Education dates', matching(s.education, YEAR), [], 'Add years to each degree.');
    const gpa = s.education.map(l => /\b[0-4]\.\d{1,2}\b/.exec(l)?.[0]).find(Boolean);
    if (gpa) out.push({ label: 'GPA', state: 'ok', value: gpa });
    add('Work experience', s.experience.slice(0, 3), [], 'No section for jobs or internships was found.');
    add('Work dates', matching(s.experience, YEAR), [], 'Add years to each job.');
    add('Projects', s.projects.slice(0, 2), [], 'No projects section was found.');
    add('Skills', s.skills, [], 'Use a heading called Skills or Kompetenser, and plain words.');
    add('Languages', s.languages, [], 'Use a heading called Languages or Språk.');

    if (all.some(l => PRINT_NOISE.test(l))) {
        out.push({
            label: 'Clean file',
            state: 'missing',
            value: 'A date or web address from the browser’s print header is in the file',
            fix: 'Turn off Headers and footers when you save.'
        });
    }
    return [...out, ...privateDetails(clean.join('\n'))];
}
