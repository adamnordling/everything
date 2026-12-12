/**
 * The owner's own skills, projects and courses, from sv.txt and en.txt beside this file. Edit those to change what
 * "Load my default profile" brings in. They ship with the site, so anyone who visits can read them.
 */
import { addNotes, type BankItem, type BankKind } from '../bank';
import type { CvLang } from '../cvDocument';

const KINDS: Record<string, BankKind> = { Skills: 'skill', Projects: 'project', Courses: 'course' };

export async function loadDefaultProfile(): Promise<BankItem[]> {
    const [sv, en] = await Promise.all([import('./sv.txt?raw'), import('./en.txt?raw')]);
    const read = (lang: CvLang, file: string): BankItem[] => {
        const bank: BankItem[] = [];
        // Splitting on "=== Skills, Swedish ===" leaves the kind and then its entries, in pairs
        const parts = file.replace(/\r/g, '').split(/^=== (Skills|Projects|Courses), \w+ ===$/m);
        for (let i = 1; i < parts.length; i += 2) {
            addNotes(bank, parts[i + 1] ?? '', lang, KINDS[parts[i] ?? '']);
        }
        return bank;
    };
    // Both files list the same entries in the same order, so they pair by position even where names differ
    const english = read('en', en.default);
    return read('sv', sv.default).map((item, i) => {
        const other = english[i];
        return {
            ...item,
            title: { sv: item.title.sv, en: other?.title.en ?? '' },
            text: { sv: item.text.sv, en: other?.text.en ?? '' }
        };
    });
}
