// =============================================================================
// TECH NEWS SOURCES: HACKER NEWS, HUGGING FACE PAPERS, LEMMY (NO API KEYS)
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
    link?: Link | undefined;
    /** Only Hugging Face provides one */
    aiSummary?: string | undefined;
}

export interface Thread {
    /** Body of a text post, when the story has one */
    text?: string | undefined;
    comments: Comment[];
}

export interface Source {
    id: string;
    label: string;
    home: string;
    /** Pages start at 0; an empty result means there is nothing more */
    list(page: number): Promise<Story[]>;
    thread(story: Story): Promise<Thread>;
}

const HN_API = 'https://hn.algolia.com/api/v1';
const HN_OFFICIAL_API = 'https://hacker-news.firebaseio.com/v0';
const HF_API = 'https://huggingface.co/api';
const LEMMY_API = 'https://lemmy.world/api/v3';
const FEED_SIZE = 20;

async function getJson<T>(url: string): Promise<T> {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000), credentials: 'omit' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
}

/** Feed content is written by strangers: parse it inertly and keep only the text. */
function htmlToText(html: string): string {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('a[href]').forEach(link => {
        const href = link.getAttribute('href') ?? '';
        if (!/^https?:\/\//i.test(href)) return;
        const label = link.textContent?.trim() ?? '';
        link.textContent = !label || /^https?:\/\//i.test(label) ? href : `${label} (${href})`;
    });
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
                link: hasArticle ? { label: 'Open ↗', href: url } : undefined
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
                    link: { label: 'PDF ↗', href: `https://arxiv.org/pdf/${id}` },
                    aiSummary: paper.ai_summary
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

// --- Lemmy -------------------------------------------------------------------

interface LemmyPost {
    post: { id: number; name: string; url?: string; body?: string; published: string };
    counts: { score: number; comments: number };
}

interface LemmyComment {
    comment: { id: number; content: string; path: string; deleted: boolean; removed: boolean };
    creator: { name: string; display_name?: string; bot_account: boolean };
    counts: { score: number };
}

/** The API returns a flat list; each path ("0.parent.child") says where a comment belongs. */
function lemmyComments(entries: LemmyComment[]): Comment[] {
    const children = new Map<string, LemmyComment[]>();
    for (const entry of entries) {
        const parent = entry.comment.path.split('.').at(-2) ?? '0';
        children.set(parent, [...(children.get(parent) ?? []), entry]);
    }
    const build = (parent: string): Comment[] =>
        (children.get(parent) ?? [])
            .sort((a, b) => b.counts.score - a.counts.score)
            .flatMap(({ comment, creator, counts }) => {
                const id = String(comment.id);
                const replies = build(id);
                // Bot comments are hidden like deleted ones
                if (!comment.deleted && !comment.removed && !creator.bot_account) {
                    const author = creator.display_name || creator.name;
                    return [{ id, author, text: comment.content.trim(), votes: counts.score, replies }];
                }
                return replies.length ? [{ id, author: '[deleted]', text: '', replies }] : [];
            });
    return build('0');
}

const lemmy: Source = {
    id: 'lemmy',
    label: 'Lemmy',
    home: 'https://lemmy.world/c/technology',
    async list(page) {
        const query = `community_name=technology&sort=TopDay&limit=${FEED_SIZE}&page=${page + 1}`;
        const { posts } = await getJson<{ posts: LemmyPost[] }>(`${LEMMY_API}/post/list?${query}`);
        return posts.map(({ post, counts }) => {
            const discussion = `https://lemmy.world/post/${post.id}`;
            const url = webUrl(post.url, discussion);
            const hasArticle = url !== discussion;
            return {
                id: String(post.id),
                title: post.name,
                origin: hostOf(url),
                stats: [`${counts.score} points`],
                publishedAt: Date.parse(post.published),
                commentCount: counts.comments,
                link: hasArticle ? { label: 'Open ↗', href: url } : undefined
            };
        });
    },
    async thread(story) {
        const id = encodeURIComponent(story.id);
        const [{ post_view }, { comments }] = await Promise.all([
            getJson<{ post_view: LemmyPost }>(`${LEMMY_API}/post?id=${id}`),
            getJson<{ comments: LemmyComment[] }>(`${LEMMY_API}/comment/list?post_id=${id}&sort=Top&max_depth=8`)
        ]);
        // A link post's body only repeats the article, so show it for text posts alone
        const { url, body } = post_view.post;
        return { text: url ? undefined : body, comments: lemmyComments(comments) };
    }
};

export const SOURCES: Source[] = [hackerNews, huggingFace, lemmy];
