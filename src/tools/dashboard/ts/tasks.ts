import { localDateKey } from '../../../core/dates';
import { copyText, keepFocus } from '../../../core/dom';
import { readList, writeJson } from '../../../core/storage';
import { burstConfetti, routineStreak } from './routineReward';
import { isDashboardVisible, onDashboardReturn } from './visible';

// =============================================================================
// DEADLINES, TASKS & ROUTINE ENGINE
// =============================================================================

export interface Deadline {
    id: string;
    title: string;
    dueDate: string; // YYYY-MM-DD
    dueTime?: string | undefined; // Optional HH:MM
}

export interface DailyTask {
    id: string;
    title: string;
    isDone: boolean;
}

export interface RoutineHabit {
    id: string;
    title: string;
    history: Record<string, boolean>; // 'YYYY-MM-DD': true/false
    completedAt?: Record<string, number>; // 'YYYY-MM-DD': epoch ms
}

type DeadlineUrgency = 'overdue' | 'critical' | 'soon' | 'upcoming' | 'normal';

const DEADLINES_KEY = 'everything:deadlines:v1';
const TASKS_KEY = 'everything:tasks:v1';

const SVG = {
    grip: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="7 9 12 4 17 9"></polyline><polyline points="7 15 12 20 17 15"></polyline></svg>`,
    edit: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>`,
    delete: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`
};

function generateId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Hand-written backups may leave ids out, and deleting goes by id: without one, all such items would go at once. */
const withId = <T extends { id: string }>(item: T): T => (item.id ? item : { ...item, id: generateId() });

function formatClockTime(epochMs: number): string {
    const d = new Date(epochMs);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatElapsedSpan(ms: number): string {
    const totalMins = Math.max(0, Math.round(ms / 60000));
    if (totalMins < 1) return '<1m';
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (hrs > 0) return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
    return `${totalMins}m`;
}

function getDeadlineTimestamp(item: Deadline): number {
    const [y = NaN, m = NaN, d = NaN] = item.dueDate.split('-').map(Number);
    if (!y || !m || !d) return Date.now();
    if (item.dueTime && /^\d{2}:\d{2}$/.test(item.dueTime)) {
        const [hh, mm] = item.dueTime.split(':').map(Number);
        return new Date(y, m - 1, d, hh, mm, 0).getTime();
    }
    return new Date(y, m - 1, d, 23, 59, 59).getTime();
}

function getDeadlineBadgeInfo(item: Deadline): { text: string; urgency: DeadlineUrgency } {
    const targetMs = getDeadlineTimestamp(item);
    const now = new Date();
    const diffMs = targetMs - now.getTime();
    const hasTime = Boolean(item.dueTime && /^\d{2}:\d{2}$/.test(item.dueTime));

    if (diffMs < 0) {
        const agoMs = Math.abs(diffMs);
        if (hasTime && agoMs < 86400000) {
            const h = Math.floor(agoMs / 3600000);
            const m = Math.floor((agoMs % 3600000) / 60000);
            return { text: h > 0 ? `Overdue ${h}h` : `Overdue ${Math.max(1, m)}m`, urgency: 'overdue' };
        }
        const daysAgo = Math.max(1, Math.floor(agoMs / 86400000));
        return { text: daysAgo === 1 ? 'Overdue 1d' : `Overdue ${daysAgo}d`, urgency: 'overdue' };
    }

    if (hasTime) {
        const totalMins = Math.ceil(diffMs / 60000);
        const totalHours = Math.floor(totalMins / 60);
        const remMins = totalMins % 60;

        if (totalHours < 6) {
            return {
                text: totalHours > 0 ? `in ${totalHours}h ${remMins}m` : `in ${Math.max(1, remMins)}m`,
                urgency: 'critical'
            };
        }
        if (totalHours <= 24) {
            return { text: `in ${totalHours}h ${remMins}m`, urgency: 'soon' };
        }
        if (totalHours <= 72) {
            const d = Math.floor(totalHours / 24);
            const h = totalHours % 24;
            return { text: h > 0 ? `${d}d ${h}h left` : `${d}d left`, urgency: 'upcoming' };
        }
        const days = Math.floor(totalHours / 24);
        return { text: `${days}d left`, urgency: 'normal' };
    }

    // Date-only deadline
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const [y = NaN, m = NaN, d = NaN] = item.dueDate.split('-').map(Number);
    const dueStart = new Date(y, m - 1, d).getTime();
    const diffDays = Math.round((dueStart - todayStart) / 86400000);

    if (diffDays === 0) return { text: 'Due Today', urgency: 'critical' };
    if (diffDays === 1) return { text: 'Tomorrow', urgency: 'soon' };
    if (diffDays <= 3) return { text: `${diffDays}d left`, urgency: 'upcoming' };
    return { text: `${diffDays}d left`, urgency: 'normal' };
}

function parseInsertedDeadlines(raw: string): Deadline[] {
    const trimmed = raw.trim();
    if (!trimmed) return [];

    if (trimmed.startsWith('[')) {
        try {
            const parsed: unknown = JSON.parse(trimmed);
            if (Array.isArray(parsed)) {
                const out: Deadline[] = [];
                for (const entry of parsed) {
                    if (typeof entry !== 'object' || entry === null) continue;
                    const rec = entry as Partial<Deadline>;
                    if (
                        typeof rec.title === 'string' &&
                        rec.title.trim() &&
                        typeof rec.dueDate === 'string' &&
                        /^\d{4}-\d{2}-\d{2}$/.test(rec.dueDate)
                    ) {
                        out.push({
                            id: generateId(),
                            title: rec.title.trim(),
                            dueDate: rec.dueDate,
                            dueTime:
                                typeof rec.dueTime === 'string' && /^\d{2}:\d{2}$/.test(rec.dueTime)
                                    ? rec.dueTime
                                    : undefined
                        });
                    }
                }
                return out;
            }
        } catch {
            // Fallback to line parsing
        }
    }

    const lines = trimmed.split(/\r?\n/);
    const out: Deadline[] = [];
    for (const line of lines) {
        const clean = line.trim();
        if (!clean) continue;
        const pipeParts = clean.split('|').map(p => p.trim());
        if (pipeParts.length >= 2 && /^\d{4}-\d{2}-\d{2}$/.test(pipeParts[1] as string)) {
            out.push({
                id: generateId(),
                title: pipeParts[0] || 'Deadline',
                dueDate: pipeParts[1] as string,
                dueTime: pipeParts[2] && /^\d{2}:\d{2}$/.test(pipeParts[2]) ? pipeParts[2] : undefined
            });
            continue;
        }
        const dateMatch = /(\d{4}-\d{2}-\d{2})/.exec(clean);
        if (dateMatch) {
            const timeMatch = /\b(\d{2}:\d{2})\b/.exec(clean);
            const title = clean
                .replace(dateMatch[1] as string, '')
                .replace(timeMatch?.[1] ?? '', '')
                .replace(/[|,-]+$/, '')
                .trim();
            if (title) {
                out.push({
                    id: generateId(),
                    title,
                    dueDate: dateMatch[1] as string,
                    dueTime: timeMatch?.[1]
                });
            }
        }
    }
    return out;
}

const ROUTINE_KEY = 'everything:routines:v1';

export function initTasks(
    onDataChanged?: () => void,
    onMidnightRollover?: () => void
): { setDeadlineDate: (dateStr: string) => void } {
    // Add forms and extra tools stay tucked away until asked for
    document.querySelectorAll<HTMLButtonElement>('[data-reveal]').forEach(button => {
        const target = document.getElementById(button.dataset.reveal ?? '');
        if (!target) return;
        const closedLabel = button.textContent.trim();

        const setOpen = (open: boolean): void => {
            target.classList.toggle('is-hidden', !open);
            button.setAttribute('aria-expanded', String(open));
            button.textContent = open ? (button.dataset.openLabel ?? closedLabel) : closedLabel;
        };

        button.addEventListener('click', (): void => {
            const open = target.classList.contains('is-hidden');
            setOpen(open);
            if (open) target.querySelector('input')?.focus();
        });
        target.addEventListener('keydown', (e: KeyboardEvent): void => {
            if (e.key !== 'Escape') return;
            setOpen(false);
            button.focus();
        });
    });

    // 1. DEADLINES
    const dForm = document.getElementById('deadline-form') as HTMLFormElement | null;
    const dTitle = document.getElementById('deadline-input-title') as HTMLInputElement | null;
    const dDate = document.getElementById('deadline-input-date') as HTMLInputElement | null;
    const dTime = document.getElementById('deadline-input-time') as HTMLInputElement | null;
    const dStream = document.getElementById('deadlines-stream');
    const dEmpty = document.getElementById('deadlines-empty');

    const dCopyBtn = document.getElementById('deadline-copy-btn');
    const dInsertToggleBtn = document.getElementById('deadline-insert-toggle-btn');
    const dInsertBox = document.getElementById('deadline-insert-box');
    const dInsertInput = document.getElementById('deadline-insert-input') as HTMLTextAreaElement | null;
    const dInsertAppendBtn = document.getElementById('deadline-insert-append-btn');
    const dInsertReplaceBtn = document.getElementById('deadline-insert-replace-btn');
    const dInsertCancelBtn = document.getElementById('deadline-insert-cancel-btn');

    // Stored data can come from an imported file, so entries missing what rendering needs are dropped
    const readDeadlines = (): Deadline[] =>
        (readList(DEADLINES_KEY) as Deadline[])
            .filter(d => typeof d.title === 'string' && typeof d.dueDate === 'string')
            .map(withId);
    let deadlines = readDeadlines();

    const persistDeadlines = (): void => {
        writeJson(DEADLINES_KEY, deadlines);
    };

    const badgesNow = (): string => deadlines.map(d => JSON.stringify(getDeadlineBadgeInfo(d))).join();
    let shownBadges = '';

    function renderDeadlines(): void {
        if (dStream) keepFocus(dStream, drawDeadlines);
    }

    function drawDeadlines(): void {
        if (!dStream || !dEmpty) return;
        dStream.querySelectorAll('.deadline-row').forEach(el => {
            el.remove();
        });

        if (deadlines.length === 0) {
            dEmpty.style.display = 'block';
            return;
        }

        dEmpty.style.display = 'none';
        deadlines.sort((a, b) => getDeadlineTimestamp(a) - getDeadlineTimestamp(b));
        shownBadges = badgesNow();

        deadlines.forEach(item => {
            const { text: badgeText, urgency } = getDeadlineBadgeInfo(item);

            const row = document.createElement('div');
            row.className = `deadline-row urgency-${urgency}`;

            const contentDiv = document.createElement('div');
            contentDiv.className = 'deadline-info-left';

            const titleSpan = document.createElement('span');
            titleSpan.className = 'deadline-title-text';
            titleSpan.textContent = item.title;

            const whenLabel = item.dueTime ? `${item.dueDate} · ${item.dueTime}` : item.dueDate;
            const metaSpan = document.createElement('span');
            metaSpan.className = 'deadline-when-text';
            metaSpan.textContent = whenLabel;

            contentDiv.appendChild(titleSpan);
            contentDiv.appendChild(metaSpan);

            const rightGroup = document.createElement('div');
            rightGroup.className = 'deadline-right-group';

            const badge = document.createElement('span');
            badge.className = `deadline-urgency-pill urgency-${urgency}`;
            badge.textContent = badgeText;

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'icon-action-btn btn-delete';
            delBtn.dataset['key'] = item.id;
            delBtn.setAttribute('aria-label', `Delete deadline: ${item.title}`);
            delBtn.innerHTML = SVG.delete;

            delBtn.addEventListener('click', (): void => {
                deadlines = deadlines.filter(d => d.id !== item.id);
                persistDeadlines();
                renderDeadlines();
                if (onDataChanged) onDataChanged();
            });

            rightGroup.appendChild(badge);
            rightGroup.appendChild(delBtn);

            row.appendChild(contentDiv);
            row.appendChild(rightGroup);
            dStream.appendChild(row);
        });
    }

    dForm?.addEventListener('submit', (e: SubmitEvent): void => {
        e.preventDefault();
        if (!dTitle?.value.trim() || !dDate?.value) return;
        const timeVal = dTime?.value.trim();
        deadlines.push({
            id: generateId(),
            title: dTitle.value.trim(),
            dueDate: dDate.value,
            dueTime: timeVal ? timeVal : undefined
        });
        persistDeadlines();
        renderDeadlines();
        if (onDataChanged) onDataChanged();
        dTitle.value = '';
        if (dTime) dTime.value = '';
    });

    dCopyBtn?.addEventListener('click', (): void => {
        if (deadlines.length === 0) return;
        const exportArr = deadlines.map(d => ({
            title: d.title,
            dueDate: d.dueDate,
            ...(d.dueTime ? { dueTime: d.dueTime } : {})
        }));
        copyText(JSON.stringify(exportArr), dCopyBtn);
    });

    dInsertToggleBtn?.addEventListener('click', (): void => {
        if (!dInsertBox) return;
        const hidden = dInsertBox.classList.toggle('is-hidden');
        if (!hidden) dInsertInput?.focus();
    });

    dInsertCancelBtn?.addEventListener('click', (): void => {
        dInsertBox?.classList.add('is-hidden');
    });

    const applyInsertedDeadlines = (replaceAll: boolean): void => {
        if (!dInsertInput) return;
        const parsed = parseInsertedDeadlines(dInsertInput.value);
        if (parsed.length === 0) return;
        deadlines = replaceAll ? parsed : [...deadlines, ...parsed];
        persistDeadlines();
        dInsertInput.value = '';
        dInsertBox?.classList.add('is-hidden');
        renderDeadlines();
        if (onDataChanged) onDataChanged();
    };

    dInsertAppendBtn?.addEventListener('click', (): void => {
        applyInsertedDeadlines(false);
    });

    dInsertReplaceBtn?.addEventListener('click', (): void => {
        applyInsertedDeadlines(true);
    });

    renderDeadlines();

    // 2. TASKS
    const tForm = document.getElementById('daily-task-form') as HTMLFormElement | null;
    const tInput = document.getElementById('daily-task-input') as HTMLInputElement | null;
    const tStream = document.getElementById('daily-task-stream');

    const readTasks = (): DailyTask[] =>
        (readList(TASKS_KEY) as DailyTask[]).filter(t => typeof t.title === 'string').map(withId);
    let dailyTasks = readTasks();

    function renderTasks(): void {
        if (tStream) keepFocus(tStream, drawTasks);
    }

    function drawTasks(): void {
        if (!tStream) return;
        tStream.innerHTML = '';

        if (dailyTasks.length === 0) {
            const emptyNotice = document.createElement('div');
            emptyNotice.className = 'empty-state-notice';
            emptyNotice.textContent = 'No tasks';
            tStream.appendChild(emptyNotice);
            return;
        }

        dailyTasks.forEach(task => {
            const row = document.createElement('div');
            row.className = `task-card-row ${task.isDone ? 'is-done' : ''}`;

            const check = document.createElement('input');
            check.type = 'checkbox';
            check.className = 'task-check-custom';
            check.checked = task.isDone;
            check.dataset['key'] = `check:${task.id}`;
            check.setAttribute('aria-label', task.title);

            const toggleTask = (): void => {
                task.isDone = !task.isDone;
                writeJson(TASKS_KEY, dailyTasks);
                renderTasks();
            };

            check.addEventListener('click', (e: MouseEvent): void => {
                e.stopPropagation();
            });
            check.addEventListener('change', (): void => {
                task.isDone = check.checked;
                writeJson(TASKS_KEY, dailyTasks);
                renderTasks();
            });

            const span = document.createElement('span');
            span.className = 'task-label';
            span.style.flex = '1';
            span.style.fontSize = '0.88rem';
            span.textContent = task.title;

            const del = document.createElement('button');
            del.type = 'button';
            del.className = 'icon-action-btn btn-delete';
            del.dataset['key'] = `delete:${task.id}`;
            del.innerHTML = SVG.delete;
            del.setAttribute('aria-label', `Delete task: ${task.title}`);

            del.addEventListener('click', (e: MouseEvent): void => {
                e.stopPropagation();
                dailyTasks = dailyTasks.filter(t => t.id !== task.id);
                writeJson(TASKS_KEY, dailyTasks);
                renderTasks();
            });

            row.addEventListener('click', (): void => {
                toggleTask();
            });

            row.appendChild(check);
            row.appendChild(span);
            row.appendChild(del);
            tStream.appendChild(row);
        });
    }

    tForm?.addEventListener('submit', (e: SubmitEvent): void => {
        e.preventDefault();
        if (!tInput?.value.trim()) return;
        dailyTasks.push({
            id: generateId(),
            title: tInput.value.trim(),
            isDone: false
        });
        writeJson(TASKS_KEY, dailyTasks);
        renderTasks();
        tInput.value = '';
    });

    renderTasks();

    // 3. ROUTINE (Resets at 00:00, tracks timestamps & total time, syncs Calendar heatmap)
    const habitForm = document.getElementById('habit-add-form') as HTMLFormElement | null;
    const habitInput = document.getElementById('habit-add-input') as HTMLInputElement | null;
    const hStream = document.getElementById('habits-stream');
    const summaryBar = document.getElementById('routine-summary-bar');
    const refreshRoutineBtn = document.getElementById('routine-refresh-btn');
    const viewRoutineBtn = document.getElementById('routine-view-btn');
    /** Window height in rows in focus mode: the current row plus a half-faded one before and after. */
    const ROUTINE_FOCUS_ROWS = 2.2;
    let viewAll = false;
    const agendaBox = document.querySelector<HTMLElement>('.dash-stage-right');
    const fixedColumn = window.matchMedia('(min-width: 1025px) and (pointer: fine)');

    const readHabits = (): RoutineHabit[] =>
        (readList(ROUTINE_KEY) as RoutineHabit[])
            .filter(h => typeof h.title === 'string')
            .map(h => ({ ...withId(h), history: { ...h.history } }));
    let habits = readHabits();
    /** The routine ticked just now, which gets a pop when it is drawn. */
    let justDoneId = '';

    const persistHabits = (): void => {
        writeJson(ROUTINE_KEY, habits);
        if (onDataChanged) onDataChanged();
    };

    let lastDragEndAt = 0;

    /** Keyboard counterpart of dragging; focus follows the moved item. */
    function moveHabit(from: number, to: number): void {
        const moved = habits[from];
        if (!moved || to < 0 || to >= habits.length) return;
        habits.splice(from, 1);
        habits.splice(to, 0, moved);
        persistHabits();
        renderHabits();
        hStream?.querySelectorAll<HTMLElement>('.habit-drag-grip')[to]?.focus();
    }

    function startRoutineDrag(e: PointerEvent, sourceIdx: number, card: HTMLElement): void {
        if (!hStream) return;
        e.preventDefault();
        e.stopPropagation();

        const cards = Array.from(hStream.querySelectorAll<HTMLElement>('.habit-item-card'));
        const rects = cards.map(c => c.getBoundingClientRect());
        if (sourceIdx < 0 || sourceIdx >= rects.length) return;

        const gapPx = cards.length > 1 ? Math.max(0, (rects[1] as DOMRect).top - (rects[0] as DOMRect).bottom) : 3;
        const cardSpan = (rects[sourceIdx] as DOMRect).height + gapPx;
        const startY = e.clientY;
        const initialCenterY = ((rects[sourceIdx] as DOMRect).top + (rects[sourceIdx] as DOMRect).bottom) / 2;
        let targetIdx = sourceIdx;

        card.classList.add('is-dragging');
        hStream.classList.add('is-drag-sorting');

        const onMove = (ev: PointerEvent): void => {
            const deltaY = ev.clientY - startY;
            card.style.transform = `translateY(${deltaY}px) scale(1.01)`;

            const dragCenter = initialCenterY + deltaY;
            let nextTarget = sourceIdx;
            for (let i = 0; i < rects.length; i++) {
                const mid = ((rects[i] as DOMRect).top + (rects[i] as DOMRect).bottom) / 2;
                if (i < sourceIdx && dragCenter < mid) {
                    nextTarget = Math.min(nextTarget, i);
                } else if (i > sourceIdx && dragCenter > mid) {
                    nextTarget = Math.max(nextTarget, i);
                }
            }
            targetIdx = nextTarget;

            cards.forEach((other, i) => {
                if (i === sourceIdx) return;
                if (targetIdx > sourceIdx && i > sourceIdx && i <= targetIdx) {
                    other.style.transform = `translateY(-${cardSpan}px)`;
                } else if (targetIdx < sourceIdx && i >= targetIdx && i < sourceIdx) {
                    other.style.transform = `translateY(${cardSpan}px)`;
                } else {
                    other.style.transform = '';
                }
            });
        };

        const onEnd = (): void => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onEnd);
            window.removeEventListener('pointercancel', onEnd);

            lastDragEndAt = Date.now();
            card.classList.remove('is-dragging');
            hStream.classList.remove('is-drag-sorting');
            cards.forEach(c => {
                c.style.transform = '';
            });

            if (targetIdx !== sourceIdx && sourceIdx >= 0 && sourceIdx < habits.length) {
                const moved = habits.splice(sourceIdx, 1)[0] as RoutineHabit;
                habits.splice(targetIdx, 0, moved);
                persistHabits();
            }
            renderHabits();
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onEnd);
        window.addEventListener('pointercancel', onEnd);
    }

    function renderHabits(): void {
        if (hStream) keepFocus(hStream, drawHabits);
    }

    /** Fades the edge of the routine window that has more rows behind it. */
    function updateRoutineFade(): void {
        if (!hStream) return;
        hStream.classList.toggle('has-more-above', hStream.scrollTop > 1);
        hStream.classList.toggle('has-more-below', hStream.scrollTop + hStream.clientHeight < hStream.scrollHeight - 1);
    }
    hStream?.addEventListener('scroll', updateRoutineFade, { passive: true });

    /** Shows a few rows with the first unticked one centered; the rest wait above and below, faded. */
    function focusRoutine(prevTop: number, todayKey: string): void {
        if (!hStream) return;
        // Measured at full length first, so the window can be fitted to the column
        hStream.classList.remove('is-focus');
        hStream.style.maxHeight = '';

        const rows = Array.from(hStream.querySelectorAll<HTMLElement>('.habit-item-card'));
        const first = rows[0];
        const rowH = first?.offsetHeight ?? 0;
        let focus = !viewAll && habits.length > ROUTINE_FOCUS_ROWS;
        let windowH = rowH * ROUTINE_FOCUS_ROWS;

        // Desktop: the column has a fixed height, so the window takes all the room left in it and the bar
        // below ends on the same line as the weather and news. Everything fits: no window needed.
        if (focus && rowH && agendaBox?.clientHeight && fixedColumn.matches) {
            if (agendaBox.scrollHeight <= agendaBox.clientHeight) focus = false;
            else {
                const room = agendaBox.clientHeight - (agendaBox.scrollHeight - hStream.offsetHeight) - 1;
                windowH = Math.max(windowH, room);
            }
        }

        hStream.classList.toggle('is-focus', focus);
        if (!focus) {
            hStream.classList.remove('has-more-above', 'has-more-below');
            return;
        }

        if (rowH) {
            hStream.style.maxHeight = `${windowH}px`;
            // The fade covers the neighbours but stops short of the current row, which stays clear
            hStream.style.setProperty('--rf-edge', `${Math.min(rowH * 0.8, (windowH - rowH) / 2)}px`);
        }

        const found = habits.findIndex(h => !(h.history[todayKey] ?? false));
        const current = rows[found === -1 ? rows.length - 1 : found];
        if (!current) return;
        const top =
            current.getBoundingClientRect().top -
            hStream.getBoundingClientRect().top +
            hStream.scrollTop -
            (hStream.clientHeight - current.offsetHeight) / 2;

        // The rebuild reset the scroll; start where it was so the move up is seen
        hStream.scrollTop = prevTop;
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        hStream.scrollTo({ top, behavior: calm ? 'auto' : 'smooth' });
        updateRoutineFade();
    }

    // The window follows the column: its size changes with the screen and with the blocks above it
    if (agendaBox && hStream && typeof ResizeObserver !== 'undefined') {
        const refit = new ResizeObserver((): void => {
            if (habits.length > 0) focusRoutine(hStream.scrollTop, localDateKey());
        });
        refit.observe(agendaBox);
        for (const block of agendaBox.children) refit.observe(block);
    }

    function drawHabits(): void {
        if (!hStream) return;
        const prevTop = hStream.scrollTop;
        hStream.innerHTML = '';

        if (habits.length === 0) {
            hStream.classList.remove('is-focus', 'has-more-above', 'has-more-below');
            hStream.style.maxHeight = '';
            const emptyNotice = document.createElement('div');
            emptyNotice.className = 'empty-state-notice';
            emptyNotice.textContent = 'No routine yet';
            hStream.appendChild(emptyNotice);
            summaryBar?.classList.add('is-hidden');
            return;
        }

        const now = new Date();
        const todayKey = localDateKey(now);

        const timedEntries = habits
            .map(h => ({ id: h.id, title: h.title, ts: h.completedAt?.[todayKey] }))
            .filter((x): x is { id: string; title: string; ts: number } => typeof x.ts === 'number')
            .sort((a, b) => a.ts - b.ts);

        const deltaById = new Map<string, number>();
        let slowestTitle = '';
        let slowestDeltaMs = -1;

        for (let i = 1; i < timedEntries.length; i++) {
            const deltaMs =
                (timedEntries[i] as { id: string; title: string; ts: number }).ts -
                (timedEntries[i - 1] as { id: string; title: string; ts: number }).ts;
            deltaById.set((timedEntries[i] as { id: string; title: string; ts: number }).id, deltaMs);
            if (deltaMs > slowestDeltaMs) {
                slowestDeltaMs = deltaMs;
                slowestTitle = (timedEntries[i] as { id: string; title: string; ts: number }).title;
            }
        }

        habits.forEach((habit, index) => {
            const card = document.createElement('div');
            card.className = habit.id === justDoneId ? 'habit-item-card is-just-done' : 'habit-item-card';

            const topRow = document.createElement('div');
            topRow.className = 'habit-top-row';

            const grip = document.createElement('span');
            grip.className = 'habit-drag-grip';
            grip.title = 'Drag to reorder, or use the arrow keys';
            grip.innerHTML = SVG.grip;
            grip.tabIndex = 0;
            grip.dataset['key'] = `move:${habit.id}`;
            grip.setAttribute('role', 'button');
            grip.setAttribute('aria-label', `Move ${habit.title}: press arrow up or down`);
            grip.addEventListener('keydown', (e: KeyboardEvent): void => {
                if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
                e.preventDefault();
                moveHabit(index, index + (e.key === 'ArrowUp' ? -1 : 1));
            });
            grip.addEventListener('pointerdown', (e: PointerEvent): void => {
                startRoutineDrag(e, index, card);
            });
            grip.addEventListener('click', (e: MouseEvent): void => {
                e.stopPropagation();
            });

            const check = document.createElement('input');
            check.type = 'checkbox';
            check.className = 'task-check-custom';
            check.checked = habit.history[todayKey] ?? false;
            check.dataset['key'] = `check:${habit.id}`;
            check.setAttribute('aria-label', habit.title);

            const setHabitChecked = (checked: boolean): void => {
                habit.history[todayKey] = checked;
                if (!habit.completedAt) habit.completedAt = {};
                if (checked) {
                    habit.completedAt[todayKey] = Date.now();
                } else {
                    const nextTimes = { ...habit.completedAt };
                    const remaining: Record<string, number> = {};
                    for (const [k, v] of Object.entries(nextTimes)) {
                        if (k !== todayKey) remaining[k] = v;
                    }
                    habit.completedAt = remaining;
                }
                persistHabits();
                justDoneId = checked ? habit.id : '';
                renderHabits();
                justDoneId = '';
                if (checked && summaryBar && habits.every(h => h.history[todayKey])) burstConfetti(summaryBar);
            };

            check.addEventListener('click', (e: MouseEvent): void => {
                e.stopPropagation();
            });
            check.addEventListener('change', (): void => {
                setHabitChecked(check.checked);
            });

            const title = document.createElement('span');
            title.style.flex = '1';
            title.style.fontSize = '0.88rem';
            title.textContent = habit.title;

            const completedTs = habit.completedAt?.[todayKey];
            const timeBadge = document.createElement('span');
            if ((habit.history[todayKey] ?? false) && typeof completedTs === 'number') {
                const deltaMs = deltaById.get(habit.id);
                timeBadge.className = 'routine-time-badge';
                timeBadge.textContent =
                    typeof deltaMs === 'number'
                        ? `${formatClockTime(completedTs)} (+${formatElapsedSpan(deltaMs)})`
                        : formatClockTime(completedTs);
            }

            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'icon-action-btn';
            editBtn.dataset['key'] = `edit:${habit.id}`;
            editBtn.innerHTML = SVG.edit;
            editBtn.setAttribute('aria-label', `Edit routine: ${habit.title}`);
            editBtn.addEventListener('click', (e: MouseEvent): void => {
                e.stopPropagation();
                const next = prompt('Edit routine title:', habit.title);
                if (next && next.trim()) {
                    habit.title = next.trim();
                    persistHabits();
                    renderHabits();
                }
            });

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'icon-action-btn btn-delete';
            delBtn.innerHTML = SVG.delete;
            delBtn.dataset['key'] = `delete:${habit.id}`;
            delBtn.setAttribute('aria-label', `Delete routine: ${habit.title}`);
            delBtn.addEventListener('click', (e: MouseEvent): void => {
                e.stopPropagation();
                habits = habits.filter(h => h.id !== habit.id);
                persistHabits();
                renderHabits();
            });

            topRow.appendChild(grip);
            topRow.appendChild(check);
            topRow.appendChild(title);
            if (timeBadge.textContent) topRow.appendChild(timeBadge);
            topRow.appendChild(editBtn);
            topRow.appendChild(delBtn);

            // Click anywhere on the routine card (except grip/pen/X) toggles today's check
            card.addEventListener('click', (): void => {
                if (Date.now() - lastDragEndAt < 200) return;
                setHabitChecked(!(habit.history[todayKey] ?? false));
            });

            card.appendChild(topRow);
            hStream.appendChild(card);
        });

        focusRoutine(prevTop, todayKey);

        if (summaryBar) {
            const doneCount = habits.filter(h => h.history[todayKey] ?? false).length;
            if (timedEntries.length === 0) {
                summaryBar.classList.add('is-hidden');
            } else {
                const firstTs = (timedEntries[0] as { id: string; title: string; ts: number }).ts;
                const lastTs = (timedEntries[timedEntries.length - 1] as { id: string; title: string; ts: number }).ts;
                const totalDuration = formatElapsedSpan(lastTs - firstTs);
                const allDone = doneCount === habits.length;

                summaryBar.classList.remove('is-hidden');
                summaryBar.classList.toggle('is-complete', allDone);
                summaryBar.style.setProperty('--done', `${(doneCount / habits.length) * 100}%`);

                if (allDone) {
                    const slowestNote =
                        slowestTitle && slowestDeltaMs >= 60000
                            ? ` · Longest: ${slowestTitle} (${formatElapsedSpan(slowestDeltaMs)})`
                            : '';
                    const streak = routineStreak(habits, now);
                    const streakNote = streak > 1 ? `🔥 ${streak} days in a row · ` : '🎉 ';
                    summaryBar.textContent = `${streakNote}Routine complete · ${formatClockTime(firstTs)} → ${formatClockTime(lastTs)} · Total: ${totalDuration}${slowestNote}`;
                } else {
                    summaryBar.textContent = `${doneCount}/${habits.length} done · Started ${formatClockTime(firstTs)}${timedEntries.length > 1 ? ` · Elapsed: ${totalDuration}` : ''}`;
                }
            }
        }
    }

    habitForm?.addEventListener('submit', (e: SubmitEvent): void => {
        e.preventDefault();
        if (!habitInput?.value.trim()) return;
        habits.push({
            id: generateId(),
            title: habitInput.value.trim(),
            history: {},
            completedAt: {}
        });
        persistHabits();
        renderHabits();
        habitInput.value = '';
    });

    viewRoutineBtn?.addEventListener('click', (): void => {
        viewAll = !viewAll;
        viewRoutineBtn.textContent = viewAll ? 'Focus' : 'View all';
        viewRoutineBtn.setAttribute('aria-pressed', String(viewAll));
        renderHabits();
    });

    refreshRoutineBtn?.addEventListener('click', (): void => {
        const todayKey = localDateKey();
        habits.forEach(habit => {
            habit.history[todayKey] = false;
            if (habit.completedAt) {
                const kept: Record<string, number> = {};
                for (const [k, v] of Object.entries(habit.completedAt)) {
                    if (k !== todayKey) kept[k] = v;
                }
                habit.completedAt = kept;
            }
        });
        persistHabits();
        renderHabits();
    });

    renderHabits();

    // Saved in another tab: without its changes, the next save here would undo them
    window.addEventListener('storage', e => {
        if (e.key === TASKS_KEY) {
            dailyTasks = readTasks();
            renderTasks();
        } else if (e.key === DEADLINES_KEY) {
            deadlines = readDeadlines();
            renderDeadlines();
        } else if (e.key === ROUTINE_KEY) {
            habits = readHabits();
            renderHabits();
        } else return;
        if (onDataChanged) onDataChanged();
    });

    // Live deadline countdowns + midnight reset at 00:00
    let activeDateKey = localDateKey();
    const tickMinuteAndMidnight = (): void => {
        const nowKey = localDateKey();
        if (nowKey !== activeDateKey) {
            activeDateKey = nowKey;
            renderHabits();
            if (onMidnightRollover) onMidnightRollover();
        }
        // Only on change: rebuilding the rows takes the keyboard focus away from them
        if (isDashboardVisible() && badgesNow() !== shownBadges) renderDeadlines();
    };
    window.setInterval(tickMinuteAndMidnight, 30000);
    onDashboardReturn(tickMinuteAndMidnight);

    return {
        setDeadlineDate(dateStr: string): void {
            if (dDate) dDate.value = dateStr;
        }
    };
}
