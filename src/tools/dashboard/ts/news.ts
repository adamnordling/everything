// =============================================================================
// TECH NEWS: HACKER NEWS FRONT PAGE (ALGOLIA API, NO KEY)
// =============================================================================

import { el } from '../../../core/dom';

interface Story {
    objectID: string;
    title?: string | null;
    url?: string | null;
    points?: number | null;
    num_comments?: number | null;
    created_at_i: number;
}

const FEED_URL = 'https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=20';
const ITEM_URL = 'https://news.ycombinator.com/item?id=';

function timeAgo(unixSeconds: number): string {
    const minutes = Math.max(1, Math.round((Date.now() / 1000 - unixSeconds) / 60));
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.round(minutes / 60);
    return hours < 24 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
}

function externalLink(href: string, className: string, text: string): HTMLAnchorElement {
    const link = el('a', className, text);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
}

function renderStory(story: Story, title: string): HTMLLIElement {
    const discussion = `${ITEM_URL}${encodeURIComponent(story.objectID)}`;
    // Feed data is untrusted: only follow web links, and fall back to the discussion for text posts
    const article = story.url && /^https?:\/\//i.test(story.url) ? story.url : discussion;
    const source = new URL(article).hostname.replace(/^www\./, '');

    const meta = el('div', 'news-meta');
    meta.append(
        el('span', 'news-source', source),
        el('span', '', `${story.points ?? 0} points`),
        externalLink(discussion, 'news-comments', `${story.num_comments ?? 0} comments`),
        el('span', '', timeAgo(story.created_at_i))
    );

    const item = el('li', 'news-item');
    item.append(externalLink(article, 'news-title', title), meta);
    return item;
}

export function initNews(): void {
    const list = document.getElementById('news-list');
    const refreshBtn = document.getElementById('news-refresh') as HTMLButtonElement | null;
    if (!list) return;

    const showStatus = (message: string): void => {
        list.replaceChildren(el('li', 'news-status', message));
    };

    const load = async (): Promise<void> => {
        if (refreshBtn) refreshBtn.disabled = true;
        showStatus('Loading headlines...');
        try {
            const res = await fetch(FEED_URL, { signal: AbortSignal.timeout(8000), credentials: 'omit' });
            if (!res.ok) throw new Error();
            const data = (await res.json()) as { hits: Story[] };
            const items = data.hits.flatMap(story => (story.title ? [renderStory(story, story.title)] : []));
            if (items.length === 0) throw new Error();
            list.replaceChildren(...items);
            list.scrollTop = 0;
        } catch {
            showStatus('Headlines unavailable. Try Refresh.');
        } finally {
            if (refreshBtn) refreshBtn.disabled = false;
        }
    };

    refreshBtn?.addEventListener('click', () => {
        void load();
    });

    // The panel is hidden on mobile, so nothing is requested until the screen is wide enough to show it
    const mobileMedia = window.matchMedia('(max-width: 768px)');
    if (mobileMedia.matches) {
        mobileMedia.addEventListener(
            'change',
            () => {
                void load();
            },
            { once: true }
        );
    } else {
        void load();
    }
}
