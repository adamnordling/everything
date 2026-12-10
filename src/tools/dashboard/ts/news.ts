// =============================================================================
// TECH NEWS PANEL: SOURCE TABS + EXPANDABLE STORIES WITH COMMENTS
// =============================================================================

import { el } from '../../../core/dom';
import { SOURCES, countReplies, type Comment, type Source, type Story, type Thread } from './newsSources';

const TAB_KEY = 'everything_news_tab';
const READ_KEY = 'everything_news_read';
const READ_LIMIT = 500;
const FOLDED_KEY = 'everything_news_folded';
const FOLDED_LIMIT = 2000;
const COMMENT_PAGE = 10;
const MAX_INDENT = 4;

interface Feed {
    items: HTMLLIElement[];
    ids: Set<string>;
    nextPage: number;
    /** Last row of the list: the "load more" button, or the end notice */
    footer: HTMLLIElement;
}

/** A capped set of ids that survives reloads; the oldest entries drop off first. */
function createHistory(storageKey: string, limit: number): { has(id: string): boolean; set(id: string, on: boolean): void } {
    let ids = new Set<string>();
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
        if (Array.isArray(saved)) ids = new Set(saved.filter(id => typeof id === 'string'));
    } catch {
        // Start empty on corrupt data
    }
    return {
        has: id => ids.has(id),
        set(id, on) {
            if (ids.has(id) === on) return;
            if (on) ids.add(id);
            else ids.delete(id);
            try {
                localStorage.setItem(storageKey, JSON.stringify([...ids].slice(-limit)));
            } catch {
                // Ignore quota limits
            }
        }
    };
}

const readStories = createHistory(READ_KEY, READ_LIMIT);
const foldedComments = createHistory(FOLDED_KEY, FOLDED_LIMIT);

function timeAgo(timestamp: number): string {
    const minutes = Math.max(1, Math.round((Date.now() - timestamp) / 60000));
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

/** Reddit-style: clicking a comment folds it together with all of its replies. */
function renderComment(sourceId: string, comment: Comment, depth = 0): HTMLDetailsElement {
    const node = el('details', 'news-comment');
    const key = `${sourceId}:${comment.id}`;
    node.open = !foldedComments.has(key);
    node.addEventListener('toggle', () => {
        foldedComments.set(key, !node.open);
    });

    const total = countReplies(comment);
    const head = el('summary', 'news-author', comment.author);
    if (comment.votes !== undefined) head.append(el('span', 'news-votes', `▲ ${comment.votes}`));
    if (total > 0) head.append(el('span', '', `${total} ${total === 1 ? 'reply' : 'replies'}`));
    node.append(head);

    if (comment.text) {
        const body = el('p', 'news-text', comment.text);
        body.addEventListener('click', () => {
            // Selecting text to copy it must not fold the comment
            if (window.getSelection()?.toString()) return;
            node.open = false;
            head.scrollIntoView({ block: 'nearest' });
        });
        node.append(body);
    }
    if (comment.replies.length) {
        // Deep chains stop indenting so they stay readable on narrow screens
        const replies = el('div', depth < MAX_INDENT ? 'news-replies' : 'news-replies is-flat');
        replies.append(...comment.replies.map(reply => renderComment(sourceId, reply, depth + 1)));
        node.append(replies);
    }
    return node;
}

function renderThread(sourceId: string, thread: Thread): HTMLElement[] {
    const nodes: HTMLElement[] = [];
    if (thread.text) nodes.push(el('p', 'news-text', thread.text));

    if (thread.comments.length === 0) {
        nodes.push(el('p', 'news-note', 'No comments yet.'));
        return nodes;
    }

    const container = el('div');
    const more = el('button', 'news-more', 'Show more comments');
    more.type = 'button';
    let shown = 0;
    const showMore = (): void => {
        const page = thread.comments.slice(shown, shown + COMMENT_PAGE);
        container.append(...page.map(comment => renderComment(sourceId, comment)));
        shown += page.length;
        more.hidden = shown >= thread.comments.length;
    };
    more.addEventListener('click', showMore);
    showMore();

    nodes.push(el('h4', 'news-subhead', 'Comments'), container, more);
    return nodes;
}

function renderStory(source: Source, story: Story, list: HTMLElement): HTMLLIElement {
    const item = el('li', 'news-item');
    const readKey = `${source.id}:${story.id}`;
    if (readStories.has(readKey)) item.classList.add('is-read');
    const markRead = (): void => {
        item.classList.add('is-read');
        readStories.set(readKey, true);
    };

    const toggle = el('button', 'news-toggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    const meta = el('span', 'news-meta');
    meta.append(
        el('span', 'news-source', story.origin),
        ...story.stats.map(stat => el('span', '', stat)),
        el('span', '', `${story.commentCount} comments`),
        el('span', '', timeAgo(story.publishedAt)),
        el('span', 'news-read', '✓ Read')
    );
    toggle.append(el('span', 'news-title', story.title), meta);

    // The source link sits beside the toggle, not inside it, so tapping it never expands the story
    const row = el('div', 'news-row');
    row.append(toggle);
    if (story.link) {
        const link = externalLink(story.link.href, 'news-link', story.link.label);
        link.setAttribute('aria-label', `${story.link.label}: ${story.title}`);
        // auxclick covers opening in a new tab with the middle button
        for (const type of ['click', 'auxclick']) {
            link.addEventListener(type, markRead);
        }
        row.append(link);
    }

    const panel = el('div', 'news-panel');
    panel.hidden = true;
    if (story.summary) {
        const summary = el('details', 'news-summary');
        summary.append(el('summary', 'news-subhead', story.summaryLabel), el('p', 'news-text', story.summary));
        panel.append(summary);
    }
    const discussion = el('div', 'news-discussion');
    const collapse = el('button', 'news-collapse', 'Collapse ▴');
    collapse.type = 'button';
    panel.append(discussion, collapse);

    let loaded = false;
    const loadThread = async (): Promise<void> => {
        if (loaded) return;
        loaded = true;
        discussion.replaceChildren(el('p', 'news-note', 'Loading comments...'));
        try {
            discussion.replaceChildren(...renderThread(source.id, await source.thread(story)));
        } catch {
            loaded = false; // reopening the story retries
            discussion.replaceChildren(el('p', 'news-note', 'Comments unavailable. Collapse and open to retry.'));
        }
    };

    // Armed only after the open story has been seen, then closes it once it is scrolled out of sight
    let seen = false;
    const observer = new IntersectionObserver(entries => {
        if (entries[entries.length - 1].isIntersecting) seen = true;
        else if (seen) close();
    });

    const setOpen = (isOpen: boolean): void => {
        panel.hidden = !isOpen;
        item.classList.toggle('is-open', isOpen);
        toggle.setAttribute('aria-expanded', String(isOpen));
        seen = false;
        if (isOpen) observer.observe(item);
        else observer.disconnect();
    };

    /** Collapses without making the list jump under the reader. */
    const close = (): void => {
        const top = item.offsetTop;
        const height = item.offsetHeight;
        const position = list.scrollTop;
        setOpen(false);
        // Entirely above the view: take the lost height off the scroll position
        if (top + height <= position) list.scrollTop = position - (height - item.offsetHeight);
        // Partly above: bring the title back into view
        else if (top < position) list.scrollTop = top;
    };

    toggle.addEventListener('click', () => {
        const willOpen = panel.hidden;
        // One open story at a time keeps the list readable
        list.querySelector<HTMLElement>('.news-item.is-open .news-collapse')?.click();
        if (!willOpen) return;
        setOpen(true);
        markRead();
        list.scrollTop = item.offsetTop;
        void loadThread();
    });
    collapse.addEventListener('click', close);

    item.append(row, panel);
    return item;
}

export function initNews(): void {
    const list = document.getElementById('news-list');
    const tabs = document.getElementById('news-tabs');
    const refreshBtn = document.getElementById('news-refresh') as HTMLButtonElement | null;
    const homeLink = document.getElementById('news-home') as HTMLAnchorElement | null;
    if (!list || !tabs) return;

    const feeds = new Map<string, Feed>();
    const block = list.closest('.news-block');
    const mobileMedia = window.matchMedia('(max-width: 768px)');
    let active: Source | null = null;
    const preferred = (): Source => SOURCES.find(source => source.id === localStorage.getItem(TAB_KEY)) ?? SOURCES[0];

    const showStatus = (message: string): void => {
        list.replaceChildren(el('li', 'news-status', message));
    };

    const render = (feed: Feed): void => {
        list.replaceChildren(...feed.items, feed.footer);
    };

    const loadPage = async (source: Source, feed: Feed): Promise<void> => {
        const stories = await source.list(feed.nextPage);
        feed.nextPage += 1;
        // Rankings shift between requests, so a story can come back on a later page
        const fresh = stories.filter(story => story.title && !feed.ids.has(story.id));
        for (const story of fresh) {
            feed.ids.add(story.id);
            feed.items.push(renderStory(source, story, list));
        }
        if (stories.length === 0) feed.footer.replaceChildren(el('p', 'news-note', 'You are all caught up.'));
    };

    const createFeed = (source: Source): Feed => {
        const feed: Feed = { items: [], ids: new Set(), nextPage: 0, footer: el('li') };
        const more = el('button', 'news-more', 'Load more');
        more.type = 'button';
        more.addEventListener('click', () => {
            more.disabled = true;
            more.textContent = 'Loading...';
            void loadPage(source, feed)
                .then(() => {
                    more.textContent = 'Load more';
                })
                .catch(() => {
                    more.textContent = 'Failed to load. Try again';
                })
                .finally(() => {
                    more.disabled = false;
                    if (active !== source) return;
                    const position = list.scrollTop;
                    render(feed);
                    list.scrollTop = position;
                });
        });
        feed.footer.append(more);
        return feed;
    };

    /** `null` folds the panel away, which only the mobile layout offers */
    const select = (source: Source | null): void => {
        active = source;
        for (const tab of tabs.querySelectorAll<HTMLButtonElement>('.news-tab')) {
            tab.setAttribute('aria-pressed', String(tab.dataset['source'] === source?.id));
        }
        block?.classList.toggle('is-collapsed', !source);
        if (homeLink && source) homeLink.href = source.home;
    };

    const show = async (source: Source, force = false): Promise<void> => {
        select(source);

        let feed = force ? undefined : feeds.get(source.id);
        if (!feed) {
            showStatus('Loading headlines...');
            try {
                feed = createFeed(source);
                await loadPage(source, feed);
                if (feed.items.length === 0) throw new Error('Empty feed');
                feeds.set(source.id, feed);
            } catch {
                if (active === source) showStatus('Headlines unavailable. Try Refresh.');
                return;
            }
        }
        // A slow feed must not overwrite a tab the user has since switched to
        if (active !== source) return;
        render(feed);
        list.scrollTop = 0;
    };

    for (const source of SOURCES) {
        const tab = el('button', 'news-tab', source.label);
        tab.type = 'button';
        tab.dataset['source'] = source.id;
        tab.setAttribute('aria-pressed', 'false');
        tab.addEventListener('click', () => {
            if (mobileMedia.matches && active === source) {
                select(null);
                list.replaceChildren();
                return;
            }
            localStorage.setItem(TAB_KEY, source.id);
            void show(source);
        });
        tabs.appendChild(tab);
    }

    refreshBtn?.addEventListener('click', () => {
        if (active) void show(active, true);
    });

    // Mobile starts folded and fetches nothing until a source is tapped, unless /#news asked for it
    if (!mobileMedia.matches || location.hash === '#news') void show(preferred());
    mobileMedia.addEventListener('change', () => {
        if (!mobileMedia.matches && !active) void show(preferred());
    });
}
