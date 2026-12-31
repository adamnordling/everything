// src/main.ts
import { closeMobileDrawer, initRouter, preloadTools } from './core/router';
import { scrollBehavior } from './core/dom';
import { initOverlayFocus } from './core/focus';
import { initMotion } from './core/motion';
import { initTheme } from './core/theme';
import { initReadMore } from './core/readMore';
import { initReveal } from './core/reveal';
import { initAmbientBackground } from './core/ambientBg';
import { initDashboard } from './tools/dashboard/ts/index';
import { initTooltips } from './tools/dashboard/ts/tooltips';

// Before anything is drawn, so that a saved light mode does not start out dark
initTheme();
initMotion();

document.addEventListener('DOMContentLoaded', () => {
    // 1. Core routing and initial UI
    initRouter();
    initOverlayFocus();
    initTooltips(document.body);
    preloadTools(initDashboard());
    initReadMore();
    initReveal();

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
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
    document.getElementById('main-stage')?.scrollTo({ top: 0, behavior: scrollBehavior() });
});
/** Space the button needs under the content: its height, its gap to the screen edge, and a little air. Stays under the 80px "at the end" slack. */
const TO_TOP_ROOM = 74;
let paddedPanel: HTMLElement | null = null;

/** The last thing on the page that takes up room; scroll boxes count as one piece. */
function lastContent(el: Element): Element {
    for (let child = el.lastElementChild; child; child = child.previousElementSibling) {
        const style = getComputedStyle(child);
        if (child.getBoundingClientRect().height <= 0 || style.position === 'fixed' || style.position === 'absolute')
            continue;
        return style.overflow === 'visible' ? lastContent(child) : child;
    }
    return el;
}

/** Pages with their own space at the end are left alone; the others get just the missing room. */
function makeRoomForToTop(): void {
    const panel = Array.from(document.querySelectorAll<HTMLElement>('.stage-content > .view-panel')).find(
        p => getComputedStyle(p).display !== 'none'
    );
    if (!panel || panel.id === 'view-dashboard') return;
    panel.style.paddingBottom = '';
    const end = lastContent(panel).getBoundingClientRect().bottom + window.scrollY;
    const missing = TO_TOP_ROOM - (document.documentElement.scrollHeight - end);
    if (missing > 0) {
        panel.style.paddingBottom = `${Math.ceil(missing)}px`;
        paddedPanel = panel;
    }
}

let roomChecked = false;

// Pops up only at the very end of a long page
window.addEventListener(
    'scroll',
    () => {
        if (!toTop) return;
        const root = document.documentElement;
        const added = paddedPanel ? parseFloat(paddedPanel.style.paddingBottom) || 0 : 0;
        // Close to the end the content would have had without the room made for the button
        const nearEnd = window.scrollY > 300 && window.innerHeight + window.scrollY >= root.scrollHeight - added - 80;

        if (nearEnd && !roomChecked) {
            makeRoomForToTop();
            roomChecked = true;
        } else if (!nearEnd && roomChecked) {
            if (paddedPanel) paddedPanel.style.paddingBottom = '';
            paddedPanel = null;
            roomChecked = false;
        }
        // A pixel of slack: scroll positions are fractional on zoomed screens
        // The dashboard is too short a scroll to need the button
        const onDashboard = Boolean(document.getElementById('view-dashboard')?.offsetParent);
        const atEnd = window.innerHeight + window.scrollY >= root.scrollHeight - 2;
        toTop.classList.toggle('is-shown', !onDashboard && nearEnd && atEnd);
    },
    { passive: true }
);
