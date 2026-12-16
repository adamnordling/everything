// Dark unless light was chosen. The button and the rest of the theme are in src/core/theme.ts
try {
    const light = localStorage.getItem('everything:theme:v1') === 'light';
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
} catch {
    // Storage is blocked: the styles are dark without the attribute
}
