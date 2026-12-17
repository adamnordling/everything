// Reading Spotify's streaming history files into the numbers of the Stats tab.
import { bindDropzone, req } from '../../core/dom';
import { computeStats, writeStats, type Stats } from './stats';

/** The full history comes as files of about 12 MB each. */
const MAX_FILE_BYTES = 30 * 1024 * 1024;

export function fromSpotifyHistory(view: HTMLElement, onStats: (stats: Stats) => void): void {
    const input = req<HTMLInputElement>('#sf-history-file', view);
    const status = req('#sf-history-status', view);

    /** Several files count as one history. */
    async function read(files: File[]): Promise<void> {
        if (!files.length) return;
        if (files.some(f => f.size > MAX_FILE_BYTES)) {
            status.textContent = 'A file is too large (max 30 MB each).';
            return;
        }
        status.textContent = 'Reading…';
        const plays: unknown[] = [];
        for (const file of files) {
            try {
                const data: unknown = JSON.parse(await file.text());
                if (Array.isArray(data)) for (const play of data as unknown[]) plays.push(play);
            } catch {
                // Not one of the history files
            }
        }
        const stats = computeStats(plays);
        if (!stats) {
            status.textContent = 'No plays found. Use the files with “StreamingHistory” in their names.';
            return;
        }
        status.textContent = writeStats(stats) ? '' : 'Shown, but this browser could not save them.';
        onStats(stats);
    }

    req('#sf-history-pick', view).addEventListener('click', () => {
        input.click();
    });
    input.addEventListener('change', () => {
        const files = [...(input.files ?? [])];
        input.value = '';
        void read(files);
    });
    bindDropzone(req('#sf-history-drop', view), files => {
        void read([...files]);
    });
}
