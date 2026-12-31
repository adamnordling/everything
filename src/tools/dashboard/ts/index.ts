// src/tools/dashboard/ts/index.ts
import { whenIdle } from '../../../core/dom';
import { isDashboardActive } from '../../../core/router';
import { readText } from '../../../core/storage';
import { onDashboardReturn } from './visible';
import { initAgendaScroll, initStripFade } from './agendaScroll';
import { initClockAndConverter } from './clock';
import { initSystemIntel } from './telemetry';
import { initCalendar, getDayInfo } from './calendar';
import { initWeather } from './weather';
import { initTasks } from './tasks';
import { initWater } from './water';
import { initNews } from './news';
import { initInlineSpeedtest } from './speedtest';
import { initDashboardLayout } from './layoutSettings';

/** Loaded apart from the dashboard: only the backup dialog needs the full list of tools. */
function loadBackupWhenNeeded(): void {
    let isReady = false;
    let loading: Promise<void> | null = null;
    const load = (): Promise<void> =>
        (loading ??= import('./backup')
            .then(m => {
                m.initBackup();
                isReady = true;
            })
            .catch(() => {
                loading = null;
            }));

    for (const id of ['btn-export-data', 'btn-import-data']) {
        const button = document.getElementById(id);
        button?.addEventListener('click', () => {
            // Once loaded, the dialog listens on these buttons itself
            if (isReady) return;
            void load().then(() => {
                if (isReady) button.click();
                else window.alert('The backup dialog could not be loaded. Check your connection and try again.');
            });
        });
    }
    whenIdle(() => void load());
}

/** Blocks that fetch something wait for the first look at the dashboard when the page opened on a tool. */
function whenFirstShown(task: () => void): void {
    if (isDashboardActive()) task();
    else window.addEventListener('dashboard-shown', task, { once: true });
}

/** Loaded only for those who follow a series in Films & Series. */
function showFollowedSeries(): void {
    const box = document.getElementById('cal-series');
    if (!box || !readText('everything:films-series:following:v1')) return;
    whenIdle(() => {
        void import('./followedSeries')
            .then(m => m.showFollowedSeries(box))
            .catch(() => {
                // Tried again on the next look at the dashboard
            });
    });
}

/** Settles once the blocks on screen have their first data, or failed to get it. */
export function initDashboard(): Promise<unknown> {
    const loading: Promise<void>[] = [];
    const agenda = document.querySelector<HTMLElement>('.dash-stage-right');
    if (agenda) initAgendaScroll(agenda);
    const hourly = document.getElementById('hourly-strip');
    if (hourly) initStripFade(hourly);
    const initUnitConverter = initClockAndConverter();

    let calendar: ReturnType<typeof initCalendar> | null = null;
    const refreshWater = initWater();
    const taskHandlers = initTasks(
        () => {
            calendar?.refresh();
        },
        () => {
            refreshWater();
            calendar?.rollOver();
            showFollowedSeries();
        }
    );

    const intelHoliday = document.getElementById('intel-holiday-name');
    const intelNameday = document.getElementById('intel-nameday-text');
    const intelCountdown = document.getElementById('intel-countdown-badge');

    calendar = initCalendar((selectedDateStr, activeDeadlines, isNewChoice) => {
        // A redraw must not replace a date typed into the deadline form
        if (isNewChoice) taskHandlers.setDeadlineDate(selectedDateStr);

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

    initDashboardLayout({
        converter: initUnitConverter,
        telemetry: () => {
            whenFirstShown(() => {
                initSystemIntel();
                initInlineSpeedtest();
            });
        },
        weather: () => {
            // An idle moment, so first input is not blocked by the setup
            whenFirstShown(() => {
                loading.push(
                    new Promise(resolve => {
                        whenIdle(() => {
                            resolve(initWeather());
                        });
                    })
                );
            });
        },
        news: () => {
            whenFirstShown(() => {
                loading.push(initNews());
            });
        }
    });
    if (isDashboardActive()) showFollowedSeries();
    onDashboardReturn(showFollowedSeries);
    loadBackupWhenNeeded();
    return Promise.allSettled(loading);
}
