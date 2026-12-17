import { copyText, downloadBlob, el, req } from '../../core/dom';
import {
    type Candidate,
    type Recommendation,
    type Style,
    GENRES,
    NICHE,
    STYLES,
    artistSongs,
    genreSongs,
    leadArtist,
    normalise,
    pool,
    popularity,
    previewUrl,
    similarSongs,
    spotifyId
} from './api';
import { initMusic } from './music';
import { type Pick, type Ranked, rank } from './rank';
import { MAX_ARTISTS, newReleases, releaseTracks, type Release } from './releases';
import { readStats, type Stats } from './stats';
import { chosen, loadPrefs, savePrefs, type Liked } from './store';
import './songFinder.css';
import template from './songFinderView.html?raw';

const PAGE = 30;
/** The latest likes steer For you alongside your own list. */
const LIKED_SEEDS = 10;

interface Song extends Candidate {
    art: string;
    because?: string;
}

const songKey = (c: Candidate): string => `${leadArtist(c.artist)}|${normalise(c.title)}`;
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const isToday = (at: number): boolean => new Date(at).toDateString() === new Date().toDateString();

function outside(name: string, href: string): HTMLAnchorElement {
    const link = el('a', undefined, name);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
}

function searchLinks(song: Candidate): HTMLElement {
    const q = encodeURIComponent(`${song.artist} ${song.title}`);
    // spotify: opens the desktop app when it is installed
    const app = el('a', undefined, 'Spotify app');
    app.href = `spotify:search:${q}`;
    const links = el('p', 'sf-links');
    links.append(
        app,
        outside('Spotify web', `https://open.spotify.com/search/${q}`),
        outside('YouTube Music', `https://music.youtube.com/search?q=${q}`),
        outside('YouTube', `https://www.youtube.com/results?search_query=${q}`),
        outside('Slowed + reverb', `https://www.youtube.com/results?search_query=${q}+slowed+reverb`)
    );
    return links;
}

function picture(src: string): HTMLImageElement {
    const image = el('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.referrerPolicy = 'no-referrer';
    image.src = src;
    // A cover that fails to load leaves the initial
    image.addEventListener('error', () => {
        image.remove();
    });
    return image;
}

/** The initial stands in for a missing picture. */
function coverOf(art: string, title: string, className = 'sf-cover'): HTMLElement {
    const cover = el('span', className, title.charAt(0).toUpperCase());
    if (art) cover.append(picture(art));
    return cover;
}

/** A square cover with its title and artist. */
function tile(title: string, by: string, art: string, key: string): HTMLButtonElement {
    const card = el('button', 'sf-card');
    card.type = 'button';
    card.dataset['key'] = key;
    card.title = `${title} · ${by}`;
    card.append(coverOf(art, title), el('strong', undefined, title), el('small', undefined, by));
    return card;
}

export function initSongFinder(view: HTMLElement): void {
    view.innerHTML = template;
    const prefs = loadPrefs();
    let stats: Stats | null = readStats();

    const select = (id: string): HTMLSelectElement => req<HTMLSelectElement>(id, view);
    const genreBox = select('#sf-genres');
    const nicheBox = select('#sf-niche');
    const styleBox = select('#sf-style');
    const discovery = select('#sf-discovery');
    const perArtist = select('#sf-per-artist');
    const when = select('#sf-when');
    const year = select('#sf-year');
    const status = req('#sf-status', view);
    const notes = req('#sf-notes', view);
    const grid = req('#sf-grid', view);
    const releaseGrid = req('#sf-releases', view);
    const likedGrid = req('#sf-liked', view);
    const likedStatus = req('#sf-liked-status', view);
    const split = req('.sf-split', view);
    const panel = req('.sf-detail', view);
    const more = req<HTMLButtonElement>('#sf-more', view);
    const refresh = req<HTMLButtonElement>('#sf-refresh', view);
    const unhide = req<HTMLButtonElement>('#sf-unhide', view);
    const tabs = [...view.querySelectorAll<HTMLButtonElement>('#sf-tabs > button')];
    let tab = 'you';
    let shown = PAGE;

    /** Similar songs already fetched, by style and song. */
    const cache = new Map<string, Recommendation[]>();
    /** By style and song: those without data of their own, and what stood in. */
    const stoodIn = new Map<string, 'all' | 'artists'>();
    const plays = new Map<string, number>();
    /** What the results on screen were worked out from: they stay put while you like and listen. */
    let picks: Pick[] = [];
    let likedThen = new Set<string>();
    let workedOut = '';
    let ranked: Ranked[] = [];
    let genre = '';
    let genreList: Recommendation[] = [];
    let busy = false;
    let nicheDown = false;
    /** The cover whose panel is open. */
    let openKey = '';

    const audio = new Audio();
    const previews = new Map<string, string>();
    let playingId = '';
    /** Likes whose Spotify link is still being looked up. */
    const resolving = new Set<string>();

    const say = (text: string): void => {
        status.textContent = text;
    };
    const likedSong = (song: Candidate): Liked | undefined => prefs.liked.find(l => songKey(l) === songKey(song));

    // ---- previews ---------------------------------------------------------------------------

    function syncPlay(): void {
        for (const button of view.querySelectorAll<HTMLElement>('[data-play]')) {
            const id = button.dataset['play'] ?? '';
            button.textContent =
                previews.get(id) === '' ? 'No preview' : id === playingId && !audio.paused ? '❚❚ Pause' : '▶ Listen';
        }
    }
    for (const event of ['play', 'pause', 'ended']) audio.addEventListener(event, syncPlay);

    async function play(song: Candidate): Promise<void> {
        const id = song.mbid;
        if (!previews.has(id)) {
            try {
                previews.set(id, await previewUrl(song));
            } catch {
                say('Could not load a preview: check your connection.');
                return;
            }
        }
        // Its button is gone when another song was chosen while this one was looked up
        if (!view.querySelector(`[data-play="${CSS.escape(id)}"]`)) return;
        const url = previews.get(id);
        syncPlay();
        if (!url) return;
        playingId = id;
        audio.src = url;
        // The browser may want a tap first: the Listen button gives it one
        await audio.play().catch(syncPlay);
    }

    function playButton(song: Candidate): HTMLButtonElement {
        const button = el('button', 'btn-action-pill', '▶ Listen');
        button.type = 'button';
        button.dataset['play'] = song.mbid;
        button.addEventListener('click', () => {
            if (song.mbid === playingId && !audio.paused) audio.pause();
            else void play(song);
        });
        return button;
    }

    // Music should not keep playing under another tool
    new IntersectionObserver(entries => {
        if (entries.some(e => !e.isIntersecting)) audio.pause();
    }).observe(view);

    // ---- liking -----------------------------------------------------------------------------

    function like(song: Song): void {
        if (likedSong(song)) {
            prefs.liked = prefs.liked.filter(l => songKey(l) !== songKey(song));
        } else {
            const liked: Liked = {
                mbid: song.mbid,
                title: song.title,
                artist: song.artist,
                release: song.release,
                art: song.art,
                at: Date.now(),
                ...(song.spotify ? { spotify: song.spotify } : {})
            };
            prefs.liked.push(liked);
            // Looked up now, so that copying later is instant
            resolving.add(liked.mbid);
            void spotifyId(song)
                .then(id => {
                    liked.spotify = id;
                    savePrefs(prefs);
                })
                .catch(() => undefined)
                .finally(() => resolving.delete(liked.mbid));
        }
        if (!savePrefs(prefs)) say('This browser could not save it, so it lasts only until you leave.');
    }

    function likeButton(song: Song, after: () => void): HTMLButtonElement {
        const button = el('button', 'sf-like');
        button.type = 'button';
        const sync = (): void => {
            const on = !!likedSong(song);
            button.textContent = on ? '♥ Liked' : '♡ Like';
            button.setAttribute('aria-pressed', String(on));
        };
        sync();
        button.addEventListener('click', () => {
            like(song);
            sync();
            markCards();
            after();
        });
        return button;
    }

    /** Puts a heart on the covers of liked songs. */
    function markCards(): void {
        const liked = new Set(prefs.liked.map(l => l.mbid));
        for (const card of view.querySelectorAll<HTMLElement>('.sf-card')) {
            card.classList.toggle('is-liked', liked.has(card.dataset['key'] ?? ''));
            card.classList.toggle('is-picked', card.dataset['key'] === openKey);
        }
    }

    // ---- the panel --------------------------------------------------------------------------

    function closePanel(): void {
        if (!openKey) return;
        openKey = '';
        audio.pause();
        split.classList.remove('is-open');
        panel.inert = true;
        markCards();
    }

    function openPanel(key: string, label: string, nodes: HTMLElement[]): void {
        openKey = key;
        const close = el('button', 'sf-close', '×');
        close.type = 'button';
        close.setAttribute('aria-label', 'Close');
        close.addEventListener('click', closePanel);
        const body = el('div', 'sf-detail-body');
        body.append(close, ...nodes);
        panel.replaceChildren(body);
        panel.setAttribute('aria-label', label);
        panel.inert = false;
        split.classList.add('is-open');
        markCards();
        syncPlay();
    }

    const asSong = (r: Ranked): Song => ({
        ...r,
        because:
            r.hits === 0
                ? `Random ${genre} pick`
                : `${r.hits > 1 ? `${String(r.hits)} of your songs point here: ` : 'Because you like '}${r.because.slice(0, 3).join(', ')}`
    });

    /** The next song in For you that has not been decided on. */
    const after = (id: string): Ranked | undefined =>
        ranked.slice(ranked.findIndex(r => r.mbid === id) + 1).find(r => !likedSong(r));

    function showSong(song: Song): void {
        const today = el('p', 'sf-help');
        const count = (): void => {
            today.textContent = `${String(prefs.liked.filter(l => isToday(l.at)).length)} liked today`;
        };
        count();
        const choose = el('div', 'sf-actions');
        choose.append(
            playButton(song),
            likeButton(song, () => {
                count();
                // In For you, liking a song moves straight on to the next one
                const next = tab === 'you' && likedSong(song) ? after(song.mbid) : undefined;
                if (next) showSong(asSong(next));
            })
        );
        if (tab === 'you') {
            const no = el('button', 'btn-text-link', '✕ Not for me');
            no.type = 'button';
            no.addEventListener('click', () => {
                const next = after(song.mbid);
                prefs.hidden = [...new Set([...prefs.hidden, song.mbid])].slice(-1000);
                savePrefs(prefs);
                closePanel();
                renderResults();
                if (next) showSong(asSong(next));
            });
            const similar = el('button', 'btn-text-link', 'More like this');
            similar.type = 'button';
            similar.addEventListener('click', () => {
                // Liking it is what makes For you go by it
                if (!likedSong(song)) like(song);
                closePanel();
                genreBox.value = '';
                genre = '';
                workedOut = '';
                void findAll();
            });
            choose.append(no, similar);
        }
        openPanel(song.mbid, song.title, [
            coverOf(song.art, song.title, 'sf-cover sf-big'),
            el('h3', undefined, song.title),
            el('p', undefined, [song.artist, song.release].filter(Boolean).join(' · ')),
            el('p', 'sf-help', song.because ?? ''),
            choose,
            today,
            searchLinks(song)
        ]);
        void play(song);
    }

    async function showRelease(release: Release): Promise<void> {
        const key = `it:${String(release.id)}`;
        const tracks = el('ol', 'sf-tracks');
        tracks.append(el('li', 'sf-help', 'Loading songs…'));
        openPanel(key, release.title, [
            coverOf(release.art, release.title, 'sf-cover sf-big'),
            el('h3', undefined, release.title),
            el('p', undefined, release.artist),
            el(
                'p',
                'sf-help',
                `${date.format(release.at)} · ${String(release.tracks)} song${release.tracks === 1 ? '' : 's'}`
            ),
            tracks,
            searchLinks({ mbid: key, title: release.title, artist: release.artist, release: release.title })
        ]);
        try {
            const found = await releaseTracks(release.id);
            tracks.replaceChildren(
                ...found.map(track => {
                    const song: Song = {
                        mbid: `it:${String(track.id)}`,
                        title: track.title,
                        artist: track.artist,
                        release: release.title,
                        art: release.art
                    };
                    previews.set(song.mbid, track.preview);
                    const item = el('li');
                    item.append(
                        el('span', undefined, track.title),
                        playButton(song),
                        likeButton(song, () => undefined)
                    );
                    return item;
                })
            );
            syncPlay();
        } catch {
            tracks.replaceChildren(el('li', 'sf-help', 'The songs could not be fetched.'));
        }
    }

    /** A cover opens its panel, and a second tap shuts it. */
    function opens(card: HTMLButtonElement, show: () => void): HTMLButtonElement {
        card.addEventListener('click', () => {
            if (openKey === card.dataset['key']) closePanel();
            else show();
        });
        return card;
    }

    // ---- for you ----------------------------------------------------------------------------

    /** Your list, and the latest likes. */
    const seeds = (): Candidate[] => [
        ...prefs.seeds.map(chosen),
        ...prefs.liked.filter(l => !l.mbid.startsWith('it:')).slice(-LIKED_SEEDS)
    ];

    function renderResults(): void {
        const hidden = new Set(prefs.hidden);
        ranked = genre
            ? genreList.filter(r => !hidden.has(r.mbid)).map(r => ({ ...r, hits: 0, because: [genre] }))
            : rank(picks, {
                  discovery: prefs.discovery,
                  perArtist: prefs.perArtist,
                  hidden,
                  popularity: plays,
                  exponent: nicheDown ? 0 : (NICHE[prefs.niche]?.exponent ?? 0)
              }).filter(r => !likedThen.has(songKey(r)));

        unhide.hidden = prefs.hidden.length === 0;
        unhide.textContent = `Show ${String(prefs.hidden.length)} hidden again`;
        refresh.hidden = !ranked.length;
        more.hidden = ranked.length <= shown;

        const named = (kind: 'all' | 'artists'): string =>
            picks
                .filter(p => stoodIn.get(`${prefs.style}:${p.seed.mbid}`) === kind && p.recs.length)
                .map(p => p.seed.title)
                .join(', ');
        const none = picks.filter(p => !p.recs.length).map(p => p.seed.title);
        const warnings = genre
            ? []
            : [
                  none.length ? `No listening data for ${none.join(', ')}.` : '',
                  named('artists') ? `From similar artists, for ${named('artists')}.` : '',
                  named('all') ? `Nothing recent for ${named('all')}: all-time data used.` : ''
              ];
        notes.replaceChildren(...warnings.filter(Boolean).map(text => el('p', 'sf-help', text)));

        if (!ranked.length) {
            grid.replaceChildren(
                el(
                    'p',
                    'sf-help',
                    genre || picks.length
                        ? 'Nothing to show. Try other filters, or show hidden songs again.'
                        : 'Nothing to go by yet. Add your music in the My music tab, or pick a genre above.'
                )
            );
            return;
        }
        grid.replaceChildren(
            ...ranked.slice(0, shown).map(r =>
                opens(tile(r.title, r.artist, r.art, r.mbid), () => {
                    showSong(asSong(r));
                })
            )
        );
        markCards();
    }

    async function findAll(): Promise<void> {
        if (genre || busy) return;
        const wanted = seeds();
        const style = prefs.style;
        const signature = [style, prefs.niche, ...wanted.map(s => s.mbid)].join();
        if (signature === workedOut) {
            renderResults();
            return;
        }
        busy = true;
        shown = PAGE;
        grid.replaceChildren();
        let failed = 0;
        let done = 0;
        await pool(wanted, 3, async song => {
            say(`Reading what listeners play next… ${String(done)} of ${String(wanted.length)}`);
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
        });
        const next = wanted.map(seed => ({ seed, recs: cache.get(`${style}:${seed.mbid}`) ?? [] }));
        // Lesser-known filtering needs play counts for the strongest candidates only
        nicheDown = false;
        if ((NICHE[prefs.niche]?.exponent ?? 0) > 0) {
            const top = rank(next, {
                discovery: prefs.discovery,
                perArtist: 99,
                hidden: new Set(prefs.hidden),
                popularity: plays,
                exponent: 0
            })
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
        // A failed lookup is tried again next time
        workedOut = failed ? '' : signature;
        picks = next;
        likedThen = new Set(prefs.liked.map(songKey));
        // A genre was picked while this was on its way
        if (genreBox.value) return;
        // The choices changed meanwhile
        if (!failed && [prefs.style, prefs.niche, ...seeds().map(s => s.mbid)].join() !== signature) {
            void findAll();
            return;
        }
        say(
            [
                failed
                    ? `${String(failed)} song${failed === 1 ? '' : 's'} could not be loaded: check your connection.`
                    : '',
                nicheDown ? 'Could not check how well known the songs are: showing the normal order.' : ''
            ]
                .filter(Boolean)
                .join(' ')
        );
        renderResults();
    }

    /** Random songs from a genre: somewhere to start without any songs of your own. */
    async function discover(tag: string): Promise<void> {
        genre = tag;
        shown = PAGE;
        closePanel();
        grid.replaceChildren();
        say(`Finding ${tag} songs…`);
        let found: Recommendation[] = [];
        let text = '';
        try {
            found = await genreSongs(tag, NICHE[prefs.niche]?.ceiling ?? 100);
            if (!found.length) text = `Nothing found for ${tag}.`;
        } catch {
            text = 'Could not load songs: check your connection.';
        }
        // Another choice was made meanwhile
        if (genre !== tag) return;
        genreList = found;
        say(text);
        renderResults();
    }

    // ---- new, liked and stats ---------------------------------------------------------------

    /** Most played by the history, otherwise most often on your lists. */
    function favourites(): string[] {
        if (stats?.['all']) return stats['all'].topArtists.map(([name]) => name);
        const counts = new Map<string, number>();
        for (const song of [...prefs.seeds.map(chosen), ...prefs.liked])
            counts.set(song.artist, (counts.get(song.artist) ?? 0) + 1);
        return [...counts].sort((a, b) => b[1] - a[1]).map(([name]) => name);
    }

    async function loadReleases(): Promise<void> {
        const note = req('#sf-new-status', view);
        const artists = favourites().slice(0, MAX_ARTISTS);
        if (!artists.length) {
            note.textContent = 'Add your music first: this shows what your favourite artists have released.';
            releaseGrid.replaceChildren();
            return;
        }
        note.textContent = 'Looking for releases…';
        let releases: Release[];
        try {
            releases = await newReleases(artists);
        } catch {
            note.textContent = 'The releases could not be fetched. Try again in a minute.';
            return;
        }
        note.textContent = `${releases.length ? 'Released' : 'Nothing released'} in the past year by ${artists.join(', ')}.`;
        releaseGrid.replaceChildren(
            ...releases.map(release =>
                opens(
                    tile(
                        release.title,
                        `${release.artist} · ${date.format(release.at)}`,
                        release.art,
                        `it:${String(release.id)}`
                    ),
                    () => {
                        void showRelease(release);
                    }
                )
            )
        );
        markCards();
    }

    const listed = (): Liked[] =>
        prefs.liked.filter(l => when.value === 'all' || isToday(l.at)).sort((a, b) => b.at - a.at);

    function renderLiked(): void {
        const songs = listed();
        likedGrid.replaceChildren(
            ...(songs.length
                ? songs.map(song =>
                      opens(tile(song.title, song.artist, song.art, song.mbid), () => {
                          showSong(song);
                      })
                  )
                : [el('p', 'sf-help', when.value === 'all' ? 'Nothing liked yet.' : 'Nothing liked today yet.')])
        );
        markCards();
    }

    function renderStats(): void {
        const box = req('#sf-stats', view);
        const summary = stats?.[year.value];
        year.hidden = !stats;
        if (!summary) {
            box.replaceChildren(
                el('p', 'sf-help', 'Drop your Spotify history in the My music tab to see your numbers.')
            );
            return;
        }
        const tiles = el('div', 'sf-tiles');
        const started = summary.plays + summary.skips;
        for (const [label, value] of [
            ['Hours', Math.round(summary.hours).toLocaleString('en-GB')],
            ['Plays', summary.plays.toLocaleString('en-GB')],
            ['Artists', summary.artists.toLocaleString('en-GB')],
            ['Songs', summary.songs.toLocaleString('en-GB')],
            ['Skipped', `${String(started ? Math.round((summary.skips / started) * 100) : 0)}%`]
        ] as const) {
            const item = el('div');
            item.append(el('strong', undefined, value), el('span', undefined, label));
            tiles.append(item);
        }
        const chart = (title: string, rows: Array<[string, number]>): HTMLElement => {
            const section = el('div');
            const list = el('ol', 'sf-top');
            const most = rows[0]?.[1] ?? 1;
            for (const [name, count] of rows) {
                const item = el('li');
                const bar = el('i');
                bar.style.width = `${String(Math.round((count / most) * 100))}%`;
                item.append(el('span', undefined, name), el('b', undefined, String(count)), bar);
                list.append(item);
            }
            section.append(el('h2', undefined, title), list);
            return section;
        };
        const columns = el('div', 'sf-columns');
        columns.append(
            chart('Top artists', summary.topArtists),
            chart(
                'Top songs',
                summary.topSongs.map(([title, artist, count]): [string, number] => [`${title} · ${artist}`, count])
            )
        );
        const clock = el('div', 'sf-clock');
        const busiest = Math.max(...summary.clock, 1);
        summary.clock.forEach((hours, hour) => {
            const label = String(hour).padStart(2, '0');
            const column = el('span');
            column.title = `${label}:00, ${String(hours)} hours`;
            const bar = el('i');
            bar.style.height = `${String(Math.round((hours / busiest) * 100))}%`;
            column.append(bar, el('small', undefined, hour % 6 ? '' : label));
            clock.append(column);
        });
        box.replaceChildren(tiles, columns, el('h2', undefined, 'When you listen'), clock);
    }

    function fillYears(): void {
        const years = Object.keys(stats ?? {})
            .filter(y => y !== 'all')
            .sort()
            .reverse();
        year.replaceChildren(new Option('All time', 'all'), ...years.map(y => new Option(y, y)));
    }

    // ---- tabs and filters -------------------------------------------------------------------

    const music = initMusic(view, prefs, next => {
        stats = next;
        fillYears();
    });

    function showTab(next: string): void {
        closePanel();
        tab = next;
        for (const button of tabs) {
            const active = button.dataset['section'] === next;
            button.classList.toggle('active', active);
            button.setAttribute('aria-selected', String(active));
        }
        view.querySelectorAll<HTMLElement>('[data-pane]').forEach(pane => {
            pane.hidden = pane.dataset['pane'] !== next;
        });
        if (next === 'you') void findAll();
        else if (next === 'new') void loadReleases();
        else if (next === 'liked') renderLiked();
        else if (next === 'stats') renderStats();
        else music.render();
    }
    for (const button of tabs) {
        button.addEventListener('click', () => {
            showTab(button.dataset['section'] ?? 'you');
        });
    }

    genreBox.append(new Option('From my songs', ''), ...GENRES.map(g => new Option(g, g)));
    genreBox.addEventListener('change', () => {
        if (genreBox.value) {
            void discover(genreBox.value);
            return;
        }
        genre = '';
        say('');
        closePanel();
        void findAll();
    });
    nicheBox.append(...NICHE.map((n, i) => new Option(n.label, String(i))));
    nicheBox.value = String(prefs.niche);
    styleBox.append(...Object.entries(STYLES).map(([id, s]) => new Option(s.label, id)));
    styleBox.value = prefs.style;
    perArtist.value = String(prefs.perArtist);
    discovery.value = prefs.discovery ? 'new' : 'any';

    for (const box of [nicheBox, styleBox, perArtist, discovery]) {
        box.addEventListener('change', () => {
            prefs.niche = Number(nicheBox.value);
            prefs.style = styleBox.value as Style;
            prefs.perArtist = Number(perArtist.value);
            prefs.discovery = discovery.value === 'new';
            savePrefs(prefs);
            closePanel();
            shown = PAGE;
            if (genre && box === nicheBox) void discover(genre);
            else if (genre) renderResults();
            else void findAll();
        });
    }

    more.addEventListener('click', () => {
        shown += PAGE;
        renderResults();
    });
    // Hiding what is on screen makes the next-best songs take its place
    refresh.addEventListener('click', () => {
        closePanel();
        if (genre) {
            void discover(genre);
            return;
        }
        const seen = ranked.slice(0, shown).map(r => r.mbid);
        prefs.hidden = [...new Set([...prefs.hidden, ...seen])].slice(-1000);
        savePrefs(prefs);
        shown = PAGE;
        renderResults();
    });
    unhide.addEventListener('click', () => {
        prefs.hidden = [];
        savePrefs(prefs);
        renderResults();
    });

    when.addEventListener('change', () => {
        closePanel();
        renderLiked();
    });
    year.addEventListener('change', renderStats);

    const spotifyButton = req<HTMLButtonElement>('#sf-spotify', view);
    spotifyButton.addEventListener('click', () => {
        const songs = listed();
        if (songs.some(s => resolving.has(s.mbid))) {
            likedStatus.textContent = 'Still finding your songs on Spotify: try again in a moment.';
            return;
        }
        const links = songs.flatMap(s => (s.spotify ? [`https://open.spotify.com/track/${s.spotify}`] : []));
        if (!links.length) {
            likedStatus.textContent = 'No Spotify links for these songs.';
            return;
        }
        copyText(links.join('\n'), spotifyButton);
        const skipped = songs.length - links.length;
        likedStatus.textContent = `Copied ${String(links.length)} Spotify links${skipped ? ` (${String(skipped)} not found on Spotify)` : ''}. In the Spotify desktop app, open a playlist and press Ctrl+V.`;
    });
    req('#sf-copy', view).addEventListener('click', event => {
        copyText(
            listed()
                .map(s => `${s.artist} - ${s.title}`)
                .join('\n'),
            event.currentTarget as HTMLElement
        );
    });
    req('#sf-csv', view).addEventListener('click', () => {
        const cell = (v: string): string => `"${v.replace(/"/g, '""')}"`;
        const lines = ['Artist,Title,Album', ...listed().map(s => [s.artist, s.title, s.release].map(cell).join(','))];
        downloadBlob(new Blob([lines.join('\n')], { type: 'text/csv' }), 'liked-songs.csv');
    });
    req('#sf-empty', view).addEventListener('click', () => {
        const songs = new Set(listed());
        if (!songs.size || !window.confirm(`Remove ${String(songs.size)} liked songs from this list?`)) return;
        closePanel();
        prefs.liked = prefs.liked.filter(l => !songs.has(l));
        savePrefs(prefs);
        renderLiked();
    });

    split.addEventListener('keydown', event => {
        if (event.key === 'Escape') closePanel();
    });
    // Anywhere but a cover or the panel shuts it. The path is read, as a clicked button may be gone by now
    document.addEventListener('click', event => {
        const inside = event
            .composedPath()
            .some(node => node instanceof HTMLElement && node.matches('.sf-card, .sf-detail'));
        if (!inside) closePanel();
    });

    fillYears();
    void findAll();
}
