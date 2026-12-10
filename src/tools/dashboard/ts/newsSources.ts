// =============================================================================
// TECH NEWS SOURCES: HACKER NEWS, HUGGING FACE PAPERS, DEV.TO (NO API KEYS)
// =============================================================================

export interface Link {
    label: string;
    href: string;
}

export interface Comment {
    id: string;
    author: string;
    text: string;
    /** Only Hugging Face publishes comment votes */
    votes?: number;
    replies: Comment[];
}

export interface Story {
    id: string;
    title: string;
    origin: string;
    stats: string[];
    publishedAt: number;
    commentCount: number;
    /** The one outbound link; text posts have none because their body is shown inline */
    link?: Link;
    summaryLabel?: string;
    summary?: string;
}

export interface Thread {
    /** Body of a text post, when the story has one */
    text?: string;
    comments: Comment[];
}

export interface Source {
    id: string;
    label: string;
    home: string;
    /** Pages start at 0; an empty result means there is nothing more */
    list(page: number): Promise<Story[]>;
    thread(story: Story): Promise<Thread>;
    /** For APIs with a strict rate limit: how many threads to preload, and the pause before each */
    preload?: { threads: number; gapMs: number };
}

const HN_API = 'https://hn.algolia.com/api/v1';
const HN_OFFICIAL_API = 'https://hacker-news.firebaseio.com/v0';
const HF_API = 'https://huggingface.co/api';
const DEV_API = 'https://dev.to/api';
const FEED_SIZE = 20;

async function getJson<T>(url: string): Promise<T> {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000), credentials: 'omit' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
}

/** Feed content is written by strangers: parse it inertly and keep only the text. */
function htmlToText(html: string): string {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('p, pre, br, li, blockquote').forEach(node => {
        node.before('\n\n');
    });
    return (doc.body.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
}

/** Only web links are followed; anything else falls back. */
function webUrl(candidate: string | null | undefined, fallback: string): string {
    return candidate && /^https?:\/\//i.test(candidate) ? candidate : fallback;
}

const hostOf = (url: string): string => new URL(url).hostname.replace(/^www\./, '');

export const countReplies = (comment: Comment): number =>
    comment.replies.reduce((total, reply) => total + 1 + countReplies(reply), 0);

// --- Hacker News -------------------------------------------------------------

interface HnHit {
    objectID: string;
    title?: string | null;
    url?: string | null;
    points?: number | null;
    num_comments?: number | null;
    created_at_i: number;
}

interface HnItem {
    id: number;
    author?: string | null;
    text?: string | null;
    children?: HnItem[];
}

/** Deleted comments are kept only as placeholders above surviving replies. */
function hnComments(items: HnItem[]): Comment[] {
    return items.flatMap(item => {
        const replies = hnComments(item.children ?? []).sort((a, b) => countReplies(b) - countReplies(a));
        const id = String(item.id);
        if (item.author && item.text) return [{ id, author: item.author, text: htmlToText(item.text), replies }];
        return replies.length ? [{ id, author: '[deleted]', text: '', replies }] : [];
    });
}

/** Ranked ids of up to 500 stories, kept so that later pages continue the same ranking. */
let hnTopIds: number[] = [];

async function hnPage(page: number): Promise<HnHit[]> {
    if (page === 0 || hnTopIds.length === 0) {
        hnTopIds = await getJson<number[]>(`${HN_OFFICIAL_API}/topstories.json`).catch(() => []);
    }
    // Without the ranking, Algolia's own front page still works
    if (hnTopIds.length === 0) {
        const url = `${HN_API}/search?tags=front_page&hitsPerPage=${FEED_SIZE}&page=${page}`;
        return (await getJson<{ hits: HnHit[] }>(url)).hits;
    }
    const ids = hnTopIds.slice(page * FEED_SIZE, (page + 1) * FEED_SIZE);
    if (ids.length === 0) return [];
    const tags = `story,(${ids.map(id => `story_${id}`).join(',')})`;
    const { hits } = await getJson<{ hits: HnHit[] }>(`${HN_API}/search?hitsPerPage=${FEED_SIZE}&tags=${tags}`);
    const order = new Map(ids.map((id, index) => [String(id), index]));
    return hits.sort((a, b) => (order.get(a.objectID) ?? 0) - (order.get(b.objectID) ?? 0));
}

const hackerNews: Source = {
    id: 'hn',
    label: 'Hacker News',
    home: 'https://news.ycombinator.com/',
    async list(page) {
        return (await hnPage(page)).map(hit => {
            const discussion = `https://news.ycombinator.com/item?id=${encodeURIComponent(hit.objectID)}`;
            const url = webUrl(hit.url, discussion);
            const hasArticle = url !== discussion;
            return {
                id: hit.objectID,
                title: hit.title || '',
                origin: hostOf(url),
                stats: [`${hit.points ?? 0} points`],
                publishedAt: hit.created_at_i * 1000,
                commentCount: hit.num_comments ?? 0,
                link: hasArticle ? { label: 'Read', href: url } : undefined
            };
        });
    },
    async thread(story) {
        const id = encodeURIComponent(story.id);
        const [item, ranking] = await Promise.all([
            getJson<HnItem>(`${HN_API}/items/${id}`),
            // The official API lists top-level comments in HN's own "best" order; fall back to oldest first
            getJson<{ kids?: number[] }>(`${HN_OFFICIAL_API}/item/${id}.json`).catch(() => null)
        ]);
        const order = new Map((ranking?.kids ?? []).map((kid, index) => [kid, index]));
        const rank = (child: HnItem): number => order.get(child.id) ?? order.size;
        const topLevel = [...(item.children ?? [])].sort((a, b) => rank(a) - rank(b));
        return { text: item.text ? htmlToText(item.text) : undefined, comments: hnComments(topLevel) };
    }
};

// --- Hugging Face Daily Papers -----------------------------------------------

interface HfEntry {
    paper: {
        id: string;
        title: string;
        summary?: string;
        ai_summary?: string;
        upvotes?: number;
        submittedOnDailyAt?: string;
    };
    publishedAt: string;
    numComments?: number;
    organization?: { fullname?: string };
}

interface HfComment {
    id: string;
    type: string;
    author?: { fullname?: string; name?: string };
    data?: { hidden?: boolean; latest?: { raw?: string }; reactions?: { count?: number }[] };
    replies?: HfComment[];
}

function hfComments(entries: HfComment[]): Comment[] {
    return entries
        .flatMap(entry => {
            if (entry.type !== 'comment') return [];
            const replies = hfComments(entry.replies ?? []);
            const text = entry.data?.hidden ? '' : (entry.data?.latest?.raw?.trim() ?? '');
            if (!text && replies.length === 0) return [];
            const author = text ? entry.author?.fullname || entry.author?.name || 'Anonymous' : '[hidden]';
            const votes = (entry.data?.reactions ?? []).reduce((total, r) => total + (r.count ?? 0), 0);
            return [{ id: entry.id, author, text, votes, replies }];
        })
        .sort((a, b) => b.votes - a.votes);
}

const huggingFace: Source = {
    id: 'hf',
    label: 'Hugging Face',
    home: 'https://huggingface.co/papers',
    async list(page) {
        const data = await getJson<HfEntry[]>(`${HF_API}/daily_papers?limit=${FEED_SIZE}&p=${page}`);
        return data
            .sort((a, b) => (b.paper.upvotes ?? 0) - (a.paper.upvotes ?? 0))
            .map(({ paper, publishedAt, numComments, organization }) => {
                const id = encodeURIComponent(paper.id);
                return {
                    id: paper.id,
                    title: paper.title,
                    origin: organization?.fullname || 'arXiv',
                    stats: [`${paper.upvotes ?? 0} upvotes`],
                    publishedAt: Date.parse(paper.submittedOnDailyAt || publishedAt),
                    commentCount: numComments ?? 0,
                    link: { label: 'PDF', href: `https://arxiv.org/pdf/${id}` },
                    summaryLabel: paper.ai_summary ? 'AI summary by Hugging Face' : 'Abstract',
                    summary: paper.ai_summary || paper.summary
                };
            });
    },
    async thread(story) {
        const data = await getJson<{ comments?: HfComment[] }>(
            `${HF_API}/papers/${encodeURIComponent(story.id)}?field=comments`
        );
        return { comments: hfComments(data.comments ?? []) };
    }
};

// --- DEV Community -----------------------------------------------------------

interface DevArticle {
    id: number;
    title: string;
    description?: string;
    url: string;
    public_reactions_count: number;
    comments_count: number;
    reading_time_minutes: number;
    published_timestamp: string;
    user: { name: string };
}

interface DevComment {
    id_code: string;
    body_html: string;
    user: { name?: string };
    children: DevComment[];
}

/** The API has no vote counts and already returns comments in dev.to's own ranking. */
function devComments(entries: DevComment[]): Comment[] {
    return entries.map(entry => ({
        id: entry.id_code,
        author: entry.user.name || 'Anonymous',
        text: htmlToText(entry.body_html),
        replies: devComments(entry.children)
    }));
}

const devTo: Source = {
    id: 'dev',
    // Anonymous visitors get 25 API requests a minute: leave most of them for the reader
    preload: { threads: 8, gapMs: 700 },
    label: 'dev.to',
    home: 'https://dev.to/t/ai',
    async list(page) {
        const query = `tag=ai&top=7&per_page=${FEED_SIZE}&page=${page + 1}`;
        const data = await getJson<DevArticle[]>(`${DEV_API}/articles?${query}`);
        return data.map(article => {
            return {
                id: String(article.id),
                title: article.title,
                origin: article.user.name,
                stats: [`${article.public_reactions_count} reactions`, `${article.reading_time_minutes} min read`],
                publishedAt: Date.parse(article.published_timestamp),
                commentCount: article.comments_count,
                link: { label: 'Read', href: webUrl(article.url, this.home) },
                summaryLabel: 'Excerpt',
                summary: article.description
            };
        });
    },
    async thread(story) {
        const data = await getJson<DevComment[]>(`${DEV_API}/comments?a_id=${encodeURIComponent(story.id)}`);
        return { comments: devComments(data) };
    }
};

export const SOURCES: Source[] = [hackerNews, huggingFace, devTo];
