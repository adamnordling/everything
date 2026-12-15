import { bindDropzone, copyText, downloadBlob, escapeHtml as esc, req } from '../../core/dom';
import { readRecord, writeJson } from '../../core/storage';
import {
    type Candidate,
    type Recommendation,
    type Style,
    GENRES,
    NICHE,
    STYLES,
    findSongs,
    artistSongs,
    fromLink,
    genreSongs,
    leadArtist,
    normalise,
    pool,
    popularity,
    similarSongs,
    previewUrl,
    spotifyId
} from './api';
import { MAX_SEEDS, type Query, fromYouTube, linkKind, parseFile, parseLine } from './parse';
import { type Ranked, rank } from './rank';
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
    niche: number;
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
    const perArtist =
        typeof saved['perArtist'] === 'number' ? Math.min(5, Math.max(1, Math.round(saved['perArtist']))) : 2;
    const hidden = Array.isArray(saved['hidden'])
        ? saved['hidden'].filter((h): h is string => typeof h === 'string')
        : [];
    const niche = typeof saved['niche'] === 'number' && NICHE[saved['niche']] ? saved['niche'] : 0;
    return {
        seeds: seeds.slice(0, MAX_SEEDS),
        style: style ?? 'all',
        perArtist,
        discovery: saved['discovery'] !== false,
        niche,
        hidden
    };
}

interface Item {
    label: string;
    resolve: () => Promise<Query | null>;
}

const searchLinks = (c: Candidate): string => {
    const q = encodeURIComponent(`${c.artist} ${c.title}`);
    // spotify: opens the desktop app when it is installed
    return `<a href="spotify:search:${q}">Spotify app</a>
        <a href="https://open.spotify.com/search/${q}" target="_blank" rel="noopener noreferrer">Spotify web</a>
        <a href="https://music.youtube.com/search?q=${q}" target="_blank" rel="noopener noreferrer">YouTube Music</a>
        <a href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener noreferrer">YouTube</a>
        <a href="https://www.youtube.com/results?search_query=${q}+slowed+reverb" target="_blank" rel="noopener noreferrer">Slowed + reverb</a>`;
};

export function initSongFinder(view: HTMLElement): void {
    view.innerHTML = template;
    const prefs = loadPrefs();

    const input = req<HTMLTextAreaElement>('#sf-input', view);
    const status = req('#sf-status', view);
    const seedList = req('#sf-seeds', view);
    const findBtn = req<HTMLButtonElement>('#sf-find', view);
    const results = req('#sf-results', view);
    const fileInput = req<HTMLInputElement>('#sf-file', view);
    const styleSelect = req<HTMLSelectElement>('#sf-style', view);
    const perArtist = req<HTMLSelectElement>('#sf-per-artist', view);
    const discovery = req<HTMLInputElement>('#sf-discovery', view);
    const tools = req('#sf-result-tools', view);
    const quick = req<HTMLInputElement>('#sf-quick', view);
    const unhideBtn = req<HTMLButtonElement>('#sf-unhide', view);

    /** Similar songs already fetched, by style and song. */
    const cache = new Map<string, Recommendation[]>();
    let ranked: Ranked[] = [];
    let shown = PAGE;
    let busy = false;
    /** Asked for while busy; starts when the work under way ends. */
    let queued: (() => void) | null = null;
    let searched = false;
    /** What adding reported, kept on screen after the search that follows it. */
    let note = '';
    const spotifyIds = new Map<string, string>();
    const previews = new Map<string, string>();
    const plays = new Map<string, number>();
    let nicheDown = false;
    /** By style and song: those without data of their own, and what stood in: all-time data, or similar artists. */
    const stoodIn = new Map<string, 'all' | 'artists'>();
    /** Set while the results are random picks from a genre rather than matches for your songs. */
    let genre = '';
    let genreList: Recommendation[] = [];
    const genreBox = req<HTMLSelectElement>('#sf-genres', view);
    const nicheSelect = req<HTMLSelectElement>('#sf-niche', view);
    /** Songs picked from the results; temporary on purpose. */
    let playlist: Candidate[] = [];
    const playlistList = req('#sf-playlist', view);
    const playlistBox = req('#sf-playlist-box', view);
    const audio = new Audio();
    let playingId = '';

    const save = (): void => {
        writeJson(STORAGE_KEY, prefs);
    };
    const say = (text: string, isError = false): void => {
        status.textContent = text;
        status.classList.toggle('is-error', isError);
    };
    const runNext = (): void => {
        const run = queued;
        queued = null;
        run?.();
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
                              .map(
                                  (o, i) =>
                                      `<option value="${String(i)}"${i === s.picked ? ' selected' : ''}>${esc(o.title)} · ${esc(o.artist)}${o.release ? ` · ${esc(o.release)}` : ''}</option>`
                              )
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
        save();
        renderSeeds();
        note = [added ? `Added ${String(added)} song${added === 1 ? '' : 's'}.` : 'Nothing was added.', ...missed].join(
            '\n'
        );
        say(note, added === 0);
        if (added) {
            input.value = '';
            quick.value = '';
            queued = (): void => void findAll();
        }
        runNext();
    }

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
            say(
                'No songs found in that file. Use a playlist CSV, a Spotify streaming-history JSON, or a text list.',
                true
            );
            return;
        }
        void addItems(
            queries.map(q => ({ label: `${q.artist} - ${q.title}`, resolve: (): Promise<Query> => Promise.resolve(q) }))
        );
    }

    // ---- results ----------------------------------------------------------------------------

    function renderResults(): void {
        const picks = prefs.seeds.map(s => ({
            seed: chosen(s),
            recs: cache.get(`${prefs.style}:${chosen(s).mbid}`) ?? []
        }));
        const hidden = new Set(prefs.hidden);
        ranked = genre
            ? genreList.filter(r => !hidden.has(r.mbid)).map(r => ({ ...r, hits: 0, because: [genre] }))
            : rank(picks, {
                  discovery: prefs.discovery,
                  perArtist: prefs.perArtist,
                  hidden,
                  popularity: plays,
                  exponent: nicheDown ? 0 : (NICHE[prefs.niche]?.exponent ?? 0)
              });
        tools.hidden = !searched;
        unhideBtn.hidden = prefs.hidden.length === 0;
        unhideBtn.textContent = `Show ${String(prefs.hidden.length)} hidden again`;

        if (!searched) {
            results.innerHTML =
                '<p class="sf-empty">Add a few songs you like, then press <strong>Find similar songs</strong>. They come from what real listeners play in the same sessions.</p>';
            return;
        }
        const noData = genre ? [] : picks.filter(p => p.recs.length === 0).map(p => p.seed.title);
        const named = (kind: 'all' | 'artists'): string =>
            picks
                .filter(p => stoodIn.get(`${prefs.style}:${p.seed.mbid}`) === kind && p.recs.length)
                .map(p => esc(p.seed.title))
                .join(', ');
        const warn = [
            noData.length
                ? `No listening data at all for ${noData.map(esc).join(', ')}: too few listeners, and no similar artists known.`
                : '',
            named('artists')
                ? `Too few listeners for ${named('artists')}, so those results come from similar artists instead.`
                : '',
            named('all') ? `Nothing recent for ${named('all')}: showing all-time data.` : ''
        ]
            .filter(Boolean)
            .map(t => `<p class="sf-note">${t}</p>`)
            .join('');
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
                        <small>${r.hits === 0 ? `Random ${esc(genre)} pick` : `${r.hits > 1 ? `<b>${String(r.hits)} of your songs</b> point here: ` : 'Because you like '}${r.because.slice(0, 2).map(esc).join(', ')}${r.because.length > 2 ? ` +${String(r.because.length - 2)}` : ''}`}</small>
                        <span class="sf-links">${searchLinks(r)}</span>
                    </div>
                    <div class="sf-song-actions">
                        <button type="button" class="btn-text-link sf-play" data-play="${esc(r.mbid)}">▶ Listen</button>
                        ${playlist.some(p => songKey(p) === songKey(r)) ? '<span class="sf-added">✓ Added</span>' : `<button type="button" class="btn-text-link" data-add="${esc(r.mbid)}">+ Playlist</button>`}
                        <button type="button" class="btn-text-link" data-more="${esc(r.mbid)}">More like this</button>
                        <button type="button" class="btn-text-link" data-hide="${esc(r.mbid)}">Hide</button>
                    </div>
                </li>`
            )
            .join(
                ''
            )}</ol>${ranked.length > shown ? `<button type="button" class="btn-action-pill" id="sf-more">Show ${String(Math.min(PAGE, ranked.length - shown))} more</button>` : ''}`;
        syncPlay();
    }

    async function findAll(): Promise<void> {
        if (!prefs.seeds.length) return;
        if (busy) {
            queued = (): void => void findAll();
            return;
        }
        busy = true;
        searched = true;
        genre = '';
        genreBox.value = '';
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
                    let recs = await similarSongs(song.mbid, style);
                    if (!recs.length && style !== 'all') {
                        recs = await similarSongs(song.mbid, 'all');
                        if (recs.length) stoodIn.set(key, 'all');
                    }
                    if (!recs.length) {
                        recs = await artistSongs(song);
                        if (recs.length) stoodIn.set(key, 'artists');
                    }
                    cache.set(key, recs);
                } catch {
                    failed++;
                }
            }
            done++;
            say(`Reading what listeners play next… ${String(done)} of ${String(total)}`);
        });
        // Lesser-known filtering needs play counts for the strongest candidates only
        nicheDown = false;
        if ((NICHE[prefs.niche]?.exponent ?? 0) > 0) {
            const top = rank(
                prefs.seeds.map(s => ({ seed: chosen(s), recs: cache.get(`${style}:${chosen(s).mbid}`) ?? [] })),
                {
                    discovery: prefs.discovery,
                    perArtist: 99,
                    hidden: new Set(prefs.hidden),
                    popularity: plays,
                    exponent: 0
                }
            )
                .slice(0, 300)
                .map(r => r.mbid)
                .filter(id => !plays.has(id));
            try {
                for (const [id, n] of await popularity(top)) plays.set(id, n);
            } catch {
                nicheDown = true;
            }
        }
        busy = false;
        if (queued) {
            // The choices changed meanwhile, so these results are already out of date
            runNext();
            return;
        }
        renderSeeds();
        renderResults();
        const failure = failed
            ? `${String(failed)} song${failed === 1 ? '' : 's'} could not be loaded: check your connection and press Update songs.`
            : '';
        const nicheNote = nicheDown ? 'Could not check how well known the songs are: showing the normal order.' : '';
        say([note, failure, nicheNote].filter(Boolean).join('\n'), failed > 0);
        note = '';
    }

    // ---- playlist and previews --------------------------------------------------------------

    const everySong = (): Candidate[] => [...ranked, ...playlist];

    /** Shows ▶ or ❚❚ on whichever song is playing. */
    function syncPlay(): void {
        for (const btn of view.querySelectorAll<HTMLElement>('[data-play]')) {
            const id = btn.dataset['play'];
            const sample = id ? previews.get(id) : undefined;
            btn.textContent =
                sample === '' ? 'No preview' : id === playingId && !audio.paused ? '❚❚ Pause' : '▶ Listen';
        }
    }
    audio.addEventListener('play', syncPlay);
    audio.addEventListener('pause', syncPlay);
    audio.addEventListener('ended', syncPlay);

    async function togglePlay(id: string): Promise<void> {
        const song = everySong().find(s => s.mbid === id);
        if (!song) return;
        if (id === playingId && !audio.paused) {
            audio.pause();
            return;
        }
        if (!previews.has(id)) {
            try {
                previews.set(id, await previewUrl(song));
            } catch {
                say('Could not load a preview: check your connection.', true);
                return;
            }
        }
        const url = previews.get(id);
        syncPlay();
        if (!url) return;
        playingId = id;
        audio.src = url;
        await audio.play().catch(() => {
            say('The browser blocked playback.', true);
        });
    }

    function renderPlaylist(): void {
        playlistBox.hidden = playlist.length === 0;
        playlistList.innerHTML = playlist
            .map(
                s => `<li class="sf-seed">
                    <div class="sf-seed-main"><strong>${esc(s.title)}</strong><span>${esc(s.artist)}</span></div>
                    <div class="sf-actions">
                        <button type="button" class="btn-text-link sf-play" data-play="${esc(s.mbid)}">▶ Listen</button>
                        <button type="button" class="sf-x" data-unlist="${esc(s.mbid)}" aria-label="Remove ${esc(s.title)}">&times;</button>
                    </div>
                </li>`
            )
            .join('');
        syncPlay();
    }

    function addToPlaylist(rec: Candidate): void {
        if (playlist.some(p => songKey(p) === songKey(rec))) return;
        playlist.push({
            mbid: rec.mbid,
            title: rec.title,
            artist: rec.artist,
            release: rec.release,
            ...(rec.spotify ? { spotify: rec.spotify } : {})
        });
        renderPlaylist();
        // Looked up now, so copying later is instant
        if (!spotifyIds.has(rec.mbid)) spotifyIds.set(rec.mbid, '…');
        void spotifyId(rec)
            .catch(() => '')
            .then(id => {
                spotifyIds.set(rec.mbid, id);
            });
    }

    playlistList.addEventListener('click', e => {
        const target = e.target as HTMLElement;
        const play = target.closest<HTMLElement>('[data-play]')?.dataset['play'];
        if (play) {
            void togglePlay(play);
            return;
        }
        const id = target.closest<HTMLElement>('[data-unlist]')?.dataset['unlist'];
        if (!id) return;
        playlist = playlist.filter(p => p.mbid !== id);
        renderPlaylist();
        if (searched) renderResults();
    });
    req('#sf-playlist-clear', view).addEventListener('click', () => {
        playlist = [];
        renderPlaylist();
        if (searched) renderResults();
    });

    /** Random songs from a genre: somewhere to start without any songs of your own. */
    async function discover(tag: string): Promise<void> {
        if (busy) {
            queued = (): void => void discover(tag);
            return;
        }
        busy = true;
        say(`Finding ${tag} songs…`);
        try {
            const list = await genreSongs(tag, NICHE[prefs.niche]?.ceiling ?? 100);
            genre = tag;
            genreList = list;
            searched = true;
            shown = PAGE;
            renderResults();
            say(
                list.length
                    ? `${String(list.length)} random ${tag} songs. Press Refresh for different ones, or “More like this” to start your list from one.`
                    : `Nothing found for ${tag}. Try “Anything” under How well known.`,
                list.length === 0
            );
        } catch {
            say('Could not load songs: check your connection.', true);
        }
        busy = false;
        renderSeeds();
        runNext();
    }

    genreBox.innerHTML = `<option value="">Pick a genre…</option>${GENRES.map(g => `<option value="${esc(g)}">${esc(g)}</option>`).join('')}`;
    genreBox.addEventListener('change', () => {
        if (genreBox.value) void discover(genreBox.value);
    });
    nicheSelect.innerHTML = NICHE.map((n, i) => `<option value="${String(i)}">${n.label}</option>`).join('');
    nicheSelect.value = String(prefs.niche);
    nicheSelect.addEventListener('change', () => {
        prefs.niche = Number(nicheSelect.value);
        save();
        // While one loads, the box already shows it
        const tag = busy ? genreBox.value : genre;
        if (tag) void discover(tag);
        else if (searched) void findAll();
    });

    // Music should not keep playing under another tool
    new IntersectionObserver(entries => {
        if (entries.some(e => !e.isIntersecting)) audio.pause();
    }).observe(view);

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
        const play = target.closest<HTMLElement>('[data-play]')?.dataset['play'];
        if (play) {
            void togglePlay(play);
            return;
        }
        const add = target.closest<HTMLElement>('[data-add]');
        if (add) {
            const song = ranked.find(r => r.mbid === add.dataset['add']);
            if (song) addToPlaylist(song);
            // In place, so the list keeps its scroll position
            add.replaceWith(
                Object.assign(document.createElement('span'), { className: 'sf-added', textContent: '✓ Added' })
            );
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
        if (genre) {
            if (!busy) void discover(genre);
            return;
        }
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
    const spotifyBtn = req<HTMLButtonElement>('#sf-spotify', view);
    spotifyBtn.addEventListener('click', () => {
        if (playlist.some(s => spotifyIds.get(s.mbid) === '…')) {
            say('Still finding your songs on Spotify: try again in a moment.');
            return;
        }
        const links = playlist.flatMap(s => {
            const id = spotifyIds.get(s.mbid);
            return id ? [`https://open.spotify.com/track/${id}`] : [];
        });
        if (!links.length) {
            say('Spotify has none of these songs.', true);
            return;
        }
        copyText(links.join('\n'), spotifyBtn);
        const skipped = playlist.length - links.length;
        say(
            `Copied ${String(links.length)} Spotify links${skipped ? ` (${String(skipped)} not on Spotify)` : ''}. In the Spotify app, open a playlist and press Ctrl+V.`
        );
    });
    req('#sf-copy', view).addEventListener('click', e => {
        copyText(playlist.map(r => `${r.artist} - ${r.title}`).join('\n'), e.currentTarget as HTMLElement);
    });
    req('#sf-csv', view).addEventListener('click', () => {
        const cell = (v: string): string => `"${v.replace(/"/g, '""')}"`;
        const lines = ['Artist,Title,Album', ...playlist.map(r => [r.artist, r.title, r.release].map(cell).join(','))];
        downloadBlob(new Blob([lines.join('\n')], { type: 'text/csv' }), 'similar-songs.csv');
    });
    req('#sf-clear', view).addEventListener('click', () => {
        prefs.seeds = [];
        prefs.hidden = [];
        queued = null;
        genre = '';
        genreBox.value = '';
        searched = false;
        save();
        say('');
        renderSeeds();
        renderResults();
    });

    renderSeeds();
    renderResults();
}
