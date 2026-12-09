import { $, req } from './dom';

const sidebar = $('#app-sidebar');
const backdrop = $('#sidebar-backdrop');

const NAV_STORAGE_KEY = 'everything_nav_state_v1';
const INACTIVITY_LIMIT_MS = 10 * 60 * 1000;
const VALID_VIEWS = new Set([
    'dashboard',
    'tool-youtube',
    'tool-winopt',
    'tool-handbook',
    'tool-flashcards',
    'tool-brainlab',
    'tool-media',
    'tool-hasher',
    'tool-ogmaker',
    'tool-favicon',
    'tool-qr',
    'tool-preview',
    'tool-timer',
    'tool-text',
    'tool-network',
    'tool-image',
    'tool-random',
    'tool-dns',
    'tool-tokens'
]);

interface NavState {
    view: string;
    scrollY: Record<string, number>;
    lastActiveAt: number;
}

let activeView = 'dashboard';
let navState: NavState = {
    view: 'dashboard',
    scrollY: {},
    lastActiveAt: Date.now()
};

function loadNavState(): NavState {
    try {
        const raw = localStorage.getItem(NAV_STORAGE_KEY);
        if (!raw) return { view: 'dashboard', scrollY: {}, lastActiveAt: Date.now() };
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            return { view: 'dashboard', scrollY: {}, lastActiveAt: Date.now() };
        }

        const record = parsed as Record<string, unknown>;
        const rawScroll = record['scrollY'];
        const scrollY: Record<string, number> = {};
        if (typeof rawScroll === 'object' && rawScroll !== null && !Array.isArray(rawScroll)) {
            for (const [key, val] of Object.entries(rawScroll)) {
                if (typeof val === 'number' && Number.isFinite(val)) {
                    scrollY[key] = val;
                }
            }
        }

        return {
            view: typeof record['view'] === 'string' && VALID_VIEWS.has(record['view']) ? record['view'] : 'dashboard',
            scrollY,
            lastActiveAt: typeof record['lastActiveAt'] === 'number' ? record['lastActiveAt'] : 0
        };
    } catch {
        return { view: 'dashboard', scrollY: {}, lastActiveAt: Date.now() };
    }
}

let cachedScrollY = 0;

function saveNavState(touchActivity: boolean, scrollOffset = cachedScrollY): void {
    navState.view = activeView;
    navState.scrollY[activeView] = scrollOffset;
    if (touchActivity) {
        navState.lastActiveAt = Date.now();
    }
    try {
        localStorage.setItem(NAV_STORAGE_KEY, JSON.stringify(navState));
    } catch {
        // Ignore quota limits
    }
}

export function closeMobileDrawer(): void {
    sidebar?.classList.remove('drawer-open');
    backdrop?.classList.remove('active');
    document.documentElement.classList.remove('drawer-scroll-lock');
}

let drawerBgUrl = '';
let drawerBgSize = '';

/** The drawer sits over page content, so it paints a snapshot of the ambient canvas instead of being transparent. */
function paintDrawerBackground(): void {
    const canvas = document.getElementById('ambient-bg-canvas');
    if (!sidebar || !(canvas instanceof HTMLCanvasElement)) return;
    const size = `${canvas.width}x${canvas.height}`;
    if (drawerBgUrl && size === drawerBgSize) return;
    canvas.toBlob(
        blob => {
            if (!blob) return;
            if (drawerBgUrl) URL.revokeObjectURL(drawerBgUrl);
            drawerBgUrl = URL.createObjectURL(blob);
            drawerBgSize = size;
            sidebar.style.setProperty(
                '--drawer-bg',
                `linear-gradient(rgba(8, 16, 36, 0.4), rgba(8, 16, 36, 0.4)), url(${drawerBgUrl})`
            );
        },
        'image/jpeg',
        0.92
    );
}

export function openMobileDrawer(): void {
    paintDrawerBackground();
    sidebar?.classList.add('drawer-open');
    backdrop?.classList.add('active');
    document.documentElement.classList.add('drawer-scroll-lock');
}

export async function switchView(targetView: string, restoreScroll = false): Promise<void> {
    closeMobileDrawer();

    const safeView = VALID_VIEWS.has(targetView) ? targetView : 'dashboard';
    if (activeView !== safeView) {
        navState.scrollY[activeView] = cachedScrollY;
    }
    activeView = safeView;

    const navButtons = document.querySelectorAll<HTMLButtonElement>('.sidebar-nav .nav-item');
    const viewDashboard = req('#view-dashboard');
    const viewYoutube = req('#view-tool-youtube');
    const viewWinOpt = req('#view-tool-winopt');
    const viewHandbook = req('#view-tool-handbook');
    const viewFlashcards = req('#view-tool-flashcards');
    const viewBrainLab = req('#view-tool-brainlab');
    const viewMedia = req('#view-tool-media');
    const viewHasher = req('#view-tool-hasher');
    const viewOgMaker = req('#view-tool-ogmaker');
    const viewFavicon = req('#view-tool-favicon');
    const viewQr = req('#view-tool-qr');
    const viewPreview = req('#view-tool-preview');
    const viewTimer = req('#view-tool-timer');
    const viewText = req('#view-tool-text');
    const viewNetwork = req('#view-tool-network');
    const viewImage = req('#view-tool-image');
    const viewRandom = req('#view-tool-random');
    const viewDns = req('#view-tool-dns');
    const viewTokens = req('#view-tool-tokens');

    navButtons.forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-view') === safeView);
    });

    viewDashboard.style.display = 'none';
    viewYoutube.style.display = 'none';
    viewWinOpt.style.display = 'none';
    viewHandbook.style.display = 'none';
    viewFlashcards.style.display = 'none';
    viewBrainLab.style.display = 'none';
    viewMedia.style.display = 'none';
    viewHasher.style.display = 'none';
    viewOgMaker.style.display = 'none';
    viewFavicon.style.display = 'none';
    viewQr.style.display = 'none';
    viewPreview.style.display = 'none';
    viewTimer.style.display = 'none';
    viewText.style.display = 'none';
    viewNetwork.style.display = 'none';
    viewImage.style.display = 'none';
    viewRandom.style.display = 'none';
    viewDns.style.display = 'none';
    viewTokens.style.display = 'none';

    if (safeView === 'tool-youtube') {
        viewYoutube.style.display = 'flex';
        const { initYoutube } = await import('../tools/youtube/index');
        initYoutube();
    } else if (safeView === 'tool-winopt') {
        viewWinOpt.style.display = 'flex';
        const { initWindowsOptimizer } = await import('../tools/windowsOptimizer/index');
        initWindowsOptimizer();
    } else if (safeView === 'tool-handbook') {
        viewHandbook.style.display = 'flex';
        const { initDeveloperHandbook } = await import('../tools/developerHandbook/index');
        initDeveloperHandbook();
    } else if (safeView === 'tool-flashcards') {
        viewFlashcards.style.display = 'flex';
        const { initFlashcards } = await import('../tools/flashcards/index');
        initFlashcards();
    } else if (safeView === 'tool-brainlab') {
        viewBrainLab.style.display = 'flex';
        const { initBrainLab } = await import('../tools/brainLab/index');
        initBrainLab();
    } else if (safeView === 'tool-media') {
        viewMedia.style.display = 'flex';
        const { initMediaConverter } = await import('../tools/mediaConverter/index');
        initMediaConverter();
    } else if (safeView === 'tool-hasher') {
        viewHasher.style.display = 'flex';
        const { initHashStudio } = await import('../tools/hashStudio/index');
        initHashStudio();
    } else if (safeView === 'tool-ogmaker') {
        viewOgMaker.style.display = 'flex';
        const { initOgMaker } = await import('../tools/ogMaker/index');
        initOgMaker();
    } else if (safeView === 'tool-favicon') {
        viewFavicon.style.display = 'flex';
        const { initFaviconStudio } = await import('../tools/faviconStudio/index');
        initFaviconStudio();
    } else if (safeView === 'tool-qr') {
        viewQr.style.display = 'flex';
        const { initQrStudio } = await import('../tools/qrStudio/index');
        initQrStudio();
    } else if (safeView === 'tool-preview') {
        viewPreview.style.display = 'flex';
        const { initFilePreviewer } = await import('../tools/filePreviewer/index');
        initFilePreviewer();
    } else if (safeView === 'tool-timer') {
        viewTimer.style.display = 'flex';
        const { initTimer } = await import('../tools/timer/index');
        initTimer();
    } else if (safeView === 'tool-text') {
        viewText.style.display = 'flex';
        const { initTextToolkit } = await import('../tools/textToolkit/index');
        initTextToolkit();
    } else if (safeView === 'tool-network') {
        viewNetwork.style.display = 'flex';
        const { initSubnetEngine } = await import('../tools/subnetEngine/index');
        initSubnetEngine();
    } else if (safeView === 'tool-image') {
        viewImage.style.display = 'flex';
        const { initImageStudio } = await import('../tools/imageStudio/index');
        initImageStudio();
    } else if (safeView === 'tool-random') {
        viewRandom.style.display = 'flex';
        const { initRandomizer } = await import('../tools/randomizer/index');
        initRandomizer();
    } else if (safeView === 'tool-dns') {
        viewDns.style.display = 'flex';
        const { initDnsLookup } = await import('../tools/dnsLookup/index');
        initDnsLookup();
    } else if (safeView === 'tool-tokens') {
        viewTokens.style.display = 'flex';
        const { initTokenLab } = await import('../tools/tokenLab/index');
        initTokenLab();
    } else {
        viewDashboard.style.display = 'block';
    }

    const targetTop = restoreScroll ? (navState.scrollY[safeView] ?? 0) : 0;
    if (targetTop > 0 || cachedScrollY > 0) {
        requestAnimationFrame(() => {
            window.scrollTo(0, targetTop);
            cachedScrollY = targetTop;
        });
    }

    saveNavState(true, targetTop);
}

const prefetchedViews = new Set<string>();

function preloadView(targetView: string): void {
    if (targetView === 'dashboard' || prefetchedViews.has(targetView)) return;
    prefetchedViews.add(targetView);

    if (targetView === 'tool-youtube') void import('../tools/youtube/index');
    else if (targetView === 'tool-winopt') void import('../tools/windowsOptimizer/index');
    else if (targetView === 'tool-handbook') void import('../tools/developerHandbook/index');
    else if (targetView === 'tool-flashcards') void import('../tools/flashcards/index');
    else if (targetView === 'tool-brainlab') void import('../tools/brainLab/index');
    else if (targetView === 'tool-media') void import('../tools/mediaConverter/index');
    else if (targetView === 'tool-hasher') void import('../tools/hashStudio/index');
    else if (targetView === 'tool-ogmaker') void import('../tools/ogMaker/index');
    else if (targetView === 'tool-favicon') void import('../tools/faviconStudio/index');
    else if (targetView === 'tool-qr') void import('../tools/qrStudio/index');
    else if (targetView === 'tool-preview') void import('../tools/filePreviewer/index');
    else if (targetView === 'tool-timer') void import('../tools/timer/index');
    else if (targetView === 'tool-text') void import('../tools/textToolkit/index');
    else if (targetView === 'tool-network') void import('../tools/subnetEngine/index');
    else if (targetView === 'tool-image') void import('../tools/imageStudio/index');
    else if (targetView === 'tool-random') void import('../tools/randomizer/index');
    else if (targetView === 'tool-dns') void import('../tools/dnsLookup/index');
    else if (targetView === 'tool-tokens') void import('../tools/tokenLab/index');
}
export function initRouter(): void {
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
    }

    const navButtons = document.querySelectorAll<HTMLButtonElement>('.sidebar-nav .nav-item');
    navButtons.forEach(btn => {
        const triggerPreload = (): void => {
            const target = btn.getAttribute('data-view');
            if (target) preloadView(target);
        };
        btn.addEventListener('pointerenter', triggerPreload, { once: true, passive: true });
        btn.addEventListener('touchstart', triggerPreload, { once: true, passive: true });
        btn.addEventListener('focus', triggerPreload, { once: true, passive: true });

        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-view') || 'dashboard';
            void switchView(target, false);
        });
    });

    $('#btn-mobile-home')?.addEventListener('click', () => {
        void switchView('dashboard', false).then(() => {
            window.scrollTo({ top: 0 });
            $('#main-stage')?.scrollTo({ top: 0 });
        });
    });

    $('#btn-mobile-menu')?.addEventListener('click', e => {
        e.stopPropagation();
        openMobileDrawer();
    });
    $('#btn-drawer-close')?.addEventListener('click', closeMobileDrawer);
    backdrop?.addEventListener('click', closeMobileDrawer);

    window.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Escape' && sidebar?.classList.contains('drawer-open')) {
            closeMobileDrawer();
        }
    });

    backdrop?.addEventListener(
        'touchmove',
        (e: TouchEvent): void => {
            e.preventDefault();
        },
        { passive: false }
    );

    // Deliberate swipe right on the dashboard opens the drawer, swipe left closes it. The threshold is high enough not to clash with the calendar's month swipe.
    const SWIPE_MIN_PX = 110;
    let swipeX = 0;
    let swipeY = 0;
    let swipeValid = false;
    const isHorizontalScroller = (el: Element | null): boolean => {
        for (; el && el !== document.body; el = el.parentElement) {
            if (el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
        }
        return false;
    };
    window.addEventListener(
        'touchstart',
        (e: TouchEvent): void => {
            const t = e.touches[0];
            swipeValid =
                e.touches.length === 1 &&
                window.innerWidth <= 1024 &&
                !(e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) &&
                !isHorizontalScroller(e.target instanceof Element ? e.target : null);
            swipeX = t.clientX;
            swipeY = t.clientY;
        },
        { passive: true }
    );
    window.addEventListener(
        'touchend',
        (e: TouchEvent): void => {
            if (!swipeValid) return;
            const t = e.changedTouches[0];
            const dx = t.clientX - swipeX;
            const dy = t.clientY - swipeY;
            if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 2.5) return;
            const isOpen = sidebar?.classList.contains('drawer-open');
            if (dx > 0 && !isOpen && activeView === 'dashboard') openMobileDrawer();
            else if (dx < 0 && isOpen) closeMobileDrawer();
        },
        { passive: true }
    );

    window.addEventListener('resize', (): void => {
        if (window.innerWidth > 1024 && sidebar?.classList.contains('drawer-open')) {
            closeMobileDrawer();
        }
    });

    let scrollTimer: number | undefined;
    window.addEventListener(
        'scroll',
        () => {
            cachedScrollY = window.scrollY;
            window.clearTimeout(scrollTimer);
            scrollTimer = window.setTimeout(() => {
                saveNavState(true, cachedScrollY);
            }, 150);
        },
        { passive: true }
    );

    let lastTouchSave = 0;
    const markUserActive = (): void => {
        const now = Date.now();
        if (now - lastTouchSave > 15000) {
            lastTouchSave = now;
            saveNavState(true);
        }
    };
    window.addEventListener('pointerdown', markUserActive, { passive: true });
    window.addEventListener('keydown', markUserActive, { passive: true });

    window.addEventListener('pagehide', () => {
        saveNavState(false);
    });

    navState = loadNavState();
    const elapsedMs = Date.now() - navState.lastActiveAt;

    if (elapsedMs > INACTIVITY_LIMIT_MS || !navState.lastActiveAt) {
        navState = { view: 'dashboard', scrollY: {}, lastActiveAt: Date.now() };
        void switchView('dashboard', false);
    } else {
        void switchView(navState.view, true);
    }
}
