/** Your details and schools as plain text, so they travel with the imported experience. */
import type { CvContent, Entry, TextField } from './cvDocument';

type Detail = Extract<
    TextField,
    'name' | 'headline' | 'email' | 'phone' | 'city' | 'links' | 'languages' | 'license' | 'summary'
>;

/** Printed in this order, under the English label; the Swedish words are read too. */
const DETAILS: { field: Detail; label: string; also: string[] }[] = [
    { field: 'name', label: 'Name', also: ['namn'] },
    { field: 'headline', label: 'Headline', also: ['rubrik', 'titel'] },
    { field: 'email', label: 'Email', also: ['e-post', 'epost', 'mail'] },
    { field: 'phone', label: 'Phone', also: ['telefon', 'tel'] },
    { field: 'city', label: 'City', also: ['town', 'stad', 'ort'] },
    { field: 'links', label: 'Links', also: ['länkar'] },
    { field: 'languages', label: 'Languages', also: ['språk'] },
    { field: 'license', label: 'Licence', also: ['license', 'körkort'] },
    { field: 'summary', label: 'Bio', also: ['profile', 'profil', 'summary'] }
];
const SCHOOL = ['education', 'utbildning', 'school', 'skola'];
const LINE = /^([^:|]{1,20}):\s*(.*)$/;

export interface Details {
    fields: Partial<Record<Detail, string>>;
    /** Null when the text names no school at all. */
    education: Entry[] | null;
}

export function parseDetails(pasted: string): Details {
    const fields: Details['fields'] = {};
    const blocks: string[][] = [];
    let current: Detail | 'school' | null = null;

    for (const raw of pasted.split('\n')) {
        const line = raw.trim();
        if (line.startsWith('===')) {
            current = null;
            continue;
        }
        const head = LINE.exec(line);
        const key = head?.[1]?.trim().toLowerCase() ?? '';
        const detail = DETAILS.find(d => d.label.toLowerCase() === key || d.also.includes(key));
        if (head && (detail || SCHOOL.includes(key))) {
            current = detail?.field ?? 'school';
            if (current === 'school') blocks.push([]);
            else fields[current] = '';
            if (head[2]) add(current, head[2]);
            continue;
        }
        if (current) add(current, line);
    }

    function add(target: Detail | 'school', text: string): void {
        if (target === 'school') {
            const last = blocks[blocks.length - 1] as string[];
            if (!text) blocks.push([]);
            else last.push(text);
        } else {
            fields[target] = `${fields[target] ?? ''}${fields[target] ? '\n' : ''}${text}`;
        }
    }

    const filled: Details['fields'] = {};
    for (const d of DETAILS) {
        const value = (fields[d.field] ?? '').trim();
        if (value)
            filled[d.field] =
                d.field === 'links'
                    ? value
                          .split(/[,;\n]+/)
                          .map(l => l.trim())
                          .filter(Boolean)
                          .join('\n')
                    : value;
    }

    const education = blocks
        .filter(b => b.length)
        .map(([head = '', ...text]): Entry => {
            const [title = '', org = '', period = '', place = ''] = head.split('|').map(v => v.trim());
            return { title, org, place, period, gpa: '', text: text.join('\n') };
        });
    return { fields: filled, education: education.length ? education : null };
}

/** The same format, ready to paste back in. */
export function writeDetails(content: CvContent): string {
    const lines = DETAILS.flatMap(({ field, label }) => {
        const value = content.fields[field].trim();
        return value ? [`${label}: ${field === 'links' ? value.split('\n').join(', ') : value}`] : [];
    });
    const schools = content.education
        .filter(e => e.title || e.org)
        .map(e =>
            [[e.title, e.org, e.period, e.place].join(' | ').replace(/( \| )+$/, ''), e.text].filter(Boolean).join('\n')
        );
    return [...lines, ...(schools.length ? ['', 'Education:', schools.join('\n\n')] : [])].join('\n');
}
