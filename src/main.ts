// src/main.ts
import { closeMobileDrawer, initRouter } from './core/router';
import { initOverlayFocus } from './core/focus';
import { initTheme } from './core/theme';
import { initReadMore } from './core/readMore';
import { initAmbientBackground } from './core/ambientBg';
import { initDashboard } from './tools/dashboard/ts/index';
import { initTooltips } from './tools/dashboard/ts/tooltips';

// Before anything is drawn, so that a saved light mode does not start out dark
initTheme();

document.addEventListener('DOMContentLoaded', () => {
    // 1. Core routing and initial UI
    initRouter();
    initOverlayFocus();
    initTooltips(document.body);
    initDashboard();
    initReadMore();

    // The backup dialog these open would otherwise appear behind the drawer
    for (const mode of ['export', 'import']) {
        document.getElementById(`btn-${mode}-data`)?.addEventListener('click', closeMobileDrawer);
    }

    // 2. Background canvas runs in animation frame after initial layout is clean
    requestAnimationFrame(() => {
        initAmbientBackground();
    });
});

const toTop = document.getElementById('btn-back-to-top');
toTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('main-stage')?.scrollTo({ top: 0, behavior: 'smooth' });
});
// Only there once there is somewhere to go back up from
window.addEventListener(
    'scroll',
    () => {
        toTop?.classList.toggle('is-shown', window.scrollY > 300);
    },
    { passive: true }
);
