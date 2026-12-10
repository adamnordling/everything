// =============================================================================
// TECH NEWS SOURCES: HACKER NEWS, HUGGING FACE PAPERS, DEV.TO (NO API KEYS)
// =============================================================================

export interface Link {
    label: string;
    href: string;
}

export interface Comment {
    author: string;
    text: string;
    replies: number;
}

export interface Story {
    id: string;
    title: string;
    url: string;
    origin: string;
    stats: string[];
    publishedAt: number;
    commentCount: number;
    links: Link[];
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
    list(): Promise<Story[]>;
    thread(story: Story): Promise<Thread>;
}

const HN_API = 'https://hn.algolia.com/api/v1';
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

const mostDiscussed = (comments: Comment[]): Comment[] => comments.sort((a, b) => b.replies - a.replies);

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
    author?: string | null;
    text?: string | null;
    children?: HnItem[];
}

const hackerNews: Source = {
    id: 'hn',
    label: 'Hacker News',
    home: 'https://news.ycombinator.com/',
    async list() {
        const data = await getJson<{ hits: HnHit[] }>(`${HN_API}/search?tags=front_page&hitsPerPage=${FEED_SIZE}`);
        return data.hits.map(hit => {
            const discussion = `https://news.ycombinator.com/item?id=${encodeURIComponent(hit.objectID)}`;
            const url = webUrl(hit.url, discussion);
            return {
                id: hit.objectID,
                title: hit.title || '',
                url,
                origin: hostOf(url),
                stats: [`${hit.points ?? 0} points`],
                publishedAt: hit.created_at_i * 1000,
                commentCount: hit.num_comments ?? 0,
                links: [
                    { label: 'Read article', href: url },
                    { label: 'HN thread', href: discussion }
                ]
            };
        });
    },
    async thread(story) {
        const item = await getJson<HnItem>(`${HN_API}/items/${encodeURIComponent(story.id)}`);
        const comments = (item.children ?? []).flatMap(child =>
            child.author && child.text
                ? [{ author: child.author, text: htmlToText(child.text), replies: child.children?.length ?? 0 }]
                : []
        );
        return { text: item.text ? htmlToText(item.text) : undefined, comments: mostDiscussed(comments) };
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
        githubRepo?: string;
        submittedOnDailyAt?: string;
    };
    publishedAt: string;
    numComments?: number;
    organization?: { fullname?: string };
}

interface HfComment {
    type: string;
    author?: { fullname?: string; name?: string };
    data?: { hidden?: boolean; latest?: { raw?: string } };
}

const huggingFace: Source = {
    id: 'hf',
    label: 'Hugging Face',
    home: 'https://huggingface.co/papers',
    async list() {
        const data = await getJson<HfEntry[]>(`${HF_API}/daily_papers?limit=${FEED_SIZE}`);
        return data
            .sort((a, b) => (b.paper.upvotes ?? 0) - (a.paper.upvotes ?? 0))
            .map(({ paper, publishedAt, numComments, organization }) => {
                const id = encodeURIComponent(paper.id);
                const url = `https://huggingface.co/papers/${id}`;
                const links = [
                    { label: 'Paper page', href: url },
                    { label: 'arXiv', href: `https://arxiv.org/abs/${id}` }
                ];
                if (paper.githubRepo) links.push({ label: 'Code', href: webUrl(paper.githubRepo, url) });
                return {
                    id: paper.id,
                    title: paper.title,
                    url,
                    origin: organization?.fullname || 'arXiv',
                    stats: [`${paper.upvotes ?? 0} upvotes`],
                    publishedAt: Date.parse(paper.submittedOnDailyAt || publishedAt),
                    commentCount: numComments ?? 0,
                    links,
                    summaryLabel: paper.ai_summary ? 'AI summary by Hugging Face' : 'Abstract',
                    summary: paper.ai_summary || paper.summary
                };
            });
    },
    async thread(story) {
        const data = await getJson<{ comments?: HfComment[] }>(
            `${HF_API}/papers/${encodeURIComponent(story.id)}?field=comments`
        );
        const comments = (data.comments ?? []).flatMap(entry => {
            const text = entry.data?.latest?.raw?.trim();
            if (entry.type !== 'comment' || entry.data?.hidden || !text) return [];
            return [{ author: entry.author?.fullname || entry.author?.name || 'Anonymous', text, replies: 0 }];
        });
        return { comments };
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
    body_html: string;
    user: { name?: string };
    children: DevComment[];
}

const devTo: Source = {
    id: 'dev',
    label: 'dev.to',
    home: 'https://dev.to/t/ai',
    async list() {
        const data = await getJson<DevArticle[]>(`${DEV_API}/articles?tag=ai&top=7&per_page=${FEED_SIZE}`);
        return data.map(article => {
            const url = webUrl(article.url, this.home);
            return {
                id: String(article.id),
                title: article.title,
                url,
                origin: article.user.name,
                stats: [`${article.public_reactions_count} reactions`, `${article.reading_time_minutes} min read`],
                publishedAt: Date.parse(article.published_timestamp),
                commentCount: article.comments_count,
                links: [{ label: 'Read article', href: url }],
                summaryLabel: 'Excerpt',
                summary: article.description
            };
        });
    },
    async thread(story) {
        const data = await getJson<DevComment[]>(`${DEV_API}/comments?a_id=${encodeURIComponent(story.id)}`);
        const comments = data.map(entry => ({
            author: entry.user.name || 'Anonymous',
            text: htmlToText(entry.body_html),
            replies: entry.children.length
        }));
        return { comments: mostDiscussed(comments) };
    }
};

export const SOURCES: Source[] = [hackerNews, huggingFace, devTo];
