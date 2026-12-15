// =============================================================================
// SWEDISH CALENDAR, VERIFIED NAME DAYS (2022-2027) & KEYBOARD/WHEEL ENGINE
// =============================================================================

import { localDateKey, monthDayKey } from '../../../core/dates';
import { readJson, readList } from '../../../core/storage';
import { internationalDays } from './internationalDays';
import { SWEDISH_NAMNSDAGAR, SWEDISH_NAMNSDAGAR_2027_ADDITIONS } from './nameDays';
import { COMPACT_LAYOUT } from '../../../core/dom';

const dayLabel = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export interface SwedishDayIntel {
    isRedDay: boolean;
    isKlamdag: boolean;
    isFlagDay: boolean;
    holidayName: string | null;
    namedays: string | null;
}

// -----------------------------------------------------------------------------
// 1. SWEDISH FLAG DAYS, TRADITIONS & CULTURAL DAYS (IN ENGLISH)
// -----------------------------------------------------------------------------
const SWEDISH_SPECIAL_DAYS: Record<string, { name: string; isFlagDay: boolean } | undefined> = {
    '01-01': { name: "New Year's Day", isFlagDay: true },
    '01-05': { name: 'Twelfth Night', isFlagDay: false },
    '01-06': { name: 'Epiphany', isFlagDay: false },
    '01-13': { name: "St. Knut's Day (End of Christmas)", isFlagDay: false },
    '01-27': { name: 'Holocaust Remembrance Day', isFlagDay: false },
    '01-28': { name: "King's Name Day", isFlagDay: true },

    '02-02': { name: 'Candlemas', isFlagDay: false },
    '02-06': { name: 'Sámi National Day', isFlagDay: true },
    '02-14': { name: "Valentine's Day", isFlagDay: false },
    '02-24': { name: 'Sweden Finns Day', isFlagDay: false },
    '02-29': { name: 'Leap Day', isFlagDay: false },

    '03-08': { name: "International Women's Day", isFlagDay: false },
    '03-12': { name: "Crown Princess's Name Day", isFlagDay: true },
    '03-14': { name: 'Pi Day', isFlagDay: false },
    '03-20': { name: 'Vernal Equinox', isFlagDay: false },
    '03-25': { name: 'Waffle Day', isFlagDay: false },

    '04-01': { name: "April Fools' Day", isFlagDay: false },
    '04-22': { name: 'Earth Day', isFlagDay: false },
    '04-30': { name: "Walpurgis Night · King's Birthday", isFlagDay: true },

    '05-01': { name: "International Workers' Day (May Day)", isFlagDay: true },
    '05-09': { name: 'Europe Day', isFlagDay: false },
    '05-29': { name: "Veterans' Day", isFlagDay: true },

    '06-06': { name: 'National Day of Sweden', isFlagDay: true },
    '06-21': { name: 'Summer Solstice', isFlagDay: false },
    '06-24': { name: "St. John's Day", isFlagDay: false },

    '07-14': { name: "Crown Princess's Birthday", isFlagDay: true },

    '08-08': { name: "Queen's Name Day", isFlagDay: true },

    '09-23': { name: 'Autumn Equinox', isFlagDay: false },

    '10-04': { name: 'Cinnamon Bun Day', isFlagDay: false },
    '10-24': { name: 'United Nations Day', isFlagDay: true },
    '10-31': { name: 'Halloween', isFlagDay: false },

    '11-01': { name: "All Saints' Day (Traditional Date)", isFlagDay: false },
    '11-06': { name: 'Gustavus Adolphus Day', isFlagDay: true },

    '12-10': { name: 'Nobel Day', isFlagDay: true },
    '12-13': { name: "St. Lucia's Day", isFlagDay: false },
    '12-21': { name: 'Winter Solstice', isFlagDay: false },
    '12-23': { name: "Queen's Birthday", isFlagDay: true },
    '12-24': { name: 'Christmas Eve', isFlagDay: false },
    '12-25': { name: 'Christmas Day', isFlagDay: true },
    '12-26': { name: 'Boxing Day', isFlagDay: false },
    '12-28': { name: "Holy Innocents' Day", isFlagDay: false },
    '12-31': { name: "New Year's Eve", isFlagDay: false }
};

// -----------------------------------------------------------------------------
// 2. ASTRONOMICAL EASTER & MOVABLE SWEDISH HOLIDAYS (IN ENGLISH)
// -----------------------------------------------------------------------------
function getEasterSunday(year: number): Date {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(year, month - 1, day);
}

interface DynamicHolidays {
    redDays: Map<string, string>;
    specialDays: Map<string, { name: string; isFlagDay: boolean }>;
}

function computeDynamicHolidaysForYear(year: number): DynamicHolidays {
    const redDays = new Map<string, string>();
    const specialDays = new Map<string, { name: string; isFlagDay: boolean }>();

    // Fixed Swedish Red Days & De-Facto Bank Holidays (Julafton/Nyårsafton)
    redDays.set('01-01', "New Year's Day");
    redDays.set('01-06', 'Epiphany');
    redDays.set('05-01', "International Workers' Day");
    redDays.set('06-06', 'National Day of Sweden');
    redDays.set('12-24', 'Christmas Eve');
    redDays.set('12-25', 'Christmas Day');
    redDays.set('12-26', 'Boxing Day');
    redDays.set('12-31', "New Year's Eve");

    const easter = getEasterSunday(year);
    // Not in milliseconds: the day the clocks change is 23 or 25 hours long
    const addDays = (base: Date, days: number): Date =>
        new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);

    const shroveTuesday = addDays(easter, -47);
    specialDays.set(monthDayKey(shroveTuesday), { name: 'Shrove Tuesday (Semla Day)', isFlagDay: false });

    const maundyThursday = addDays(easter, -3);
    specialDays.set(monthDayKey(maundyThursday), { name: 'Maundy Thursday', isFlagDay: false });

    const goodFriday = addDays(easter, -2);
    redDays.set(monthDayKey(goodFriday), 'Good Friday');

    const easterEve = addDays(easter, -1);
    specialDays.set(monthDayKey(easterEve), { name: 'Easter Eve', isFlagDay: false });

    redDays.set(monthDayKey(easter), 'Easter Sunday');
    specialDays.set(monthDayKey(easter), { name: 'Easter Sunday', isFlagDay: true });

    const easterMonday = addDays(easter, 1);
    redDays.set(monthDayKey(easterMonday), 'Easter Monday');

    const ascensionDay = addDays(easter, 39);
    redDays.set(monthDayKey(ascensionDay), 'Ascension Day');

    const pentecostEve = addDays(easter, 48);
    specialDays.set(monthDayKey(pentecostEve), { name: 'Pentecost Eve', isFlagDay: false });

    const whitSunday = addDays(easter, 49);
    redDays.set(monthDayKey(whitSunday), 'Whit Sunday (Pentecost)');
    specialDays.set(monthDayKey(whitSunday), { name: 'Whit Sunday (Pentecost)', isFlagDay: true });

    // Mother's Day (Last Sunday in May)
    for (let day = 31; day >= 25; day--) {
        const testD = new Date(year, 4, day);
        if (testD.getDay() === 0) {
            specialDays.set(monthDayKey(testD), { name: "Mother's Day", isFlagDay: false });
            break;
        }
    }

    // Father's Day (Second Sunday in November)
    let sundayCount = 0;
    for (let day = 1; day <= 14; day++) {
        const testD = new Date(year, 10, day);
        if (testD.getDay() === 0) {
            sundayCount++;
            if (sundayCount === 2) {
                specialDays.set(monthDayKey(testD), { name: "Father's Day", isFlagDay: false });
                break;
            }
        }
    }

    // Midsummer (Saturday between June 20 and June 26)
    for (let day = 20; day <= 26; day++) {
        const testD = new Date(year, 5, day);
        if (testD.getDay() === 6) {
            redDays.set(monthDayKey(testD), 'Midsummer Day');
            specialDays.set(monthDayKey(testD), { name: 'Midsummer Day', isFlagDay: true });

            const eve = addDays(testD, -1);
            redDays.set(monthDayKey(eve), 'Midsummer Eve');
            specialDays.set(monthDayKey(eve), { name: 'Midsummer Eve', isFlagDay: false });
            break;
        }
    }

    // All Saints' Day (Saturday between October 31 and November 6)
    for (let day = 31; day <= 37; day++) {
        const testD = day === 31 ? new Date(year, 9, 31) : new Date(year, 10, day - 31);
        if (testD.getDay() === 6) {
            redDays.set(monthDayKey(testD), "All Saints' Day");
            const eve = addDays(testD, -1);
            specialDays.set(monthDayKey(eve), { name: "All Saints' Eve", isFlagDay: false });
            break;
        }
    }

    return { redDays, specialDays };
}

// -----------------------------------------------------------------------------
// 3. DAY INTELLIGENCE QUERY
// -----------------------------------------------------------------------------
const holidaysCache = new Map<number, DynamicHolidays>();

function getHolidaysForYear(year: number): DynamicHolidays {
    let data = holidaysCache.get(year);
    if (!data) {
        data = computeDynamicHolidaysForYear(year);
        holidaysCache.set(year, data);
    }
    return data;
}

export function isRedDayDate(d: Date): boolean {
    if (d.getDay() === 0) return true;
    const data = getHolidaysForYear(d.getFullYear());
    return data.redDays.has(monthDayKey(d));
}

export function getDayInfo(d: Date): SwedishDayIntel {
    const y = d.getFullYear();
    const key = monthDayKey(d);
    const data = getHolidaysForYear(y);

    const isSunday = d.getDay() === 0;
    const holidayFromMap = data.redDays.get(key) ?? null;
    const isRedDay = Boolean(holidayFromMap) || isSunday;

    // Bridge Day (Klämdag) Detection
    let isKlamdag = false;
    if (!isRedDay) {
        const dow = d.getDay();
        if (dow === 5 && isRedDayDate(new Date(d.getTime() - 86400000))) {
            isKlamdag = true;
        } else if (dow === 1 && isRedDayDate(new Date(d.getTime() + 86400000))) {
            isKlamdag = true;
        }
    }

    const specialEntry = data.specialDays.get(key) ?? SWEDISH_SPECIAL_DAYS[key];
    const isFlagDay = Boolean(specialEntry?.isFlagDay);
    const namedays =
        (y >= 2027 ? SWEDISH_NAMNSDAGAR_2027_ADDITIONS[key] : undefined) ?? SWEDISH_NAMNSDAGAR[key] ?? null;

    let headline: string | null = null;
    if (holidayFromMap !== null) {
        headline = isFlagDay ? `${holidayFromMap} 🇸🇪` : holidayFromMap;
    } else if (isKlamdag) {
        headline = 'Bridge Day';
    } else if (specialEntry !== undefined) {
        headline = isFlagDay ? `${specialEntry.name} 🇸🇪` : specialEntry.name;
    }

    // The Swedish day leads; days from elsewhere follow it
    const names = [headline, ...internationalDays(d)].filter(Boolean);

    return {
        isRedDay,
        isKlamdag,
        isFlagDay,
        holidayName: names.join(' · ') || null,
        namedays
    };
}

// -----------------------------------------------------------------------------
// 4. CALENDAR COMPONENT (WHEEL MONTH SCROLL + KEYBOARD ARROWS + TODAY RING)
// -----------------------------------------------------------------------------
interface CalendarHandle {
    /** Redraws after tasks, deadlines or routines changed. */
    refresh: () => void;
    /** Call after midnight: moves the "today" ring, and the selection when it was on today. */
    rollOver: () => void;
}

/** `onShowDay` runs for every redraw of the chosen day; `isNewChoice` is false when only its contents changed. */
export function initCalendar(
    onShowDay: (dateStr: string, activeDeadlines: string[], isNewChoice: boolean) => void
): CalendarHandle {
    const grid = document.getElementById('cal-days-grid');
    const calendarBox = document.querySelector<HTMLElement>('.calendar-agenda-item');
    const headerTitle = document.getElementById('cal-header-title');
    const prevBtn = document.getElementById('cal-prev');
    const nextBtn = document.getElementById('cal-next');
    const selectedLabel = document.getElementById('cal-selected-label');

    const months = [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
        'July',
        'August',
        'September',
        'October',
        'November',
        'December'
    ];
    const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const viewDate = new Date();
    viewDate.setDate(1);
    let selectedDate = new Date();
    selectedDate.setHours(0, 0, 0, 0);
    let todayKey = localDateKey();

    function loadDeadlineMap(): Record<string, string[] | undefined> {
        const deadlineMap: Record<string, string[] | undefined> = {};
        (readList('everything:deadlines:v1') as Array<{ title: string; dueDate: string }>).forEach(item => {
            const currentList = deadlineMap[item.dueDate] ?? [];
            currentList.push(item.title);
            deadlineMap[item.dueDate] = currentList;
        });
        return deadlineMap;
    }

    function loadRoutineMap(): Record<string, { done: number; total: number } | undefined> {
        const map: Record<string, { done: number; total: number } | undefined> = {};
        const parsed = readJson('everything:routines:v1');
        if (!Array.isArray(parsed) || parsed.length === 0) return map;
        const total = parsed.length;
        for (const item of parsed) {
            if (typeof item !== 'object' || item === null) continue;
            const hist = (item as { history?: Record<string, boolean> }).history;
            if (!hist || typeof hist !== 'object') continue;
            for (const [dateKey, isDone] of Object.entries(hist)) {
                if (!isDone) continue;
                const entry = map[dateKey] ?? { done: 0, total };
                entry.done += 1;
                map[dateKey] = entry;
            }
        }
        return map;
    }

    function notifySelection(deadlineMap?: Record<string, string[] | undefined>): void {
        const map = deadlineMap ?? loadDeadlineMap();
        const dateStr = localDateKey(selectedDate);
        const dayDeadlines = map[dateStr] ?? [];

        if (selectedLabel) {
            selectedLabel.textContent = `${monthsShort[selectedDate.getMonth()]} ${selectedDate.getDate()}, ${selectedDate.getFullYear()}`;
        }

        onShowDay(dateStr, dayDeadlines, true);

        window.dispatchEvent(
            new CustomEvent('calendar-date-selected', {
                detail: {
                    year: selectedDate.getFullYear(),
                    month: selectedDate.getMonth() + 1,
                    day: selectedDate.getDate(),
                    dateStr
                }
            })
        );
    }

    function createDayCell(date: Date, className: string): HTMLDivElement {
        const cell = document.createElement('div');
        cell.id = `cal-day-${localDateKey(date)}`;
        cell.className = className;
        cell.textContent = String(date.getDate());
        cell.setAttribute('role', 'option');
        cell.setAttribute('aria-selected', 'false');
        cell.setAttribute('aria-label', dayLabel.format(date));
        return cell;
    }

    function selectAndRender(nextDate: Date, focusGrid = false): void {
        selectedDate = new Date(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate());
        viewDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
        const map = loadDeadlineMap();
        render(map);
        notifySelection(map);
        if (focusGrid && grid) {
            grid.focus({ preventScroll: true });
        }
    }

    function render(existingMap?: Record<string, string[] | undefined>): void {
        if (!grid || !headerTitle) return;
        grid.innerHTML = '';

        const y = viewDate.getFullYear();
        const m = viewDate.getMonth();
        headerTitle.textContent = `${months[m]} ${y}`;

        const deadlineMap = existingMap ?? loadDeadlineMap();
        const routineMap = loadRoutineMap();
        const today = new Date();
        const todayStr = localDateKey(today);
        const selectedStr = localDateKey(selectedDate);

        const firstDayIdx = (new Date(y, m, 1).getDay() + 6) % 7;
        const daysInCurrent = new Date(y, m + 1, 0).getDate();
        const daysInPrev = new Date(y, m, 0).getDate();

        // In-memory container: puts all 42 buttons into 1 pass instead of 42 screen touches
        const fragment = document.createDocumentFragment();

        // Leading previous-month cells (clickable!)
        for (let i = firstDayIdx; i > 0; i--) {
            const dayNum = daysInPrev - i + 1;
            const prevDate = new Date(y, m - 1, dayNum);
            const cell = createDayCell(prevDate, 'cal-cell outside-month');
            cell.addEventListener('click', (): void => {
                selectAndRender(prevDate, true);
            });
            fragment.appendChild(cell);
        }

        // Current month days
        for (let i = 1; i <= daysInCurrent; i++) {
            const thisDate = new Date(y, m, i);
            const dateStr = localDateKey(thisDate);
            const intel = getDayInfo(thisDate);
            const dayDeadlines = deadlineMap[dateStr] ?? [];

            const cell = createDayCell(thisDate, 'cal-cell');
            if (intel.holidayName) cell.title = intel.holidayName;

            if (intel.isRedDay) {
                cell.classList.add('red-day');
            } else if (intel.isKlamdag) {
                cell.classList.add('klam-day');
            }

            if (intel.isFlagDay) {
                cell.classList.add('flag-day');
            }

            if (dayDeadlines.length > 0) {
                cell.classList.add('has-deadline');
                const due = `Deadlines: ${dayDeadlines.join(', ')}`;
                cell.title = cell.title ? `${cell.title} · ${due}` : due;
            }

            const rStats = routineMap[dateStr];
            if (rStats && rStats.total > 0 && rStats.done > 0) {
                const pct = Math.min(100, Math.round((rStats.done / rStats.total) * 100));
                const tier = pct >= 100 ? 4 : pct >= 70 ? 3 : pct >= 40 ? 2 : 1;
                cell.classList.add(`routine-tier-${tier}`);
                const routineNote = `Routine: ${rStats.done}/${rStats.total} (${pct}%)`;
                cell.title = cell.title ? `${cell.title} · ${routineNote}` : routineNote;
            }

            if (dateStr === todayStr) {
                cell.classList.add('is-today');
            }

            if (dateStr === selectedStr) {
                cell.classList.add('active-day');
            }

            cell.addEventListener('click', (): void => {
                selectAndRender(thisDate, true);
            });

            fragment.appendChild(cell);
        }

        // Trailing next-month cells to complete the week row (clickable!)
        const totalRendered = firstDayIdx + daysInCurrent;
        const remainder = totalRendered % 7;
        const trailingCount = remainder === 0 ? 0 : 7 - remainder;
        for (let i = 1; i <= trailingCount; i++) {
            const nextDate = new Date(y, m + 1, i);
            const cell = createDayCell(nextDate, 'cal-cell outside-month');
            cell.addEventListener('click', (): void => {
                selectAndRender(nextDate, true);
            });
            fragment.appendChild(cell);
        }

        // Single DOM insert: 1 layout pass instead of 42
        grid.appendChild(fragment);

        // Focus stays on the grid; this tells screen readers which day the arrows are on
        const active = grid.querySelector('.active-day');
        active?.setAttribute('aria-selected', 'true');
        if (active) grid.setAttribute('aria-activedescendant', active.id);
        else grid.removeAttribute('aria-activedescendant');

        if (selectedLabel) {
            selectedLabel.textContent = `${monthsShort[selectedDate.getMonth()]} ${selectedDate.getDate()}, ${selectedDate.getFullYear()}`;
        }
    }

    if (grid) {
        grid.tabIndex = 0;
        grid.setAttribute('role', 'listbox');
        grid.setAttribute('aria-label', 'Interactive Calendar Grid. Use arrow keys to change date.');
    }

    const shiftMonth = (delta: number): void => {
        viewDate.setDate(1);
        viewDate.setMonth(viewDate.getMonth() + delta);
        render();
    };

    prevBtn?.addEventListener('click', (): void => {
        shiftMonth(-1);
        grid?.focus({ preventScroll: true });
    });

    nextBtn?.addEventListener('click', (): void => {
        shiftMonth(1);
        grid?.focus({ preventScroll: true });
    });

    // Mouse wheel while hovering Calendar flips months smoothly (with trackpad throttle)
    let lastWheelAt = 0;
    calendarBox?.addEventListener(
        'wheel',
        (e: WheelEvent): void => {
            if (window.matchMedia(COMPACT_LAYOUT).matches) return;
            const primaryDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
            if (Math.abs(primaryDelta) < 4) return;
            e.preventDefault();

            const now = performance.now();
            if (now - lastWheelAt < 160) return;
            lastWheelAt = now;

            shiftMonth(primaryDelta > 0 ? 1 : -1);
        },
        { passive: false }
    );

    // Touch: horizontal swipe flips months (like the weather strip); vertical drags keep scrolling the page.
    let touchX = 0;
    let touchY = 0;
    calendarBox?.addEventListener(
        'touchstart',
        (e: TouchEvent): void => {
            touchX = (e.touches[0] as Touch).clientX;
            touchY = (e.touches[0] as Touch).clientY;
        },
        { passive: true }
    );
    calendarBox?.addEventListener(
        'touchend',
        (e: TouchEvent): void => {
            const dx = (e.changedTouches[0] as Touch).clientX - touchX;
            const dy = (e.changedTouches[0] as Touch).clientY - touchY;
            // Long right swipes (>= 110px) belong to the drawer gesture.
            if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5 || dx >= 110) return;
            shiftMonth(dx < 0 ? 1 : -1);
        },
        { passive: true }
    );

    // Arrow key navigation when Calendar has focus (auto-rolls into next/prev month!)
    calendarBox?.addEventListener('keydown', (e: KeyboardEvent): void => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

        if (e.key.toLowerCase() === 't' || e.key === 'Home') {
            e.preventDefault();
            selectAndRender(new Date(), true);
            return;
        }

        let deltaDays: number;
        if (e.key === 'ArrowRight') deltaDays = 1;
        else if (e.key === 'ArrowLeft') deltaDays = -1;
        else if (e.key === 'ArrowDown') deltaDays = 7;
        else if (e.key === 'ArrowUp') deltaDays = -7;
        else return;

        e.preventDefault();
        const next = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() + deltaDays);
        selectAndRender(next, true);
    });

    // Initial Render & Boot Notification for Today
    const initialMap = loadDeadlineMap();
    render(initialMap);
    notifySelection(initialMap);

    const refresh = (): void => {
        const map = loadDeadlineMap();
        const dateStr = localDateKey(selectedDate);
        render(map);
        onShowDay(dateStr, map[dateStr] ?? [], false);
    };

    return {
        refresh,
        rollOver: (): void => {
            const wasOnToday = localDateKey(selectedDate) === todayKey;
            todayKey = localDateKey();
            if (wasOnToday) selectAndRender(new Date());
            else refresh();
        }
    };
}
