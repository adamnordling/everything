// The saved choice, or else the system's. The button and live system changes are in src/core/theme.ts
{
    let saved = null;
    try {
        saved = localStorage.getItem('everything:theme:v1');
    } catch {
        // Storage is blocked: the system's setting decides
    }
    const light =
        saved === 'light' || (saved !== 'dark' && window.matchMedia('(prefers-color-scheme: light)').matches);
    const touch = window.matchMedia('(pointer: coarse)').matches;
    // The same as --bg-canvas in src/styles/variables.css
    const colour = light ? (touch ? '#e7e6e3' : '#edece9') : touch ? '#121212' : '#0e0e0e';
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    // Only found on pages that load this after the tags; on the main page theme.ts sets them
    document.querySelectorAll('meta[name="theme-color"]').forEach(meta => {
        meta.setAttribute('content', colour);
    });
}
