// Reads a job ad pasted as plain text, in Swedish or English, into the fields a job card needs.
// Rule-based and offline: it drops the page furniture LinkedIn and others wrap around an ad, follows the
// headings ads usually have, and anything it misses can be edited.
import { findSkills } from './skills';
import type { Job } from './types';

export type Extracted = Pick<
    Job,
    | 'title'
    | 'company'
    | 'companyUrl'
    | 'companySize'
    | 'location'
    | 'workplace'
    | 'employment'
    | 'hours'
    | 'deadline'
    | 'posted'
    | 'interest'
    | 'pay'
    | 'experience'
    | 'education'
    | 'languages'
    | 'licence'
    | 'must'
    | 'nice'
    | 'mentioned'
    | 'either'
    | 'requirements'
    | 'merits'
    | 'duties'
    | 'perks'
    | 'about'
    | 'orgNumber'
    | 'contactName'
    | 'contact'
>;

type Section = 'req' | 'nice' | 'duties' | 'about' | 'perks' | 'other';

/** `strict` headings are ordinary sentence openings ("Du har…"), so they only count with a colon. */
const HEADINGS: Array<{ section: Section; pattern: RegExp; strict?: boolean }> = [
    {
        section: 'nice',
        pattern:
            /^(?:a plus\b|plus$|meriterande|meriter|bör-?krav|önskvärt|önskemål|bra om du|är ett plus|nice[- ]to[- ]have|preferred|bonus points|it(?:'|’)s a plus|good to have)/i
    },
    {
        section: 'nice',
        pattern: /\b(?:meriterande|ett plus|extra plus|a plus)\b.*\b(?:om|du|if|you|har|have)\b/i,
        strict: true
    },
    {
        section: 'req',
        pattern:
            /^(?:skall-?krav|ska-?krav|krav|kvalifikationer|kvalifikation|vi söker|din profil|dina kvalifikationer|requirements?|qualifications?|must[- ]have|what we(?:'|’)re looking for|who you are|about you|your profile|your skills|your background|dina egenskaper|erfarenhet|the person|om dig)/i
    },
    {
        section: 'req',
        pattern: /^(?:du har|du är|du som söker|you have|you are|you(?:'|’)ll have|you bring|vi tror att du)/i,
        strict: true
    },
    {
        section: 'duties',
        pattern:
            /^(?:arbetsuppgifter|dina arbetsuppgifter|ditt uppdrag|uppdraget|om rollen|om tjänsten|rollen|din roll|ansvarsområden|responsibilities|the role|about the role|your role|what you(?:'|’)ll do|what you will do|what you(?:'|’)ll be doing|vad du kommer att göra|du kommer att|in this role|the job)/i
    },
    {
        section: 'perks',
        pattern:
            /^(?:vi erbjuder|det erbjuder vi|vad vi erbjuder|förmåner|vi kan erbjuda|what we offer|we offer|benefits|perks|hos oss får du|what we believe you|what you(?:'|’)ll enjoy|what you will enjoy|why join|why you(?:'|’)ll|why work|det här får du|därför ska du|varför)/i
    },
    {
        section: 'about',
        pattern:
            /^(?:om oss|om företaget|om verksamheten|vilka är vi|vilka vi är|vår verksamhet|företaget|about us|about the company|who we are|the company)/i
    },
    {
        section: 'other',
        pattern:
            /^(?:ansökan|så ansöker du|ansök|how to apply|urval|kontakt|övrigt|övrig info|om anställningen|om anställningsformen|praktisk information|anställningsvillkor|villkor|process|rekryteringsprocess|fackliga|application|equal opportunit|mångfald|diversity)/i
    }
];

/** "About Capgemini" / "Om Capgemini": a company section named after the company. */
const ABOUT_NAME = /^(?:[Aa]bout|ABOUT|[Oo]m|OM)\s+([A-ZÅÄÖ][\p{L}0-9&.'’-]*(?:\s[\p{L}0-9&.'’-]+){0,3})$/u;

/** "Om …" headings that are not followed by a company's name. */
const NOT_A_NAME =
    /^(?:about|om)\s+(?:us|the|you|oss|rollen|jobbet|tjänsten|uppdraget|anställningen|arbetsplatsen|dig|du|teamet|your|this|det|den|vår|vårt)(?![\p{L}])/iu;

const CONTACT =
    /(?:[Rr]ekryteringsansvarig|REKRYTERINGSANSVARIG|[Aa]nsvarig rekryterare|[Rr]ekryterare|[Kk]ontaktperson|[Cc]ontact person|[Rr]ecruiter)\s*[:–-]\s*(\p{Lu}[\p{L}-]+(?: \p{Lu}[\p{L}-]+){0,3})/u;

/** Buttons and prompts the job sites put around an ad. */
const CHROME =
    /^(?:ansök(?: nu)?|apply(?: now)?|apply on company website|easy apply|enkel ansökan|spara|save|se alla|see all|visa mer|show more|visa mindre|show less|rapportera|report(?: this job)?|dela|share|stick ut från konkurrenterna|jämför dig med.*|compare yourself.*|aktivera premium.*|try premium.*|reactivate premium.*|personer du kan kontakta|people you can reach out to|meet the hiring team|träffa rekryteringsteamet|svar som hanteras utanför linkedin|responses managed off linkedin|.* (?:och andra i ditt nätverk|and others in your network)|se hur du matchar.*|show how you match.*|full job description|job details|hiring insights)$/i;

const AD_START = /^(?:om jobbet|about the job|job description|jobbeskrivning)$/i;

const BULLET = /^\s*(?:[-*•·–]|\d+[.)])\s+/;

function headingOf(raw: string): Section | null {
    if (BULLET.test(raw)) return null;
    const line = raw.replace(/^[#*_\s]+|[*_\s]+$/g, '').trim();
    const colon = line.endsWith(':');
    const text = line.replace(/:$/, '').trim();
    if (!text || text.length > 80 || /[.!?;]$/.test(text) || text.split(/\s+/).length > 10) return null;
    if (ABOUT_NAME.test(text) && !NOT_A_NAME.test(text)) return 'about';
    for (const h of HEADINGS) if (h.pattern.test(text) && (!h.strict || colon)) return h.section;
    return null;
}

/** Rhetorical openers and calls to action: nothing to learn from them. */
const isFiller = (t: string): boolean =>
    t.length < 18 ||
    /\?$/.test(t) ||
    (/!$/.test(t) && t.length < 70) ||
    /^(?:let(?:'|’)s talk|välkommen|welcome|apply now|ansök nu)/i.test(t);

/** Says the point is nice to have rather than needed. */
const PLUS = /\b(?:plus|bonus|asset|advantage)\b|meriterande|fördel|önskvärt|ett plus/i;

/** Bullet lines as they are; a long paragraph is cut into sentences. */
function toItems(lines: string[]): string[] {
    return lines
        .flatMap(l => {
            const text = l.replace(BULLET, '').trim();
            // "Fluent in English; Swedish is a plus" is two points, one needed and one not
            return (text.length > 200 ? text.split(/(?<=[.!?])\s+(?=[A-ZÅÄÖ])/) : [text]).flatMap(t =>
                t.split(/;\s+(?=[A-ZÅÄÖ])/)
            );
        })
        .map(t => t.trim().slice(0, 260))
        .filter(t => t.length >= 3)
        .slice(0, 30);
}

/**
 * Tasks. When a sentence ends in a colon ("In this position you will:"), the list after it is the
 * tasks and what comes before is the pitch, so only the list is kept.
 */
function dutiesOf(lines: string[]): string[] {
    const colon = lines.map(l => l.endsWith(':')).lastIndexOf(true);
    const list = colon >= 0 && lines.length - colon - 1 >= 2 ? lines.slice(colon + 1) : lines;
    return toItems(list).filter(t => !isFiller(t));
}

const clip = (text: string, max = 160): string => text.replace(BULLET, '').trim().slice(0, max);

/** The first sentences that fit, never cut mid-sentence. */
function firstSentences(text: string, max: number): string {
    let out = '';
    for (const s of text.split(/(?<=[.!?])\s+/)) {
        if (out && out.length + s.length + 1 > max) break;
        out = out ? `${out} ${s}` : s;
    }
    return out.slice(0, max + 40);
}

const MONTHS: Record<string, number> = {
    januari: 1,
    jan: 1,
    january: 1,
    februari: 2,
    feb: 2,
    february: 2,
    mars: 3,
    mar: 3,
    march: 3,
    april: 4,
    apr: 4,
    maj: 5,
    may: 5,
    juni: 6,
    jun: 6,
    june: 6,
    juli: 7,
    jul: 7,
    july: 7,
    augusti: 8,
    aug: 8,
    august: 8,
    september: 9,
    sep: 9,
    sept: 9,
    oktober: 10,
    okt: 10,
    october: 10,
    oct: 10,
    november: 11,
    nov: 11,
    december: 12,
    dec: 12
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
            /(fast månadslön|månadslön|rörlig lön|lön enligt|lönesättning|salary|competitive|konkurrenskraftig)/i.test(
                l
            )
    );
    // The sentence that talks about pay, not the whole line it sits in
    return vague
        ? clip(vague.split(/(?<=[.!?])\s+/).find(s => /(lön|salary|competitive|konkurrenskraftig)/i.test(s)) ?? vague)
        : '';
}

function experienceOf(text: string, title: string): string {
    const number =
        /(\d{1,2})\s*(\+|-\s*\d{1,2})?\s*(?:års|år|years?|yrs)\b[^.\n]{0,40}?(?:erfarenhet|experience)/i.exec(text) ??
        /(?:erfarenhet|experience)[^.\n]{0,50}?(\d{1,2})\s*(\+|-\s*\d{1,2})?\s*(?:års|år|years?)/i.exec(text);
    const parts: string[] = [];
    if (number?.[1]) parts.push(`${number[1]}${number[2] ? number[2].replace(/\s/g, '') : '+'} years`);
    // The level is what the role is called, not any mention of "senior colleagues"
    const level = `${title}\n${text.slice(0, 400)}`;
    if (/\bsenior\b/i.test(title)) parts.push('Senior');
    else if (/\bjunior\b/i.test(title)) parts.push('Junior');
    else if (/\bsenior\b/i.test(level) && !number) parts.push('Senior');
    else if (/nyexaminerad|nyutexaminerad|entry[- ]level|new graduate/i.test(text)) parts.push('Entry level');
    else if (/\bmedior\b|mid-?level/i.test(text)) parts.push('Mid-level');
    return parts.join(' · ');
}

const EDUCATION: Array<[RegExp, string]> = [
    [/civilingenjör/i, 'Civilingenjör'],
    [/masterexamen|master(?:'|’)s|\bmaster\b/i, 'Master’s'],
    [/kandidatexamen|bachelor/i, 'Bachelor’s'],
    [/yrkeshögskola|YH-?utbildning/i, 'Vocational (YH)'],
    [
        /högskoleexamen|högskoleutbildning|eftergymnasial|universitetsexamen|university degree|\bdegree\b/i,
        'University degree'
    ],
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

/**
 * A language only counts when its sentence is about speaking it ("Swedish companies" is not a
 * requirement), and it says "a plus" when that sentence does.
 */
function languagesOf(text: string): string[] {
    const found: string[] = [];
    for (const [name, pattern] of SPOKEN) {
        const clauses = [...text.matchAll(pattern)].map(m => {
            const start = Math.max(
                text.lastIndexOf('.', m.index),
                text.lastIndexOf(';', m.index),
                text.lastIndexOf('\n', m.index)
            );
            const ends = ['.', ';', '\n'].map(c => text.indexOf(c, m.index)).filter(i => i >= 0);
            return text.slice(start + 1, ends.length ? Math.min(...ends) : text.length);
        });
        const about = clauses.filter(c =>
            /(language|tal|skrift|flytande|språk|kunskaper|fluent|fluency|proficien|speak|written|command|kommunicera)/i.test(
                c
            )
        );
        if (!about.length) continue;
        found.push(about.every(c => PLUS.test(c)) ? `${name} (a plus)` : name);
    }
    return found;
}

const CITIES = [
    'Stockholm',
    'Göteborg',
    'Malmö',
    'Uppsala',
    'Linköping',
    'Västerås',
    'Örebro',
    'Norrköping',
    'Jönköping',
    'Lund',
    'Umeå',
    'Helsingborg',
    'Karlstad',
    'Sundsvall',
    'Luleå',
    'Gävle',
    'Borås',
    'Södertälje',
    'Eskilstuna',
    'Halmstad',
    'Växjö',
    'Kalmar',
    'Kista',
    'Solna',
    'Sundbyberg',
    'Gothenburg',
    'Remote'
];

function locationOf(text: string): string {
    const labelled =
        /\b(?:ort|plats|arbetsplats|location|placering|placerad|baserad i|based in|kontor i|office in)\s*[:\-–]?\s+([A-ZÅÄÖ][\p{L}-]+(?:\s[A-ZÅÄÖ][\p{L}-]+)?)/u.exec(
            text
        )?.[1];
    if (labelled) return labelled;
    return CITIES.find(c => new RegExp(`\\b${c}\\b`).test(text)) ?? '';
}

function workplaceOf(text: string): string {
    if (/hybrid/i.test(text)) return 'Hybrid';
    if (/distansarbete|helt på distans|remote|jobba hemifrån|work from home|arbeta hemifrån/i.test(text))
        return 'Remote';
    if (/på plats|on-?site|på kontoret/i.test(text)) return 'On site';
    return '';
}

function employmentOf(text: string): string {
    if (/provanställning/i.test(text)) return 'Probationary';
    if (/praktik|internship|trainee/i.test(text)) return 'Internship / trainee';
    if (
        /visstid|tidsbegränsad|vikariat|temporary|fixed[- ]term|konsultuppdrag|freelance|\bcontractor\b|contract position/i.test(
            text
        )
    )
        return 'Temporary / contract';
    if (/tillsvidare|permanent|fast anställning/i.test(text)) return 'Permanent';
    return '';
}

const hoursOf = (text: string): string =>
    /deltid|part[- ]time/i.test(text) ? 'Part time' : /heltid|full[- ]time/i.test(text) ? 'Full time' : '';

const companySizeOf = (text: string): string => {
    const m =
        /(\d{1,3}(?:[ ,.]\d{3})+|\d{2,})\s*\+?\s*(?:employees|team members|medarbetare|anställda|colleagues|kollegor)/i.exec(
            text
        );
    return m?.[1] ? `${m[1].trim()} employees` : '';
};

/** Groups of skills joined by "or": knowing any one meets that requirement. */
function eitherOf(items: string[]): string[][] {
    const groups: string[][] = [];
    for (const item of items) {
        const skills = findSkills(item);
        if (skills.length >= 2 && /\b(?:or|eller)\b/i.test(item) && !groups.some(g => g.join('|') === skills.join('|')))
            groups.push(skills);
    }
    return groups;
}

interface Meta {
    location: string;
    posted: string;
    interest: string;
}

/** LinkedIn's line under the title: "Älmhult, Kronobergs län, Sverige · Omdelade för 2 månader sedan · Över 100 personer…". */
function metaOf(lines: string[]): Meta {
    const meta: Meta = { location: '', posted: '', interest: '' };
    const line = lines.find(l => l.includes(' · '));
    if (!line) return meta;
    for (const part of line.split(' · ').map(p => p.trim())) {
        if (/(personer|people|applicants|sökande|klickat|clicked|ansökt|applied)/i.test(part)) meta.interest = part;
        else if (/(sedan|\bago\b|publicerat|posted|reposted|omdelade|delade)/i.test(part)) meta.posted = part;
        else if (!meta.location && /^[\p{L}][\p{L}\s,.-]{2,70}$/u.test(part))
            meta.location = part.replace(/,\s*(?:Sverige|Sweden)$/i, '');
    }
    return meta;
}

/** Everything the reader can find in a pasted ad. */
export function extractAd(input: string): Extracted {
    const all = input
        .replace(/\r\n?/g, '\n')
        .replace(/[ \t]+/g, ' ')
        .trim();
    const lines = all
        .split('\n')
        .map(l => l.trim())
        .filter(l => l && !CHROME.test(l));

    // LinkedIn puts the title, place and a few chips above "Om jobbet"; the ad itself follows
    const start = lines.findIndex(l => AD_START.test(l));
    const head = start >= 0 ? lines.slice(0, start) : [];
    const body = start >= 0 ? lines.slice(start + 1) : lines;
    const meta = metaOf(start >= 0 ? head : lines.slice(0, 8));
    const bodyText = body.join('\n');

    const sections: Record<Section, string[]> = { req: [], nice: [], duties: [], about: [], perks: [], other: [] };
    let current: Section | null = null;
    let aboutName = '';
    for (const line of body) {
        const heading = headingOf(line);
        if (heading) {
            current = heading;
            const name = ABOUT_NAME.exec(line.replace(/^[#*_\s]+|[*_\s:]+$/g, ''))?.[1];
            if (name && heading === 'about') aboutName = name.trim();
        } else if (current) {
            // A long unmarked paragraph in the middle of a list is the writer talking, not a point
            const prose = (current === 'req' || current === 'nice') && !BULLET.test(line) && line.length > 160;
            sections[prose ? 'other' : current].push(line);
        }
    }

    let requirements = toItems(sections.req).filter(t => !isFiller(t));
    let merits = toItems(sections.nice).filter(t => !isFiller(t));
    // "…is a plus" sits under "profile" in many ads, but it is not a requirement
    merits = [...merits, ...requirements.filter(t => PLUS.test(t))];
    requirements = requirements.filter(t => !PLUS.test(t));

    const must = findSkills(requirements.join('\n'));
    const nice = findSkills(merits.join('\n')).filter(s => !must.includes(s));
    const mentioned = findSkills(bodyText).filter(s => !must.includes(s) && !nice.includes(s));

    // LinkedIn lists the company, then the title, then the line with the place
    const metaAt = head.findIndex(l => l.includes(' · '));
    const firstLine = (metaAt > 0 ? head[metaAt - 1] : head[0]) ?? body[0] ?? '';
    const headCompany = metaAt > 1 && (head[metaAt - 2] ?? '').length <= 60 ? (head[metaAt - 2] ?? '') : '';
    const title =
        firstLine.length <= 90 && !/[.!?]$/.test(firstLine) && !headingOf(firstLine)
            ? firstLine.replace(/^[#*\s]+/, '')
            : '';

    const aboutText = sections.about.filter(l => !/\|\s*(?:https?:\/\/)?www\./i.test(l)).join(' ');
    const www = [...all.matchAll(/(?:https?:\/\/)?(www\.[a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi)].pop()?.[1];
    const company =
        /(?:^|\n)\s*(?:företag|company|arbetsgivare|employer)\s*[:\-–]\s*(.+)/i.exec(all)?.[1]?.trim().slice(0, 80) ??
        (headCompany || aboutName);

    const contact = CONTACT.exec(bodyText)?.[1]?.trim() ?? '';

    return {
        title,
        company,
        contactName: contact,
        contact,
        companyUrl: www ? `https://${www}` : '',
        companySize: companySizeOf(aboutText || bodyText),
        location: meta.location || locationOf(all),
        workplace: workplaceOf(all),
        employment: employmentOf(all),
        hours: hoursOf(all),
        deadline: deadlineOf(bodyText),
        posted: meta.posted,
        interest: meta.interest,
        pay: payOf(bodyText),
        experience: experienceOf(bodyText, title),
        education: [...new Set(EDUCATION.filter(([p]) => p.test(bodyText)).map(([, label]) => label))]
            .slice(0, 2)
            .join(', '),
        languages: languagesOf(bodyText),
        licence: /B-?körkort|körkort|driving licen[cs]e/i.test(bodyText) ? 'Driving licence' : '',
        must,
        nice,
        mentioned,
        either: eitherOf(requirements),
        requirements,
        merits,
        duties: dutiesOf(sections.duties),
        perks: toItems(sections.perks).filter(
            t => !isFiller(t) && !/^(?:anställningsform|omfattning|tillträde|lön|contract|employment type)\s*:/i.test(t)
        ),
        about: firstSentences(aboutText, 420),
        orgNumber: /\b\d{6}-\d{4}\b/.exec(bodyText)?.[0] ?? ''
    };
}
