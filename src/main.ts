// src/main.ts
// First: the policy must exist before anything writes HTML
import './core/trustedTypes';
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
    // The timeout makes the painting its own task, so startup is not one long one
    requestAnimationFrame(() => {
        setTimeout(initAmbientBackground);
    });
});

document.getElementById('btn-back-to-top')?.addEventListener('click', event => {
    event.preventDefault(); // keep #top out of the address bar
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('main-stage')?.scrollTo({ top: 0, behavior: 'smooth' });
});
