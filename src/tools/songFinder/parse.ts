// Turns whatever the user pastes or drops (names, links, exports) into songs to look up.

export interface Query {
    artist: string;
    title: string;
}

/** Each seed costs three requests, so the list stays small. */
export const MAX_SEEDS = 30;

const NOISE =
    /\s*[([][^)\]]*\b(official|video|audio|lyrics?|lyric video|visuali[sz]er|hd|hq|4k|remaster(?:ed)?|music video)\b[^)\]]*[)\]]/gi;

const cleanTitle = (text: string): string => text.replace(NOISE, '').replace(/\s+/g, ' ').trim();

/** "Artist - Title", "Title by Artist", or just a title. */
export function parseLine(line: string): Query | null {
    const text = cleanTitle(line.replace(/^\s*(?:\d+[.)]|[-*•])\s+/, ''));
    if (!text) return null;
    const dash = /^(.+?)\s+[-–—]\s+(.+)$/.exec(text);
    if (dash?.[1] && dash[2]) return { artist: dash[1].trim(), title: dash[2].trim() };
    const by = /^(.+?)\s+by\s+(.+)$/i.exec(text);
    if (by?.[1] && by[2]) return { artist: by[2].trim(), title: by[1].trim() };
    return { artist: '', title: text };
}

export type LinkKind = 'youtube' | 'spotify' | 'collection' | 'other';

/** Which kind of link a line is, or null when it is not a link. */
export function linkKind(line: string): LinkKind | null {
    const text = line.trim();
    if (!/^https?:\/\//i.test(text)) return null;
    if (/(?:youtu\.be\/|youtube\.com\/(?:shorts\/|watch\?(?:[^#]*&)?v=))/i.test(text)) return 'youtube';
    if (/open\.spotify\.com\/(?:intl-[\w-]+\/)?track\//i.test(text)) return 'spotify';
    if (
        /(?:open\.spotify\.com\/|[?&]list=|youtube\.com\/playlist|music\.youtube\.com\/(?:playlist|browse))/i.test(text)
    )
        return 'collection';
    return 'other';
}

/** A YouTube title is usually "Artist - Song"; auto-generated "- Topic" channels name the artist exactly. */
export function fromYouTube(title: string, channel: string): Query {
    const parsed = parseLine(title);
    if (parsed?.artist) return parsed;
    const artist = channel.replace(/\s*-\s*Topic$|VEVO$|\s*Official$/i, '').trim();
    return { artist, title: parsed?.title ?? title };
}

/** Quote-aware CSV into rows; enough for playlist exports. */
function parseCsv(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
        const ch = text.charAt(i);
        if (quoted) {
            if (ch === '"' && text[i + 1] === '"') {
                cell += '"';
                i++;
            } else if (ch === '"') quoted = false;
            else cell += ch;
        } else if (ch === '"') quoted = true;
        else if (ch === ',') {
            row.push(cell);
            cell = '';
        } else if (ch === '\n' || ch === '\r') {
            if (ch === '\r' && text[i + 1] === '\n') i++;
            row.push(cell);
            cell = '';
            if (row.some(c => c.trim())) rows.push(row);
            row = [];
        } else cell += ch;
    }
    row.push(cell);
    if (row.some(c => c.trim())) rows.push(row);
    return rows;
}

const firstArtist = (names: string): string => names.split(/;|,\s(?=[A-Z])/)[0]?.trim() ?? '';

interface History {
    track: string;
    artist: string;
    played: number;
}

/** Spotify's data download: its streaming history, as a list of plays. */
export function fromHistory(plays: unknown[]): Query[] {
    const counts = new Map<string, History>();
    for (const play of plays) {
        if (typeof play !== 'object' || play === null) continue;
        const p = play as Record<string, unknown>;
        const track = p['master_metadata_track_name'] ?? p['trackName'];
        const artist = p['master_metadata_album_artist_name'] ?? p['artistName'];
        const ms = p['ms_played'] ?? p['msPlayed'];
        // A skipped song says nothing about taste
        if (typeof track !== 'string' || typeof artist !== 'string' || (typeof ms === 'number' && ms < 30000)) continue;
        const key = `${artist}\u0000${track}`;
        const seen = counts.get(key);
        if (seen) seen.played++;
        else counts.set(key, { track, artist, played: 1 });
    }
    return [...counts.values()]
        .sort((a, b) => b.played - a.played)
        .slice(0, MAX_SEEDS)
        .map(h => ({ artist: h.artist, title: h.track }));
}

/** A file's songs: a Spotify history download (JSON), a playlist export (CSV), or plain lines. */
export function parseFile(text: string): Query[] {
    const body = text.replace(/^\uFEFF/, '').trim();
    if (body.startsWith('[') || body.startsWith('{')) {
        try {
            const data: unknown = JSON.parse(body);
            return Array.isArray(data) ? fromHistory(data) : [];
        } catch {
            return [];
        }
    }
    const first = body.split(/\r?\n/, 1)[0] ?? '';
    if (first.includes(',') && /(track|song|title|name)/i.test(first) && /artist/i.test(first)) {
        const [header = [], ...rows] = parseCsv(body);
        const track = header.findIndex(h => /^(track name|track|song|title|name)$/i.test(h.trim()));
        const artist = header.findIndex(h => /artist/i.test(h));
        if (track < 0 || artist < 0) return [];
        return rows
            .map(r => ({ artist: firstArtist(r[artist] ?? ''), title: (r[track] ?? '').trim() }))
            .filter(q => q.title && q.artist)
            .slice(0, MAX_SEEDS);
    }
    return body
        .split(/\r?\n/)
        .map(parseLine)
        .filter((q): q is Query => q !== null)
        .slice(0, MAX_SEEDS);
}
