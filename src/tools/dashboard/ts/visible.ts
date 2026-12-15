/** False while another tool is open or the browser tab is in the background. */
export const isDashboardVisible = (): boolean =>
    !document.hidden && document.getElementById('view-dashboard')?.style.display !== 'none';

/** Runs `refresh` when the visitor comes back, for blocks that pause while out of sight. */
export function onDashboardReturn(refresh: () => void): void {
    window.addEventListener('dashboard-shown', refresh);
    document.addEventListener('visibilitychange', () => {
        if (isDashboardVisible()) refresh();
    });
}
