// The "Playlists" tab: importing Spotify playlists, finding them and putting them in order.
import { bindDropzone, el, req } from '../../core/dom';
import { parsePlaylist, unzipCsv, type Playlist, type Track } from './parse';
import { merge, ordered, PLAYLISTS_KEY, readPlaylists, writePlaylists, type Order } from './playlists';

const MAX_FILE_BYTES = 30 * 1024 * 1024;

export interface Library {
    /** In the order chosen on the Playlists tab. */
    playlists: () => readonly Playlist[];
    /** Adds songs a playlist does not hold, giving their ids. Null when it is gone or could not be saved. */
    add: (name: string, tracks: readonly Track[]) => string[] | null;
    /** Takes songs out again, by Spotify id. False when that could not be saved. */
    remove: (name: string, ids: readonly string[]) => boolean;
}

export function initLibrary(
    view: HTMLElement,
    hooks: { open: (id: string) => void; changed: () => void; sorted: () => void }
): Library {
    const search = req<HTMLInputElement>('#sf-search', view);
    const sort = req<HTMLSelectElement>('#sf-order', view);
    const list = req('#sf-playlists', view);
    const status = req('#sf-import-status', view);
    const fileInput = req<HTMLInputElement>('#sf-file', view);
    let playlists = readPlaylists();

    const save = (next: Playlist[]): boolean => {
        playlists = next;
        const saved = writePlaylists(playlists);
        if (!saved)
            status.textContent = 'This browser has no room to save them all, so they last only until you leave.';
        render();
        hooks.changed();
        return saved;
    };

    function button(text: string, label: string, onClick: () => void): HTMLButtonElement {
        const b = el('button', 'sf-x', text);
        b.type = 'button';
        b.setAttribute('aria-label', label);
        b.addEventListener('click', onClick);
        return b;
    }

    function move(playlist: Playlist, by: number): void {
        const next = [...playlists];
        const at = next.indexOf(playlist);
        const to = at + by;
        if (to < 0 || to >= next.length) return;
        next.splice(at, 1);
        next.splice(to, 0, playlist);
        save(next);
    }

    function render(): void {
        const wanted = search.value.trim().toLowerCase();
        const order = sort.value as Order;
        const found = ordered(playlists, order).filter(p => p.name.toLowerCase().includes(wanted));
        list.replaceChildren(
            ...found.map(playlist => {
                const item = el('li', 'sf-seed');
                const open = el('button', 'sf-playlist');
                open.type = 'button';
                const year = new Date(playlist.created).getFullYear();
                open.append(
                    el('strong', undefined, playlist.name),
                    el('span', undefined, `${String(playlist.tracks.length)} songs · since ${String(year)}`)
                );
                open.addEventListener('click', () => {
                    hooks.open(playlist.id);
                });
                item.append(open);
                // Moving only means something while the list is shown in your own order, in full
                if (order === 'mine' && !wanted)
                    item.append(
                        button('↑', `Move ${playlist.name} up`, () => {
                            move(playlist, -1);
                        }),
                        button('↓', `Move ${playlist.name} down`, () => {
                            move(playlist, 1);
                        })
                    );
                item.append(
                    button('×', `Remove ${playlist.name}`, () => {
                        if (window.confirm(`Remove the playlist "${playlist.name}" from this page?`))
                            save(playlists.filter(p => p !== playlist));
                    })
                );
                return item;
            })
        );
        if (!found.length && playlists.length) list.replaceChildren(el('li', 'sf-help', 'No playlist by that name.'));
    }

    async function addFiles(files: File[]): Promise<void> {
        if (!files.length) return;
        if (files.some(f => f.size > MAX_FILE_BYTES)) {
            status.textContent = 'A file is too large (max 30 MB each).';
            return;
        }
        status.textContent = 'Reading…';
        const found: Playlist[] = [];
        let unread = 0;
        for (const file of files) {
            try {
                const entries = /\.zip$/i.test(file.name)
                    ? await unzipCsv(await file.arrayBuffer())
                    : [{ name: file.name, text: await file.text() }];
                for (const entry of entries) {
                    const playlist = parsePlaylist(entry.name, entry.text);
                    if (playlist) found.push(playlist);
                    else unread++;
                }
            } catch {
                unread++;
            }
        }
        if (!found.length) {
            status.textContent = 'No playlists found. Use the CSV or zip files from Exportify.';
            return;
        }
        const count = `${String(found.length)} playlist${found.length === 1 ? '' : 's'}`;
        const skipped = unread ? ` ${String(unread)} empty or unreadable skipped.` : '';
        status.textContent = `Imported ${count}.${skipped} Pick one to get songs like it.`;
        save(merge(playlists, found));
    }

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
    search.addEventListener('input', render);
    sort.addEventListener('change', () => {
        render();
        hooks.sorted();
    });

    function change(name: string, tracks: (held: Track[]) => Track[]): boolean {
        return save(
            playlists.map(p => (p.name === name ? { ...p, updated: Date.now(), tracks: tracks(p.tracks) } : p))
        );
    }

    function add(name: string, tracks: readonly Track[]): string[] | null {
        const playlist = playlists.find(p => p.name === name);
        if (!playlist) return null;
        const held = new Set(playlist.tracks.map(t => t.spotify));
        const added = tracks.filter(t => !held.has(t.spotify));
        return change(name, old => [...old, ...added]) ? added.map(t => t.spotify) : null;
    }

    const remove = (name: string, ids: readonly string[]): boolean =>
        change(name, old => old.filter(t => !ids.includes(t.spotify)));

    // Saved in another tab: without its changes, the next save here would undo them
    window.addEventListener('storage', e => {
        if (e.key !== PLAYLISTS_KEY) return;
        playlists = readPlaylists();
        render();
        hooks.changed();
    });

    render();
    return { playlists: () => ordered(playlists, sort.value as Order), add, remove };
}
