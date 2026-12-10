// src/main.ts
import { initRouter } from './core/router';
import { initOverlayFocus } from './core/focus';
import { initAmbientBackground } from './core/ambientBg';
import { initDashboard } from './tools/dashboard/ts/index';

document.addEventListener('DOMContentLoaded', () => {
    // 1. Core routing and initial UI
    initRouter();
    initOverlayFocus();
    initDashboard();

    // 2. Background canvas runs in animation frame after initial layout is clean
    requestAnimationFrame(() => {
        // Dev only: /ambientbg2 previews the dark colours, /ambientbg1 and / keep the blue ones
        if (import.meta.env.DEV && location.pathname === '/ambientbg2') {
            void import('./core/ambientBg2').then(({ initAmbientBackground2 }) => {
                initAmbientBackground2();
            });
            return;
        }
        initAmbientBackground();
    });
});

document.getElementById('btn-back-to-top')?.addEventListener('click', event => {
    event.preventDefault(); // keep #top out of the address bar
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('main-stage')?.scrollTo({ top: 0, behavior: 'smooth' });
});
