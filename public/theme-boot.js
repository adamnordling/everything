// The saved choices, or else the system's. The buttons and live system changes are in src/core/theme.ts and motion.ts
{
    const read = key => {
        try {
            return localStorage.getItem(key);
        } catch {
            // Storage is blocked: the system's setting decides
            return null;
        }
    };
    const saved = read('everything:theme:v1');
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

    const motion = read('everything:motion:v1');
    const still =
        motion === 'off' || (motion !== 'on' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    document.documentElement.dataset.motion = still ? 'off' : 'on';
}
