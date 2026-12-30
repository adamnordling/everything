// =============================================================================
// ACCURATE TIMEZONE CONVERTER & CHRONOMETRY STATION (STRICT TYPESCRIPT)
// =============================================================================

import { setText, writeClipboard } from '../../../core/dom';
import { readText } from '../../../core/storage';
import { showCopyBadge } from './copyBadge';
import { isDashboardVisible, onDashboardReturn } from './visible';

export interface TimezoneOption {
    label: string;
    shortLabel: string;
    /** Shown in the converter row: eight characters at most. */
    code: string;
    zone: string;
}

export const TIMEZONES: TimezoneOption[] = [
    { label: 'Pacific Time (PT: PST/PDT)', shortLabel: 'PT (PST / PDT)', zone: 'America/Los_Angeles', code: 'PST/PDT' },
    { label: 'Mountain Time (MT: MST/MDT)', shortLabel: 'MT (MST / MDT)', zone: 'America/Denver', code: 'MST/MDT' },
    { label: 'Central Time (CT: CST/CDT)', shortLabel: 'CT (CST / CDT)', zone: 'America/Chicago', code: 'CST/CDT' },
    { label: 'Eastern Time (ET: EST/EDT)', shortLabel: 'ET (EST / EDT)', zone: 'America/New_York', code: 'EST/EDT' },
    { label: 'Universal Time (UTC / GMT)', shortLabel: 'UTC / GMT', zone: 'UTC', code: 'UTC' },
    { label: 'London Time (GMT / BST)', shortLabel: 'London (GMT / BST)', zone: 'Europe/London', code: 'GMT/BST' },
    { label: 'Central European (CET / CEST)', shortLabel: 'CET / CEST', zone: 'Europe/Stockholm', code: 'CET/CEST' },
    { label: 'India Standard Time (IST)', shortLabel: 'IST (India)', zone: 'Asia/Kolkata', code: 'IST' },
    { label: 'Japan / Korea (JST / KST)', shortLabel: 'JST / KST (Tokyo)', zone: 'Asia/Tokyo', code: 'JST/KST' },
    {
        label: 'Australian Eastern (AEST / AEDT)',
        shortLabel: 'AEST / AEDT (Sydney)',
        zone: 'Australia/Sydney',
        code: 'Sydney'
    },
    {
        label: 'New Zealand (NZST / NZDT)',
        shortLabel: 'NZST / NZDT (Auckland)',
        zone: 'Pacific/Auckland',
        code: 'Auckland'
    }
];

interface ClockFormatters {
    time: Intl.DateTimeFormat;
    day: Intl.DateTimeFormat;
    date: Intl.DateTimeFormat;
    hourMinute: Intl.DateTimeFormat;
    /** Swedish dates are written YYYY-MM-DD, which is easy to take apart. */
    iso: Intl.DateTimeFormat;
}

/** The latest sun events as the weather block stored them, and how to write their times. */
interface SunTimes {
    sunrise: string | null;
    sunriseNext: string | null;
    sunset: string | null;
    sunsetNext: string | null;
    fmt: Intl.DateTimeFormat;
}

const DAY_MS = 86400000;

const US_12H_ZONES = new Set(['America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York']);

/** Starts the clock now; returns the converter initializer so mobile can defer it. */
export function initClockAndConverter(): () => void {
    const clockDisplay = document.getElementById('clock-large');
    const dateSubEl = document.getElementById('clock-date-sub');
    const sessionBadge = document.getElementById('session-counter-badge');
    const yearStatsText = document.getElementById('year-stats-text');
    const yearFillBar = document.getElementById('year-fill-bar');
    const activeTzDisplay = document.getElementById('active-tz-display');

    const epochBtn = document.getElementById('clock-epoch-btn');
    const epochVal = document.getElementById('clock-epoch-val');
    const dstVal = document.getElementById('clock-dst-val');
    const sunsetVal = document.getElementById('clock-sunset-val');
    const sunriseVal = document.getElementById('clock-sunrise-val');

    const tzBtn = document.getElementById('active-tz-btn');
    const tzModal = document.getElementById('modal-tz-picker');
    const tzCloseBtn = document.getElementById('modal-tz-close');
    const tzSelect = document.getElementById('tz-picker-select') as HTMLSelectElement | null;
    const tzSaveBtn = document.getElementById('btn-save-tz');

    const hourInput = document.getElementById('tz-hour-input') as HTMLInputElement | null;
    const minInput = document.getElementById('tz-min-input') as HTMLInputElement | null;
    const formatBtn = document.getElementById('tz-format-toggle') as HTMLButtonElement | null;
    const sourceSelect = document.getElementById('tz-source-select') as HTMLSelectElement | null;
    const outputBadge = document.getElementById('tz-converted-output');
    const dateBtn = document.getElementById('tz-target-date-btn');
    const dateDisplay = document.getElementById('tz-date-display');

    let recalc = (): void => {};
    const sessionStart = Date.now();
    let activeTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Stockholm';

    if (activeTzDisplay) {
        activeTzDisplay.textContent = activeTz;
    }

    const today = new Date();
    let targetYear = today.getFullYear();
    let targetMonth = today.getMonth() + 1;
    let targetDay = today.getDate();
    let targetUtcTimestamp: number = Date.now();

    let cachedFormatTz = '';
    let clockFormatters: ClockFormatters | null = null;

    function getClockFormatters(): ClockFormatters {
        if (clockFormatters && cachedFormatTz === activeTz) {
            return clockFormatters;
        }
        cachedFormatTz = activeTz;
        clockFormatters = {
            time: new Intl.DateTimeFormat('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                timeZone: activeTz
            }),
            day: new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: activeTz }),
            date: new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: activeTz }),
            hourMinute: new Intl.DateTimeFormat('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
                timeZone: activeTz
            }),
            iso: new Intl.DateTimeFormat('sv-SE', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                timeZone: activeTz
            })
        };
        return clockFormatters;
    }

    /** The calendar day in the chosen zone, as midnight UTC so that days can be subtracted. */
    const zonedDay = (d: Date): Date => new Date(`${getClockFormatters().iso.format(d)}T00:00:00Z`);

    function isTargetToday(): boolean {
        const now = new Date();
        return targetYear === now.getFullYear() && targetMonth === now.getMonth() + 1 && targetDay === now.getDate();
    }

    function updateDateBadgeUI(): void {
        if (!dateDisplay) return;

        if (isTargetToday()) {
            dateDisplay.textContent = 'Today';
        } else {
            const tempDate = new Date(targetYear, targetMonth - 1, targetDay);
            const mShort = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(tempDate);
            dateDisplay.textContent = `${mShort} ${targetDay}`;
        }
    }

    updateDateBadgeUI();

    window.addEventListener('calendar-date-selected', ((
        e: CustomEvent<{ year: number; month: number; day: number }>
    ): void => {
        targetYear = e.detail.year;
        targetMonth = e.detail.month;
        targetDay = e.detail.day;
        updateDateBadgeUI();
        recalc();
    }) as EventListener);

    dateBtn?.addEventListener('click', (): void => {
        const now = new Date();
        targetYear = now.getFullYear();
        targetMonth = now.getMonth() + 1;
        targetDay = now.getDate();
        updateDateBadgeUI();
        recalc();
    });

    epochBtn?.addEventListener('click', (): void => {
        const currentSec = String(Math.floor(Date.now() / 1000));
        void writeClipboard(currentSec).then(ok => {
            if (ok) showCopyBadge(epochBtn, `✓ Copied Epoch: ${currentSec}`);
        });
    });

    function calculateDstHorizon(tz: string): string {
        const now = new Date();
        const year = now.getFullYear();
        const jan = new Date(year, 0, 1);
        const jul = new Date(year, 6, 1);

        const dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'shortOffset' });

        const getOffset = (d: Date): number => {
            const parts = dtf.formatToParts(d);
            const part = parts.find(p => p.type === 'timeZoneName');
            if (!part) return 0;
            const m = /GMT([+-]\d+)(?::(\d+))?/.exec(part.value);
            if (!m) return 0;
            const hours = parseInt(m[1] as string, 10);
            const mins = m[2] ? parseInt(m[2], 10) : 0;
            return hours * 60 + (hours < 0 ? -mins : mins);
        };

        const janOff = getOffset(jan);
        const julOff = getOffset(jul);
        if (janOff === julOff) return 'Standard (No DST)';

        const nowOff = getOffset(now);
        const isDst = nowOff === Math.max(janOff, julOff);

        let probe = new Date(now.getTime() + 86400000);
        let foundDate: Date | null = null;
        for (let i = 1; i <= 30; i++) {
            if (getOffset(probe) !== nowOff) {
                let backProbe = new Date(probe.getTime() - 6 * 86400000);
                for (let d = 0; d < 7; d++) {
                    if (getOffset(backProbe) !== nowOff) {
                        foundDate = backProbe;
                        break;
                    }
                    backProbe = new Date(backProbe.getTime() + 86400000);
                }
                break;
            }
            probe = new Date(probe.getTime() + 7 * 86400000);
        }

        if (!foundDate) return isDst ? 'DST Active' : 'Standard Time';
        const daysUntil = Math.ceil((foundDate.getTime() - now.getTime()) / 86400000);
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const dateStr = `${monthNames[foundDate.getMonth()]} ${foundDate.getDate()}`;

        return isDst ? `Ends in ${daysUntil}d (${dateStr})` : `Starts in ${daysUntil}d (${dateStr})`;
    }

    const readSunTimes = (): SunTimes => {
        const zone = readText('everything:weather:timezone:v1');
        return {
            sunrise: readText('everything:weather:sunrise:v1'),
            sunriseNext: readText('everything:weather:sunrise-next:v1'),
            sunset: readText('everything:weather:sunset:v1'),
            sunsetNext: readText('everything:weather:sunset-next:v1'),
            // The time where the sun rises and sets, whatever zone the clock or the converter is set to
            fmt: new Intl.DateTimeFormat('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
                ...(zone ? { timeZone: zone } : {})
            })
        };
    };
    /** Read again only when the weather block has new ones. */
    let sunTimes: SunTimes | null = null;

    /** Shows the next occurrence of a sun event: today's if still ahead, otherwise tomorrow's. */
    function updateSunsetDisplay(): void {
        if (!sunsetVal || !sunriseVal) return;
        const now = new Date();
        sunTimes ??= readSunTimes();
        const { fmt, ...times } = sunTimes;
        const render = (target: HTMLElement, label: string, today: string | null, next: string | null): void => {
            if (!today) {
                setText(target, 'Awaiting solar data...');
                return;
            }
            const todayDate = new Date(today);
            const upcoming = todayDate > now ? todayDate : next ? new Date(next) : null;
            if (!upcoming || upcoming < now) {
                setText(target, `${label} was at ${fmt.format(todayDate)}`);
                return;
            }
            const diffMs = upcoming.getTime() - now.getTime();
            const h = Math.floor(diffMs / 3600000);
            const m = Math.floor((diffMs % 3600000) / 60000);
            setText(target, `${fmt.format(upcoming)} · in ${h}h ${m}m`);
        };
        render(sunriseVal, 'Sunrise', times.sunrise, times.sunriseNext);
        render(sunsetVal, 'Sunset', times.sunset, times.sunsetNext);
    }

    window.addEventListener('sunset-updated', () => {
        sunTimes = null;
        updateSunsetDisplay();
    });

    function updateDstDisplay(): void {
        if (dstVal) dstVal.textContent = calculateDstHorizon(activeTz);
    }

    if (tzSelect) {
        tzSelect.innerHTML = TIMEZONES.map(t => `<option value="${t.zone}">${t.label}</option>`).join('');
        // The visitor's own zone, when it is not one of the listed ones
        if (!TIMEZONES.some(t => t.zone === activeTz)) {
            tzSelect.prepend(new Option(activeTz.replace(/_/g, ' '), activeTz));
        }
        tzSelect.value = activeTz;
    }

    function closeTzModal(): void {
        if (tzModal) tzModal.style.display = 'none';
    }

    tzBtn?.addEventListener('click', (): void => {
        if (tzModal) {
            if (tzSelect) tzSelect.value = activeTz;
            tzModal.style.display = 'flex';
        }
    });

    tzCloseBtn?.addEventListener('click', closeTzModal);

    tzSaveBtn?.addEventListener('click', (): void => {
        if (tzSelect?.value) {
            activeTz = tzSelect.value;
            if (activeTzDisplay) activeTzDisplay.textContent = activeTz;
            closeTzModal();
            updateDstDisplay();
            tick();
            recalc();
        }
    });

    if ('requestIdleCallback' in window) {
        window.requestIdleCallback(
            () => {
                updateDstDisplay();
            },
            { timeout: 2000 }
        );
    } else {
        setTimeout(() => {
            updateDstDisplay();
        }, 250);
    }

    /** `day` is a calendar day from zonedDay. */
    function getISOWeek(day: Date): number {
        const target = new Date(day);
        const dayNr = target.getUTCDay() || 7;
        target.setUTCDate(target.getUTCDate() + 4 - dayNr);
        const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
        return Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
    }

    function tick(): void {
        const now = new Date();
        const today = zonedDay(now);
        const year = today.getUTCFullYear();
        const fmts = getClockFormatters();

        if (clockDisplay) clockDisplay.textContent = fmts.time.format(now);

        const fDay = fmts.day.format(now);
        const fDate = fmts.date.format(now);
        const weekNum = getISOWeek(today);

        if (dateSubEl) {
            setText(dateSubEl, `${fDay}, ${fDate} · Week ${weekNum}`);
        }

        if (epochVal) {
            epochVal.textContent = String(Math.floor(Date.now() / 1000));
        }

        updateSunsetDisplay();

        const elapsed = Math.floor((Date.now() - sessionStart) / 1000);
        const h = String(Math.floor(elapsed / 3600)).padStart(2, '0');
        const m = String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0');
        const s = String(elapsed % 60).padStart(2, '0');
        if (sessionBadge) sessionBadge.textContent = `Session: ${h}:${m}:${s}`;

        const dayOfYear = (today.getTime() - Date.UTC(year, 0, 1)) / DAY_MS + 1;
        const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
        const totalDays = isLeap ? 366 : 365;
        const qtr = Math.floor(today.getUTCMonth() / 3) + 1;
        const pct = ((dayOfYear / totalDays) * 100).toFixed(1);

        if (yearStatsText) setText(yearStatsText, `DAY ${dayOfYear}/${totalDays} · Q${qtr} · ${pct}%`);
        if (yearFillBar) yearFillBar.style.width = `${pct}%`;
    }

    tick();
    /** Aimed at the start of each second, so that the clock never shows an old one for longer than a moment. */
    const tickNextSecond = (): void => {
        const untilNext = 1000 - (Date.now() % 1000);
        setTimeout(() => {
            if (isDashboardVisible()) tick();
            tickNextSecond();
        }, untilNext);
    };
    tickNextSecond();
    onDashboardReturn(tick);

    function initUnitConverter(): void {
        if (!hourInput || !minInput || !formatBtn || !sourceSelect || !outputBadge) return;

        type FormatMode = '24H' | 'AM' | 'PM';
        let currentMode: FormatMode = '24H';

        const mobileMedia = window.matchMedia('(max-width: 600px)');

        function populateSourceSelect(): void {
            if (!sourceSelect) return;
            const currentVal = sourceSelect.value || 'America/Los_Angeles';
            const isMobile = mobileMedia.matches;
            sourceSelect.innerHTML = TIMEZONES.map(
                tz => `<option value="${tz.zone}">${isMobile ? tz.shortLabel : tz.label}</option>`
            ).join('');
            sourceSelect.value = currentVal;
            showSourceCode();
        }

        /** The row only has room for a short code; the list and the hover card keep the full name. */
        function showSourceCode(): void {
            const zone = TIMEZONES.find(tz => tz.zone === sourceSelect?.value);
            const code = document.getElementById('tz-source-code');
            if (!zone || !code || !sourceSelect) return;
            code.textContent = zone.code;
            sourceSelect.title = zone.label;
        }

        populateSourceSelect();
        mobileMedia.addEventListener('change', (): void => {
            populateSourceSelect();
            updateDstDisplay();
        });

        hourInput.addEventListener('focus', (): void => {
            hourInput.select();
        });
        minInput.addEventListener('focus', (): void => {
            minInput.select();
        });

        function updateFormatModeUI(): void {
            if (!formatBtn || !hourInput) return;
            formatBtn.textContent = currentMode;
            if (currentMode === '24H') {
                hourInput.min = '0';
                hourInput.max = '23';
            } else {
                hourInput.min = '1';
                hourInput.max = '12';
            }
        }

        const initialDateInSource = new Date(new Date().toLocaleString('en-US', { timeZone: sourceSelect.value }));
        let initialH = initialDateInSource.getHours();
        minInput.value = String(initialDateInSource.getMinutes()).padStart(2, '0');

        if (US_12H_ZONES.has(sourceSelect.value)) {
            currentMode = initialH >= 12 ? 'PM' : 'AM';
            initialH = initialH % 12 || 12;
        } else {
            currentMode = '24H';
        }
        hourInput.value = String(initialH).padStart(2, '0');
        updateFormatModeUI();

        function syncInputsFromTargetTimestamp(zone: string): void {
            if (!hourInput || !minInput) return;
            const targetDate = new Date(targetUtcTimestamp);

            const formatter = new Intl.DateTimeFormat('en-US', {
                timeZone: zone,
                hour: 'numeric',
                minute: 'numeric',
                hour12: false
            });

            const parts = formatter.formatToParts(targetDate);
            let hVal = parseInt(parts.find(p => p.type === 'hour')?.value ?? '0', 10);
            const mVal = parseInt(parts.find(p => p.type === 'minute')?.value ?? '0', 10);
            if (hVal === 24) hVal = 0;

            const isUsZone = US_12H_ZONES.has(zone);
            if (isUsZone) {
                currentMode = hVal >= 12 ? 'PM' : 'AM';
                hVal = hVal % 12 || 12;
            } else {
                currentMode = '24H';
            }

            hourInput.value = String(hVal).padStart(2, '0');
            minInput.value = String(mVal).padStart(2, '0');
            updateFormatModeUI();
        }

        hourInput.addEventListener('input', (): void => {
            const raw = hourInput.value.replace(/\D/g, '');

            if (raw.length >= 3) {
                const hStr = raw.length === 4 ? raw.slice(0, 2) : raw.slice(0, 1);
                const mStr = raw.length === 4 ? raw.slice(2, 4) : raw.slice(1, 3);
                let hVal = parseInt(hStr, 10);
                let mVal = parseInt(mStr, 10);

                if (hVal > 12) {
                    currentMode = '24H';
                    updateFormatModeUI();
                }

                if (currentMode === '24H') {
                    if (hVal > 23) hVal = 23;
                } else {
                    if (hVal > 12) hVal = 12;
                    if (hVal < 1) hVal = 1;
                }
                if (mVal > 59) mVal = 59;

                hourInput.value = String(hVal).padStart(2, '0');
                minInput.value = String(mVal).padStart(2, '0');
                minInput.focus();
                minInput.select();
                calculateConversion();
                return;
            }

            if (raw.length === 2) {
                let hVal = parseInt(raw, 10);

                if (hVal > 12) {
                    currentMode = '24H';
                    updateFormatModeUI();
                }

                if (currentMode === '24H') {
                    if (hVal > 23) hVal = 23;
                } else {
                    if (hVal > 12) hVal = 12;
                }

                hourInput.value = String(hVal).padStart(2, '0');
                minInput.focus();
                minInput.select();
            }

            calculateConversion();
        });

        minInput.addEventListener('input', (): void => {
            const val = parseInt(minInput.value, 10);
            if (!isNaN(val) && val > 59) minInput.value = '59';
            calculateConversion();
        });

        sourceSelect.addEventListener('change', (): void => {
            showSourceCode();
            syncInputsFromTargetTimestamp(sourceSelect.value);
            calculateConversion(true);
        });

        formatBtn.addEventListener('click', (): void => {
            let h = parseInt(hourInput.value, 10);
            if (isNaN(h)) h = 12;

            if (currentMode === '24H') {
                currentMode = 'AM';
                h = h % 12 || 12;
            } else if (currentMode === 'AM') {
                currentMode = 'PM';
                h = h % 12 || 12;
            } else {
                currentMode = '24H';
                if (h < 12) h += 12;
            }

            hourInput.value = String(h).padStart(2, '0');
            updateFormatModeUI();
            calculateConversion();
        });

        function getOrdinal(n: number): string {
            const v = n % 100;
            if (v >= 11 && v <= 13) {
                return `${n}th`;
            }
            switch (n % 10) {
                case 1:
                    return `${n}st`;
                case 2:
                    return `${n}nd`;
                case 3:
                    return `${n}rd`;
                default:
                    return `${n}th`;
            }
        }

        function calculateConversion(isTzDropdownChange = false): void {
            if (!hourInput || !minInput || !sourceSelect || !outputBadge) return;

            let rawH = parseInt(hourInput.value, 10);
            const m = parseInt(minInput.value, 10);

            if (isNaN(rawH) || isNaN(m) || m < 0 || m > 59) {
                outputBadge.innerHTML = `<span style="color:var(--text-muted);">Enter a valid time</span>`;
                return;
            }

            if (currentMode === '24H') {
                if (rawH < 0 || rawH > 23) {
                    outputBadge.innerHTML = `<span style="color:var(--text-muted);">Hour must be 0–23</span>`;
                    return;
                }
            } else {
                if (rawH < 1 || rawH > 12) {
                    outputBadge.innerHTML = `<span style="color:var(--text-muted);">Hour must be 1–12</span>`;
                    return;
                }
                if (currentMode === 'PM' && rawH < 12) rawH += 12;
                if (currentMode === 'AM' && rawH === 12) rawH = 0;
            }

            const sourceZone = sourceSelect.value;

            if (!isTzDropdownChange) {
                const calculatedDate = convertWallTimeToUTC(targetYear, targetMonth, targetDay, rawH, m, sourceZone);
                targetUtcTimestamp = calculatedDate.getTime();
            }

            const targetDate = new Date(targetUtcTimestamp);
            const now = new Date();

            const localFormatter24 = new Intl.DateTimeFormat('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
                hourCycle: 'h23',
                timeZone: activeTz
            });

            const localFormatter12 = new Intl.DateTimeFormat('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true,
                timeZone: activeTz
            });

            const time24 = localFormatter24.format(targetDate);
            const time12 = localFormatter12.format(targetDate);

            const localMonthName = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: activeTz }).format(
                targetDate
            );
            const localDayNum = parseInt(
                new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone: activeTz }).format(targetDate),
                10
            );
            const ordinalDate = `${localMonthName} ${getOrdinal(localDayNum)}`;

            const diffMs = targetDate.getTime() - now.getTime();
            const absDiff = Math.abs(diffMs);
            const totalMinutes = Math.floor(absDiff / 60000);
            const totalHours = Math.floor(totalMinutes / 60);
            const days = Math.floor(totalHours / 24);
            const remHours = totalHours % 24;
            const remMins = totalMinutes % 60;
            // Dates in the chosen zone: 02:00 tonight is tomorrow, though only hours away
            const dayDiff = Math.round((zonedDay(targetDate).getTime() - zonedDay(now).getTime()) / DAY_MS);
            const daysText = `${days} ${days === 1 ? 'day' : 'days'}`;
            const span = totalHours > 0 ? `${totalHours}h ${remMins}m` : `${remMins}m`;

            let relativeText: string;
            if (absDiff < 60000) {
                relativeText = 'Right now';
            } else if (diffMs > 0) {
                if (dayDiff === 0) relativeText = `Today · in ${span}`;
                else if (dayDiff === 1) relativeText = `Tomorrow · in ${span}`;
                else relativeText = `in ${daysText} and ${remHours}h ${remMins}m`;
            } else {
                if (dayDiff === 0) relativeText = `Today · ${totalHours > 0 ? `${totalHours}h` : span} ago`;
                else if (dayDiff === -1) relativeText = `Yesterday · ${span} ago`;
                else relativeText = `${daysText} and ${remHours}h ago`;
            }

            outputBadge.innerHTML = `
                <div class="converter-result-box" style="flex-wrap: wrap; gap: 6px;">
                    <span class="converter-result-label">Local:</span>
                    <span class="converter-result-value">${time24}</span>
                    <span class="converter-result-secondary">(${time12})</span>
                    <span style="font-weight: 600; color: var(--text-primary); margin-left: 2px;">${ordinalDate}</span>
                    <span style="color: var(--text-muted);">
                        ${relativeText}
                    </span>
                </div>
            `;
        }

        function convertWallTimeToUTC(
            year: number,
            month: number,
            day: number,
            hour: number,
            minute: number,
            timeZone: string
        ): Date {
            const wall = Date.UTC(year, month - 1, day, hour, minute, 0);
            const dtf = new Intl.DateTimeFormat('en-US', {
                timeZone,
                year: 'numeric',
                month: 'numeric',
                day: 'numeric',
                hour: 'numeric',
                minute: 'numeric',
                second: 'numeric',
                hour12: false
            });

            /** What to add to the zone's clock time at `instant` to get UTC. */
            const offsetAt = (instant: number): number => {
                const p: Record<string, number | undefined> = {};
                for (const part of dtf.formatToParts(instant)) {
                    if (part.type !== 'literal') p[part.type] = parseInt(part.value, 10);
                }
                if (p.hour === 24) p.hour = 0;

                const wallClockAsUtc = Date.UTC(
                    p.year ?? year,
                    (p.month ?? month) - 1,
                    p.day ?? day,
                    p.hour ?? hour,
                    p.minute ?? minute,
                    p.second ?? 0
                );
                return instant - wallClockAsUtc;
            };

            // Twice: near a clock change, the first guess can land on the other side of it
            const first = wall + offsetAt(wall);
            return new Date(wall + offsetAt(first));
        }

        recalc = (): void => {
            calculateConversion();
        };
        // The inputs hold the time it is now, which in the other zone may belong to another date than here
        targetUtcTimestamp = Date.now();
        calculateConversion(isTargetToday());
    }

    return initUnitConverter;
}
