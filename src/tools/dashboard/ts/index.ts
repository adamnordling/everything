// src/tools/dashboard/ts/index.ts
import { initClockAndConverter } from './clock';
import { initSystemIntel } from './telemetry';
import { initCalendar, getDayInfo } from './calendar';
import { initWeather } from './weather';
import { initTasks } from './tasks';
import { initWater } from './water';
import { initScratchpad } from './scratchpad';
import { initBackup } from './backup';
import { initInlineSpeedtest } from './speedtest';

export function initDashboard(): void {
    const mobileToolsToggle = document.getElementById('mobile-tools-toggle');
    const viewDashboard = document.getElementById('view-dashboard');
    mobileToolsToggle?.addEventListener('click', (): void => {
        if (!viewDashboard) return;
        const isOpen = viewDashboard.classList.toggle('mobile-tools-open');
        mobileToolsToggle.setAttribute('aria-expanded', String(isOpen));
        const chevron = mobileToolsToggle.querySelector('.mobile-tools-chevron');
        if (chevron) chevron.textContent = isOpen ? '▾' : '▸';
    });

    // Tier 1: Primary UI above the fold
    initClockAndConverter();
    try {
        initSystemIntel();
    } catch (err) {
        console.error('Telemetry HUD error:', err);
    }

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

            if (diffDays === 0) intelCountdown.textContent = 'Today';
            else if (diffDays === 1) intelCountdown.textContent = 'Tomorrow';
            else if (diffDays === -1) intelCountdown.textContent = 'Yesterday';
            else if (diffDays > 0) intelCountdown.textContent = `In ${diffDays} days`;
            else intelCountdown.textContent = `${Math.abs(diffDays)} days ago`;
        }
    });

    // Tier 2: Defer secondary background integrations to yield the main thread
    window.setTimeout(() => {
        initWeather();
        initScratchpad();
        initBackup();
        initInlineSpeedtest();
    }, 0);
}
