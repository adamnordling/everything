// Turns Spotify playlist exports (Exportify's CSV files, one or a zip of all) into playlists.

export interface Query {
    artist: string;
    title: string;
}

export interface Track {
    title: string;
    artist: string;
    album: string;
    /** Spotify track id, or '' for a local file. */
    spotify: string;
}

export interface Playlist {
    id: string;
    name: string;
    /** When its first and latest songs were added, which is as near to its age as an export tells. */
    created: number;
    updated: number;
    tracks: Track[];
}

/** What one zip may hold, so that a crafted one cannot fill the memory. */
const MAX_ENTRY_BYTES = 20 * 1024 * 1024;
const MAX_TOTAL_BYTES = 100 * 1024 * 1024;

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

/** Null when the file is not a playlist export or holds no songs. */
export function parsePlaylist(fileName: string, text: string, now = Date.now()): Playlist | null {
    const [header = [], ...rows] = parseCsv(text.replace(/^\uFEFF/, ''));
    const column = (pattern: RegExp): number => header.findIndex(h => pattern.test(h.trim()));
    const title = column(/^(track name|track|song|title|name)$/i);
    const artist = column(/^artist( name(\(s\))?)?$/i);
    if (title < 0 || artist < 0) return null;
    const album = column(/^album( name)?$/i);
    const uri = column(/^(track uri|spotify uri|uri)$/i);
    const added = column(/^added at$/i);

    const dates: number[] = [];
    const tracks = rows.flatMap(row => {
        const name = row[title]?.trim() ?? '';
        const by = firstArtist(row[artist] ?? '');
        if (!name || !by) return [];
        const at = Date.parse(row[added] ?? '');
        // Spotify dates songs added before 2013 to 1970
        if (at > Date.parse('2006-01-01')) dates.push(at);
        const spotify = /^spotify:track:(\w+)$/.exec(row[uri] ?? '')?.[1] ?? '';
        return [{ title: name, artist: by, album: row[album]?.trim() ?? '', spotify }];
    });
    if (!tracks.length) return null;

    const base = fileName.replace(/^.*\//, '').replace(/\.csv$/i, '');
    const name = base.replace(/_/g, ' ').trim() || 'Playlist';
    dates.sort((a, b) => a - b);
    return {
        id: name.toLowerCase(),
        name,
        created: dates[0] ?? now,
        updated: dates[dates.length - 1] ?? now,
        tracks
    };
}

/** The CSV files inside a zip, as Exportify's "Export All" makes. */
export async function unzipCsv(buffer: ArrayBuffer): Promise<Array<{ name: string; text: string }>> {
    const view = new DataView(buffer);
    // The list of files is found from the record at the very end
    let end = buffer.byteLength - 22;
    while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0) throw new Error('Not a zip file');

    const files: Array<{ name: string; text: string }> = [];
    let at = view.getUint32(end + 16, true);
    let total = 0;
    for (let i = view.getUint16(end + 10, true); i > 0; i--) {
        if (view.getUint32(at, true) !== 0x02014b50) throw new Error('Damaged zip file');
        const method = view.getUint16(at + 10, true);
        const packed = view.getUint32(at + 20, true);
        const size = view.getUint32(at + 24, true);
        const nameLength = view.getUint16(at + 28, true);
        const local = view.getUint32(at + 42, true);
        const name = new TextDecoder().decode(new Uint8Array(buffer, at + 46, nameLength));
        at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);

        if (!/\.csv$/i.test(name) || (method !== 0 && method !== 8)) continue;
        total += size;
        if (size > MAX_ENTRY_BYTES || total > MAX_TOTAL_BYTES) throw new Error('The zip is too large');
        const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
        const bytes = new Uint8Array(buffer, start, packed);
        const stream = new Blob([bytes]).stream();
        const plain = method === 8 ? stream.pipeThrough(new DecompressionStream('deflate-raw')) : stream;
        files.push({ name, text: await new Response(plain).text() });
    }
    return files;
}
