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
    let spy: IntersectionObserver | undefined;

    nav.addEventListener('click', e => {
        const button = (e.target as Element).closest<HTMLElement>('[data-rail]');
        if (!button) return;
        const index = Number(button.dataset['rail']);
        const { target } = current[index] ?? {};
        if (!target) return;
        if (target instanceof HTMLDetailsElement) target.open = true;
        jumpTo(target, index === current.length - 1);
    });

    return sections => {
        spy?.disconnect();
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
        spy = new IntersectionObserver(
            entries => {
                for (const entry of entries) {
                    const index = current.findIndex(s => s.target === entry.target);
                    if (entry.isIntersecting && index >= 0) mark(index);
                }
            },
            { rootMargin: '-25% 0px -60% 0px', threshold: 0.01 }
        );
        for (const { target } of sections) {
            target.style.scrollMarginTop = '88px';
            spy.observe(target);
        }
    };
}
