import { escapeHtml as esc } from './dom';

export interface RailSection {
    label: string;
    target: HTMLElement;
}

/**
 * The quick-jump rail (styled in `sectionRail.css`) for sections the tool finds on its own. Returns a function to call
 * again with the sections whenever they change; the rail is hidden while there are fewer than two.
 * `root` is what "Top" scrolls to.
 */
export function createSectionRail(
    host: HTMLElement,
    root: HTMLElement,
    title: string
): (sections: RailSection[]) => void {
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
        const value = button.dataset['rail'] ?? '';
        if (value === 'top') {
            root.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
        }
        const { target } = current[Number(value)] ?? {};
        if (!target) return;
        if (target instanceof HTMLDetailsElement) target.open = true;
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    return sections => {
        spy?.disconnect();
        current = sections;
        nav.hidden = sections.length < 2;
        const buttons = sections.map(
            ({ label }, i) =>
                `<button type="button" class="rail-btn" data-rail="${String(i)}" title="${esc(label)}"><span class="rail-num">${String(i + 1).padStart(2, '0')}</span><span class="rail-label">${esc(label)}</span></button>`
        );
        nav.innerHTML = `<div class="rail-title">${esc(title.toUpperCase())}</div>${buttons.join('')}<button type="button" class="rail-btn rail-top" data-rail="top" title="Back to top"><span class="rail-num">↑</span><span class="rail-label">Top</span></button>`;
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
