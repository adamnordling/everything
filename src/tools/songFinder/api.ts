// Public, key-free sources: ListenBrainz labs (matching and "listeners also play"), plus the oEmbed
// endpoints Spotify and YouTube publish for links.
import { remember } from '../../core/remember';
import type { Query } from './parse';

const LABS = 'https://labs.api.listenbrainz.org';

/** What "similar" is measured over: how many days of listening sessions the data covers. */
export const STYLES = {
    all: {
        label: 'All time',
        algorithm: 'session_based_days_9000_session_300_contribution_5_threshold_15_limit_50_skip_30'
    },
    years: {
        label: 'Last few years',
        algorithm:
            'session_based_days_1500_session_300_contribution_5_threshold_15_limit_50_skip_30_top_n_listeners_1000'
    },
    recent: {
        label: 'Last 6 months',
        algorithm: 'session_based_days_180_session_300_contribution_5_threshold_15_limit_50_skip_30'
    }
} as const;
export type Style = keyof typeof STYLES;

export interface Candidate {
    mbid: string;
    title: string;
    artist: string;
    release: string;
    /** Spotify track id, when MusicBrainz already links one. */
    spotify?: string;
}

export interface Recommendation extends Candidate {
    score: number;
    art: string;
}

const askJson = async (url: string): Promise<unknown> => {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`Request failed (${String(res.status)})`);
    return res.json();
};

/** Songs and what is played beside them do not change within a visit. */
const getJson = remember(60 * 60_000, askJson);

const rows = (data: unknown): Array<Record<string, unknown>> =>
    Array.isArray(data) ? data.filter((r): r is Record<string, unknown> => typeof r === 'object' && r !== null) : [];

const str = (value: unknown): string => (typeof value === 'string' ? value : '');

/** Runs `fn` over `items`, a few at a time, keeping the order of the results. */
export async function pool<T, R>(items: T[], size: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
    const out: R[] = new Array<R>(items.length);
    let next = 0;
    const worker = async (): Promise<void> => {
        while (next < items.length) {
            const i = next++;
            out[i] = await fn(items[i] as T, i);
        }
    };
    await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker));
    return out;
}

/** Lowercase, accent-free, letters and digits of any script only, so "Nights (Remastered)" and "nights" can match. */
export function normalise(text: string): string {
    return (
        text
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .toLowerCase()
            .replace(/\(.*?\)|\[.*?\]/g, '')
            // Marks stay: in Japanese, Hindi and others they tell letters apart
            .replace(/[^\p{L}\p{M}\p{N}]+/gu, '')
    );
}

/** The lead artist of "A feat. B", "A & B" or "A, B". */
export const leadArtist = (credit: string): string =>
    normalise(credit.split(/\s+(?:feat\.?|ft\.?|featuring|with|&|x)\s+|,\s*/i)[0] ?? credit);

/** The listener's storefront, so songs only sold in their country (a Swedish band, say) turn up. */
const storefront = (): string => (navigator.language.split('-')[1] ?? 'US').toUpperCase();

async function itunes(term: string, country: string): Promise<Array<Record<string, unknown>>> {
    const url = `https://itunes.apple.com/search?media=music&entity=song&limit=10&country=${country}&term=${encodeURIComponent(term)}`;
    return rows(record(await getJson(url))['results']);
}

/** Pins an iTunes hit to a MusicBrainz recording, which is what the listening data is keyed on. */
async function toCandidate(hit: Record<string, unknown>): Promise<Candidate | null> {
    const params = new URLSearchParams({
        artist_credit_name: str(hit['artistName']),
        recording_name: str(hit['trackName'])
    });
    const match = rows(await getJson(`${LABS}/acr-lookup/json?${params.toString()}`))[0];
    const mbid = str(match?.['recording_mbid']);
    if (!mbid) return null;
    return {
        mbid,
        title: str(match?.['recording_name']) || str(hit['trackName']),
        artist: str(match?.['artist_credit_name']) || str(hit['artistName']),
        release: str(match?.['release_name']) || str(hit['collectionName'])
    };
}

/** Best matches for a name, closest first. A title alone is ambiguous, so several come back. */
export async function findSongs(query: Query): Promise<Candidate[]> {
    const text = `${query.artist} ${query.title}`.trim();
    const wantTitle = normalise(query.title);
    const wantArtist = leadArtist(query.artist);
    // With no artist given, the text may be an artist's name ("kent")
    const closeness = (c: Candidate): number =>
        (normalise(c.title) === wantTitle ? 2 : 0) +
        (wantArtist ? (leadArtist(c.artist) === wantArtist ? 2 : 0) : leadArtist(c.artist) === wantTitle ? 2 : 0);

    const found: Candidate[] = rows(
        await getJson(`${LABS}/recording-search/json?query=${encodeURIComponent(text)}`)
    ).map(r => ({
        mbid: str(r['recording_mbid']),
        title: str(r['recording_name']),
        artist: str(r['artist_credit_name']),
        release: str(r['release_name'])
    }));
    // Exact name and artist already: no need to ask a second source. Otherwise a catalogue
    // search, which ranks by popularity, settles what a short or ambiguous name means.
    const sure = wantArtist && found.some(c => closeness(c) === 4);
    if (!sure) {
        const hits = await itunes(text, storefront()).catch(() => []);
        const seenHit = new Set<string>();
        const top = hits
            .filter(h => {
                const key = `${leadArtist(str(h['artistName']))}|${normalise(str(h['trackName']))}`;
                if (seenHit.has(key)) return false;
                seenHit.add(key);
                return true;
            })
            .slice(0, 5);
        const resolved = await Promise.all(top.map(h => toCandidate(h).catch(() => null)));
        found.unshift(...resolved.filter((c): c is Candidate => c !== null));
    }

    const seen = new Set<string>();
    return found
        .filter(c => c.mbid && c.title)
        .map((c, i) => ({ c, i }))
        .sort((a, b) => closeness(b.c) - closeness(a.c) || a.i - b.i)
        .map(({ c }) => c)
        .filter(c => {
            const key = `${leadArtist(c.artist)}|${normalise(c.title)}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        })
        .slice(0, 6);
}

const artUrl = (release: string, id: number): string =>
    release && id ? `https://archive.org/download/mbid-${release}/mbid-${release}-${String(id)}_thumb250.jpg` : '';

/** Songs that people who play this one also play, with how strongly. */
export async function similarSongs(mbid: string, style: Style): Promise<Recommendation[]> {
    const url = `${LABS}/similar-recordings/json?recording_mbids=${mbid}&algorithm=${STYLES[style].algorithm}`;
    return rows(await getJson(url))
        .map(r => ({
            mbid: str(r['recording_mbid']),
            title: str(r['recording_name']),
            artist: str(r['artist_credit_name']),
            release: str(r['release_name']),
            score: typeof r['score'] === 'number' ? r['score'] : 0,
            art: artUrl(str(r['caa_release_mbid']), typeof r['caa_id'] === 'number' ? r['caa_id'] : 0)
        }))
        .filter(r => r.mbid && r.title);
}

/** The MusicBrainz id of a song's artist, which the similar-artist data is keyed on. */
async function artistId(song: Candidate): Promise<string> {
    const url = `${LABS}/acr-lookup/json?artist_credit_name=${encodeURIComponent(song.artist)}&recording_name=${encodeURIComponent(song.title)}`;
    const ids = rows(await getJson(url))[0]?.['artist_mbids'];
    return Array.isArray(ids) ? str(ids[0]) : '';
}

/** How much to favour lesser-known songs, and how far up the popularity ladder a genre pick may come from (100 = anywhere). */
export const NICHE = [
    { label: 'Anything', exponent: 0, ceiling: 100 },
    { label: 'Less known', exponent: 0.3, ceiling: 60 },
    { label: 'Hidden gems', exponent: 0.6, ceiling: 25 }
] as const;

export const GENRES = [
    'Shoegaze',
    'Dream pop',
    'Lo-fi',
    'Phonk',
    'Vaporwave',
    'City pop',
    'Synthwave',
    'Post-punk',
    'Indie rock',
    'Hip hop',
    'R&B',
    'Jazz',
    'Ambient',
    'Drum and bass',
    'Metal',
    'Folk'
];

/** Total plays on ListenBrainz per song: a rough measure of how well known it is. */
export async function popularity(mbids: string[]): Promise<Map<string, number>> {
    const found = new Map<string, number>();
    const chunks: string[][] = [];
    for (let i = 0; i < mbids.length; i += 100) chunks.push(mbids.slice(i, i + 100));
    await pool(chunks, 3, async chunk => {
        const res = await fetch('https://api.listenbrainz.org/1/popularity/recording', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ recording_mbids: chunk }),
            signal: AbortSignal.timeout(15000)
        });
        if (!res.ok) throw new Error(`Request failed (${String(res.status)})`);
        for (const r of rows(await res.json())) {
            if (typeof r['total_listen_count'] === 'number')
                found.set(str(r['recording_mbid']), r['total_listen_count']);
        }
    });
    return found;
}

const record = (value: unknown): Record<string, unknown> =>
    typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};

/** Title, artist, cover and Spotify link for a list of song ids. */
async function describe(ids: string[]): Promise<Recommendation[]> {
    if (!ids.length) return [];
    const meta = record(
        await getJson(
            `https://api.listenbrainz.org/1/metadata/recording/?inc=artist%20release&recording_mbids=${ids.join(',')}`
        )
    );
    return ids.flatMap(id => {
        const m = record(meta[id]);
        const recording = record(m['recording']);
        const release = record(m['release']);
        const title = str(recording['name']);
        if (!title) return [];
        const spotify = rows(recording['url_rels'])
            .map(u => /open\.spotify\.com\/track\/(\w+)/.exec(str(u['url']))?.[1])
            .find(Boolean);
        return [
            {
                mbid: id,
                title,
                artist: str(record(m['artist'])['name']),
                release: str(release['name']),
                score: 0,
                art: artUrl(
                    str(release['caa_release_mbid']),
                    typeof release['caa_id'] === 'number' ? release['caa_id'] : 0
                ),
                ...(spotify ? { spotify } : {})
            }
        ];
    });
}

/** Random songs tagged with a genre, from the lower `ceiling` percent of the popularity range. */
export async function genreSongs(tag: string, ceiling: number): Promise<Recommendation[]> {
    const radio = rows(
        // Asked anew each time, since every answer is a different pick
        await askJson(
            `https://api.listenbrainz.org/1/lb-radio/tags?operator=OR&pop_begin=0&pop_end=${String(ceiling)}&count=30&tag=${encodeURIComponent(tag.toLowerCase())}`
        )
    );
    return describe([...new Set(radio.map(r => str(r['recording_mbid'])).filter(Boolean))]);
}

/**
 * Songs by artists similar to this song's artist. Artist data is far more common than data for
 * one song, so this covers songs the listening sessions have never seen. Ranked below real matches.
 */
export async function artistSongs(song: Candidate): Promise<Recommendation[]> {
    const id = await artistId(song);
    if (!id) return [];
    const radio = record(
        await getJson(
            `https://api.listenbrainz.org/1/lb-radio/artist/${id}?mode=easy&max_similar_artists=12&max_recordings_per_artist=4&pop_begin=0&pop_end=100`
        )
    );
    const ids = [
        ...new Set(Object.values(radio).flatMap(list => rows(list).map(r => str(r['recording_mbid']))))
    ].filter(Boolean);
    return (await describe(ids.slice(0, 60))).map(r => ({ ...r, score: 0.5 }));
}

const spotifyLive = (id: string): Promise<boolean> =>
    fetch(`https://open.spotify.com/oembed?url=https://open.spotify.com/track/${id}`, {
        signal: AbortSignal.timeout(10000)
    }).then(
        res => res.ok,
        () => false
    );

/** The Spotify track id for a song, or '' when Spotify has no match. */
export async function spotifyId(song: Candidate): Promise<string> {
    if (song.spotify && (await spotifyLive(song.spotify))) return song.spotify;
    const params = new URLSearchParams({
        artist_name: song.artist,
        track_name: song.title,
        release_name: song.release
    });
    const ids = rows(await getJson(`${LABS}/spotify-id-from-metadata/json?${params.toString()}`))[0]?.[
        'spotify_track_ids'
    ];
    // The database can hold ids Spotify has since removed, which open as "page not found"
    for (const id of Array.isArray(ids) ? ids.slice(0, 3) : []) {
        if (await spotifyLive(str(id))) return str(id);
    }
    return '';
}

/**
 * A 30-second sample from the iTunes catalogue, only when the match is clearly the same song.
 * Throws when a catalogue did not answer, since '' means that there is none.
 */
export async function previewUrl(song: Candidate): Promise<string> {
    // "Song - 2011 Remaster" is the same song as "Song"
    const core = (t: string): string => normalise(t.replace(/\s+-\s+.*$/, ''));
    const title = core(song.title);
    const artist = leadArtist(song.artist);
    const sameArtist = (name: string): boolean => {
        const other = leadArtist(name);
        return (
            other === artist ||
            (Math.min(other.length, artist.length) >= 3 && (other.includes(artist) || artist.includes(other)))
        );
    };
    const failures: unknown[] = [];
    for (const country of new Set([storefront(), 'US'])) {
        const found = await itunes(`${song.artist} ${song.title}`, country).catch((err: unknown) => {
            failures.push(err);
            return [];
        });
        const hit = found.find(
            r => str(r['previewUrl']) && core(str(r['trackName'])) === title && sameArtist(str(r['artistName']))
        );
        if (hit) return str(hit['previewUrl']);
    }
    if (failures.length > 0) throw new Error('A catalogue did not answer');
    return '';
}

/** A song's title (and channel or artist) from a Spotify or YouTube link. */
export async function fromLink(url: string, kind: 'spotify' | 'youtube'): Promise<{ title: string; author: string }> {
    const endpoint =
        kind === 'spotify'
            ? `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`
            : `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`;
    const data = await getJson(endpoint);
    const record = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
    return { title: str(record['title']), author: str(record['author_name']) };
}
