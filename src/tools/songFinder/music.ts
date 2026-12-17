// The "My music" tab: adding songs by name, link or file, and the list they make.
import { bindDropzone, el, req } from '../../core/dom';
import { findSongs, fromLink, leadArtist, normalise, pool, type Candidate } from './api';
import { MAX_SEEDS, type Query, fromHistory, fromYouTube, linkKind, parseFile, parseLine } from './parse';
import { computeStats, writeStats, type Stats } from './stats';
import { chosen, savePrefs, type Prefs } from './store';

/** The full history comes as files of about 12 MB each. */
const MAX_FILE_BYTES = 30 * 1024 * 1024;

interface Item {
    label: string;
    resolve: () => Promise<Query | null>;
}

export interface Music {
    render: () => void;
}

const songKey = (c: Candidate): string => `${leadArtist(c.artist)}|${normalise(c.title)}`;

export function initMusic(view: HTMLElement, prefs: Prefs, onStats: (stats: Stats) => void): Music {
    const input = req<HTMLTextAreaElement>('#sf-input', view);
    const quick = req<HTMLInputElement>('#sf-quick', view);
    const status = req('#sf-add-status', view);
    const list = req('#sf-seeds', view);
    const fileInput = req<HTMLInputElement>('#sf-file', view);
    let busy = false;

    const say = (text: string, isError = false): void => {
        status.textContent = text;
        status.classList.toggle('is-error', isError);
    };

    function render(): void {
        req('#sf-seed-count', view).textContent = `${String(prefs.seeds.length)} of ${String(MAX_SEEDS)}`;
        list.replaceChildren(
            ...prefs.seeds.map(seed => {
                const song = chosen(seed);
                const item = el('li', seed.check ? 'sf-seed needs-check' : 'sf-seed');
                const main = el('div', 'sf-seed-main');
                main.append(el('strong', undefined, song.title), el('span', undefined, song.artist));
                if (seed.check) main.append(el('small', undefined, 'Matched by title only: check it is the right song.'));
                item.append(main);
                if (seed.choices.length > 1) {
                    const other = el('select', 'select-studio');
                    other.setAttribute('aria-label', `Other matches for ${song.title}`);
                    other.append(
                        ...seed.choices.map(
                            (c, i) => new Option([c.title, c.artist, c.release].filter(Boolean).join(' · '), String(i))
                        )
                    );
                    other.value = String(seed.picked);
                    other.addEventListener('change', () => {
                        seed.picked = Number(other.value);
                        seed.check = false;
                        savePrefs(prefs);
                        render();
                    });
                    item.append(other);
                }
                const remove = el('button', 'sf-x', '×');
                remove.type = 'button';
                remove.setAttribute('aria-label', `Remove ${song.title}`);
                remove.addEventListener('click', () => {
                    prefs.seeds = prefs.seeds.filter(s => s !== seed);
                    savePrefs(prefs);
                    render();
                });
                item.append(remove);
                return item;
            })
        );
    }

    /** Looks each item up and adds what it finds; reports what it could not. */
    async function addItems(items: Item[], extra: string[] = [], lead = ''): Promise<void> {
        if (busy) return;
        busy = true;
        const missed: string[] = [...extra];
        let added = 0;
        let done = 0;
        const batch = items.slice(0, Math.max(0, MAX_SEEDS - prefs.seeds.length));
        if (items.length > batch.length)
            missed.push(`Only ${String(MAX_SEEDS)} songs fit: ${String(items.length - batch.length)} left out.`);

        await pool(batch, 3, async item => {
            try {
                const query = await item.resolve();
                const choices = query ? await findSongs(query) : [];
                const first = choices[0];
                if (!query || !first) {
                    missed.push(`Couldn’t find: ${item.label}`);
                } else if (prefs.seeds.some(s => songKey(chosen(s)) === songKey(first))) {
                    missed.push(`Already on your list: ${first.title}`);
                } else {
                    prefs.seeds.push({ id: crypto.randomUUID(), choices, picked: 0, check: !query.artist });
                    added++;
                }
            } catch {
                missed.push(`Couldn’t look up: ${item.label} (check your connection)`);
            }
            done++;
            say(`Looking up song ${String(done)} of ${String(batch.length)}…`);
        });

        busy = false;
        savePrefs(prefs);
        render();
        const result = added
            ? `Added ${String(added)} song${added === 1 ? '' : 's'}. Open For you.`
            : 'Nothing was added.';
        say([lead, result, ...missed].filter(Boolean).join('\n'), added === 0 && !lead);
        if (added) {
            input.value = '';
            quick.value = '';
        }
    }

    const asItems = (queries: Query[]): Item[] =>
        queries.map(q => ({ label: `${q.artist} - ${q.title}`, resolve: (): Promise<Query> => Promise.resolve(q) }));

    /** One line of text becomes a lookup: a name, or a link to read first. */
    function itemsFromText(text: string): { items: Item[]; extra: string[] } {
        const items: Item[] = [];
        const extra: string[] = [];
        for (const line of text
            .split(/\r?\n/)
            .map(l => l.trim())
            .filter(Boolean)) {
            const kind = linkKind(line);
            if (kind === 'collection') {
                extra.push(
                    'Playlist and album links can’t be read without logging in. Export it as CSV (for example with Exportify) and import the file, or paste the song names.'
                );
            } else if (kind === 'other') {
                extra.push(`Not a Spotify or YouTube song link: ${line}`);
            } else if (kind) {
                items.push({
                    label: line,
                    resolve: async () => {
                        const info = await fromLink(line, kind);
                        if (!info.title) return null;
                        // Spotify's link data has no artist, so only the title is known
                        return kind === 'youtube'
                            ? fromYouTube(info.title, info.author)
                            : { artist: '', title: info.title };
                    }
                });
            } else {
                const query = parseLine(line);
                if (query) items.push({ label: line, resolve: () => Promise.resolve(query) });
            }
        }
        return { items, extra: [...new Set(extra)] };
    }

    function addFromField(field: HTMLInputElement | HTMLTextAreaElement): void {
        const { items, extra } = itemsFromText(field.value.trim());
        if (!items.length) {
            say(['Type or paste some songs first.', ...extra].join('\n'), true);
            return;
        }
        void addItems(items, extra);
    }

    /** Several history files count as one history. */
    async function addFiles(files: File[]): Promise<void> {
        if (busy || !files.length) return;
        if (files.some(f => f.size > MAX_FILE_BYTES)) {
            say('A file is too large (max 30 MB each).', true);
            return;
        }
        say('Reading…');
        const plays: unknown[] = [];
        const other: Query[] = [];
        for (const file of files) {
            const text = await file.text();
            try {
                const data: unknown = JSON.parse(text.replace(/^\uFEFF/, ''));
                if (Array.isArray(data)) for (const play of data as unknown[]) plays.push(play);
            } catch {
                other.push(...parseFile(text));
            }
        }
        const stats = computeStats(plays);
        let lead = '';
        if (stats) {
            lead = writeStats(stats)
                ? 'Your stats are ready in the Stats tab.'
                : 'Stats are shown, but this browser could not save them.';
            onStats(stats);
        }
        const queries = [...fromHistory(plays), ...other].slice(0, MAX_SEEDS);
        if (!queries.length) {
            say(
                'No songs found. Use Spotify’s StreamingHistory files, a playlist CSV, or a text list with one song per line.',
                true
            );
            return;
        }
        await addItems(asItems(queries), [], lead);
    }

    req('#sf-add', view).addEventListener('click', () => {
        addFromField(input);
    });
    req('#sf-quick-add', view).addEventListener('click', () => {
        addFromField(quick);
    });
    quick.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addFromField(quick);
        }
    });
    input.addEventListener('keydown', e => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            addFromField(input);
        }
    });
    req('#sf-pick', view).addEventListener('click', () => {
        fileInput.click();
    });
    fileInput.addEventListener('change', () => {
        const files = [...(fileInput.files ?? [])];
        fileInput.value = '';
        void addFiles(files);
    });
    bindDropzone(req('#sf-drop', view), files => {
        void addFiles([...files]);
    });
    req('#sf-clear', view).addEventListener('click', () => {
        prefs.seeds = [];
        prefs.hidden = [];
        savePrefs(prefs);
        say('');
        render();
    });

    render();
    return { render };
}
