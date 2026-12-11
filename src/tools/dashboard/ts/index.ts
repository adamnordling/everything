// src/tools/dashboard/ts/index.ts
import { TOOLS_FOLDED } from '../../../core/dom';
import { initClockAndConverter } from './clock';
import { initSystemIntel } from './telemetry';
import { initCalendar, getDayInfo } from './calendar';
import { initWeather } from './weather';
import { initTasks } from './tasks';
import { initWater } from './water';
import { initNews } from './news';
import { initBackup } from './backup';
import { initTooltips } from './tooltips';
import { initInlineSpeedtest } from './speedtest';

export function initDashboard(): void {
    const view = document.getElementById('view-dashboard');
    if (view) initTooltips(view);
    const mobileToolsToggle = document.getElementById('mobile-tools-toggle');
    const viewDashboard = document.getElementById('view-dashboard');

    const initUnitConverter = initClockAndConverter();

    // Collapsed on mobile: telemetry, speedtest and converter init on first reveal only.
    let collapsedToolsLoaded = false;
    const loadCollapsedTools = (): void => {
        if (collapsedToolsLoaded) return;
        collapsedToolsLoaded = true;
        initUnitConverter();
        try {
            initSystemIntel();
        } catch (err) {
            console.error('Telemetry HUD error:', err);
        }
        initInlineSpeedtest();
    };

    // Matches the CSS collapse breakpoint; widening to desktop un-hides the blocks, so they must be live.
    const mobileMedia = window.matchMedia(TOOLS_FOLDED);
    if (mobileMedia.matches) {
        mobileMedia.addEventListener('change', () => {
            if (!mobileMedia.matches) loadCollapsedTools();
        });
    } else {
        loadCollapsedTools();
    }

    mobileToolsToggle?.addEventListener('click', (): void => {
        if (!viewDashboard) return;
        const isOpen = viewDashboard.classList.toggle('mobile-tools-open');
        mobileToolsToggle.setAttribute('aria-expanded', String(isOpen));
        const chevron = mobileToolsToggle.querySelector('.mobile-tools-chevron');
        if (chevron) chevron.textContent = isOpen ? '▾' : '▸';
        if (isOpen) loadCollapsedTools();
    });

    let reRenderCalendar: (() => void) | null = null;
    const refreshWater = initWater();
    const taskHandlers = initTasks(() => {
        if (reRenderCalendar) reRenderCalendar();
    }, refreshWater);

    const intelHoliday = document.getElementById('intel-holiday-name');
    const intelNameday = document.getElementById('intel-nameday-text');
    const intelCountdown = document.getElementById('intel-countdown-badge');

    reRenderCalendar = initCalendar((selectedDateStr, activeDeadlines) => {
        taskHandlers.setDeadlineDate(selectedDateStr);

        const dateParts = selectedDateStr.split('-');
        const dayDate = new Date(Number(dateParts[0]), Number(dateParts[1]) - 1, Number(dateParts[2]));
        const info = getDayInfo(dayDate);

        if (intelHoliday) {
            intelHoliday.textContent =
                activeDeadlines.length > 0
                    ? info.holidayName
                        ? `${info.holidayName} · Deadlines: ${activeDeadlines.join(', ')}`
                        : `Deadlines: ${activeDeadlines.join(', ')}`
                    : info.holidayName || '';
        }

        if (intelNameday) {
            if (info.namedays) {
                intelNameday.textContent =
                    info.holidayName || activeDeadlines.length > 0
                        ? `· Name Day: ${info.namedays}`
                        : `Name Day: ${info.namedays}`;
            } else {
                intelNameday.textContent = info.holidayName || activeDeadlines.length > 0 ? '' : 'No name day';
            }
        }

        if (intelCountdown) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const diffDays = Math.round((dayDate.getTime() - today.getTime()) / 86400000);

            // Nothing to count down to when today is selected
            intelCountdown.classList.toggle('is-hidden', diffDays === 0);
            if (diffDays === 1) intelCountdown.textContent = 'Tomorrow';
            else if (diffDays === -1) intelCountdown.textContent = 'Yesterday';
            else if (diffDays > 0) intelCountdown.textContent = `In ${diffDays} days`;
            else intelCountdown.textContent = `${Math.abs(diffDays)} days ago`;
        }
    });

    // Not deferred: a restored mobile session must unfold before the router restores the scroll position
    initNews();

    // Tier 2: secondary integrations wait for an idle moment so first input is not blocked by their setup
    const runTier2 = (): void => {
        initWeather();
        initBackup();
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(runTier2, { timeout: 1500 });
    else setTimeout(runTier2, 200); // Safari has no requestIdleCallback
}
