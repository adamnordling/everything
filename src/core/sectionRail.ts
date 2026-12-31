import { escapeHtml as esc, scrollBehavior } from './dom';

export interface RailSection {
    label: string;
    target: HTMLElement;
}

/** The element that scrolls the page the target is in: the page itself unless an ancestor scrolls instead. */
function scroller(from: HTMLElement): HTMLElement {
    for (let node = from.parentElement; node; node = node.parentElement) {
        const { overflowY } = getComputedStyle(node);
        if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node;
    }
    return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}

/** Scrolls to a section; the last one goes to the very end of the page, which may be below its top. */
export function jumpTo(target: HTMLElement, toEnd: boolean): void {
    if (!toEnd) {
        target.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
        return;
    }
    const box = scroller(target);
    box.scrollTo({ top: box.scrollHeight, behavior: scrollBehavior() });
}

interface SectionSpy {
    /** Marks a section that is being jumped to, and keeps it marked until the page is scrolled again. */
    hold: (index: number) => void;
    stop: () => void;
}

/**
 * Tells `mark` which section is being read: the last one that starts above a line a third down the screen. Short
 * sections at the end never get that high, so over the last stretch the line sinks to the bottom and each has its turn.
 * Nothing is measured while `host` is hidden.
 */
export function spySections(
    host: HTMLElement,
    targets: readonly HTMLElement[],
    mark: (index: number) => void
): SectionSpy {
    const stopped = new AbortController();
    let marked = -1;
    let queued = false;
    let held: number | undefined;

    const show = (index: number): void => {
        if (index === marked) return;
        marked = index;
        mark(index);
    };
    const update = (): void => {
        queued = false;
        const [first] = targets;
        if (!first || !host.offsetWidth || held !== undefined || stopped.signal.aborted) return;
        const { scrollTop, scrollHeight, clientHeight } = scroller(first);
        const room = scrollHeight - clientHeight;
        const high = clientHeight / 3;
        // On a page that hardly scrolls, all of it is the last stretch
        const stretch = Math.min(room, clientHeight - high);
        const sunk = stretch > 0 ? Math.max(0, 1 - (room - scrollTop) / stretch) : 0;
        const line = high + (clientHeight - high) * sunk;
        let index = 0;
        targets.forEach((target, i) => {
            const { top, height } = target.getBoundingClientRect();
            if (height && top <= line) index = i;
        });
        show(index);
    };
    const schedule = (): void => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(update);
    };
    const holdFor = (ms: number): void => {
        window.clearTimeout(held);
        held = window.setTimeout(() => {
            held = undefined;
        }, ms);
    };

    document.addEventListener(
        'scroll',
        () => {
            // Still on the way to the section that was jumped to
            if (held !== undefined) holdFor(150);
            else schedule();
        },
        { capture: true, passive: true, signal: stopped.signal }
    );
    // Also tells when the view is opened again
    const sizes = new ResizeObserver(schedule);
    sizes.observe(host);

    return {
        hold: (index): void => {
            show(index);
            holdFor(300);
        },
        stop: (): void => {
            stopped.abort();
            sizes.disconnect();
        }
    };
}

/**
 * The quick-jump rail (styled in `sectionRail.css`) for sections the tool finds on its own. Returns a function to call
 * again with the sections whenever they change; the rail is hidden while there are fewer than two.
 */
export function createSectionRail(host: HTMLElement, title: string): (sections: RailSection[]) => void {
    const nav = document.createElement('nav');
    nav.className = 'side-rail';
    nav.hidden = true;
    nav.setAttribute('aria-label', `${title}: quick jump`);
    host.append(nav);

    let current: RailSection[] = [];
    let spy: SectionSpy | undefined;

    nav.addEventListener('click', e => {
        const button = (e.target as Element).closest<HTMLElement>('[data-rail]');
        if (!button) return;
        const index = Number(button.dataset['rail']);
        const { target } = current[index] ?? {};
        if (!target) return;
        if (target instanceof HTMLDetailsElement) target.open = true;
        spy?.hold(index);
        jumpTo(target, index === current.length - 1);
    });

    return sections => {
        spy?.stop();
        current = sections;
        nav.hidden = sections.length < 2;
        const buttons = sections.map(
            ({ label }, i) =>
                `<button type="button" class="rail-btn" data-rail="${String(i)}"><span class="rail-num">${String(i + 1).padStart(2, '0')}</span><span class="rail-label">${esc(label)}</span></button>`
        );
        nav.innerHTML = `<div class="rail-title">${esc(title.toUpperCase())}</div>${buttons.join('')}`;
        const mark = (index: number): void => {
            nav.querySelectorAll<HTMLElement>('[data-rail]').forEach(btn => {
                btn.classList.toggle('is-in-view', btn.dataset['rail'] === String(index));
            });
        };
        mark(0);
        if (sections.length < 2) return;
        for (const { target } of sections) target.style.scrollMarginTop = '88px';
        spy = spySections(
            nav,
            sections.map(s => s.target),
            mark
        );
    };
}
