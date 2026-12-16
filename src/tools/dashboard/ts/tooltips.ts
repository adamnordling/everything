// Hover cards in the same style as the IP and DNS ones, for anything on the page with a title.

export function initTooltips(root: HTMLElement): void {
    const tip = document.createElement('div');
    tip.className = 'hover-tip';
    tip.id = 'hover-tip';
    tip.setAttribute('role', 'tooltip');
    document.body.append(tip);
    let owner: HTMLElement | null = null;

    const hide = (): void => {
        tip.classList.remove('is-shown');
        owner?.removeAttribute('aria-describedby');
        owner = null;
    };

    const show = (target: EventTarget | null): void => {
        // An iframe's title is its name; the job tracker draws its own card for a job's steps
        const node =
            target instanceof Element
                ? target.closest<HTMLElement>('[title]:not(iframe), [data-tip]:not(.jt-path)')
                : null;
        if (node === owner) return;
        hide();
        // A dialog is drawn above everything on the page, so it keeps the browser's own tooltip
        if (!node || !root.contains(node) || node.closest('dialog')) return;
        // Moved off `title` so the browser's own tooltip does not appear as well; scripts may set it again
        if (node.title) {
            // An icon button may have no other name than its title
            if (!node.textContent?.trim() && !node.hasAttribute('aria-label')) {
                node.setAttribute('aria-label', node.title);
            }
            node.dataset['tip'] = node.title;
            node.removeAttribute('title');
        }
        owner = node;
        node.setAttribute('aria-describedby', tip.id);
        tip.textContent = node.dataset['tip'] ?? '';

        // Measured from the left edge: further right, the card would wrap to fit the space left
        tip.style.left = '0px';
        const box = node.getBoundingClientRect();
        const left = Math.max(
            8,
            Math.min(box.left + (box.width - tip.offsetWidth) / 2, window.innerWidth - tip.offsetWidth - 8)
        );
        const above = box.bottom + 8 + tip.offsetHeight > window.innerHeight;
        tip.style.left = `${left}px`;
        tip.style.top = `${above ? box.top - tip.offsetHeight - 8 : box.bottom + 8}px`;
        tip.style.setProperty('--arrow', `${box.left + box.width / 2 - left}px`);
        tip.classList.toggle('is-above', above);
        tip.classList.add('is-shown');
    };

    // Touch screens have no hover, and a card would only cover what was tapped
    root.addEventListener('pointerover', e => {
        if (e.pointerType === 'mouse') show(e.target);
    });
    root.addEventListener('pointerleave', hide);
    root.addEventListener('focusin', e => {
        if (e.target instanceof Element && e.target.matches(':focus-visible')) show(e.target);
    });
    root.addEventListener('focusout', hide);
    // A tap shows the card of an item that has nothing else to do when pressed
    root.addEventListener('click', e => {
        if (e.target instanceof Element && e.target.closest('[data-tip-tap]')) show(e.target);
        else hide();
    });
    window.addEventListener('scroll', hide, { passive: true, capture: true });
}
