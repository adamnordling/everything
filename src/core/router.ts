import { readJson, readRecord, writeJson } from './storage';
import { $, button, el, req, savesData, scrollBehavior, whenIdle } from './dom';
import { localDateKey } from './dates';
import type { ToolId } from './tools';

const sidebar = $('#app-sidebar');
const backdrop = $('#sidebar-backdrop');

const NAV_STORAGE_KEY = 'everything:nav:v1';

/** Builds a tool inside its empty panel; called once, the first time the tool is opened. */
type Mount = (panel: HTMLElement) => void;

/** How each tool in `tools.ts` is loaded on demand; TypeScript reports one that is missing here. */
const LOADERS: Record<Exclude<ToolId, 'dashboard'>, () => Promise<Mount>> = {
    about: () => import('../tools/about/index').then(m => m.initAbout),
    'yt-dlp-command-builder': () => import('../tools/ytDlpCommandBuilder/index').then(m => m.initYtDlpCommandBuilder),
    'linux-optimization': () => import('../tools/linuxOptimization/index').then(m => m.initLinuxOptimization),
    'phone-optimization': () => import('../tools/phoneOptimization/index').then(m => m.initPhoneOptimization),
    'workout-planner': () => import('../tools/workoutPlanner/index').then(m => m.initWorkoutPlanner),
    'supplement-stack': () => import('../tools/supplementStack/index').then(m => m.initSupplementStack),
    'sports-esports': () => import('../tools/sportsEsports/index').then(m => m.initSportsEsports),
    'patch-notes': () => import('../tools/patchNotes/index').then(m => m.initPatchNotes),
    'pc-builder': () => import('../tools/pcBuilder/index').then(m => m.initPcBuilder),
    'song-finder': () => import('../tools/songFinder/index').then(m => m.initSongFinder),
    'app-optimization': () => import('../tools/appOptimization/index').then(m => m.initAppOptimization),
    'tv-optimization': () => import('../tools/tvOptimization/index').then(m => m.initTvOptimization),
    'windows-optimization': () => import('../tools/windowsOptimization/index').then(m => m.initWindowsOptimization),
    'job-tracker': () => import('../tools/jobTracker/index').then(m => m.initJobTracker),
    'comment-remover': () => import('../tools/commentRemover/index').then(m => m.initCommentRemover),
    'project-scaffolder': () => import('../tools/projectScaffolder/index').then(m => m.initProjectScaffolder),
    'ai-models': () => import('../tools/aiModels/index').then(m => m.initAiModels),
    'coding-flashcards': () => import('../tools/codingFlashcards/index').then(m => m.initCodingFlashcards),
    'coding-agent-setup': () => import('../tools/codingAgentSetup/index').then(m => m.initCodingAgentSetup),
    'brain-training': () => import('../tools/brainTraining/index').then(m => m.initBrainTraining),
    'image-studio': () => import('../tools/imageStudio/index').then(m => m.initImageStudio),
    'hash-calculator': () => import('../tools/hashCalculator/index').then(m => m.initHashCalculator),
    'open-graph-maker': () => import('../tools/openGraphMaker/index').then(m => m.initOpenGraphMaker),
    'favicon-generator': () => import('../tools/faviconGenerator/index').then(m => m.initFaviconGenerator),
    'qr-code-generator': () => import('../tools/qrCodeGenerator/index').then(m => m.initQrCodeGenerator),
    'file-viewer': () => import('../tools/fileViewer/index').then(m => m.initFileViewer),
    'timer-stopwatch': () => import('../tools/timerStopwatch/index').then(m => m.initTimerStopwatch),
    'text-tools': () => import('../tools/textTools/index').then(m => m.initTextTools),
    'tv-guide': () => import('../tools/tvGuide/index').then(m => m.initTvGuide),
    'films-series': () => import('../tools/filmsSeries/index').then(m => m.initFilmsSeries),
    'unit-converter': () => import('../tools/unitConverter/index').then(m => m.initUnitConverter),
    'money-check': () => import('../tools/moneyCheck/index').then(m => m.initMoneyCheck),
    'contrast-checker': () => import('../tools/contrastChecker/index').then(m => m.initContrastChecker),
    'stock-crypto-prices': () => import('../tools/stockCryptoPrices/index').then(m => m.initStockCryptoPrices),
    'subnet-calculator': () => import('../tools/subnetCalculator/index').then(m => m.initSubnetCalculator),
    'colour-picker': () => import('../tools/colourPicker/index').then(m => m.initColourPicker),
    'random-picker': () => import('../tools/randomPicker/index').then(m => m.initRandomPicker),
    'dns-lookup': () => import('../tools/dnsLookup/index').then(m => m.initDnsLookup),
    'password-generator': () => import('../tools/passwordGenerator/index').then(m => m.initPasswordGenerator)
};

/** Looked up by view id, `tool-<id>`. */
const VIEWS = new Map(Object.entries(LOADERS).map(([id, load]) => [`tool-${id}`, load]));
const mounted = new Set<string>();

/** Tools with live data. They are also opened ahead, out of sight, so that they fetch and draw it before the visit. */
const LIVE: readonly ToolId[] = [
    'ai-models',
    'films-series',
    'job-tracker',
    'money-check',
    'patch-notes',
    'song-finder',
    'sports-esports',
    'stock-crypto-prices',
    'tv-guide',
    'workout-planner'
];
const LIVE_VIEWS = new Set(LIVE.map(id => `tool-${id}`));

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
    /** The day the page was opened, not the day of the last click: a tab left open past midnight still counts as yesterday's. */
    day: string;
}

let activeView = 'dashboard';

/** False as soon as a tool is chosen, also while it still loads. */
export const isDashboardActive = (): boolean => activeView === 'dashboard';
export const isToolActive = (id: ToolId): boolean => activeView === `tool-${id}`;

let navState: NavState = {
    view: 'dashboard',
    scrollY: {},
    lastActiveAt: Date.now(),
    day: localDateKey()
};

function loadNavState(): NavState {
    const parsed = readJson(NAV_STORAGE_KEY);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return { view: 'dashboard', scrollY: {}, lastActiveAt: Date.now(), day: localDateKey() };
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
        lastActiveAt: typeof record['lastActiveAt'] === 'number' ? record['lastActiveAt'] : 0,
        day: typeof record['day'] === 'string' ? record['day'] : ''
    };
}

let cachedScrollY = 0;

function saveNavState(touchActivity: boolean, scrollOffset = cachedScrollY): void {
    navState.view = activeView;
    navState.scrollY[activeView] = scrollOffset;
    if (touchActivity) {
        navState.lastActiveAt = Date.now();
    }
    writeJson(NAV_STORAGE_KEY, navState);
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

export function openMobileDrawer(): void {
    if (BackWatcherCtor && !drawerWatcher) {
        drawerWatcher = new BackWatcherCtor();
        drawerWatcher.onclose = closeMobileDrawer;
    }
    sidebar?.classList.add('drawer-open');
    backdrop?.classList.add('active');
    document.documentElement.classList.add('drawer-scroll-lock');
}

let hasShownView = false;
/** The view on screen; `activeView` is already the next one while that one loads. */
let shownView = 'dashboard';

let loadErrorBar: HTMLElement | undefined;

/** Offline, or the site was updated and the tool's old file is gone. Asks instead of reloading, which could lose typed text. */
function showLoadError(view: string): void {
    loadErrorBar?.remove();
    const bar = el('div', 'load-error-bar');
    bar.setAttribute('role', 'alert');
    bar.append(
        el(
            'span',
            undefined,
            'This tool could not be opened. Check your connection, or reload to get the newest version.'
        ),
        button('Try again', 'btn-action-pill', () => void switchView(view)),
        button('Reload page', 'btn-action-pill', () => {
            location.reload();
        })
    );
    document.body.append(bar);
    loadErrorBar = bar;
}

/** Puts the tool's sidebar icon beside its page title. */
function showTitleIcon(panel: HTMLElement, view: string): void {
    const icon = $(`.sidebar-nav .nav-item[data-view="${view}"] svg`)?.cloneNode(true);
    if (!(icon instanceof SVGElement)) return;
    icon.setAttribute('class', 'tool-title-icon');
    icon.setAttribute('aria-hidden', 'true');
    panel.querySelector('h1')?.prepend(icon);
}

/** Builds a tool in its panel, once. False when that failed. */
function mountView(view: string, mount: Mount): boolean {
    if (mounted.has(view)) return true;
    const panel = getPanels()[view] as HTMLElement;
    try {
        mount(panel);
        mounted.add(view);
        showTitleIcon(panel, view);
        return true;
    } catch (err) {
        // Emptied, so that another try starts from scratch
        panel.replaceChildren();
        console.error(`"${view}" failed to start:`, err);
        return false;
    }
}

export async function switchView(targetView: string, restoreScroll = false, animate = true): Promise<void> {
    closeMobileDrawer();

    const safeView = VALID_VIEWS.has(targetView) ? targetView : 'dashboard';
    if (activeView !== safeView) {
        navState.scrollY[activeView] = cachedScrollY;
    }
    // The first view just appears, and so does a click on the view already shown
    const shouldAnimate = animate && hasShownView && activeView !== safeView;
    const cameFromTool = activeView !== 'dashboard';
    hasShownView = true;
    activeView = safeView;

    // Loaded before anything changes, so the old view stays on screen until the new one is ready
    let mount: Mount | undefined;
    try {
        mount = await VIEWS.get(safeView)?.();
    } catch (err) {
        if (activeView !== safeView) return;
        console.error(`Could not load "${safeView}":`, err);
        activeView = shownView;
        // Opened straight in this tool: the dashboard's blocks were waiting for their turn
        if (isDashboardActive()) window.dispatchEvent(new Event('dashboard-shown'));
        showLoadError(safeView);
        return;
    }
    // Another view was chosen while this one was loading
    if (activeView !== safeView) return;
    shownView = safeView;
    loadErrorBar?.remove();

    const targetTop = restoreScroll ? (navState.scrollY[safeView] ?? 0) : 0;
    document.querySelectorAll<HTMLAnchorElement>('.sidebar-nav .nav-item').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-view') === safeView);
    });

    showActiveNavItem();

    const homeButton = $('#btn-mobile-home');
    homeButton?.classList.toggle('is-settings', !mount);
    homeButton?.setAttribute('aria-label', mount ? 'Go to dashboard' : 'Dashboard settings');

    const panels = getPanels();
    const dashboardWasHidden = panels['dashboard']?.style.display === 'none';
    Object.values(panels).forEach(panel => {
        panel.style.display = 'none';
    });
    (panels[mount ? safeView : 'dashboard'] as HTMLElement).classList.toggle('view-enter', shouldAnimate);
    if (mount) {
        (panels[safeView] as HTMLElement).style.display = 'flex';
        if (!mountView(safeView, mount)) showLoadError(safeView);
    } else {
        // Cleared, not set: the stylesheet decides (block, or a flex column on phones)
        (panels.dashboard as HTMLElement).style.display = '';
        // Its clocks and polls pause while another tool is open
        if (dashboardWasHidden || cameFromTool) window.dispatchEvent(new Event('dashboard-shown'));
    }

    stopHoldingScroll?.();
    if (targetTop > 0 || cachedScrollY > 0) {
        window.scrollTo(0, targetTop);
        cachedScrollY = targetTop;
    }
    if (restoreScroll && targetTop > 0) holdScroll(targetTop);

    saveNavState(true, targetTop);
}

let holdingScroll = false;
let stopHoldingScroll: (() => void) | undefined;

/**
 * The page is not as tall as it was when it closed until the weather, lists and the room for the
 * back-to-top button are in, so a single jump would stop short. Keeps going back to `top` as the page
 * grows, until the user scrolls or touches anything.
 */
function holdScroll(top: number): void {
    const takeOver = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const observer = new ResizeObserver((): void => {
        if (Math.abs(window.scrollY - top) > 1) window.scrollTo(0, top);
    });
    const stop = (): void => {
        observer.disconnect();
        window.clearTimeout(timer);
        for (const type of takeOver) window.removeEventListener(type, stop);
        holdingScroll = false;
        stopHoldingScroll = undefined;
    };
    const timer = window.setTimeout(stop, 4000);

    holdingScroll = true;
    stopHoldingScroll = stop;
    observer.observe(document.documentElement);
    observer.observe(document.body);
    for (const type of takeOver) window.addEventListener(type, stop, { passive: true });
}

const prefetchedViews = new Set<string>();

async function preloadView(targetView: string): Promise<void> {
    if (targetView === 'dashboard' || prefetchedViews.has(targetView)) return;
    prefetchedViews.add(targetView);

    // Opening the tool reports a failure; here it only has to be possible to try again
    await VIEWS.get(targetView)?.().catch(() => prefetchedViews.delete(targetView));
}

const idle = (): Promise<void> =>
    new Promise(resolve => {
        whenIdle(resolve);
    });

/** Opens a live tool out of sight. What it fetched on an earlier visit is only asked for again once it is too old. */
async function openAhead(view: string): Promise<void> {
    const mount = await VIEWS.get(view)?.().catch(() => undefined);
    // The tool on screen is opened by `switchView`, which also reports a failure
    if (mount && view !== activeView) mountView(view, mount);
}

/**
 * Loads every tool while nothing else is going on, one at a time and live data included: those opened today first,
 * then from the top of the menu down, as the first ones there are the likeliest to be clicked.
 */
async function preloadAllViews(): Promise<void> {
    if (savesData()) return;
    const menu = [...document.querySelectorAll('.sidebar-nav .nav-item')].map(
        item => item.getAttribute('data-view') ?? ''
    );
    const queue = [...new Set([...Object.keys(navState.scrollY), ...menu])].filter(view => VIEWS.has(view));
    for (const view of queue) {
        await idle();
        await preloadView(view);
        if (!LIVE_VIEWS.has(view)) continue;
        await idle();
        await openAhead(view);
    }
}

/** How long the dashboard's own data still goes first after the first sign of a visitor. */
const SIGN_WAIT_MS = 2500;
/** Preloading starts after this even if the dashboard's data has not come. */
const MOST_WAIT_MS = 10_000;

/**
 * Preloading starts once the dashboard has its data, or a moment after the first sign of a visitor if that data is slow.
 * No scroll event among them, as putting back an earlier scroll position fires one too.
 */
export function preloadTools(dashboardLoaded: Promise<unknown>): void {
    const signs = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown'];
    let hasStarted = false;
    const start = (): void => {
        if (hasStarted) return;
        hasStarted = true;
        stopListening();
        // After the page's own files, so that it never competes with what is on screen
        if (document.readyState === 'complete') void preloadAllViews();
        else window.addEventListener('load', () => void preloadAllViews(), { once: true });
    };
    const onSign = (): void => {
        stopListening();
        window.setTimeout(start, SIGN_WAIT_MS);
    };
    const stopListening = (): void => {
        for (const type of signs) window.removeEventListener(type, onSign);
    };
    for (const type of signs) window.addEventListener(type, onSign, { passive: true });
    window.setTimeout(start, MOST_WAIT_MS);
    void dashboardLoaded.then(start);
}

/** Puts keyboard users inside the view they just opened, not back at the top of the menu. */
function focusStage(): void {
    $('#main-stage')?.focus({ preventScroll: true });
}

/** Addresses used before the tools were renamed, so old bookmarks still open. */
const OLD_HASHES: Record<string, string | undefined> = {
    brainlab: 'brain-training',
    'claude-code-setup': 'coding-agent-setup',
    flashcards: 'coding-flashcards',
    handbook: 'project-scaffolder',
    random: 'random-picker',
    salary: 'money-check',
    'salary-budget': 'money-check',
    markets: 'stock-crypto-prices',
    timer: 'timer-stopwatch',
    contrast: 'contrast-checker',
    image: 'colour-picker',
    favicon: 'favicon-generator',
    ogmaker: 'open-graph-maker',
    qr: 'qr-code-generator',
    preview: 'file-viewer',
    media: 'image-studio',
    'image-pdf-converter': 'image-studio',
    'image-resizer-converter': 'image-studio',
    text: 'text-tools',
    convert: 'unit-converter',
    dns: 'dns-lookup',
    hasher: 'hash-calculator',
    network: 'subnet-calculator',
    tokens: 'password-generator',
    winopt: 'windows-optimization',
    youtube: 'yt-dlp-command-builder'
};

/** Shows what the hash names, such as /#water (dashboard section) or /#dns-lookup (tool). False for any other hash. */
function openHashTarget(restoreScroll: boolean, animate = true): boolean {
    const hash = location.hash.slice(1).toLowerCase();
    const name = OLD_HASHES[hash] ?? hash;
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

const SIDEBAR_KEY = 'everything:sidebar:v1';

/** Rows of the menu that stay visible past the open tool. */
const ROWS_AROUND = 3;

/** Scrolls the list of tools only when the open one is out of sight or close to an edge, and no further than needed. */
function showActiveNavItem(): void {
    const item = document.querySelector<HTMLElement>('.sidebar-nav .nav-item.active');
    if (!item || item.offsetParent === null) return;
    const lists = ['.sidebar-nav', '.app-sidebar'].map(selector => document.querySelector<HTMLElement>(selector));
    const box = lists.find(list => list && list.scrollHeight > list.clientHeight + 1);
    if (!box) return;
    const top = item.getBoundingClientRect().top - box.getBoundingClientRect().top;
    const below = box.clientHeight - top - item.offsetHeight;
    // On a very low screen the tool goes in the middle instead
    const room = Math.min(ROWS_AROUND * item.offsetHeight, (box.clientHeight - item.offsetHeight) / 2);
    const by = below < room ? room - below : Math.min(0, top - room);
    if (by) box.scrollBy({ top: by, behavior: scrollBehavior() });
}

/** Filters the sidebar as you type; Enter opens the first match, Ctrl/Cmd+K jumps to the field. */
function initNavSearch(): void {
    const input = document.getElementById('nav-search') as HTMLInputElement | null;
    const nav = document.querySelector('.sidebar-nav');
    if (!input || !nav) return;

    // The categories the user has closed, by name
    const saved = readRecord(SIDEBAR_KEY)['collapsed'];
    const collapsed = new Set<unknown>(Array.isArray(saved) ? saved : []);

    const filter = (): void => {
        const query = input.value.trim().toLowerCase();
        let title: Element | null = null;
        let closed = false;
        for (const child of nav.children) {
            if (child.classList.contains('nav-section-title')) {
                title = child;
                title.classList.add('is-hidden');
                // A search looks in the closed categories too
                const group = child.getAttribute('data-group');
                closed = !query && group !== null && collapsed.has(group);
                if (group !== null) child.setAttribute('aria-expanded', String(!closed));
                continue;
            }
            const words = `${child.textContent} ${child.getAttribute('data-keywords') ?? ''}`.toLowerCase();
            const match = words.includes(query);
            child.classList.toggle('is-hidden', !match);
            child.classList.toggle('is-collapsed', closed);
            if (match) title?.classList.remove('is-hidden');
        }
    };
    const reset = (): void => {
        input.value = '';
        filter();
        input.blur();
        requestAnimationFrame(showActiveNavItem);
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
        if (!(event.target instanceof Element)) return;
        if (event.target.closest('.nav-item')) reset();
        const group = event.target.closest('.nav-section-title')?.getAttribute('data-group');
        // While searching everything is open, so there is nothing to close
        if (!group || input.value.trim()) return;
        if (!collapsed.delete(group)) collapsed.add(group);
        writeJson(SIDEBAR_KEY, { collapsed: [...collapsed] });
        filter();
    });
    filter();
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
            if (target) void preloadView(target);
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

    $('#btn-mobile-home')?.addEventListener('click', event => {
        // On the dashboard it is the settings button instead
        if ($('#btn-mobile-home')?.classList.contains('is-settings')) return;
        // The class flips during navigation, so keep this same tap from also opening settings
        event.stopImmediatePropagation();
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

    // A sideways swipe right on the dashboard opens the drawer, left closes it.
    const SWIPE_MIN_PX = 60;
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
            const t = e.touches[0] as Touch;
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
            const t = e.changedTouches[0] as Touch;
            const dx = t.clientX - swipeX;
            const dy = t.clientY - swipeY;
            if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.3) return;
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
            // Mid-restore the page is still short, and would save the wrong place
            if (holdingScroll) return;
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
    // A new day starts at the top of the dashboard, to see the new daily information; a reload within the day stays put.
    // Compared with the day the page was opened, so using a tab past midnight does not carry yesterday's place into today.
    if (navState.day !== localDateKey()) {
        navState = { view: 'dashboard', scrollY: {}, lastActiveAt: Date.now(), day: localDateKey() };
    }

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
