import { copyText, downloadBlob, el, req, scrollBehavior, writeClipboard } from '../../core/dom';
import { pool } from '../../core/pool';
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
    matchSong,
    normalise,
    popularity,
    previewUrl,
    similarSongs,
    spotifyId
} from './api';
import { initLibrary } from './music';
import { merge, readPlaylists, sample, writePlaylists } from './playlists';
import { type Pick, type Ranked, rank } from './rank';
import { newReleases, releaseTracks, type Release } from './releases';
import { chosen, loadPrefs, readFound, saveFound, savePrefs, STORAGE_KEY, type Liked } from './store';
import './songFinder.css';
import template from './songFinderView.html?raw';

const PAGE = 30;
/** Songs being read at the same time. */
const AT_ONCE = 6;
/** How often the results are drawn while more are being read. */
const SOON_MS = 400;

interface Song extends Candidate {
    art: string;
    because?: string;
    /** The playlist it was found for. */
    from?: string;
}

/** A song by name, or already with its id in the listening data. */
type Seed = Candidate | { title: string; artist: string };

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
    // Songs added one at a time, before there were playlists, become one
    if (prefs.seeds.length) {
        const now = Date.now();
        const tracks = prefs.seeds.map(chosen).map(c => ({
            title: c.title,
            artist: c.artist,
            album: c.release,
            spotify: c.spotify ?? ''
        }));
        const added = { id: 'added songs', name: 'Added songs', created: now, updated: now, tracks };
        if (writePlaylists(merge(readPlaylists(), [added]))) {
            prefs.seeds = [];
            savePrefs(prefs);
        }
    }

    const select = (id: string): HTMLSelectElement => req<HTMLSelectElement>(id, view);
    const sourceBox = select('#sf-source');
    const nicheBox = select('#sf-niche');
    const styleBox = select('#sf-style');
    const depthBox = select('#sf-depth');
    const discovery = select('#sf-discovery');
    const perArtist = select('#sf-per-artist');
    const when = select('#sf-when');
    const status = req('#sf-status', view);
    const notes = req('#sf-notes', view);
    const grid = req('#sf-grid', view);
    const releaseGrid = req('#sf-releases', view);
    const likedGrid = req('#sf-liked', view);
    const likedStatus = req('#sf-liked-status', view);
    const split = req('.sf-split', view);
    const panel = req('.sf-detail', view);
    const sideSearch = req<HTMLInputElement>('#sf-side-search', view);
    const sideList = req('#sf-side-list', view);
    const more = req<HTMLButtonElement>('#sf-more', view);
    const refresh = req<HTMLButtonElement>('#sf-refresh', view);
    const undo = req<HTMLButtonElement>('#sf-undo', view);
    const tabs = [...view.querySelectorAll<HTMLButtonElement>('#sf-tabs > button')];
    let tab = 'you';
    /** Counts the looks for releases, so that an outdated one stops. */
    let releaseRun = 0;
    let shown = PAGE;
    /** Where in the ranking the grid begins: Refresh moves it on. */
    let start = 0;

    /** Similar songs already fetched, by style and song. */
    const cache = new Map<string, Recommendation[]>();
    /** By style and song: those without data of their own, and what stood in. */
    const stoodIn = new Map<string, 'all' | 'artists'>();
    const plays = new Map<string, number>();
    /** What the results on screen were worked out from: they stay put while you like and listen. */
    let picks: Pick[] = [];
    let likedThen = new Set<string>();
    let ownArtists = new Set<string>();
    let workedOut = '';
    /** The songs picked to go by, per source, so that coming back shows the same results. */
    const sampled = new Map<string, Candidate[]>();
    /** Songs asked for "more like this", until another source is chosen. */
    let steer: Candidate[] = [];
    /** Each song's match, by artist and title. */
    const matches = new Map<string, Candidate | null>();
    /** When the oldest of what is kept was read: it all expires together. */
    let readAt = Date.now();
    /** When the songs to go by were picked: others take their place the next day. */
    let sampledAt = readAt;
    const restored = readFound().then(
        found => {
            if (!found) return;
            readAt = found.at;
            if (found.samples.length) sampledAt = found.sampledAt;
            for (const [key, songs] of found.samples) if (songs.length) sampled.set(key, songs);
            for (const [key, match] of found.matches) matches.set(key, match);
            for (const [key, recs] of found.recs) cache.set(key, recs);
            for (const [key, kind] of found.stoodIn) stoodIn.set(key, kind);
        },
        () => undefined
    );
    const keep = (): void => {
        void saveFound({
            at: readAt,
            sampledAt,
            samples: [...sampled],
            matches: [...matches],
            recs: [...cache],
            stoodIn: [...stoodIn]
        });
    };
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
    /** A like counts only for the playlist it was made for. */
    const likedSong = (song: Song): Liked | undefined =>
        prefs.liked.find(l => songKey(l) === songKey(song) && l.from === song.from);

    // ---- previews ---------------------------------------------------------------------------

    function syncPlay(): void {
        for (const button of view.querySelectorAll<HTMLElement>('[data-play]')) {
            const id = button.dataset['play'] ?? '';
            button.textContent =
                previews.get(id) === '' ? 'No preview' : id === playingId && !audio.paused ? '❚❚ Pause' : '▶ Listen';
        }
    }
    for (const event of ['play', 'pause', 'ended']) audio.addEventListener(event, syncPlay);

    async function findPreview(song: Candidate): Promise<string> {
        const known = previews.get(song.mbid);
        if (known !== undefined) return known;
        const url = await previewUrl(song);
        previews.set(song.mbid, url);
        return url;
    }

    async function play(song: Candidate): Promise<void> {
        const id = song.mbid;
        // The last song stops at once, also when this one turns out to have no preview
        audio.pause();
        let url: string;
        try {
            url = await findPreview(song);
        } catch {
            say('Could not load a preview: check your connection.');
            return;
        }
        // Its button is gone when another song was chosen while this one was looked up
        if (!view.querySelector(`[data-play="${CSS.escape(id)}"]`)) return;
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

    /** The playlist For you is showing songs for, if it is one. */
    const playlist = (): { id: string; name: string } | undefined =>
        library.playlists().find(p => `pl:${p.id}` === prefs.source);

    function lookUp(liked: Liked): void {
        resolving.add(liked.mbid);
        void spotifyId(liked)
            .then(id => {
                liked.spotify = id;
                savePrefs(prefs);
            })
            .catch(() => undefined)
            .finally(() => resolving.delete(liked.mbid));
    }

    function like(song: Song): void {
        const known = likedSong(song);
        if (known) {
            prefs.liked = prefs.liked.filter(l => l !== known);
        } else {
            const liked: Liked = {
                mbid: song.mbid,
                title: song.title,
                artist: song.artist,
                release: song.release,
                art: song.art,
                at: Date.now(),
                ...(song.from ? { from: song.from } : {}),
                ...(song.spotify ? { spotify: song.spotify } : {})
            };
            prefs.liked.push(liked);
            // Looked up now, so that copying later is instant
            lookUp(liked);
        }
        renderSide();
        if (tab === 'liked') renderLiked();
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
        button.addEventListener('sf-sync', sync);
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
        const name = playlist()?.name;
        const all = new Set(prefs.liked.map(l => l.mbid));
        const here = new Set(prefs.liked.filter(l => l.from === name).map(l => l.mbid));
        for (const card of view.querySelectorAll<HTMLElement>('.sf-card')) {
            // The Liked tab shows every list's likes
            const liked = card.closest('#sf-liked') ? all : here;
            card.classList.toggle('is-liked', liked.has(card.dataset['key'] ?? ''));
            card.classList.toggle('is-picked', card.dataset['key'] === openKey);
        }
    }

    /** As on Instagram: a double click likes and never unlikes. */
    function likesOnDoubleClick(target: HTMLElement, heartOn: Element | null, song: () => Song): void {
        target.addEventListener('dblclick', event => {
            const pressed = event.target instanceof Element ? event.target.closest('button') : null;
            // A double click on a button inside is meant for that button
            if (pressed && pressed !== target) return;
            const liked = song();
            if (!likedSong(liked)) {
                like(liked);
                markCards();
                for (const part of panel.querySelectorAll('.sf-like, .sf-today'))
                    part.dispatchEvent(new Event('sf-sync'));
            }
            const heart = el('span', 'sf-burst', '♥');
            heart.setAttribute('aria-hidden', 'true');
            heartOn?.append(heart);
            setTimeout(() => {
                heart.remove();
            }, 800);
        });
    }

    // ---- the panel --------------------------------------------------------------------------

    /** The panel is always there; this is how it looks before a song is chosen. */
    function emptyPanel(): void {
        openKey = '';
        audio.pause();
        split.classList.remove('is-open');
        panel.replaceChildren();
        panel.removeAttribute('aria-label');
        markCards();
    }

    function openPanel(key: string, label: string, nodes: HTMLElement[]): void {
        openKey = key;
        audio.pause();
        // Only shown on phones, where the panel covers the page
        const close = el('button', 'sf-close', '×');
        close.type = 'button';
        close.setAttribute('aria-label', 'Close');
        close.addEventListener('click', emptyPanel);
        const body = el('div', 'sf-detail-body');
        body.append(close, ...nodes);
        panel.replaceChildren(body);
        panel.setAttribute('aria-label', label);
        split.classList.add('is-open');
        markCards();
        syncPlay();
    }

    /** Marks a song as found for the playlist For you is on. */
    const forPlaylist = (): { from?: string } => {
        const name = playlist()?.name;
        return name ? { from: name } : {};
    };

    const asSong = (r: Ranked): Song => ({
        ...r,
        ...forPlaylist(),
        because:
            r.hits === 0
                ? `Random ${genre} pick`
                : `${r.hits > 1 ? `${String(r.hits)} of your songs point here: ` : 'Because you like '}${r.because.slice(0, 3).join(', ')}`
    });

    /** The next song in For you that has not been decided on. */
    const after = (id: string): Ranked | undefined =>
        ranked.slice(ranked.findIndex(r => r.mbid === id) + 1).find(r => !likedSong(asSong(r)));

    function showSong(song: Song): void {
        const today = el('p', 'sf-help sf-today');
        const count = (): void => {
            today.textContent = `${String(prefs.liked.filter(l => isToday(l.at) && l.from === song.from).length)} liked today`;
        };
        count();
        today.addEventListener('sf-sync', count);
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
                renderResults();
                if (next) showSong(asSong(next));
                else emptyPanel();
            });
            const similar = el('button', 'btn-text-link', 'More like this');
            similar.type = 'button';
            similar.addEventListener('click', () => {
                // Liking it is what makes For you go by it
                if (!likedSong(song)) like(song);
                if (genre) applySource('all');
                steer.push(song);
                void findAll();
            });
            choose.append(no, similar);
        }
        const cover = coverOf(song.art, song.title, 'sf-cover sf-big');
        likesOnDoubleClick(cover, cover, () => song);
        openPanel(song.mbid, song.title, [
            cover,
            el('h3', undefined, song.title),
            el('p', undefined, [song.artist, song.release].filter(Boolean).join(' · ')),
            el('p', 'sf-help', song.because ?? ''),
            choose,
            today,
            searchLinks(song)
        ]);
        void play(song).then(() => {
            // The next song's preview is looked up ahead, so that it plays without a pause
            const next = tab === 'you' && openKey === song.mbid ? after(song.mbid) : undefined;
            if (next) findPreview(next).catch(() => undefined);
        });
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
            const songs: Song[] = [];
            tracks.replaceChildren(
                ...found.map(track => {
                    const song: Song = {
                        mbid: `it:${String(track.id)}`,
                        title: track.title,
                        artist: track.artist,
                        release: release.title,
                        art: release.art,
                        ...forPlaylist()
                    };
                    previews.set(song.mbid, track.preview);
                    songs.push(song);
                    const item = el('li');
                    item.append(
                        el('span', undefined, track.title),
                        playButton(song),
                        likeButton(song, () => undefined)
                    );
                    likesOnDoubleClick(item, item, () => song);
                    return item;
                })
            );
            syncPlay();
            // Another cover may have been opened while the songs were on their way
            const first = songs.find(song => previews.get(song.mbid));
            if (first && openKey === key) void play(first);
        } catch {
            tracks.replaceChildren(el('li', 'sf-help', 'The songs could not be fetched.'));
        }
    }

    /** A cover shows its song or release in the panel. */
    function opens(card: HTMLButtonElement, show: () => void): HTMLButtonElement {
        card.addEventListener('click', () => {
            if (openKey !== card.dataset['key']) show();
        });
        return card;
    }

    /** A song's cover in a grid: a click shows it, a double click likes it. */
    function songCard(song: Candidate & { art: string }, asLiked: () => Song): HTMLButtonElement {
        const card = tile(song.title, song.artist, song.art, song.mbid);
        likesOnDoubleClick(card, card.querySelector('.sf-cover'), asLiked);
        return opens(card, () => {
            showSong(asLiked());
        });
    }

    // ---- for you ----------------------------------------------------------------------------

    /** The songs a source holds. */
    function sourceSongs(): Array<{ title: string; artist: string }> {
        const lists = library.playlists();
        if (prefs.source === 'liked') return prefs.liked;
        if (prefs.source === 'all') return [...lists.flatMap(p => p.tracks), ...prefs.liked];
        return lists.find(p => `pl:${p.id}` === prefs.source)?.tracks ?? [];
    }

    /** What a pick of songs is kept under. */
    const sampleKey = (): string => `${prefs.source}:${String(prefs.depth)}`;

    /** Some of the source's songs. A liked one has its id in the listening data; the others are still to be matched. */
    function seeds(): Seed[] {
        const { source, depth } = prefs;
        const likes = prefs.liked.filter(l => !l.mbid.startsWith('it:'));
        if (source === 'liked') return likes.slice(-depth);

        const lists = library.playlists().filter(p => source === 'all' || `pl:${p.id}` === source);
        // With everything chosen, each playlist has its say
        const share = Math.ceil(depth / Math.max(1, lists.length));
        const picked = sample(
            lists.flatMap(p => sample(p.tracks, share)),
            depth
        );
        return [...(source === 'all' ? likes.slice(-5) : []), ...picked];
    }

    /** Pins a song to the id the listening data goes by; null when it has none. */
    async function matchOf(song: Seed): Promise<Candidate | null> {
        const id = `${song.artist}\n${song.title}`;
        let match = matches.get(id);
        if (match === undefined) {
            match = await matchSong(song);
            matches.set(id, match);
        }
        return match;
    }

    /** Reads what listeners play beside a song, falling back on older data and then on similar artists. */
    async function readRecs(song: Candidate, style: Style): Promise<void> {
        const key = `${style}:${song.mbid}`;
        if (cache.has(key)) return;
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
    }

    const signatureOf = (wanted: readonly Candidate[]): string =>
        [sampleKey(), prefs.style, prefs.niche, ...wanted.map(s => s.mbid)].join();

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
              }).filter(r => !likedThen.has(songKey(r)) && !(prefs.discovery && ownArtists.has(leadArtist(r.artist))));

        if (start >= ranked.length) start = 0;
        refresh.hidden = !ranked.length;
        more.hidden = ranked.length <= start + shown;

        const named = (kind: 'all' | 'artists'): string =>
            picks
                .filter(p => stoodIn.get(`${prefs.style}:${p.seed.mbid}`) === kind && p.recs.length)
                .map(p => p.seed.title)
                .join(', ');
        renderNote(named);

        if (!ranked.length) {
            // Still reading: something may yet come
            if (busy && !genre) return;
            grid.replaceChildren(
                el(
                    'p',
                    'sf-help',
                    genre || picks.length
                        ? 'Nothing to show. Try other filters.'
                        : 'Nothing to go by yet. Import your playlists in the Playlists tab, or pick a genre above.'
                )
            );
            return;
        }
        // A song that stays keeps its card, so that its cover does not blink
        const before = new Map([...grid.children].map(card => [(card as HTMLElement).dataset['key'], card]));
        const cardOf = (r: Ranked): Element =>
            before.get(r.mbid) ?? songCard(r, () => asSong(ranked.find(now => now.mbid === r.mbid) ?? r));
        grid.replaceChildren(...ranked.slice(start, start + shown).map(cardOf));
        markCards();
        if (!busy) preloadCovers(ranked.slice(start + shown, start + shown + PAGE));
    }

    /** One short line on what the results go by; which songs fell short is in its tooltip. */
    function renderNote(named: (kind: 'all' | 'artists') => string): void {
        const used = picks.filter(p => p.recs.length).length;
        if (genre || !picks.length) {
            notes.replaceChildren();
            return;
        }
        const line = el('p', 'sf-help', `Based on ${String(used)} of your songs`);
        const none = picks.filter(p => !p.recs.length).map(p => p.seed.title);
        const details = [
            none.length ? `No listening data: ${none.join(', ')}` : '',
            named('artists') ? `Matched by similar artists: ${named('artists')}` : '',
            named('all') ? `Older listening data used: ${named('all')}` : ''
        ].filter(Boolean);
        if (details.length) {
            line.textContent += ' · ⓘ';
            line.title = details.join('\n');
        }
        notes.replaceChildren(line);
    }

    /** Covers come from a slow archive, so the next page's are fetched ahead, after what is on screen. */
    function preloadCovers(next: readonly Ranked[]): void {
        for (const { art } of next) {
            if (!art) continue;
            const image = new Image();
            image.referrerPolicy = 'no-referrer';
            image.setAttribute('fetchpriority', 'low');
            image.src = art;
        }
    }

    /** Takes over what has been read. What is already in the source, or liked for it, is not a find. */
    function settle(next: Pick[]): void {
        picks = next;
        const own = sourceSongs();
        const name = playlist()?.name;
        const taken = name ? prefs.liked.filter(l => l.from === name) : prefs.liked;
        likedThen = new Set([...own, ...taken].map(s => songKey({ ...s, mbid: '', release: '' })));
        ownArtists = new Set(own.map(s => leadArtist(s.artist)));
    }

    async function findAll(): Promise<void> {
        if (genre || busy) return;
        const source = sampleKey();
        const { style, niche } = prefs;
        const known = sampled.get(source);
        const base = known ?? seeds();
        const songs: Seed[] = [...base, ...steer];
        /** The songs that have an id, by their place in the list. */
        const pinned = new Map<number, Candidate>();
        songs.forEach((song, i) => {
            if ('mbid' in song) pinned.set(i, song);
        });
        const wanted = (end = songs.length): Candidate[] => {
            const found = songs.slice(0, end).flatMap((_, i) => pinned.get(i) ?? []);
            return [...new Map(found.map(song => [song.mbid, song])).values()];
        };
        const read = (): Pick[] => wanted().map(seed => ({ seed, recs: cache.get(`${style}:${seed.mbid}`) ?? [] }));
        if (pinned.size === songs.length && signatureOf(wanted()) === workedOut) {
            say('');
            renderResults();
            return;
        }
        busy = true;
        shown = PAGE;
        start = 0;
        notes.replaceChildren();
        refresh.hidden = true;
        const isCurrent = (): boolean => source === sampleKey() && style === prefs.style && !genre;

        let timer: number | undefined;
        /** Shows what there is so far, unless a song is open: the covers stay put then until all is read. */
        const showSome = (): void => {
            timer = undefined;
            if (!isCurrent() || openKey) return;
            settle(read());
            renderResults();
        };
        let failed = 0;
        let done = 0;
        // Asserted, because the lint does not see the assignment inside the callback below
        let cut = false as boolean;
        await pool(songs, AT_ONCE, async (song, i) => {
            // Something else was chosen: the rest are not needed
            if (!isCurrent()) {
                cut = true;
                return;
            }
            try {
                const seed = pinned.get(i) ?? (await matchOf(song));
                if (seed) {
                    pinned.set(i, seed);
                    await readRecs(seed, style);
                }
            } catch {
                failed++;
            }
            done++;
            if (!isCurrent()) return;
            say(`Reading what listeners play next… ${String(done)} of ${String(songs.length)}`);
            // Judging how well known a song is takes all of them
            if (!NICHE[niche]?.exponent) timer ??= window.setTimeout(showSome, SOON_MS);
        });
        window.clearTimeout(timer);
        const found = wanted(base.length);
        if (!known && !failed && !cut && found.length && !source.startsWith('liked:')) {
            if (!sampled.size) sampledAt = Date.now();
            sampled.set(source, found);
        }
        const signature = signatureOf(wanted());
        const next = read();
        // What did load is kept, so that only the rest is asked for next time
        keep();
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
        const stale = cut || source !== sampleKey() || style !== prefs.style;
        workedOut = failed || stale ? '' : signature;
        settle(next);
        // A genre was picked while this was on its way
        if (genre) return;
        // The choices changed meanwhile
        if (stale || niche !== prefs.niche) {
            workedOut = '';
            if (tab === 'you') void findAll();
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
        start = 0;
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

    // ---- new and liked ---------------------------------------------------------------

    /** The artists of the chosen playlist or the likes, otherwise of everything; the most frequent first. */
    function favourites(): string[] {
        const songs =
            prefs.source === 'liked'
                ? prefs.liked
                : playlist()
                  ? sourceSongs()
                  : [...library.playlists().flatMap(p => p.tracks), ...prefs.liked];
        const counts = new Map<string, { name: string; count: number }>();
        for (const { artist } of songs) {
            const name = artist.split(/\s+(?:feat\.?|ft\.?|featuring)\s+|,\s*/i)[0] ?? artist;
            const known = counts.get(leadArtist(name));
            if (known) known.count++;
            else counts.set(leadArtist(name), { name, count: 1 });
        }
        return [...counts.values()].sort((a, b) => b.count - a.count).map(a => a.name);
    }

    /** One row of covers that scrolls sideways, fading where there is more. */
    function shelf(title: string): { box: HTMLElement; row: HTMLElement; sync: () => void } {
        const box = el('div', 'sf-shelf');
        const row = el('div', 'sf-row');
        const sync = (): void => {
            row.classList.toggle('fade-left', row.scrollLeft > 2);
            row.classList.toggle('fade-right', row.scrollLeft + row.clientWidth < row.scrollWidth - 2);
        };
        row.addEventListener('scroll', sync, { passive: true });
        // A mouse wheel only goes up and down: it moves the row until the end, then the page again
        row.addEventListener(
            'wheel',
            event => {
                if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
                const end = row.scrollWidth - row.clientWidth - 1;
                if (event.deltaY > 0 ? row.scrollLeft >= end : row.scrollLeft <= 0) return;
                event.preventDefault();
                // Some browsers count the wheel in lines, not pixels
                row.scrollLeft += event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 40 : 1);
            },
            { passive: false }
        );
        new ResizeObserver(sync).observe(row);
        const head = el('div', 'sf-head');
        const arrows = el('div', 'sf-arrows');
        for (const [text, label, way] of [
            ['‹', 'back', -1],
            ['›', 'forward', 1]
        ] as const) {
            const button = el('button', 'sf-x', text);
            button.type = 'button';
            button.setAttribute('aria-label', `Scroll ${title} ${label}`);
            button.addEventListener('click', () => {
                row.scrollBy({ left: way * row.clientWidth * 0.8, behavior: scrollBehavior() });
            });
            arrows.append(button);
        }
        head.append(el('h2', undefined, title), arrows);
        box.append(head, row);
        return { box, row, sync };
    }

    async function loadReleases(): Promise<void> {
        const run = ++releaseRun;
        const note = req('#sf-new-status', view);
        const artists = favourites();
        releaseGrid.replaceChildren();
        if (!artists.length) {
            note.textContent = 'Add your music first: this shows what your artists have released.';
            return;
        }
        const name = playlist()?.name;
        const whose = `the ${String(artists.length)} artists in ${name ? `“${name}”` : 'your music'}`;
        const releaseCard = (release: Release): HTMLButtonElement =>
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
            );
        const isSingle = (r: Release): boolean => r.tracks === 1 || / - Single$/i.test(r.title);
        const singles = shelf('Singles');
        const albums = shelf('Albums and EPs');
        releaseGrid.append(singles.box, albums.box);
        singles.box.hidden = albums.box.hidden = true;
        let shownCount = 0;
        /** Covers are kept and new ones slotted in, so that a row being scrolled is not rebuilt. */
        const cards = new Map<number, HTMLButtonElement>();
        let found = 0;
        const wanted = (): boolean => run === releaseRun && tab === 'new';
        const complete = await newReleases(artists, wanted, (releases, checked) => {
            if (run !== releaseRun) return;
            found = releases.length;
            note.textContent = `Checked ${String(checked)} of ${String(artists.length)} artists. Apple answers only a few a minute.`;
            // Redrawn only when there is something new, so the rows stay put
            if (releases.length === shownCount) return;
            shownCount = releases.length;
            for (const [part, group] of [
                [singles, releases.filter(isSingle)],
                [albums, releases.filter(r => !isSingle(r))]
            ] as const) {
                part.box.hidden = !group.length;
                group.forEach((release, i) => {
                    const card = cards.get(release.id) ?? releaseCard(release);
                    cards.set(release.id, card);
                    const there = part.row.children[i] ?? null;
                    if (there !== card) part.row.insertBefore(card, there);
                });
                part.sync();
            }
            markCards();
        });
        if (!wanted()) return;
        if (!complete) note.textContent = 'Apple stopped answering. Open this tab again in a minute for the rest.';
        else
            note.textContent = found
                ? `Released in the past year by ${whose}.`
                : `Nothing released in the past year by ${whose}.`;
    }

    const listed = (): Liked[] =>
        prefs.liked
            .filter(l =>
                when.value === 'all'
                    ? true
                    : when.value === 'today'
                      ? isToday(l.at)
                      : `from:${l.from ?? ''}` === when.value
            )
            .sort((a, b) => b.at - a.at);

    /** A choice for every playlist that songs have been liked for. */
    function fillWhen(): void {
        const picked = when.value;
        const current = playlist()?.name;
        const names = [
            ...new Set([...(current ? [current] : []), ...prefs.liked.flatMap(l => (l.from ? [l.from] : []))])
        ].sort();
        when.replaceChildren(
            new Option('Liked today', 'today'),
            new Option('All liked', 'all'),
            ...names.map(name => new Option(`For ${name}`, `from:${name}`))
        );
        when.value = picked;
        if (!when.value) when.value = 'today';
    }

    /** The playlist all these songs were liked for, when it is one and still here. */
    function targetOf(songs: readonly Liked[]): string | undefined {
        const names = new Set(songs.map(s => s.from));
        const [name] = names;
        return names.size === 1 && library.playlists().some(p => p.name === name) ? name : undefined;
    }

    function renderLiked(): void {
        fillWhen();
        const songs = listed();
        const target = targetOf(songs);
        undo.hidden = !prefs.moved;
        if (prefs.moved)
            undo.textContent = `Undo adding ${String(prefs.moved.liked.length)} to “${prefs.moved.playlist}”`;
        likedStatus.textContent = target
            ? `Copy the links and paste them into “${target}” in the Spotify desktop app (Ctrl+V). They are added to it here too, and leave Liked.`
            : 'Copy the links and paste them into a playlist in the Spotify desktop app (Ctrl+V). Show one playlist’s likes to add them to it here too.';
        likedGrid.replaceChildren(
            ...(songs.length
                ? songs.map(song => songCard(song, () => song))
                : [el('p', 'sf-help', when.value === 'today' ? 'Nothing liked today yet.' : 'Nothing liked here yet.')])
        );
        markCards();
    }

    // ---- tabs and filters -------------------------------------------------------------------

    function fillSources(): void {
        const group = (label: string, options: HTMLOptionElement[]): HTMLOptGroupElement => {
            const g = el('optgroup');
            g.label = label;
            g.append(...options);
            return g;
        };
        const lists = library.playlists();
        sourceBox.replaceChildren(
            new Option('All my music', 'all'),
            new Option('My liked songs', 'liked'),
            ...(lists.length
                ? [
                      group(
                          'Playlists',
                          lists.map(p => new Option(p.name, `pl:${p.id}`))
                      )
                  ]
                : []),
            group(
                'Genres',
                GENRES.map(g => new Option(g, `genre:${g}`))
            )
        );
        sourceBox.value = prefs.source;
        // The playlist it went by is gone
        if (!sourceBox.value) {
            sourceBox.value = 'all';
            prefs.source = 'all';
        }
        genre = prefs.source.startsWith('genre:') ? prefs.source.slice(6) : '';
    }

    /** The playlists beside every tab: the chosen one is what For you goes by. */
    function renderSide(): void {
        const wanted = sideSearch.value.trim().toLowerCase();
        const rows = [
            { source: 'all', name: 'All my music', about: '' },
            { source: 'liked', name: 'My liked songs', about: `${String(prefs.liked.length)} songs` },
            ...library.playlists().map(p => ({
                source: `pl:${p.id}`,
                name: p.name,
                about: `${String(p.tracks.length)} songs`
            }))
        ].filter(row => row.name.toLowerCase().includes(wanted));
        sideList.replaceChildren(
            ...rows.map(row => {
                const button = el('button', 'sf-playlist');
                button.type = 'button';
                button.setAttribute('aria-pressed', String(row.source === prefs.source));
                const about = el('span', undefined, row.about);
                const likes = row.source.startsWith('pl:') ? prefs.liked.filter(l => l.from === row.name).length : 0;
                if (likes) about.prepend(`${String(likes)} `, el('b', 'sf-heart', '♥'), ' · ');
                button.append(el('strong', undefined, row.name), about);
                button.addEventListener('click', () => {
                    applySource(row.source);
                });
                const item = el('li');
                item.append(button);
                return item;
            })
        );
    }
    sideSearch.addEventListener('input', renderSide);

    function applySource(source: string): void {
        prefs.source = source;
        savePrefs(prefs);
        steer = [];
        fillSources();
        say('');
        grid.replaceChildren();
        notes.replaceChildren();
        refresh.hidden = true;
        renderSide();
        // For you is only worked out once it is on screen
        if (tab === 'liked') showLikes();
        else if (tab === 'new') void loadReleases();
        else if (tab !== 'you') return;
        else if (genre) void discover(genre);
        else void findAll();
    }

    /** The Liked tab on the chosen playlist, or on everything when none is. */
    function showLikes(): void {
        const name = playlist()?.name;
        fillWhen();
        when.value = name ? `from:${name}` : 'all';
        renderLiked();
    }

    const library = initLibrary(view, {
        sorted: () => {
            renderSide();
            fillSources();
        },
        open: id => {
            showTab('you');
            applySource(`pl:${id}`);
        },
        changed: () => {
            sampled.clear();
            keep();
            workedOut = '';
            fillSources();
            renderSide();
        }
    });

    function showTab(next: string): void {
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
        else if (next === 'liked') showLikes();
    }
    for (const button of tabs) {
        button.addEventListener('click', () => {
            showTab(button.dataset['section'] ?? 'you');
        });
    }

    sourceBox.addEventListener('change', () => {
        applySource(sourceBox.value);
    });
    nicheBox.append(...NICHE.map((n, i) => new Option(n.label, String(i))));
    nicheBox.value = String(prefs.niche);
    styleBox.append(...Object.entries(STYLES).map(([id, s]) => new Option(s.label, id)));
    styleBox.value = prefs.style;
    perArtist.value = String(prefs.perArtist);
    depthBox.value = String(prefs.depth);
    discovery.value = prefs.discovery ? 'new' : 'any';

    for (const box of [depthBox, nicheBox, styleBox, perArtist, discovery]) {
        box.addEventListener('change', () => {
            prefs.depth = Number(depthBox.value);
            prefs.niche = Number(nicheBox.value);
            prefs.style = styleBox.value as Style;
            prefs.perArtist = Number(perArtist.value);
            prefs.discovery = discovery.value === 'new';
            savePrefs(prefs);
            shown = PAGE;
            start = 0;
            if (genre && box === nicheBox) void discover(genre);
            else if (genre) renderResults();
            else void findAll();
        });
    }

    more.addEventListener('click', () => {
        shown += PAGE;
        renderResults();
    });
    // The next songs in the ranking, round to the top again after the last. Nothing is hidden
    refresh.addEventListener('click', () => {
        if (genre) {
            void discover(genre);
            return;
        }
        // Too few to move on: the same ones in another order
        if (ranked.length <= PAGE) {
            const mixed = [...grid.children].map(card => ({ card, at: Math.random() })).sort((a, b) => a.at - b.at);
            grid.replaceChildren(...mixed.map(m => m.card));
        } else {
            start += PAGE;
            shown = PAGE;
            renderResults();
        }
        grid.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' });
    });

    when.addEventListener('change', renderLiked);

    req('#sf-spotify', view).addEventListener('click', () => {
        const songs = listed();
        // Not looked up yet, when the page was closed before the answer came
        for (const song of songs) if (song.spotify === undefined && !resolving.has(song.mbid)) lookUp(song);
        if (songs.some(s => resolving.has(s.mbid))) {
            likedStatus.textContent = 'Still finding your songs on Spotify: try again in a moment.';
            return;
        }
        const found = songs.filter(s => s.spotify);
        if (!found.length) {
            likedStatus.textContent = 'No Spotify links for these songs.';
            return;
        }
        const target = targetOf(songs);
        const links = found.map(s => `https://open.spotify.com/track/${s.spotify ?? ''}`);
        void writeClipboard(links.join('\n')).then(copied => {
            if (!copied) {
                likedStatus.textContent = 'Copy failed: nothing was changed.';
                return;
            }
            const missing = songs.length - found.length;
            const rest = missing ? ` ${String(missing)} not found on Spotify stayed in Liked.` : '';
            const tracks = found.map(s => ({
                title: s.title,
                artist: s.artist,
                album: s.release,
                spotify: s.spotify ?? ''
            }));
            const added = target ? library.add(target, tracks) : null;
            if (!target || !added) {
                likedStatus.textContent = `Copied ${String(found.length)} Spotify links.${missing ? ` ${String(missing)} not found on Spotify.` : ''}`;
                return;
            }
            prefs.liked = prefs.liked.filter(l => !found.includes(l));
            prefs.moved = { playlist: target, liked: found, added };
            savePrefs(prefs);
            renderLiked();
            renderSide();
            likedStatus.textContent = `Copied ${String(found.length)} links and added them to “${target}”. Paste them in Spotify with Ctrl+V.${rest}`;
        });
    });
    undo.addEventListener('click', () => {
        const moved = prefs.moved;
        if (!moved) return;
        // A playlist removed since then only gets its likes back
        const there = library.playlists().some(p => p.name === moved.playlist);
        if (there && !library.remove(moved.playlist, moved.added)) {
            likedStatus.textContent = 'This browser could not save the playlist: nothing was changed.';
            return;
        }
        const back = moved.liked.filter(m => !prefs.liked.some(l => songKey(l) === songKey(m) && l.from === m.from));
        prefs.liked.push(...back);
        prefs.moved = null;
        savePrefs(prefs);
        renderLiked();
        renderSide();
        likedStatus.textContent = `Back in Liked. If you already pasted them into Spotify, remove them there too.`;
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
        prefs.liked = prefs.liked.filter(l => !songs.has(l));
        savePrefs(prefs);
        renderLiked();
        renderSide();
    });

    // Saved in another tab: without its likes, the next save here would undo them.
    // Each tab keeps its own filters
    window.addEventListener('storage', e => {
        if (e.key !== STORAGE_KEY) return;
        const { liked, hidden, moved } = loadPrefs();
        Object.assign(prefs, { liked, hidden, moved });
        renderSide();
        if (tab === 'liked') renderLiked();
        else markCards();
        for (const part of panel.querySelectorAll('.sf-like, .sf-today')) part.dispatchEvent(new Event('sf-sync'));
    });

    fillSources();
    renderSide();
    emptyPanel();
    if (genre) void discover(genre);
    else void restored.then(findAll);
}
