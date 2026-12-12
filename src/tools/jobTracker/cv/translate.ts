/** Short texts such as a job title, translated by the browser itself. Nothing is ever sent anywhere. */
import { translateCommentBatch } from '../../commentRemover/commentTranslator';
import type { CvLang } from './cvDocument';

/** Null when this browser has no translator of its own. */
export async function translateLines(lines: string[], from: CvLang, to: CvLang): Promise<string[] | null> {
    try {
        return (await translateCommentBatch(lines, from, to, 'on-device', false)).translations;
    } catch {
        return null;
    }
}
