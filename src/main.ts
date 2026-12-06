import { initRouter } from './core/router';
import { initAmbientBackground } from './core/ambientBg';
import { initDashboard } from './tools/dashboard/ts/index';

document.addEventListener('DOMContentLoaded', () => {
    // 1. Critical path: load router & dashboard immediately
    initRouter();
    initDashboard();

    // 2. Non-critical path: run canvas paint in idle callback (with braces)
    if ('requestIdleCallback' in window) {
        window.requestIdleCallback(
            () => {
                initAmbientBackground();
            },
            { timeout: 1200 }
        );
    } else {
        setTimeout(() => {
            initAmbientBackground();
        }, 60);
    }
});

document.getElementById('btn-back-to-top')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('main-stage')?.scrollTo({ top: 0, behavior: 'smooth' });
});
