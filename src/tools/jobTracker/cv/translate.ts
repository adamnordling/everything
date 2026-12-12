/** Translates what was typed. Names, contact details, links and company names are left as they are. */
import { translateCommentBatch } from '../../commentRemover/commentTranslator';
import type { CvContent, CvLang, Entry, TextField } from './cvDocument';

const FIELDS: TextField[] = [
    'headline',
    'summary',
    'skills',
    'languages',
    'license',
    'references',
    'role',
    'greeting',
    'body',
    'closing'
];

/** On the device when it can; otherwise through MyMemory, but only if `allowCloud` says yes. */
export async function translateLines(
    lines: string[],
    from: CvLang,
    to: CvLang,
    allowCloud: () => boolean
): Promise<string[] | null> {
    const run = async (engine: 'on-device' | 'cloud'): Promise<string[]> =>
        (await translateCommentBatch(lines, from, to, engine, false)).translations;
    try {
        return await run('on-device');
    } catch {
        return allowCloud() ? run('cloud') : null;
    }
}

/** Null when the device cannot translate and `allowCloud` says no. */
export async function translateContent(
    content: CvContent,
    from: CvLang,
    to: CvLang,
    allowCloud: () => boolean
): Promise<CvContent | null> {
    const copy = structuredClone(content);
    const slots: { value: string; set: (v: string) => void }[] = [];
    const take = <K extends string>(target: Record<K, string>, key: K): void => {
        slots.push({ value: target[key], set: v => (target[key] = v) });
    };

    FIELDS.forEach(field => {
        take(copy.fields, field);
    });
    const entries = (list: Entry[], keys: (keyof Entry)[]): void => {
        list.forEach(entry => {
            keys.forEach(key => {
                take(entry, key);
            });
        });
    };
    entries(copy.experience, ['title', 'period', 'text']);
    // A school's name is translated; a project's "org" is its tech stack and an employer's is its name
    entries(copy.education, ['title', 'org', 'period', 'text']);
    entries(copy.projects, ['title', 'period', 'text']);

    // Line by line, so bullets and paragraphs survive
    const lines = slots.flatMap(slot => slot.value.split('\n'));
    const translated = await translateLines(lines, from, to, allowCloud);
    if (!translated) return null;

    let at = 0;
    slots.forEach(slot => {
        const count = slot.value.split('\n').length;
        slot.set(translated.slice(at, at + count).join('\n'));
        at += count;
    });
    return copy;
}
