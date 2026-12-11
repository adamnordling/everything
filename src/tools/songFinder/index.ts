import { bindDropzone, copyText, downloadBlob, escapeHtml as esc, req } from '../../core/dom';
import { readRecord, writeJson } from '../../core/storage';
import {
    type Candidate,
    type SimilarArtist,
    type Recommendation,
    type Style,
    STYLES,
    findSongs,
    fromLink,
    leadArtist,
    normalise,
    pool,
    similarArtists,
    similarSongs,
    spotifyId
} from './api';
import { MAX_SEEDS, type Query, fromYouTube, linkKind, parseFile, parseLine } from './parse';
import { type Ranked, rank, rankArtists } from './rank';
import './songFinder.css';
import template from './songFinderView.html?raw';

const STORAGE_KEY = 'everything:song-finder:v1';
const MAX_FILE_BYTES = 30 * 1024 * 1024;
const PAGE = 30;

interface Seed {
    id: string;
    choices: Candidate[];
    picked: number;
    /** Matched on the title alone, so it may be a different song with the same name. */
    check: boolean;
}

interface Prefs {
    seeds: Seed[];
    style: Style;
    perArtist: number;
    discovery: boolean;
    hidden: string[];
}

const isCandidate = (v: unknown): v is Candidate => {
    if (typeof v !== 'object' || v === null) return false;
    const c = v as Record<string, unknown>;
    return ['mbid', 'title', 'artist', 'release'].every(k => typeof c[k] === 'string');
};

function loadPrefs(): Prefs {
    const saved = readRecord(STORAGE_KEY);
    const seeds: Seed[] = [];
    if (Array.isArray(saved['seeds'])) {
        for (const item of saved['seeds'] as unknown[]) {
            const s = (typeof item === 'object' && item !== null ? item : {}) as Record<string, unknown>;
            const choices = Array.isArray(s['choices']) ? s['choices'].filter(isCandidate) : [];
            const picked = typeof s['picked'] === 'number' && choices[s['picked']] ? s['picked'] : 0;
            if (choices.length && typeof s['id'] === 'string')
                seeds.push({ id: s['id'], choices, picked, check: s['check'] === true });
        }
    }
    const style = Object.keys(STYLES).find(k => k === saved['style']) as Style | undefined;
    const perArtist = typeof saved['perArtist'] === 'number' ? Math.min(5, Math.max(1, Math.round(saved['perArtist']))) : 2;
    const hidden = Array.isArray(saved['hidden']) ? saved['hidden'].filter((h): h is string => typeof h === 'string') : [];
    return { seeds: seeds.slice(0, MAX_SEEDS), style: style ?? 'all', perArtist, discovery: saved['discovery'] !== false, hidden };
}

interface Item {
    label: string;
    resolve: () => Promise<Query | null>;
}

const searchLinks = (c: Candidate): string => {
    const q = encodeURIComponent(`${c.artist} ${c.title}`);
    return `<a href="https://open.spotify.com/search/${q}" target="_blank" rel="noopener noreferrer">Spotify</a>
        <a href="https://music.youtube.com/search?q=${q}" target="_blank" rel="noopener noreferrer">YouTube Music</a>
        <a href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener noreferrer">YouTube</a>`;
};

export function initSongFinder(view: HTMLElement): void {
    view.innerHTML = template;
    const prefs = loadPrefs();

    const input = req<HTMLTextAreaElement>('#sf-input', view);
    const status = req('#sf-status', view);
    const seedList = req('#sf-seeds', view);
    const findBtn = req<HTMLButtonElement>('#sf-find', view);
    const results = req('#sf-results', view);
    const artistsBox = req('#sf-artists', view);
    const fileInput = req<HTMLInputElement>('#sf-file', view);
    const styleSelect = req<HTMLSelectElement>('#sf-style', view);
    const perArtist = req<HTMLSelectElement>('#sf-per-artist', view);
    const discovery = req<HTMLInputElement>('#sf-discovery', view);
    const tools = req('#sf-result-tools', view);
    const quick = req<HTMLInputElement>('#sf-quick', view);
    const unhideBtn = req<HTMLButtonElement>('#sf-unhide', view);

    /** Similar songs already fetched, by style and song. */
    const cache = new Map<string, Recommendation[]>();
    const artistCache = new Map<string, SimilarArtist[]>();
    let ranked: Ranked[] = [];
    let shown = PAGE;
    let busy = false;
    let searched = false;
    /** What adding reported, kept on screen after the search that follows it. */
    let note = '';
    const spotifyIds = new Map<string, string>();

    const save = (): void => {
        writeJson(STORAGE_KEY, prefs);
    };
    const say = (text: string, isError = false): void => {
        status.textContent = text;
        status.classList.toggle('is-error', isError);
    };
    const chosen = (s: Seed): Candidate => s.choices[s.picked] as Candidate;
    const songKey = (c: Candidate): string => `${leadArtist(c.artist)}|${normalise(c.title)}`;

    // ---- your songs -------------------------------------------------------------------------

    function renderSeeds(): void {
        seedList.innerHTML = prefs.seeds
            .map(s => {
                const c = chosen(s);
                const options =
                    s.choices.length > 1
                        ? `<select class="select-studio" data-seed="${s.id}" aria-label="Other matches for ${esc(c.title)}">${s.choices
                              .map((o, i) => `<option value="${String(i)}"${i === s.picked ? ' selected' : ''}>${esc(o.title)} · ${esc(o.artist)}${o.release ? ` · ${esc(o.release)}` : ''}</option>`)
                              .join('')}</select>`
                        : '';
                return `<li class="sf-seed${s.check ? ' needs-check' : ''}">
                    <div class="sf-seed-main">
                        <strong>${esc(c.title)}</strong><span>${esc(c.artist)}</span>
                        ${s.check ? '<small>Matched by title only: check it is the right song.</small>' : ''}
                    </div>
                    ${options}
                    <button type="button" class="sf-x" data-remove="${s.id}" aria-label="Remove ${esc(c.title)}">&times;</button>
                </li>`;
            })
            .join('');
        findBtn.disabled = prefs.seeds.length === 0 || busy;
        findBtn.textContent = searched ? 'Update songs' : 'Find similar songs';
    }

    /** Looks each item up and adds what it finds; reports what it could not. */
    async function addItems(items: Item[], extra: string[] = []): Promise<void> {
        if (busy) return;
        busy = true;
        findBtn.disabled = true;
        const room = MAX_SEEDS - prefs.seeds.length;
        const missed: string[] = [...extra];
        let added = 0;
        let done = 0;
        const batch = items.slice(0, Math.max(0, room));
        if (items.length > batch.length) missed.push(`Only ${String(MAX_SEEDS)} songs fit: ${String(items.length - batch.length)} left out.`);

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
        save();
        renderSeeds();
        note = [added ? `Added ${String(added)} song${added === 1 ? '' : 's'}.` : 'Nothing was added.', ...missed].join('\n');
        say(note, added === 0);
        if (added) {
            input.value = '';
            quick.value = '';
            void findAll();
        }
    }

    /** One line of text becomes a lookup: a name, or a link to read first. */
    function itemsFromText(text: string): { items: Item[]; extra: string[] } {
        const items: Item[] = [];
        const extra: string[] = [];
        for (const line of text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)) {
            const kind = linkKind(line);
            if (kind === 'collection') {
                extra.push('Playlist and album links can’t be read without logging in. Export it as CSV (for example with Exportify) and import the file, or paste the song names.');
            } else if (kind === 'other') {
                extra.push(`Not a Spotify or YouTube song link: ${line}`);
            } else if (kind) {
                items.push({
                    label: line,
                    resolve: async () => {
                        const info = await fromLink(line, kind);
                        if (!info.title) return null;
                        // Spotify's link data has no artist, so only the title is known
                        return kind === 'youtube' ? fromYouTube(info.title, info.author) : { artist: '', title: info.title };
                    }
                });
            } else {
                const query = parseLine(line);
                if (query) items.push({ label: line, resolve: () => Promise.resolve(query) });
            }
        }
        return { items, extra: [...new Set(extra)] };
    }

    function addFromInput(field: HTMLInputElement | HTMLTextAreaElement): void {
        const text = field.value.trim();
        if (!text) {
            say('Type or paste some songs first.', true);
            return;
        }
        const { items, extra } = itemsFromText(text);
        if (!items.length) {
            say(['No songs found in that.', ...extra].join('\n'), true);
            return;
        }
        void addItems(items, extra);
    }

    async function addFile(file: File): Promise<void> {
        if (file.size > MAX_FILE_BYTES) {
            say('That file is too large (max 30 MB).', true);
            return;
        }
        const queries = parseFile(await file.text());
        if (!queries.length) {
            say('No songs found in that file. Use a playlist CSV, a Spotify streaming-history JSON, or a text list.', true);
            return;
        }
        void addItems(queries.map(q => ({ label: `${q.artist} - ${q.title}`, resolve: () => Promise.resolve(q) })));
    }

    // ---- results ----------------------------------------------------------------------------

    function renderResults(): void {
        const picks = prefs.seeds.map(s => ({ seed: chosen(s), recs: cache.get(`${prefs.style}:${chosen(s).mbid}`) ?? [] }));
        ranked = rank(picks, { discovery: prefs.discovery, perArtist: prefs.perArtist, hidden: new Set(prefs.hidden) });
        tools.hidden = !searched;
        unhideBtn.hidden = prefs.hidden.length === 0;
        unhideBtn.textContent = `Show ${String(prefs.hidden.length)} hidden again`;

        if (!searched) {
            results.innerHTML = '<p class="sf-empty">Add a few songs you like, then press <strong>Find similar songs</strong>. They come from what real listeners play in the same sessions.</p>';
            return;
        }
        const noData = picks.filter(p => p.recs.length === 0).map(p => p.seed.title);
        const warn = noData.length
            ? `<p class="sf-note">No listening data for ${noData.map(esc).join(', ')}${prefs.style === 'recent' ? ' in the last six months: try “All time”' : ': too few listeners'}.</p>`
            : '';
        if (!ranked.length) {
            results.innerHTML = `${warn}<p class="sf-empty">Nothing to show. Try “All time”, allow artists from your list, show hidden songs again, or add more songs.</p>`;
            return;
        }
        results.innerHTML = `${warn}<ol class="sf-songs">${ranked
            .slice(0, shown)
            .map(
                (r, i) => `<li class="sf-song">
                    <span class="sf-rank">${String(i + 1)}</span>
                    <span class="sf-art">${r.art ? `<img src="${esc(r.art)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}</span>
                    <div class="sf-song-main">
                        <strong>${esc(r.title)}</strong>
                        <span>${esc(r.artist)}${r.release ? ` · ${esc(r.release)}` : ''}</span>
                        <small>${r.hits > 1 ? `<b>${String(r.hits)} of your songs</b> point here: ` : 'Because you like '}${r.because.slice(0, 2).map(esc).join(', ')}${r.because.length > 2 ? ` +${String(r.because.length - 2)}` : ''}</small>
                        <span class="sf-links">${searchLinks(r)}</span>
                    </div>
                    <div class="sf-song-actions">
                        <button type="button" class="btn-text-link" data-more="${esc(r.mbid)}">More like this</button>
                        <button type="button" class="btn-text-link" data-hide="${esc(r.mbid)}">Hide</button>
                    </div>
                </li>`
            )
            .join('')}</ol>${ranked.length > shown ? `<button type="button" class="btn-action-pill" id="sf-more">Show ${String(Math.min(PAGE, ranked.length - shown))} more</button>` : ''}`;
    }

    function renderArtists(): void {
        const lists = prefs.seeds.map(s => artistCache.get(chosen(s).mbid)).filter((l): l is SimilarArtist[] => !!l?.length);
        const top = rankArtists(lists, prefs.seeds.map(chosen));
        artistsBox.hidden = top.length === 0;
        artistsBox.innerHTML = top.length
            ? `<h3>Artists to explore</h3><div class="sf-artist-list">${top
                  .map(a => `<a class="sf-artist" href="https://music.youtube.com/search?q=${encodeURIComponent(a.name)}" target="_blank" rel="noopener noreferrer">${esc(a.name)}</a>`)
                  .join('')}</div>`
            : '';
    }

    async function findAll(): Promise<void> {
        if (busy || !prefs.seeds.length) return;
        busy = true;
        searched = true;
        findBtn.disabled = true;
        shown = PAGE;
        const style = prefs.style;
        let failed = 0;
        let done = 0;
        const total = prefs.seeds.length;
        say(`Reading what listeners play next… 0 of ${String(total)}`);

        await pool(prefs.seeds, 3, async seed => {
            const song = chosen(seed);
            const key = `${style}:${song.mbid}`;
            if (!cache.has(key)) {
                try {
                    cache.set(key, await similarSongs(song.mbid, style));
                } catch {
                    failed++;
                }
            }
            done++;
            say(`Reading what listeners play next… ${String(done)} of ${String(total)}`);
        });
        busy = false;
        renderSeeds();
        renderResults();
        const failure = failed ? `${String(failed)} song${failed === 1 ? '' : 's'} could not be loaded: check your connection and press Update songs.` : '';
        say([note, failure].filter(Boolean).join('\n'), failed > 0);
        note = '';

        // Related artists are a bonus: they load after the songs and can fail quietly
        const wanted = prefs.seeds.filter(s => !artistCache.has(chosen(s).mbid));
        await pool(wanted, 3, async seed => {
            const song = chosen(seed);
            artistCache.set(song.mbid, await similarArtists(song).catch(() => []));
        });
        renderArtists();
    }

    // ---- events -----------------------------------------------------------------------------

    req('#sf-add', view).addEventListener('click', () => {
        addFromInput(input);
    });
    req('#sf-quick-add', view).addEventListener('click', () => {
        addFromInput(quick);
    });
    quick.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addFromInput(quick);
        }
    });
    input.addEventListener('keydown', e => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            addFromInput(input);
        }
    });
    req('#sf-pick', view).addEventListener('click', () => {
        fileInput.click();
    });
    fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        fileInput.value = '';
        if (file) void addFile(file);
    });
    bindDropzone(req('#sf-input-wrap', view), files => {
        const file = files[0];
        if (file) void addFile(file);
    });

    seedList.addEventListener('click', e => {
        const id = (e.target as HTMLElement).closest<HTMLElement>('[data-remove]')?.dataset['remove'];
        if (!id) return;
        prefs.seeds = prefs.seeds.filter(s => s.id !== id);
        save();
        renderSeeds();
        if (searched) renderResults();
    });
    seedList.addEventListener('change', e => {
        const select = e.target as HTMLSelectElement;
        const seed = prefs.seeds.find(s => s.id === select.dataset['seed']);
        if (!seed) return;
        seed.picked = Number(select.value);
        seed.check = false;
        save();
        renderSeeds();
        if (searched) say('Changed a match: press Update songs to refresh the list.');
    });

    findBtn.addEventListener('click', () => {
        void findAll();
    });

    results.addEventListener('click', e => {
        const target = e.target as HTMLElement;
        if (target.id === 'sf-more') {
            shown += PAGE;
            renderResults();
            return;
        }
        const hide = target.closest<HTMLElement>('[data-hide]')?.dataset['hide'];
        if (hide) {
            prefs.hidden.push(hide);
            save();
            renderResults();
            return;
        }
        const more = target.closest<HTMLElement>('[data-more]')?.dataset['more'];
        const rec = ranked.find(r => r.mbid === more);
        if (rec && prefs.seeds.length < MAX_SEEDS) {
            prefs.seeds.push({
                id: crypto.randomUUID(),
                choices: [{ mbid: rec.mbid, title: rec.title, artist: rec.artist, release: rec.release }],
                picked: 0,
                check: false
            });
            save();
            renderSeeds();
            void findAll();
        } else if (rec) {
            say(`Your list is full (${String(MAX_SEEDS)} songs): remove one first.`, true);
        }
    });
    // A cover that fails to load just leaves its placeholder
    results.addEventListener(
        'error',
        e => {
            if (e.target instanceof HTMLImageElement) e.target.remove();
        },
        true
    );

    styleSelect.innerHTML = Object.entries(STYLES)
        .map(([id, s]) => `<option value="${id}">${s.label}</option>`)
        .join('');
    styleSelect.value = prefs.style;
    styleSelect.addEventListener('change', () => {
        prefs.style = styleSelect.value as Style;
        save();
        if (searched) void findAll();
    });
    perArtist.value = String(prefs.perArtist);
    perArtist.addEventListener('change', () => {
        prefs.perArtist = Number(perArtist.value);
        save();
        shown = PAGE;
        renderResults();
    });
    discovery.checked = prefs.discovery;
    discovery.addEventListener('change', () => {
        prefs.discovery = discovery.checked;
        save();
        shown = PAGE;
        renderResults();
    });

    // Hiding what is on screen makes the next-best songs take its place
    req('#sf-refresh', view).addEventListener('click', () => {
        const next = ranked.slice(0, shown).map(r => r.mbid);
        if (!next.length) return;
        prefs.hidden = [...new Set([...prefs.hidden, ...next])].slice(-1000);
        shown = PAGE;
        save();
        renderResults();
    });
    unhideBtn.addEventListener('click', () => {
        prefs.hidden = [];
        shown = PAGE;
        save();
        renderResults();
    });
    /** Resolves Spotify track links for what is on screen; the second press copies them (a copy right after a wait can be refused). */
    const spotifyBtn = req<HTMLButtonElement>('#sf-spotify', view);
    spotifyBtn.addEventListener('click', () => {
        const list = ranked.slice(0, shown);
        const missing = list.filter(r => !spotifyIds.has(r.mbid));
        if (!missing.length) {
            const links = list.flatMap(r => {
                const id = spotifyIds.get(r.mbid);
                return id ? [`https://open.spotify.com/track/${id}`] : [];
            });
            if (!links.length) {
                say('Spotify has none of these songs.', true);
                return;
            }
            copyText(links.join('\n'), spotifyBtn);
            say(`Copied ${String(links.length)} of ${String(list.length)} songs as Spotify links. In Spotify, open a playlist (or make a new one) and paste with Ctrl+V.`);
            return;
        }
        spotifyBtn.disabled = true;
        let done = 0;
        void pool(missing, 4, async r => {
            spotifyIds.set(r.mbid, await spotifyId(r).catch(() => ''));
            done++;
            say(`Finding songs on Spotify… ${String(done)} of ${String(missing.length)}`);
        }).then(() => {
            spotifyBtn.disabled = false;
            say('Spotify links ready: press “Copy Spotify links” again to copy them.');
        });
    });
    req('#sf-copy', view).addEventListener('click', e => {
        copyText(ranked.slice(0, 100).map(r => `${r.artist} - ${r.title}`).join('\n'), e.currentTarget as HTMLElement);
    });
    req('#sf-csv', view).addEventListener('click', () => {
        const cell = (v: string): string => `"${v.replace(/"/g, '""')}"`;
        const lines = ['Artist,Title,Album', ...ranked.slice(0, 100).map(r => [r.artist, r.title, r.release].map(cell).join(','))];
        downloadBlob(new Blob([lines.join('\n')], { type: 'text/csv' }), 'similar-songs.csv');
    });
    req('#sf-clear', view).addEventListener('click', () => {
        prefs.seeds = [];
        prefs.hidden = [];
        searched = false;
        save();
        say('');
        renderSeeds();
        renderResults();
        renderArtists();
    });

    renderSeeds();
    renderResults();
    renderArtists();
}
