// src/main.ts
import { closeMobileDrawer, initRouter } from './core/router';
import { initOverlayFocus } from './core/focus';
import { initTheme } from './core/theme';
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

    // The sidebar's export and import open the same dialog as the footer's buttons
    for (const mode of ['export', 'import']) {
        document.getElementById(`btn-side-${mode}`)?.addEventListener('click', () => {
            closeMobileDrawer();
            document.getElementById(`btn-${mode}-data`)?.click();
        });
    }

    // 2. Background canvas runs in animation frame after initial layout is clean
    requestAnimationFrame(() => {
        initAmbientBackground();
    });
});

document.getElementById('btn-back-to-top')?.addEventListener('click', event => {
    event.preventDefault(); // keep #top out of the address bar
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('main-stage')?.scrollTo({ top: 0, behavior: 'smooth' });
});
