// Reads a job ad pasted as plain text, in Swedish or English, into the fields a job card needs.
// Rule-based and offline: it follows the headings ads usually have, and anything it misses can be edited.
import { findSkills } from './skills';
import type { Job } from './types';

export type Extracted = Pick<
    Job,
    | 'title'
    | 'company'
    | 'location'
    | 'workplace'
    | 'employment'
    | 'hours'
    | 'deadline'
    | 'pay'
    | 'experience'
    | 'education'
    | 'languages'
    | 'licence'
    | 'must'
    | 'nice'
    | 'mentioned'
    | 'requirements'
    | 'merits'
    | 'duties'
    | 'perks'
    | 'about'
    | 'summary'
    | 'orgNumber'
>;

type Section = 'req' | 'nice' | 'duties' | 'about' | 'perks' | 'other';

/** `strict` headings are ordinary sentence openings ("Du har…"), so they only count with a colon. */
const HEADINGS: Array<{ section: Section; pattern: RegExp; strict?: boolean }> = [
    {
        section: 'nice',
        pattern:
            /^(?:meriterande|meriter|bör-?krav|önskvärt|önskemål|bra om du|är ett plus|nice[- ]to[- ]have|preferred|bonus points|it(?:'|’)s a plus|good to have)/i
    },
    {
        section: 'req',
        pattern:
            /^(?:skall-?krav|ska-?krav|krav|kvalifikationer|kvalifikation|vi söker|din profil|dina kvalifikationer|requirements?|qualifications?|must[- ]have|what we(?:'|’)re looking for|who you are|about you|your profile|dina egenskaper|erfarenhet)/i
    },
    {
        section: 'req',
        pattern: /^(?:du har|du är|du som söker|you have|you are|you(?:'|’)ll have|you bring|vi tror att du)/i,
        strict: true
    },
    {
        section: 'duties',
        pattern:
            /^(?:arbetsuppgifter|dina arbetsuppgifter|ditt uppdrag|uppdraget|om rollen|om tjänsten|rollen|din roll|ansvarsområden|responsibilities|the role|about the role|your role|what you(?:'|’)ll do|what you will do|vad du kommer att göra|du kommer att|in this role)/i
    },
    {
        section: 'perks',
        pattern:
            /^(?:vi erbjuder|det erbjuder vi|vad vi erbjuder|förmåner|vi kan erbjuda|what we offer|we offer|benefits|perks|hos oss får du)/i
    },
    {
        section: 'about',
        pattern:
            /^(?:om oss|om företaget|om verksamheten|vilka är vi|vilka vi är|vår verksamhet|företaget|about us|about the company|who we are|the company)/i
    },
    {
        section: 'other',
        pattern:
            /^(?:ansökan|så ansöker du|ansök|how to apply|urval|kontakt|övrigt|anställningsvillkor|villkor|process|rekryteringsprocess|fackliga|application)/i
    }
];

const BULLET = /^\s*(?:[-*•·–]|\d+[.)])\s+/;

function headingOf(raw: string): Section | null {
    if (BULLET.test(raw)) return null;
    const line = raw.replace(/^[#*_\s]+|[*_\s]+$/g, '').trim();
    const colon = line.endsWith(':');
    const text = line.replace(/:$/, '').trim();
    if (!text || text.length > 70 || /[.!?;]$/.test(text) || text.split(/\s+/).length > 7) return null;
    for (const h of HEADINGS) if (h.pattern.test(text) && (!h.strict || colon)) return h.section;
    return null;
}

/** Bullet lines as they are; a long paragraph is cut into sentences. */
function toItems(lines: string[]): string[] {
    return lines
        .flatMap(l => {
            const text = l.replace(BULLET, '').trim();
            return text.length > 240 ? text.split(/(?<=[.!?])\s+(?=[A-ZÅÄÖ])/) : [text];
        })
        .map(t => t.trim().slice(0, 260))
        .filter(t => t.length >= 3)
        .slice(0, 30);
}

const clip = (text: string, max = 160): string => text.replace(BULLET, '').trim().slice(0, max);

const MONTHS: Record<string, number> = {
    januari: 1, jan: 1, january: 1, februari: 2, feb: 2, february: 2, mars: 3, mar: 3, march: 3,
    april: 4, apr: 4, maj: 5, may: 5, juni: 6, jun: 6, june: 6, juli: 7, jul: 7, july: 7,
    augusti: 8, aug: 8, august: 8, september: 9, sep: 9, sept: 9, oktober: 10, okt: 10, october: 10, oct: 10,
    november: 11, nov: 11, december: 12, dec: 12
};

const pad = (n: number): string => String(n).padStart(2, '0');

function deadlineOf(text: string): string {
    const found =
        /(?:sista ansökningsdag|sista dag att ansöka|ansök senast|ansökan senast|last (?:day|date) to apply|apply by|application deadline|deadline)[^0-9\n]{0,25}(\d{4}-\d{2}-\d{2}|\d{1,2}\s+[a-zåäö]+\.?(?:\s+\d{4})?)/i.exec(
            text
        )?.[1];
    if (!found) return '';
    if (/^\d{4}-/.test(found)) return found;
    const parts = /^(\d{1,2})\s+([a-zåäö]+)\.?(?:\s+(\d{4}))?$/i.exec(found.trim());
    const month = MONTHS[(parts?.[2] ?? '').toLowerCase()];
    if (!parts || !month) return '';
    const now = new Date();
    let year = parts[3] ? Number(parts[3]) : now.getFullYear();
    // Without a year, the next time that date comes round
    if (!parts[3] && new Date(year, month - 1, Number(parts[1])) < now) year++;
    return `${String(year)}-${pad(month)}-${pad(Number(parts[1]))}`;
}

function payOf(text: string): string {
    const lines = text.split('\n');
    const amount = lines.find(
        l =>
            /(\d[\d\s.]{2,}\s*(?:kr|sek|kronor|:-)|(?:sek|€|\$|£)\s*\d|\d[\d\s,.k]*\s*(?:€|\$|£|eur|usd))/i.test(l) &&
            /(lön|salary|ersättning|månad|arvode|per hour|timpris|compensation|pay|kr\/)/i.test(l)
    );
    if (amount) return clip(amount);
    const vague = lines.find(
        l =>
            l.length < 200 &&
            /(fast månadslön|månadslön|rörlig lön|lön enligt|lönesättning|salary|competitive|konkurrenskraftig)/i.test(l)
    );
    return vague ? clip(vague) : '';
}

function experienceOf(text: string): string {
    const number =
        /(\d{1,2})\s*(\+|-\s*\d{1,2})?\s*(?:års|år|years?|yrs)\b[^.\n]{0,40}?(?:erfarenhet|experience)/i.exec(text) ??
        /(?:erfarenhet|experience)[^.\n]{0,50}?(\d{1,2})\s*(\+|-\s*\d{1,2})?\s*(?:års|år|years?)/i.exec(text);
    const parts: string[] = [];
    if (number?.[1]) parts.push(`${number[1]}${number[2] ? number[2].replace(/\s/g, '') : '+'} years`);
    if (/\bsenior\b/i.test(text)) parts.push('Senior');
    else if (/\bjunior\b/i.test(text)) parts.push('Junior');
    else if (/nyexaminerad|nyutexaminerad|entry[- ]level|new graduate/i.test(text)) parts.push('Entry level');
    else if (/\bmedior\b|mid-?level/i.test(text)) parts.push('Mid-level');
    return parts.join(' · ');
}

const EDUCATION: Array<[RegExp, string]> = [
    [/civilingenjör/i, 'Civilingenjör'],
    [/masterexamen|master(?:'|’)s|\bmaster\b/i, 'Master’s'],
    [/kandidatexamen|bachelor/i, 'Bachelor’s'],
    [/yrkeshögskola|YH-?utbildning/i, 'Vocational (YH)'],
    [/högskoleexamen|högskoleutbildning|eftergymnasial|universitetsexamen|university degree|\bdegree\b/i, 'University degree'],
    [/gymnasie/i, 'Upper secondary'],
    [/doktor|\bphd\b/i, 'PhD']
];

const SPOKEN: Array<[string, RegExp]> = [
    ['Swedish', /svenska|swedish/gi],
    ['English', /engelska|english/gi],
    ['Norwegian', /norska|norwegian/gi],
    ['Danish', /danska|danish/gi],
    ['Finnish', /finska|finnish/gi],
    ['German', /tyska|german/gi],
    ['French', /franska|french/gi],
    ['Spanish', /spanska|spanish/gi]
];

/** A language only counts when the sentence is about speaking it, not about "Swedish companies". */
function languagesOf(text: string): string[] {
    return SPOKEN.filter(([, pattern]) =>
        [...text.matchAll(pattern)].some(m =>
            /(tal|skrift|flytande|språk|kunskaper|fluent|fluency|proficien|speak|written|command|kommunicera)/i.test(
                text.slice(Math.max(0, m.index - 70), m.index + 70)
            )
        )
    ).map(([name]) => name);
}

const CITIES = [
    'Stockholm', 'Göteborg', 'Malmö', 'Uppsala', 'Linköping', 'Västerås', 'Örebro', 'Norrköping', 'Jönköping', 'Lund',
    'Umeå', 'Helsingborg', 'Karlstad', 'Sundsvall', 'Luleå', 'Gävle', 'Borås', 'Södertälje', 'Eskilstuna', 'Halmstad',
    'Växjö', 'Kalmar', 'Kista', 'Solna', 'Sundbyberg', 'Gothenburg', 'Remote'
];

function locationOf(text: string): string {
    const labelled = /\b(?:ort|plats|arbetsplats|location|placering|placerad|baserad i|based in|kontor i|office in)\s*[:\-–]?\s+([A-ZÅÄÖ][\p{L}-]+(?:\s[A-ZÅÄÖ][\p{L}-]+)?)/u.exec(
        text
    )?.[1];
    if (labelled) return labelled;
    return CITIES.find(c => new RegExp(`\\b${c}\\b`).test(text)) ?? '';
}

function workplaceOf(text: string): string {
    if (/hybrid/i.test(text)) return 'Hybrid';
    if (/distansarbete|helt på distans|remote|jobba hemifrån|work from home|arbeta hemifrån/i.test(text)) return 'Remote';
    if (/på plats|on-?site|på kontoret/i.test(text)) return 'On site';
    return '';
}

function employmentOf(text: string): string {
    if (/provanställning/i.test(text)) return 'Probationary';
    if (/praktik|internship|trainee/i.test(text)) return 'Internship / trainee';
    if (/visstid|tidsbegränsad|vikariat|temporary|fixed[- ]term|konsultuppdrag|konsult|contract|freelance/i.test(text))
        return 'Temporary / contract';
    if (/tillsvidare|permanent|fast anställning/i.test(text)) return 'Permanent';
    return '';
}

const hoursOf = (text: string): string =>
    /deltid|part[- ]time/i.test(text) ? 'Part time' : /heltid|full[- ]time/i.test(text) ? 'Full time' : '';

const companyOf = (text: string): string =>
    /(?:^|\n)\s*(?:företag|company|arbetsgivare|employer)\s*[:\-–]\s*(.+)/i.exec(text)?.[1]?.trim().slice(0, 80) ?? '';

/** Everything the reader can find in a pasted ad. */
export function extractAd(input: string): Extracted {
    const text = input.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').trim();
    const lines = text.split('\n').map(l => l.trim());
    const sections: Record<Section, string[]> = { req: [], nice: [], duties: [], about: [], perks: [], other: [] };
    let current: Section | null = null;
    const intro: string[] = [];
    for (const line of lines) {
        if (!line) continue;
        const heading = headingOf(line);
        if (heading) current = heading;
        else if (current) sections[current].push(line);
        else intro.push(line);
    }

    const must = findSkills(sections.req.join('\n'));
    const nice = findSkills(sections.nice.join('\n')).filter(s => !must.includes(s));
    const mentioned = findSkills(text).filter(s => !must.includes(s) && !nice.includes(s));

    const first = lines.find(Boolean) ?? '';
    const title = first.length <= 90 && !/[.!?]$/.test(first) && !headingOf(first) ? first.replace(/^[#*\s]+/, '') : '';

    return {
        title,
        company: companyOf(text),
        location: locationOf(text),
        workplace: workplaceOf(text),
        employment: employmentOf(text),
        hours: hoursOf(text),
        deadline: deadlineOf(text),
        pay: payOf(text),
        experience: experienceOf(text),
        education: [...new Set(EDUCATION.filter(([p]) => p.test(text)).map(([, label]) => label))].slice(0, 2).join(', '),
        languages: languagesOf(text),
        licence: /B-?körkort|körkort|driving licen[cs]e/i.test(text) ? 'Driving licence' : '',
        must,
        nice,
        mentioned,
        requirements: toItems(sections.req),
        merits: toItems(sections.nice),
        duties: toItems(sections.duties),
        perks: toItems(sections.perks),
        about: sections.about.join(' ').slice(0, 800),
        summary: (intro.find(l => l.length > 60) ?? intro.join(' ')).slice(0, 420),
        orgNumber: /\b\d{6}-\d{4}\b/.exec(text)?.[0] ?? ''
    };
}
