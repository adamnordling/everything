import { readRecord, writeJson } from '../../core/storage';
import { localDateKey } from '../../core/dates';
import { req, setText } from '../../core/dom';
import { createAlarm, SOUND_LABELS, type SoundId } from './sound';
import './timerStopwatch.css';
import template from './timerStopwatchView.html?raw';

const PREFS_KEY = 'everything:timer-stopwatch:v1';
const RUN_KEY = 'everything:timer-stopwatch:run:v1';
const MAX_MS = (99 * 3600 + 59 * 60 + 59) * 1000;
const RING = 565.487;
const PRESET_MINUTES = [1, 5, 10, 15, 20, 25, 30, 45, 60];

type Mode = 'timer' | 'pomodoro' | 'stopwatch';
type Status = 'idle' | 'running' | 'paused' | 'done';
type Phase = 'focus' | 'short' | 'long';

interface Countdown {
    total: number;
    remaining: number;
    endAt: number | null;
    status: Status;
}

interface PomoState extends Countdown {
    phase: Phase;
    cycle: number;
}

interface Stopwatch {
    startAt: number | null;
    elapsed: number;
    laps: number[];
}

interface Run {
    timer: Countdown;
    pomo: PomoState;
    sw: Stopwatch;
    today: { date: string; count: number };
}

interface Prefs {
    mode: Mode;
    muted: boolean;
    volume: number;
    sound: SoundId;
    repeat: 0 | 1 | 3;
    notify: boolean;
    vibrate: boolean;
    wake: boolean;
    timerMs: number;
    label: string;
    pomo: { focus: number; short: number; long: number; every: number; auto: boolean };
}

const DEFAULT_PREFS: Prefs = {
    mode: 'timer',
    muted: false,
    volume: 70,
    sound: 'chime',
    repeat: 3,
    notify: false,
    vibrate: true,
    wake: false,
    timerMs: 5 * 60 * 1000,
    label: '',
    pomo: { focus: 25, short: 5, long: 15, every: 4, auto: false }
};

const num = (v: unknown, fb: number, min: number, max: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : fb;
const rec = (v: unknown): Record<string, unknown> =>
    typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

function loadPrefs(): Prefs {
    const D = DEFAULT_PREFS;
    const r = readRecord(PREFS_KEY);
    const p = rec(r['pomo']);
    const mode = r['mode'];
    const sound = r['sound'];
    const repeat = r['repeat'];
    return {
        mode: mode === 'pomodoro' || mode === 'stopwatch' ? mode : 'timer',
        muted: r['muted'] === true,
        volume: num(r['volume'], D.volume, 0, 100),
        sound: typeof sound === 'string' && Object.hasOwn(SOUND_LABELS, sound) ? (sound as SoundId) : D.sound,
        repeat: repeat === 0 || repeat === 1 ? repeat : 3,
        notify: r['notify'] === true,
        vibrate: r['vibrate'] !== false,
        wake: r['wake'] === true,
        timerMs: num(r['timerMs'], D.timerMs, 1000, MAX_MS),
        label: typeof r['label'] === 'string' ? r['label'].slice(0, 60) : '',
        pomo: {
            focus: num(p['focus'], D.pomo.focus, 1, 180),
            short: num(p['short'], D.pomo.short, 1, 60),
            long: num(p['long'], D.pomo.long, 1, 120),
            every: num(p['every'], D.pomo.every, 2, 12),
            auto: p['auto'] === true
        }
    };
}

function loadCountdown(v: unknown, fallbackTotal: number): Countdown {
    const r = rec(v);
    const total = num(r['total'], fallbackTotal, 1000, MAX_MS);
    const status = r['status'];
    const st: Status = status === 'running' || status === 'paused' || status === 'done' ? status : 'idle';
    const endAt = typeof r['endAt'] === 'number' && Number.isFinite(r['endAt']) ? r['endAt'] : null;
    return {
        total,
        remaining: num(r['remaining'], total, 0, MAX_MS),
        endAt: st === 'running' ? endAt : null,
        status: st === 'running' && endAt === null ? 'idle' : st
    };
}

export function initTimerStopwatch(stage: HTMLElement): void {
    stage.innerHTML = template;

    const prefs = loadPrefs();
    const phaseMs = (ph: Phase): number =>
        prefs.pomo[ph === 'focus' ? 'focus' : ph === 'short' ? 'short' : 'long'] * 60000;

    const saved = readRecord(RUN_KEY);
    const savedPomo = rec(saved['pomo']);
    const savedSw = rec(saved['sw']);
    const savedToday = rec(saved['today']);
    const phase: Phase = savedPomo['phase'] === 'short' || savedPomo['phase'] === 'long' ? savedPomo['phase'] : 'focus';
    const run: Run = {
        timer: loadCountdown(saved['timer'], prefs.timerMs),
        pomo: {
            ...loadCountdown(savedPomo, phaseMs(phase)),
            phase,
            cycle: num(savedPomo['cycle'], 0, 0, 12)
        },
        sw: {
            startAt: typeof savedSw['startAt'] === 'number' ? savedSw['startAt'] : null,
            elapsed: num(savedSw['elapsed'], 0, 0, Number.MAX_SAFE_INTEGER),
            laps: Array.isArray(savedSw['laps'])
                ? savedSw['laps'].filter((x): x is number => typeof x === 'number').slice(0, 500)
                : []
        },
        today: {
            date: typeof savedToday['date'] === 'string' ? savedToday['date'] : '',
            count: num(savedToday['count'], 0, 0, 9999)
        }
    };
    /** The page may stay open past midnight, so the count is checked every time it is used. */
    const sessionsToday = (): Run['today'] => {
        const date = localDateKey();
        if (run.today.date !== date) run.today = { date, count: 0 };
        return run.today;
    };

    const baseTitle = document.title;
    const alarm = createAlarm();
    let stopAlarm: (() => void) | null = null;
    let loop: number | undefined;
    let wakeLock: WakeLockSentinel | null = null;
    let wakePending = false;

    // --- elements ---
    const tabs = stage.querySelectorAll<HTMLButtonElement>('#ts-tabs button');
    const panes = stage.querySelectorAll<HTMLElement>('[data-pane]');
    const display = req('#ts-display', stage);
    const banner = req('#ts-banner', stage);
    const bannerText = req('#ts-banner-text', stage);
    const ringBar = req('#ts-ring-bar', stage);
    const timeEl = req('#ts-time', stage);
    const phaseEl = req('#ts-phase', stage);
    const cycleEl = req('#ts-cycle', stage);
    const startBtn = req<HTMLButtonElement>('#ts-start', stage);
    const resetBtn = req<HTMLButtonElement>('#ts-reset', stage);
    const lapBtn = req<HTMLButtonElement>('#ts-lap', stage);
    const skipBtn = req<HTMLButtonElement>('#ts-skip', stage);
    const add1 = req<HTMLButtonElement>('#ts-add1', stage);
    const add5 = req<HTMLButtonElement>('#ts-add5', stage);
    const muteBtn = req<HTMLButtonElement>('#ts-mute', stage);
    const inH = req<HTMLInputElement>('#ts-h', stage);
    const inM = req<HTMLInputElement>('#ts-m', stage);
    const inS = req<HTMLInputElement>('#ts-s', stage);
    const labelIn = req<HTMLInputElement>('#ts-label', stage);
    const presets = req('#ts-presets', stage);
    const pf = req<HTMLInputElement>('#ts-pf', stage);
    const ps = req<HTMLInputElement>('#ts-ps', stage);
    const pl = req<HTMLInputElement>('#ts-pl', stage);
    const pe = req<HTMLInputElement>('#ts-pe', stage);
    const pauto = req<HTMLInputElement>('#ts-pauto', stage);
    const todayEl = req('#ts-today', stage);
    const lapsEl = req('#ts-laps', stage);
    const soundSel = req<HTMLSelectElement>('#ts-sound', stage);
    const volume = req<HTMLInputElement>('#ts-volume', stage);
    const repeatSel = req<HTMLSelectElement>('#ts-repeat', stage);
    const notifyCb = req<HTMLInputElement>('#ts-notify', stage);
    const vibrateCb = req<HTMLInputElement>('#ts-vibrate', stage);
    const wakeCb = req<HTMLInputElement>('#ts-wake', stage);
    const noteEl = req('#ts-note', stage);

    // --- helpers ---
    const remainingOf = (c: Countdown, t: number): number =>
        c.status === 'running' && c.endAt !== null ? Math.max(0, c.endAt - t) : c.remaining;
    const swElapsed = (t: number): number => run.sw.elapsed + (run.sw.startAt === null ? 0 : t - run.sw.startAt);
    const pad = (n: number): string => String(n).padStart(2, '0');

    const fmtCountdown = (ms: number): string => {
        const s = Math.ceil(ms / 1000);
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        return h > 0 ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
    };
    const fmtStopwatch = (ms: number): string => {
        const cs = Math.floor(ms / 10) % 100;
        const s = Math.floor(ms / 1000);
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        return `${h > 0 ? `${h}:${pad(m)}` : pad(m)}:${pad(s % 60)}.${pad(cs)}`;
    };

    const start = (c: Countdown, t: number): void => {
        if (c.status === 'done' || c.remaining <= 0) c.remaining = c.total;
        c.endAt = t + c.remaining;
        c.status = 'running';
    };
    const pause = (c: Countdown, t: number): void => {
        c.remaining = remainingOf(c, t);
        c.endAt = null;
        c.status = 'paused';
    };
    const reset = (c: Countdown, total: number): void => {
        c.total = total;
        c.remaining = total;
        c.endAt = null;
        c.status = 'idle';
    };

    const save = (): void => {
        writeJson(PREFS_KEY, prefs);
        writeJson(RUN_KEY, run);
    };

    const anyRunning = (): boolean =>
        run.timer.status === 'running' || run.pomo.status === 'running' || run.sw.startAt !== null;

    // --- alarm & alerts ---
    const dismiss = (): void => {
        stopAlarm?.();
        stopAlarm = null;
        banner.hidden = true;
    };

    const announce = (title: string, body: string): void => {
        bannerText.textContent = body;
        banner.hidden = false;
        if (!prefs.muted) {
            stopAlarm?.();
            stopAlarm = alarm.play(prefs.sound, prefs.volume / 100, prefs.repeat);
        }
        if (prefs.vibrate && 'vibrate' in navigator) navigator.vibrate([300, 150, 300]);
        const away = document.hidden || stage.offsetParent === null;
        if (prefs.notify && away && 'Notification' in window && Notification.permission === 'granted') {
            new Notification(title, { body, tag: 'everything-timer', silent: true });
        }
    };

    /** Moves the Pomodoro to its next phase. `loud` plays the alarm; `autoStart` honors the auto-start preference. */
    const completePomo = (loud: boolean, autoStart: boolean, t: number): void => {
        const p = run.pomo;
        const finished = p.phase;
        if (finished === 'focus') {
            p.cycle++;
            sessionsToday().count++;
        }
        const next: Phase = finished === 'focus' ? (p.cycle >= prefs.pomo.every ? 'long' : 'short') : 'focus';
        if (finished === 'long') p.cycle = 0;
        p.phase = next;
        reset(p, phaseMs(next));
        if (autoStart && prefs.pomo.auto) start(p, t);
        const label =
            finished === 'focus'
                ? 'Focus session complete'
                : finished === 'short'
                  ? 'Short break over'
                  : 'Long break over';
        const follow =
            next === 'focus' ? 'Time to focus.' : next === 'short' ? 'Take a short break.' : 'Take a long break.';
        if (loud) announce(label, `${label}. ${follow}`);
        else {
            bannerText.textContent = `${label}. ${follow}`;
            banner.hidden = false;
        }
    };

    const finishTimer = (loud: boolean): void => {
        run.timer.status = 'done';
        run.timer.remaining = 0;
        run.timer.endAt = null;
        const text = prefs.label ? `${prefs.label}: time's up!` : "Time's up!";
        if (loud) announce('Timer finished', text);
        else {
            bannerText.textContent = `${text} (finished while you were away)`;
            banner.hidden = false;
        }
    };

    // --- rendering ---
    /** Ten times a second while something runs, so only what changed is written. */
    const setHidden = (el: HTMLElement, hidden: boolean): void => {
        if (el.hidden !== hidden) el.hidden = hidden;
    };

    const renderLaps = (): void => {
        const laps = run.sw.laps;
        const splits = laps.map((total, i) => total - (laps[i - 1] ?? 0));
        const best = splits.length > 2 ? Math.min(...splits) : -1;
        const worst = splits.length > 2 ? Math.max(...splits) : -1;
        lapsEl.replaceChildren(
            ...splits
                .map((split, i) => {
                    const li = document.createElement('li');
                    if (split === best) li.className = 'is-best';
                    else if (split === worst) li.className = 'is-worst';
                    for (const t of [`#${i + 1}`, fmtStopwatch(split), fmtStopwatch(laps[i] as number)]) {
                        const span = document.createElement('span');
                        span.textContent = t;
                        li.appendChild(span);
                    }
                    return li;
                })
                .reverse()
        );
    };

    const render = (): void => {
        const t = Date.now();
        const mode = prefs.mode;
        let text: string;
        let progress: number;
        let phaseText: string;
        let status: Status | 'sw';
        let ringClass = '';

        if (mode === 'stopwatch') {
            const e = swElapsed(t);
            text = fmtStopwatch(e);
            progress = (e % 60000) / 60000;
            phaseText = run.sw.startAt !== null ? 'Running' : e > 0 ? 'Paused' : 'Stopwatch';
            status = 'sw';
        } else {
            const c = mode === 'timer' ? run.timer : run.pomo;
            const rem = remainingOf(c, t);
            text = fmtCountdown(rem);
            progress = c.total > 0 ? rem / c.total : 0;
            status = c.status;
            const base =
                mode === 'timer'
                    ? prefs.label || 'Countdown'
                    : run.pomo.phase === 'focus'
                      ? 'Focus'
                      : run.pomo.phase === 'short'
                        ? 'Short break'
                        : 'Long break';
            phaseText = c.status === 'paused' ? `${base} · paused` : c.status === 'done' ? `${base} · finished` : base;
            if (mode === 'pomodoro')
                ringClass = run.pomo.phase === 'short' ? 'is-short' : run.pomo.phase === 'long' ? 'is-long' : '';
            if (c.status === 'done') ringClass = 'is-done';
        }

        setText(timeEl, text);
        setText(phaseEl, phaseText);
        const barClass = `ts-ring-bar ${ringClass}`.trim();
        if (ringBar.getAttribute('class') !== barClass) ringBar.setAttribute('class', barClass);
        ringBar.style.strokeDashoffset = String(RING * (1 - Math.max(0, Math.min(1, progress))));
        setText(
            cycleEl,
            mode === 'pomodoro'
                ? Array.from({ length: prefs.pomo.every }, (_, i) => (i < run.pomo.cycle ? '●' : '○')).join(' ')
                : ''
        );

        const running = status === 'sw' ? run.sw.startAt !== null : status === 'running';
        setText(
            startBtn,
            running
                ? 'Pause'
                : status === 'paused' || (status === 'sw' && swElapsed(t) > 0)
                  ? 'Resume'
                  : status === 'done'
                    ? 'Restart'
                    : 'Start'
        );
        startBtn.disabled = mode === 'timer' && run.timer.total <= 0;
        setHidden(lapBtn, mode !== 'stopwatch');
        lapBtn.disabled = run.sw.startAt === null;
        setHidden(skipBtn, mode !== 'pomodoro');
        setHidden(add1, mode === 'stopwatch');
        setHidden(add5, mode === 'stopwatch');
        muteBtn.classList.toggle('is-muted', prefs.muted);
        muteBtn.setAttribute('aria-pressed', String(prefs.muted));
        muteBtn.title = prefs.muted ? 'Unmute sound' : 'Mute sound';

        tabs.forEach(b => {
            const m = b.dataset['mode'];
            b.classList.toggle('active', m === mode);
            const dot = b.querySelector<HTMLElement>('.ts-dot');
            const isRunning =
                m === 'timer'
                    ? run.timer.status === 'running'
                    : m === 'pomodoro'
                      ? run.pomo.status === 'running'
                      : run.sw.startAt !== null;
            if (dot) setHidden(dot, !isRunning);
        });
        panes.forEach(p => {
            setHidden(p, p.dataset['pane'] !== mode);
        });
        const lockTimer = run.timer.status === 'running' || run.timer.status === 'paused';
        [inH, inM, inS, labelIn].forEach(i => {
            i.disabled = lockTimer;
        });
        const lockPomo = run.pomo.status === 'running' || run.pomo.status === 'paused';
        [pf, ps, pl, pe].forEach(i => {
            i.disabled = lockPomo;
        });
        setText(todayEl, `Focus sessions today: ${sessionsToday().count}`);
        renderTitle(t);
    };

    /** Tab title: soonest running countdown, else the running stopwatch. */
    const renderTitle = (t: number): void => {
        const live = [run.timer, run.pomo].filter(c => c.status === 'running').map(c => remainingOf(c, t));
        if (live.length) document.title = `${fmtCountdown(Math.min(...live))} · ${baseTitle}`;
        else if (run.sw.startAt !== null) document.title = `${fmtStopwatch(swElapsed(t)).slice(0, -3)} · ${baseTitle}`;
        else if (document.title !== baseTitle) document.title = baseTitle;
    };

    const syncWake = (): void => {
        const want = prefs.wake && anyRunning() && 'wakeLock' in navigator;
        if (want && !wakeLock && !wakePending) {
            wakePending = true;
            navigator.wakeLock
                .request('screen')
                .then(lock => {
                    wakeLock = lock;
                    lock.addEventListener('release', () => {
                        if (wakeLock === lock) wakeLock = null;
                    });
                })
                .catch(() => undefined)
                .finally(() => {
                    wakePending = false;
                    // It may have been paused or switched off while the browser answered
                    if (wakeLock) syncWake();
                });
        } else if (!want && wakeLock) {
            void wakeLock.release();
            wakeLock = null;
        }
    };

    const tick = (): void => {
        const t = Date.now();
        let finished = false;
        if (run.timer.status === 'running' && run.timer.endAt !== null && run.timer.endAt <= t) {
            finishTimer(true);
            save();
            finished = true;
        }
        if (run.pomo.status === 'running' && run.pomo.endAt !== null && run.pomo.endAt <= t) {
            completePomo(true, true, t);
            save();
            finished = true;
        }
        // Out of sight only the tab title counts down
        if (finished || (stage.offsetParent !== null && !document.hidden)) render();
        else renderTitle(t);
        if (!anyRunning()) {
            window.clearInterval(loop);
            loop = undefined;
            syncWake();
        }
    };

    const ensureLoop = (): void => {
        if (anyRunning() && loop === undefined) loop = window.setInterval(tick, 100);
        syncWake();
    };

    const refresh = (): void => {
        save();
        render();
        ensureLoop();
    };

    // --- inputs sync ---
    const writeTimerInputs = (): void => {
        const s = Math.round(run.timer.total / 1000);
        inH.value = String(Math.floor(s / 3600));
        inM.value = String(Math.floor((s % 3600) / 60));
        inS.value = String(s % 60);
    };
    const readTimerInputs = (): void => {
        const clamp = (el: HTMLInputElement, max: number): number =>
            Math.max(0, Math.min(max, Math.floor(Number(el.value) || 0)));
        const ms = Math.min(MAX_MS, (clamp(inH, 99) * 3600 + clamp(inM, 59) * 60 + clamp(inS, 59)) * 1000);
        prefs.timerMs = ms;
        if (run.timer.status === 'idle' || run.timer.status === 'done') reset(run.timer, ms);
        refresh();
    };
    const readPomoInputs = (): void => {
        prefs.pomo.focus = num(Number(pf.value), prefs.pomo.focus, 1, 180);
        prefs.pomo.short = num(Number(ps.value), prefs.pomo.short, 1, 60);
        prefs.pomo.long = num(Number(pl.value), prefs.pomo.long, 1, 120);
        prefs.pomo.every = num(Number(pe.value), prefs.pomo.every, 2, 12);
        prefs.pomo.auto = pauto.checked;
        if (run.pomo.status === 'idle' || run.pomo.status === 'done') reset(run.pomo, phaseMs(run.pomo.phase));
        refresh();
    };

    // --- build static UI ---
    soundSel.innerHTML = (Object.keys(SOUND_LABELS) as SoundId[])
        .map(id => `<option value="${id}">${SOUND_LABELS[id]}</option>`)
        .join('');
    PRESET_MINUTES.forEach(min => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-action-pill';
        b.textContent = min >= 60 ? `${min / 60} h` : `${min} min`;
        b.addEventListener('click', () => {
            if (run.timer.status === 'running' || run.timer.status === 'paused') return;
            reset(run.timer, min * 60000);
            prefs.timerMs = min * 60000;
            writeTimerInputs();
            refresh();
        });
        presets.appendChild(b);
    });

    const syncControls = (): void => {
        writeTimerInputs();
        labelIn.value = prefs.label;
        pf.value = String(prefs.pomo.focus);
        ps.value = String(prefs.pomo.short);
        pl.value = String(prefs.pomo.long);
        pe.value = String(prefs.pomo.every);
        pauto.checked = prefs.pomo.auto;
        soundSel.value = prefs.sound;
        volume.value = String(prefs.volume);
        req('#ts-volume-val', stage).textContent = `${prefs.volume}%`;
        repeatSel.value = String(prefs.repeat);
        notifyCb.checked = prefs.notify;
        vibrateCb.checked = prefs.vibrate;
        wakeCb.checked = prefs.wake;
        if (!('Notification' in window))
            noteEl.textContent = 'Desktop notifications are not supported in this browser.';
    };

    // --- events ---
    tabs.forEach(b => {
        b.addEventListener('click', () => {
            prefs.mode =
                b.dataset['mode'] === 'pomodoro'
                    ? 'pomodoro'
                    : b.dataset['mode'] === 'stopwatch'
                      ? 'stopwatch'
                      : 'timer';
            refresh();
        });
    });

    startBtn.addEventListener('click', () => {
        alarm.prime();
        dismiss();
        const t = Date.now();
        if (prefs.mode === 'stopwatch') {
            const sw = run.sw;
            if (sw.startAt !== null) {
                sw.elapsed += t - sw.startAt;
                sw.startAt = null;
            } else sw.startAt = t;
        } else {
            const c = prefs.mode === 'timer' ? run.timer : run.pomo;
            if (c.status === 'running') pause(c, t);
            else {
                if (c.status === 'done' && prefs.mode === 'timer') reset(c, prefs.timerMs);
                start(c, t);
            }
        }
        refresh();
    });

    resetBtn.addEventListener('click', () => {
        dismiss();
        if (prefs.mode === 'timer') reset(run.timer, prefs.timerMs);
        else if (prefs.mode === 'pomodoro') {
            run.pomo.phase = 'focus';
            run.pomo.cycle = 0;
            reset(run.pomo, phaseMs('focus'));
        } else {
            run.sw.startAt = null;
            run.sw.elapsed = 0;
            run.sw.laps = [];
            renderLaps();
        }
        refresh();
    });

    lapBtn.addEventListener('click', () => {
        if (run.sw.startAt === null) return;
        run.sw.laps.push(swElapsed(Date.now()));
        renderLaps();
        refresh();
    });

    skipBtn.addEventListener('click', () => {
        dismiss();
        completePomo(false, true, Date.now());
        banner.hidden = true;
        refresh();
    });

    const addTime = (ms: number): void => {
        const c = prefs.mode === 'timer' ? run.timer : run.pomo;
        const t = Date.now();
        if (c.status === 'done') {
            reset(c, ms);
            start(c, t);
            dismiss();
        } else {
            c.total = Math.min(MAX_MS, c.total + ms);
            if (c.status === 'running' && c.endAt !== null) c.endAt += ms;
            else c.remaining = Math.min(MAX_MS, c.remaining + ms);
        }
        if (prefs.mode === 'timer' && c.status === 'idle') {
            prefs.timerMs = c.total;
            writeTimerInputs();
        }
        refresh();
    };
    add1.addEventListener('click', () => {
        addTime(60000);
    });
    add5.addEventListener('click', () => {
        addTime(300000);
    });

    req('#ts-dismiss', stage).addEventListener('click', () => {
        dismiss();
    });
    muteBtn.addEventListener('click', () => {
        prefs.muted = !prefs.muted;
        if (prefs.muted) stopAlarm?.();
        else alarm.prime();
        refresh();
    });
    req('#ts-fullscreen', stage).addEventListener('click', () => {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void display.requestFullscreen().catch(() => undefined);
    });

    [inH, inM, inS].forEach(i => {
        i.addEventListener('input', readTimerInputs);
        i.addEventListener('blur', writeTimerInputsIfIdle);
    });
    function writeTimerInputsIfIdle(): void {
        if (run.timer.status === 'idle' || run.timer.status === 'done') writeTimerInputs();
    }
    labelIn.addEventListener('input', () => {
        prefs.label = labelIn.value;
        refresh();
    });
    [pf, ps, pl, pe, pauto].forEach(i => {
        i.addEventListener('input', readPomoInputs);
    });

    soundSel.addEventListener('change', () => {
        prefs.sound = soundSel.value as SoundId;
        save();
    });
    volume.addEventListener('input', () => {
        prefs.volume = Number(volume.value);
        req('#ts-volume-val', stage).textContent = `${prefs.volume}%`;
        save();
    });
    repeatSel.addEventListener('change', () => {
        prefs.repeat = repeatSel.value === '0' ? 0 : repeatSel.value === '1' ? 1 : 3;
        save();
    });
    req('#ts-test', stage).addEventListener('click', () => {
        alarm.prime();
        if (prefs.muted) {
            noteEl.textContent = 'Sound is muted. Use the speaker button to unmute.';
            return;
        }
        noteEl.textContent = '';
        stopAlarm?.();
        stopAlarm = alarm.play(prefs.sound, prefs.volume / 100, 1);
    });
    notifyCb.addEventListener('change', () => {
        noteEl.textContent = '';
        if (!notifyCb.checked) {
            prefs.notify = false;
            save();
            return;
        }
        if (!('Notification' in window)) {
            notifyCb.checked = false;
            noteEl.textContent = 'Desktop notifications are not supported in this browser.';
            return;
        }
        void Notification.requestPermission().then(p => {
            prefs.notify = p === 'granted';
            notifyCb.checked = prefs.notify;
            if (p !== 'granted')
                noteEl.textContent = 'Notification permission was not granted. Allow it in your browser site settings.';
            save();
        });
    });
    vibrateCb.addEventListener('change', () => {
        prefs.vibrate = vibrateCb.checked;
        save();
    });
    wakeCb.addEventListener('change', () => {
        prefs.wake = wakeCb.checked;
        save();
        syncWake();
    });
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            tick();
            syncWake();
        }
    });
    // Runs before the first paint when the tool is opened again, so no old time flashes by
    new ResizeObserver(() => {
        if (stage.offsetParent !== null) render();
    }).observe(stage);

    // --- boot: settle anything that finished while the page was closed ---
    const t0 = Date.now();
    if (run.timer.status === 'running' && run.timer.endAt !== null && run.timer.endAt <= t0) finishTimer(false);
    if (run.pomo.status === 'running' && run.pomo.endAt !== null && run.pomo.endAt <= t0)
        completePomo(false, false, t0);
    syncControls();
    renderLaps();
    refresh();
}
