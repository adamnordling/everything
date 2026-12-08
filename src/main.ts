// src/main.ts
import { initRouter } from './core/router';
import { initAmbientBackground } from './core/ambientBg';
import { initDashboard } from './tools/dashboard/ts/index';

document.addEventListener('DOMContentLoaded', () => {
    // 1. Core routing and initial UI
    initRouter();
    initDashboard();

    // 2. Background canvas runs in animation frame after initial layout is clean
    requestAnimationFrame(() => {
        initAmbientBackground();
    });
});

document.getElementById('btn-back-to-top')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('main-stage')?.scrollTo({ top: 0, behavior: 'smooth' });
});
