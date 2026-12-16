// Tells the stylesheet which edges of the calendar and agenda box have more to scroll to.

export function initAgendaScroll(box: HTMLElement): void {
    const update = (): void => {
        // A pixel of slack: scroll positions are fractional on zoomed screens
        box.classList.toggle('has-more-above', box.scrollTop > 1);
        box.classList.toggle('has-more-below', box.scrollTop + box.clientHeight < box.scrollHeight - 1);
    };

    box.addEventListener('scroll', update, { passive: true });
    // The box for the window's size, its blocks for tasks and routines coming and going
    const sizes = new ResizeObserver(update);
    sizes.observe(box);
    for (const block of box.children) sizes.observe(block);
}
