/** What was last added to SVT Play, from the endpoint its own site uses. It is not a promised API. */

export interface Release {
    title: string;
    episode: string;
    url: string;
    added: number | null;
}

const QUERY = `{selectionById(id:"latest_start"){items{heading subHeading item{
    ... on Episode{validFrom urls{svtplay}}
    ... on Single{validFrom urls{svtplay}}
    ... on Clip{validFrom urls{svtplay}}
}}}}`;

/** Keeps the entries of an answer that have a title and a page on SVT Play, in the order given. */
export function readReleases(data: unknown): Release[] {
    const items = (data as { data?: { selectionById?: { items?: unknown } | null } } | null)?.data?.selectionById
        ?.items;
    if (!Array.isArray(items)) return [];
    type Entry = {
        heading?: unknown;
        subHeading?: unknown;
        item?: { validFrom?: unknown; urls?: { svtplay?: unknown } };
    };
    return (items as Array<Entry | null>).flatMap(entry => {
        const title = entry?.heading;
        const path = entry?.item?.urls?.svtplay;
        // Only a path on their own site becomes a link
        if (typeof title !== 'string' || typeof path !== 'string' || !/^\/(?!\/)/.test(path)) return [];
        const added = Date.parse(String(entry?.item?.validFrom));
        return [
            {
                title,
                episode: typeof entry?.subHeading === 'string' ? entry.subHeading : '',
                url: `https://www.svtplay.se${path}`,
                added: Number.isNaN(added) ? null : added
            }
        ];
    });
}

export async function fetchReleases(): Promise<Release[]> {
    const url = `https://api.svt.se/contento/graphql?query=${encodeURIComponent(QUERY)}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`${response.status}`);
    const releases = readReleases(await response.json());
    if (!releases.length) throw new Error('empty');
    return releases;
}
