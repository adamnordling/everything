// =============================================================================
// TECH NEWS PANEL: SOURCE TABS + EXPANDABLE STORIES WITH COMMENTS
// =============================================================================

import { el } from '../../../core/dom';
import { SOURCES, countReplies, type Comment, type Source, type Story, type Thread } from './newsSources';

const TAB_KEY = 'everything_news_tab';
const COMMENT_PAGE = 10;
const MAX_INDENT = 4;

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
function renderComment(comment: Comment, depth = 0): HTMLDetailsElement {
    const node = el('details', 'news-comment');
    node.open = true;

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
        replies.append(...comment.replies.map(reply => renderComment(reply, depth + 1)));
        node.append(replies);
    }
    return node;
}

function renderThread(thread: Thread): HTMLElement[] {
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
        container.append(...page.map(comment => renderComment(comment)));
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

    const toggle = el('button', 'news-toggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    const meta = el('span', 'news-meta');
    meta.append(
        el('span', 'news-source', story.origin),
        ...story.stats.map(stat => el('span', '', stat)),
        el('span', '', `${story.commentCount} comments`),
        el('span', '', timeAgo(story.publishedAt))
    );
    toggle.append(el('span', 'news-title', story.title), meta);

    // Source links sit beside the toggle, not inside it, so opening one never expands the story
    const links = el('div', 'news-links');
    for (const { label, href } of story.links) {
        const link = externalLink(href, 'news-link', label);
        link.setAttribute('aria-label', `${label}: ${story.title}`);
        links.append(link);
    }

    const row = el('div', 'news-row');
    row.append(toggle, links);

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
            discussion.replaceChildren(...renderThread(await source.thread(story)));
        } catch {
            loaded = false; // reopening the story retries
            discussion.replaceChildren(el('p', 'news-note', 'Comments unavailable. Collapse and open to retry.'));
        }
    };

    const setOpen = (isOpen: boolean): void => {
        panel.hidden = !isOpen;
        item.classList.toggle('is-open', isOpen);
        toggle.setAttribute('aria-expanded', String(isOpen));
    };

    toggle.addEventListener('click', () => {
        const willOpen = panel.hidden;
        // One open story at a time keeps the list readable
        list.querySelector<HTMLElement>('.news-item.is-open .news-collapse')?.click();
        if (!willOpen) return;
        setOpen(true);
        list.scrollTop = item.offsetTop;
        void loadThread();
    });
    collapse.addEventListener('click', () => {
        setOpen(false);
    });

    item.append(row, panel);
    return item;
}

export function initNews(): void {
    const list = document.getElementById('news-list');
    const tabs = document.getElementById('news-tabs');
    const refreshBtn = document.getElementById('news-refresh') as HTMLButtonElement | null;
    const homeLink = document.getElementById('news-home') as HTMLAnchorElement | null;
    if (!list || !tabs) return;

    const cache = new Map<string, HTMLLIElement[]>();
    let active = SOURCES.find(source => source.id === localStorage.getItem(TAB_KEY)) ?? SOURCES[0];

    const showStatus = (message: string): void => {
        list.replaceChildren(el('li', 'news-status', message));
    };

    const show = async (source: Source, force = false): Promise<void> => {
        active = source;
        for (const tab of tabs.querySelectorAll<HTMLButtonElement>('.news-tab')) {
            tab.setAttribute('aria-pressed', String(tab.dataset['source'] === source.id));
        }
        if (homeLink) homeLink.href = source.home;

        let items = force ? undefined : cache.get(source.id);
        if (!items) {
            showStatus('Loading headlines...');
            try {
                const stories = await source.list();
                items = stories.filter(story => story.title).map(story => renderStory(source, story, list));
                if (items.length === 0) throw new Error('Empty feed');
                cache.set(source.id, items);
            } catch {
                if (active === source) showStatus('Headlines unavailable. Try Refresh.');
                return;
            }
        }
        // A slow feed must not overwrite a tab the user has since switched to
        if (active !== source) return;
        list.replaceChildren(...items);
        list.scrollTop = 0;
    };

    for (const source of SOURCES) {
        const tab = el('button', 'news-tab', source.label);
        tab.type = 'button';
        tab.dataset['source'] = source.id;
        tab.addEventListener('click', () => {
            localStorage.setItem(TAB_KEY, source.id);
            void show(source);
        });
        tabs.appendChild(tab);
    }

    refreshBtn?.addEventListener('click', () => {
        void show(active, true);
    });

    void show(active);
}
