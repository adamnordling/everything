import { $, req } from './dom';
import type { ToolId } from './tools';

const sidebar = $('#app-sidebar');
const backdrop = $('#sidebar-backdrop');

const NAV_STORAGE_KEY = 'everything_nav_state_v1';
const INACTIVITY_LIMIT_MS = 10 * 60 * 1000;

/** How each tool in `tools.ts` is loaded on demand; TypeScript reports one that is missing here. */
const LOADERS: Record<Exclude<ToolId, 'dashboard'>, () => Promise<() => void>> = {
    about: () => import('../tools/about/index').then(m => m.initAbout),
    youtube: () => import('../tools/youtube/index').then(m => m.initYoutube),
    winopt: () => import('../tools/windowsOptimizer/index').then(m => m.initWindowsOptimizer),
    handbook: () => import('../tools/developerHandbook/index').then(m => m.initDeveloperHandbook),
    flashcards: () => import('../tools/flashcards/index').then(m => m.initFlashcards),
    brainlab: () => import('../tools/brainLab/index').then(m => m.initBrainLab),
    media: () => import('../tools/mediaConverter/index').then(m => m.initMediaConverter),
    hasher: () => import('../tools/hashStudio/index').then(m => m.initHashStudio),
    ogmaker: () => import('../tools/ogMaker/index').then(m => m.initOgMaker),
    favicon: () => import('../tools/faviconStudio/index').then(m => m.initFaviconStudio),
    qr: () => import('../tools/qrStudio/index').then(m => m.initQrStudio),
    preview: () => import('../tools/filePreviewer/index').then(m => m.initFilePreviewer),
    timer: () => import('../tools/timer/index').then(m => m.initTimer),
    text: () => import('../tools/textToolkit/index').then(m => m.initTextToolkit),
    convert: () => import('../tools/converter/index').then(m => m.initConverter),
    salary: () => import('../tools/salary/index').then(m => m.initSalary),
    contrast: () => import('../tools/contrast/index').then(m => m.initContrast),
    markets: () => import('../tools/markets/index').then(m => m.initMarkets),
    network: () => import('../tools/subnetEngine/index').then(m => m.initSubnetEngine),
    image: () => import('../tools/imageStudio/index').then(m => m.initImageStudio),
    random: () => import('../tools/randomizer/index').then(m => m.initRandomizer),
    dns: () => import('../tools/dnsLookup/index').then(m => m.initDnsLookup),
    tokens: () => import('../tools/tokenLab/index').then(m => m.initTokenLab)
};

/** Looked up by view id, `tool-<id>`. */
const VIEWS = new Map(Object.entries(LOADERS).map(([id, load]) => [`tool-${id}`, load]));

const VALID_VIEWS = new Set(['dashboard', ...VIEWS.keys()]);

/** Dashboard blocks that can be linked to directly, e.g. /#water */
const SECTIONS: Record<string, string | undefined> = {
    weather: '.weather-block',
    news: '.news-block',
    calendar: '.calendar-agenda-item',
    deadlines: '.deadlines-agenda-item',
    tasks: '.tasks-agenda-item',
    water: '.water-agenda-item',
    routine: '.habits-agenda-item'
};

let panelCache: Record<string, HTMLElement> | undefined;
function getPanels(): Record<string, HTMLElement> {
    panelCache ??= Object.fromEntries([...VALID_VIEWS].map(v => [v, req(`#view-${v}`)]));
    return panelCache;
}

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

/** Lets Android's Back button close the drawer instead of leaving the page (Chromium only). */
interface BackWatcher {
    onclose: (() => void) | null;
    destroy(): void;
}
const BackWatcherCtor = (window as unknown as { CloseWatcher?: new () => BackWatcher }).CloseWatcher;
let drawerWatcher: BackWatcher | null = null;

export function closeMobileDrawer(): void {
    drawerWatcher?.destroy();
    drawerWatcher = null;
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
    if (BackWatcherCtor && !drawerWatcher) {
        drawerWatcher = new BackWatcherCtor();
        drawerWatcher.onclose = closeMobileDrawer;
    }
    sidebar?.classList.add('drawer-open');
    backdrop?.classList.add('active');
    document.documentElement.classList.add('drawer-scroll-lock');
}

let hasShownView = false;

export async function switchView(targetView: string, restoreScroll = false, animate = true): Promise<void> {
    closeMobileDrawer();

    const safeView = VALID_VIEWS.has(targetView) ? targetView : 'dashboard';
    if (activeView !== safeView) {
        navState.scrollY[activeView] = cachedScrollY;
    }
    // The first view just appears, and so does a click on the view already shown
    const shouldAnimate = animate && hasShownView && activeView !== safeView;
    hasShownView = true;
    activeView = safeView;

    // Loaded before anything changes, so the old view stays on screen until the new one is ready
    const init = await VIEWS.get(safeView)?.();
    // Another view was chosen while this one was loading
    if (activeView !== safeView) return;

    const targetTop = restoreScroll ? (navState.scrollY[safeView] ?? 0) : 0;
    document.querySelectorAll<HTMLAnchorElement>('.sidebar-nav .nav-item').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-view') === safeView);
    });

    const panels = getPanels();
    Object.values(panels).forEach(panel => {
        panel.style.display = 'none';
    });
    panels[init ? safeView : 'dashboard'].classList.toggle('view-enter', shouldAnimate);
    if (init) {
        panels[safeView].style.display = 'flex';
        init();
    } else {
        panels.dashboard.style.display = 'block';
    }

    if (targetTop > 0 || cachedScrollY > 0) {
        window.scrollTo(0, targetTop);
        cachedScrollY = targetTop;
    }

    saveNavState(true, targetTop);
}

const prefetchedViews = new Set<string>();

function preloadView(targetView: string): void {
    if (targetView === 'dashboard' || prefetchedViews.has(targetView)) return;
    prefetchedViews.add(targetView);

    void VIEWS.get(targetView)?.();
}

/** Puts keyboard users inside the view they just opened, not back at the top of the menu. */
function focusStage(): void {
    $('#main-stage')?.focus({ preventScroll: true });
}

/** Shows what the hash names, such as /#water (dashboard section) or /#timer (tool). False for any other hash. */
function openHashTarget(restoreScroll: boolean, animate = true): boolean {
    const name = location.hash.slice(1).toLowerCase();
    const section = SECTIONS[name];
    const view = section || !name || name === 'dashboard' ? 'dashboard' : `tool-${name}`;
    if (!VALID_VIEWS.has(view)) return false;

    void switchView(view, restoreScroll, animate).then(() => {
        if (!section || restoreScroll) return;
        // Next frame, once the dashboard has rendered its lists
        requestAnimationFrame(() => {
            $(section)?.scrollIntoView({ block: 'start' });
        });
    });
    return true;
}

const viewUrl = (view: string): string =>
    location.pathname + location.search + (view === 'dashboard' ? '' : `#${view.replace('tool-', '')}`);

/** Menu navigation adds a history entry per view, so Back returns to the previous one. */
function navigate(view: string): Promise<void> {
    if (view !== activeView) history.pushState({ view }, '', viewUrl(view));
    // Same view again: only drop a section hash, so a reload does not jump back to it
    else history.replaceState({ view }, '', viewUrl(view));
    return switchView(view, false);
}

/** Filters the sidebar as you type; Enter opens the first match, Ctrl/Cmd+K jumps to the field. */
function initNavSearch(): void {
    const input = document.getElementById('nav-search') as HTMLInputElement | null;
    const nav = document.querySelector('.sidebar-nav');
    if (!input || !nav) return;

    const filter = (): void => {
        const query = input.value.trim().toLowerCase();
        let title: Element | null = null;
        for (const child of nav.children) {
            if (child.classList.contains('nav-section-title')) {
                title = child;
                title.classList.add('is-hidden');
                continue;
            }
            const words = `${child.textContent} ${child.getAttribute('data-keywords') ?? ''}`.toLowerCase();
            const match = words.includes(query);
            child.classList.toggle('is-hidden', !match);
            if (match) title?.classList.remove('is-hidden');
        }
    };
    const reset = (): void => {
        input.value = '';
        filter();
        input.blur();
    };

    input.addEventListener('input', filter);
    input.addEventListener('keydown', event => {
        if (event.key === 'Enter') nav.querySelector<HTMLAnchorElement>('.nav-item:not(.is-hidden)')?.click();
        else if (event.key === 'Escape' && input.value) {
            event.stopPropagation(); // the first Escape only clears, the next closes the drawer
            reset();
        }
    });
    nav.addEventListener('click', event => {
        if (event.target instanceof Element && event.target.closest('.nav-item')) reset();
    });
    window.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            input.focus();
        }
    });
}

export function initRouter(): void {
    initNavSearch();

    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
    }

    const navButtons = document.querySelectorAll<HTMLAnchorElement>('.sidebar-nav .nav-item');
    navButtons.forEach(btn => {
        const triggerPreload = (): void => {
            const target = btn.getAttribute('data-view');
            if (target) preloadView(target);
        };
        btn.addEventListener('pointerenter', triggerPreload, { once: true, passive: true });
        btn.addEventListener('touchstart', triggerPreload, { once: true, passive: true });
        btn.addEventListener('focus', triggerPreload, { once: true, passive: true });

        btn.addEventListener('click', event => {
            // Ctrl, Cmd or Shift click: let the browser open the link in a new tab or window
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            const target = btn.getAttribute('data-view') || 'dashboard';
            const opened = navigate(target);
            // detail is 0 when the click came from the keyboard
            if (event.detail === 0) void opened.then(focusStage);
        });
    });

    $('#btn-mobile-home')?.addEventListener('click', () => {
        void navigate('dashboard').then(() => {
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

    // Fires for Back and Forward (state set) and for in-page links such as the About cards (no state yet)
    window.addEventListener('popstate', event => {
        const isReturn = event.state !== null;
        // A back swipe the browser already animated must not animate a second time
        const isAnimated = 'hasUAVisualTransition' in event && event.hasUAVisualTransition;
        if (!openHashTarget(isReturn, !isAnimated) || isReturn) return;
        history.replaceState({ view: activeView }, '', location.href);
        // The link that was followed is now hidden
        focusStage();
    });

    // Handled here so skipping does not add a history entry
    $('.skip-link')?.addEventListener('click', event => {
        event.preventDefault();
        focusStage();
    });

    navState = loadNavState();
    const isNewVisit = history.state === null;
    const isStale = Date.now() - navState.lastActiveAt > INACTIVITY_LIMIT_MS || !navState.lastActiveAt;
    if (isStale && isNewVisit) navState = { view: 'dashboard', scrollY: {}, lastActiveAt: Date.now() };

    // A deep link beats the remembered view
    const opened = location.hash !== '' && openHashTarget(!isNewVisit);
    if (!opened) void switchView(isNewVisit ? navState.view : 'dashboard', true);

    if (!isNewVisit) return;
    const view = activeView;
    const target = location.hash || view === 'dashboard' ? location.href : viewUrl(view);
    history.replaceState({ view }, '', target);
    if (view === 'dashboard') return;

    // Arriving straight in a tool: put the dashboard underneath, so Back reaches it before leaving the site.
    // Done on the first tap or key press, because browsers skip history entries added without one.
    const addDashboardBelow = (): void => {
        window.removeEventListener('click', addDashboardBelow, true);
        window.removeEventListener('keydown', addDashboardBelow, true);
        if (activeView !== view) return;
        history.replaceState({ view: 'dashboard' }, '', viewUrl('dashboard'));
        history.pushState({ view }, '', target);
    };
    window.addEventListener('click', addDashboardBelow, true);
    window.addEventListener('keydown', addDashboardBelow, true);
}
