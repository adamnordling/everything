// =============================================================================
// TECH NEWS PANEL: SOURCE TABS + EXPANDABLE STORIES WITH COMMENTS
// =============================================================================

import { readJson, readText, writeJson, writeText } from '../../../core/storage';
import { COMPACT_LAYOUT, debounce, el } from '../../../core/dom';
import { SOURCES, countReplies, type Comment, type Source, type Story, type Thread } from './newsSources';
import {
    SESSION_MS,
    forget,
    getFeed,
    getThread,
    isLoadingPage,
    loadPage,
    peekFeed,
    preload,
    renewFeed,
    restoreCache,
    type Feed
} from './newsStore';
import { isDashboardVisible, onDashboardReturn } from './visible';

const TAB_KEY = 'everything:news:tab:v1';
const SESSION_KEY = 'everything:news:session:v1';
const READ_KEY = 'everything:news:read:v1';
const READ_LIMIT = 500;
const FOLDED_KEY = 'everything:news:folded:v1';
const FOLDED_LIMIT = 2000;
const COMMENT_PAGE = 10;
/** Headlines older than this are swapped for new ones, unless someone is reading. */
const RENEW_MS = 30 * 60 * 1000;
const MAX_INDENT = 4;

/** Where a phone user left off, so a reload returns to the same spot. */
interface Session {
    at: number;
    tab: string | null;
    story: string | null;
    comments: number;
    listScroll: number;
    panelScroll: number;
}

/** Opens a rendered story with at least `comments` threads shown; resolves once they are on screen. */
const openers = new WeakMap<HTMLLIElement, (comments: number) => Promise<void>>();

/** A capped set of ids that survives reloads; the oldest entries drop off first. */
function createHistory(
    storageKey: string,
    limit: number
): { has(id: string): boolean; set(id: string, on: boolean): void } {
    const saved = readJson(storageKey);
    const ids = new Set(Array.isArray(saved) ? saved.filter(id => typeof id === 'string') : []);
    return {
        has: id => ids.has(id),
        set(id, on): void {
            if (ids.has(id) === on) return;
            if (on) ids.add(id);
            else ids.delete(id);
            writeJson(storageKey, [...ids].slice(-limit));
        }
    };
}

const readStories = createHistory(READ_KEY, READ_LIMIT);
const foldedComments = createHistory(FOLDED_KEY, FOLDED_LIMIT);

function readSession(): Session | null {
    const saved = readJson(SESSION_KEY) as Session | null;
    return saved && Date.now() - saved.at < SESSION_MS ? saved : null;
}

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

/** Plain feed text with its web addresses made into links; everything else stays text. */
function linkedText(className: string, text: string): HTMLParagraphElement {
    const body = el('p', className);
    text.split(/(https?:\/\/[^\s<>"'`]+)/i).forEach((part, index) => {
        if (index % 2 === 0) {
            body.append(part);
            return;
        }
        // Punctuation after an address belongs to the sentence; a bracket only if the address did not open it
        let url = part.replace(/[.,;:!?\]}*_]+$/, '');
        while (url.endsWith(')') && url.split(')').length > url.split('(').length) {
            url = url.slice(0, -1).replace(/[.,;:!?]+$/, '');
        }
        body.append(externalLink(url, 'news-inline-link', url), part.slice(url.length));
    });
    return body;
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
        const body = linkedText('news-text', comment.text);
        body.addEventListener('click', event => {
            if (event.target instanceof Element && event.target.closest('a')) return;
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

function renderThread(sourceId: string, thread: Thread, atLeast: number): HTMLElement[] {
    const nodes: HTMLElement[] = [];
    if (thread.text) nodes.push(linkedText('news-text', thread.text));

    if (thread.comments.length === 0) {
        nodes.push(el('p', 'news-note', 'No comments yet.'));
        return nodes;
    }

    const container = el('div', 'news-thread');
    const more = el('button', 'news-more', 'Show more comments');
    more.type = 'button';
    let shown = 0;
    const showMore = (count: number): void => {
        const page = thread.comments.slice(shown, shown + count);
        container.append(...page.map(comment => renderComment(sourceId, comment)));
        shown += page.length;
        more.hidden = shown >= thread.comments.length;
    };
    more.addEventListener('click', () => {
        showMore(COMMENT_PAGE);
    });
    showMore(Math.max(COMMENT_PAGE, atLeast));

    nodes.push(el('h4', 'news-subhead', 'Comments'), container, more);
    return nodes;
}

function renderStory(source: Source, story: Story, list: HTMLElement): HTMLLIElement {
    const item = el('li', 'news-item');
    item.dataset['id'] = story.id;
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
    if (story.aiSummary) {
        const summary = el('details', 'news-summary');
        summary.append(
            el('summary', 'news-subhead', 'AI summary by Hugging Face'),
            el('p', 'news-text', story.aiSummary)
        );
        panel.append(summary);
    }
    const discussion = el('div', 'news-discussion');
    const collapse = el('button', 'news-collapse', 'Collapse ▴');
    collapse.type = 'button';
    panel.append(discussion, collapse);

    let loading: Promise<void> | null = null;
    const loadThread = (atLeast: number): Promise<void> => {
        if (!loading) {
            discussion.replaceChildren(el('p', 'news-note', 'Loading comments...'));
            loading = getThread(source, story)
                .then(thread => {
                    discussion.replaceChildren(...renderThread(source.id, thread, atLeast));
                })
                .catch(() => {
                    loading = null; // reopening the story retries
                    discussion.replaceChildren(
                        el('p', 'news-note', 'Comments unavailable. Collapse and open to retry.')
                    );
                });
        }
        return loading;
    };

    // Armed only after the open story has been seen, then closes it once it is scrolled out of sight
    let seen = false;
    const observer = new IntersectionObserver(entries => {
        if ((entries[entries.length - 1] as IntersectionObserverEntry).isIntersecting) seen = true;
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

    const open = (atLeast: number): Promise<void> => {
        // One open story at a time keeps the list readable
        list.querySelector<HTMLElement>('.news-item.is-open .news-collapse')?.click();
        setOpen(true);
        markRead();
        list.scrollTop = item.offsetTop;
        return loadThread(atLeast);
    };
    openers.set(item, open);

    // A mouse resting on a story usually means a click is coming, so start fetching its comments
    let hover: number | undefined;
    toggle.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'mouse' || story.commentCount === 0) return;
        hover = window.setTimeout(() => {
            getThread(source, story).catch(() => undefined); // opening the story retries and reports
        }, 150);
    });
    toggle.addEventListener('pointerleave', () => {
        window.clearTimeout(hover);
    });

    toggle.addEventListener('click', () => {
        if (panel.hidden) void open(COMMENT_PAGE);
        else setOpen(false);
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

    const block = list.closest<HTMLElement>('.news-block');
    const mobileMedia = window.matchMedia(COMPACT_LAYOUT);
    const rendered = new WeakMap<Feed, HTMLLIElement[]>();
    let active: Source | null = null;

    const findSource = (id: string | null): Source | undefined => SOURCES.find(source => source.id === id);
    const preferred = (): Source => findSource(readText(TAB_KEY)) ?? (SOURCES[0] as Source);

    const showStatus = (message: string): void => {
        list.replaceChildren(el('li', 'news-status', message));
    };

    const render = (source: Source, feed: Feed): void => {
        const items = rendered.get(feed) ?? [];
        items.push(...feed.stories.slice(items.length).map(story => renderStory(source, story, list)));
        rendered.set(feed, items);

        const footer = el('li');
        if (feed.done) {
            footer.append(el('p', 'news-note', 'You are all caught up.'));
        } else {
            const more = el('button', 'news-more', isLoadingPage(source) ? 'Loading...' : 'Load more');
            more.type = 'button';
            more.disabled = isLoadingPage(source);
            more.addEventListener('click', () => {
                more.disabled = true;
                more.textContent = 'Loading...';
                loadPage(source)
                    .then(() => {
                        if (active !== source) return;
                        const position = list.scrollTop;
                        render(source, feed);
                        list.scrollTop = position;
                    })
                    .catch(() => {
                        more.disabled = false;
                        more.textContent = 'Failed to load. Try again';
                    });
            });
            footer.append(more);
        }
        list.replaceChildren(...items, footer);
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

    const show = async (source: Source): Promise<void> => {
        select(source);
        if (!peekFeed(source)) showStatus('Loading headlines...');
        try {
            const feed = await getFeed(source);
            // A slow feed must not overwrite a tab the user has since switched to
            if (active !== source) return;
            // Before rendering: setting it afterwards forces the browser to lay out the new list at once
            list.scrollTop = 0;
            render(source, feed);
        } catch {
            if (active === source) showStatus('Headlines unavailable. Try Refresh.');
        }
    };

    const saveSession = (): void => {
        const open = list.querySelector<HTMLLIElement>('.news-item.is-open');
        const session: Session = {
            at: Date.now(),
            tab: active?.id ?? null,
            story: open?.dataset['id'] ?? null,
            comments: open?.querySelectorAll('.news-thread > .news-comment').length ?? 0,
            listScroll: list.scrollTop,
            panelScroll: open?.querySelector('.news-panel')?.scrollTop ?? 0
        };
        writeJson(SESSION_KEY, session);
    };

    const resume = async (source: Source, session: Session): Promise<void> => {
        await show(source);
        const item = [...list.querySelectorAll<HTMLLIElement>('.news-item')].find(
            node => node.dataset['id'] === session.story
        );
        if (item) await openers.get(item)?.(session.comments);
        list.scrollTop = session.listScroll;
        const panel = item?.querySelector('.news-panel');
        if (panel) panel.scrollTop = session.panelScroll;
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
            writeText(TAB_KEY, source.id);
            void show(source);
        });
        tabs.appendChild(tab);
    }

    refreshBtn?.addEventListener('click', () => {
        if (!active) return;
        forget(active);
        void show(active);
    });

    let renewedAt = 0;
    const renewIfOld = (): void => {
        const source = active;
        const feed = source && peekFeed(source);
        const isReading = (): boolean => list.scrollTop > 0 || list.querySelector('.news-item.is-open') !== null;
        if (!source || !feed || !isDashboardVisible() || isReading() || isLoadingPage(source)) return;
        if (Date.now() - Math.max(feed.fetchedAt, renewedAt) < RENEW_MS) return;
        renewedAt = Date.now();
        renewFeed(source)
            .then(() => {
                if (active === source && !isReading()) void show(source);
            })
            .catch(() => undefined);
    };
    window.setInterval(renewIfOld, 60000);
    onDashboardReturn(renewIfOld);

    // Remember the spot after taps and scrolling, and when the page is hidden or reloaded
    const saveSoon = debounce(saveSession, 300);
    block?.addEventListener('click', saveSoon);
    block?.addEventListener('scroll', saveSoon, { capture: true, passive: true });
    window.addEventListener('pagehide', saveSession);

    const session = mobileMedia.matches ? readSession() : null;
    const resumed = session ? findSource(session.tab) : undefined;
    // Unfold right away so the page keeps its height while the saved copy loads
    if (resumed) select(resumed);

    const ready = restoreCache().then(async () => {
        if (resumed && session) await resume(resumed, session);
        // Mobile otherwise starts folded, unless /#news asked for it
        else if (!mobileMedia.matches || location.hash === '#news') await show(preferred());
    });

    // The first sign of use fetches every tab, so switching between them is instant
    const intents = ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'scroll'] as const;
    const warm = (): void => {
        for (const type of intents) window.removeEventListener(type, warm, { capture: true });
        void ready.then(preload);
    };
    for (const type of intents) window.addEventListener(type, warm, { capture: true, passive: true });

    mobileMedia.addEventListener('change', () => {
        if (!mobileMedia.matches && !active) void show(preferred());
    });
}
