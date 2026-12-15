/** A short-lived message floating above `target`; replaces any earlier one. */
export function showCopyBadge(target: HTMLElement, message = '✓ Copied!'): void {
    document.querySelectorAll('.inline-copy-badge').forEach(old => {
        old.remove();
    });

    const rect = target.getBoundingClientRect();
    const badge = document.createElement('div');
    badge.className = 'inline-copy-badge';
    badge.textContent = message;
    document.body.appendChild(badge);

    const badgeRect = badge.getBoundingClientRect();
    badge.style.top = `${Math.max(8, rect.top - badgeRect.height - 6)}px`;
    badge.style.left = `${Math.max(8, rect.left + (rect.width - badgeRect.width) / 2)}px`;

    setTimeout(() => {
        badge.classList.add('fade-out');
        setTimeout(() => {
            badge.remove();
        }, 200);
    }, 1200);
}
