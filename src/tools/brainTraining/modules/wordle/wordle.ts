import { getTodayDateKey } from '../../storage';
import type { ModuleCallbacks, WordleDailyProgress } from '../../types';
import { EN_ANSWERS, EN_VALID_SET, SV_ANSWERS, SV_VALID_SET, type WordleLang } from './wordleDictionary';
import { getWordleGuideHtml } from './wordleGuide';

type WordleMode = 'daily' | 'unlimited';
type TileState = 'empty' | 'tbd' | 'absent' | 'present' | 'correct';

const DAILY_BY_LANG_KEY = 'everything:brain-training:wordle:v1';

const KB_EN: string[][] = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK']
];

const KB_SV: string[][] = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', 'Å'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ö', 'Ä'],
    ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK']
];

const MAX_ROWS = 6;
const WORD_LEN = 5;

function pickDailyWord(dateKey: string, lang: WordleLang): string {
    const bank = lang === 'sv' ? SV_ANSWERS : EN_ANSWERS;
    const seed = `${dateKey}:${lang}`;
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    const idx = Math.abs(hash) % bank.length;
    return bank[idx];
}

function evaluateGuess(guess: string, target: string): TileState[] {
    const result: TileState[] = ['absent', 'absent', 'absent', 'absent', 'absent'];
    const remaining: Record<string, number | undefined> = {};

    for (let i = 0; i < WORD_LEN; i++) {
        const tCh = target[i];
        if (guess[i] === tCh) {
            result[i] = 'correct';
        } else {
            remaining[tCh] = (remaining[tCh] ?? 0) + 1;
        }
    }

    for (let i = 0; i < WORD_LEN; i++) {
        if (result[i] === 'correct') continue;
        const gCh = guess[i];
        const avail = remaining[gCh] ?? 0;
        if (avail > 0) {
            result[i] = 'present';
            remaining[gCh] = avail - 1;
        }
    }

    return result;
}

function statePriority(st: TileState | undefined): number {
    if (st === 'correct') return 3;
    if (st === 'present') return 2;
    if (st === 'absent') return 1;
    return 0;
}

function loadLangDailyMap(): Partial<Record<WordleLang, WordleDailyProgress>> {
    const todayKey = getTodayDateKey();
    try {
        const raw = localStorage.getItem(DAILY_BY_LANG_KEY);
        if (!raw) return {};
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
        const obj = parsed as Record<string, unknown>;
        const out: Partial<Record<WordleLang, WordleDailyProgress>> = {};
        (['en', 'sv'] as const).forEach(lang => {
            const entry = obj[lang];
            if (typeof entry === 'object' && entry !== null && !Array.isArray(entry)) {
                const rec = entry as Partial<WordleDailyProgress>;
                if (rec.date === todayKey && typeof rec.target === 'string' && Array.isArray(rec.guesses)) {
                    out[lang] = {
                        date: todayKey,
                        target: rec.target,
                        guesses: rec.guesses.filter((g): g is string => typeof g === 'string'),
                        status: rec.status === 'won' || rec.status === 'lost' ? rec.status : 'playing'
                    };
                }
            }
        });
        return out;
    } catch {
        return {};
    }
}

function saveLangDailyMap(map: Partial<Record<WordleLang, WordleDailyProgress>>): void {
    try {
        localStorage.setItem(DAILY_BY_LANG_KEY, JSON.stringify(map));
    } catch {
        // Ignore quota errors
    }
}

export function mountWordle(
    container: HTMLElement,
    guideMount: HTMLElement,
    callbacks: ModuleCallbacks
): {
    activate: () => void;
    isActive: () => boolean;
    resetToday: () => void;
    handleKey: (key: string) => boolean;
    stop: () => void;
} {
    guideMount.innerHTML = getWordleGuideHtml();

    let lang: WordleLang = 'en';
    let mode: WordleMode = 'daily';
    let hardMode = false;
    let hasStartedBoard = false;
    let isKeyboardActive = false;

    const dailyMap = loadLangDailyMap();
    let targetWord = pickDailyWord(getTodayDateKey(), lang);
    let guesses: string[] = [];
    let currentGuess = '';
    let status: 'playing' | 'won' | 'lost' = 'playing';

    container.innerHTML = `
        <div class="wd-shell">
            <!-- PRE-GAME SETTINGS BAR -->
            <div class="wd-settings-card" id="wd-settings-card">
                <div class="wd-settings-row">
                    <div class="wd-setting-group">
                        <span class="wd-setting-label font-mono">LANGUAGE:</span>
                        <div class="wd-mode-pills">
                            <button type="button" class="preset-chip-btn active" data-wd-lang="en">English (A–Z)</button>
                            <button type="button" class="preset-chip-btn" data-wd-lang="sv">Svenska (Å Ä Ö)</button>
                        </div>
                    </div>

                    <div class="wd-setting-group">
                        <span class="wd-setting-label font-mono">MODE:</span>
                        <div class="wd-mode-pills">
                            <button type="button" class="preset-chip-btn active" data-wd-mode="daily">Daily Word</button>
                            <button type="button" class="preset-chip-btn" data-wd-mode="unlimited">Unlimited</button>
                        </div>
                    </div>

                    <div class="wd-setting-group">
                        <label class="feature-toggle-label" title="Revealed Green/Yellow clues must be reused in later guesses">
                            <input type="checkbox" id="wd-hard-check" class="task-check-custom" />
                            <span>Hard Mode</span>
                        </label>
                    </div>
                </div>

                <div class="wd-settings-footer">
                    <span class="wd-rule-explain" id="wd-rule-explain">
                        <strong>Normal Mode:</strong> Any real dictionary word is allowed. Hard Mode locks you into
                        reusing revealed Green/Yellow clues.
                    </span>
                    <div class="wd-meta-right">
                        <span class="zm-live-pb" id="wd-pb">Wins: 0 · Streak: 0</span>
                        <a
                            href="https://www.nytimes.com/games/wordle/index.html"
                            target="_blank"
                            rel="noopener"
                            class="link-chip"
                        >
                            NYT Wordle ↗
                        </a>
                    </div>
                </div>
            </div>

            <div class="wd-arena" id="wd-arena" tabindex="0">
                <div class="wd-top-bar">
                    <span class="pill-badge" id="wd-kb-pill">Click Play or Board to type</span>
                    <div class="wd-top-actions">
                        <button type="button" class="btn-action-pill is-hidden" id="wd-new-unlimited-btn">
                            New Word
                        </button>
                        <button type="button" class="btn-action-primary" id="wd-activate-btn">
                            Play Wordle
                        </button>
                    </div>
                </div>

                <div class="wd-board" id="wd-board"></div>

                <div class="ff-feedback font-mono" id="wd-message"></div>

                <div class="wd-keyboard" id="wd-keyboard"></div>
            </div>
        </div>
    `;

    const langBtns = container.querySelectorAll<HTMLButtonElement>('[data-wd-lang]');
    const modeBtns = container.querySelectorAll<HTMLButtonElement>('[data-wd-mode]');
    const hardCheck = container.querySelector<HTMLInputElement>('#wd-hard-check');
    const ruleExplainEl = container.querySelector<HTMLElement>('#wd-rule-explain');
    const pbEl = container.querySelector<HTMLElement>('#wd-pb');

    const arenaEl = container.querySelector<HTMLElement>('#wd-arena');
    const kbPill = container.querySelector<HTMLElement>('#wd-kb-pill');
    const newUnlimitedBtn = container.querySelector<HTMLButtonElement>('#wd-new-unlimited-btn');
    const activateBtn = container.querySelector<HTMLButtonElement>('#wd-activate-btn');
    const boardEl = container.querySelector<HTMLElement>('#wd-board');
    const messageEl = container.querySelector<HTMLElement>('#wd-message');
    const keyboardEl = container.querySelector<HTMLElement>('#wd-keyboard');

    function showMessage(msg: string, tone: 'info' | 'mint' | 'rose' = 'info'): void {
        if (!messageEl) return;
        messageEl.textContent = msg;
        messageEl.className =
            tone === 'mint'
                ? 'ff-feedback font-mono text-mint'
                : tone === 'rose'
                  ? 'ff-feedback font-mono text-rose'
                  : 'ff-feedback font-mono';
    }

    function shakeCurrentRow(): void {
        const rows = boardEl?.querySelectorAll<HTMLElement>('.wd-row');
        const activeRow = rows?.item(guesses.length);
        if (!activeRow) return;
        activeRow.classList.remove('is-shake');
        activeRow.getBoundingClientRect();
        activeRow.classList.add('is-shake');
    }

    function refreshPb(): void {
        const pbs = callbacks.getState().pbs;
        if (pbEl) {
            pbEl.textContent = `Wins: ${pbs.wordleWins} · Streak: ${pbs.wordleStreak}`;
        }
    }

    function syncSettingsUi(): void {
        const hardLocked = guesses.length > 0 && status === 'playing';
        if (hardCheck) {
            hardCheck.checked = hardMode;
            hardCheck.disabled = hardLocked;
        }
        if (ruleExplainEl) {
            const langLabel =
                lang === 'sv' ? `Svenska (${SV_ANSWERS.length} ord)` : `English (${EN_VALID_SET.size} words)`;
            const modeDesc = hardMode
                ? '<strong>Hard Mode ON:</strong> Revealed Green letters stay locked in place &amp; Yellow letters must be reused.'
                : '<strong>Normal Mode:</strong> Real dictionary words only (fake words shake &amp; reject). You may test any valid probe word.';
            ruleExplainEl.innerHTML = `${langLabel} · ${modeDesc}${hardLocked ? ' <em>(Hard Mode locked mid-game)</em>' : ''}`;
        }
        if (activateBtn) {
            if (!hasStartedBoard && guesses.length === 0) {
                activateBtn.textContent = mode === 'daily' ? 'Play Daily Word' : 'Play Unlimited';
            } else {
                activateBtn.textContent = isKeyboardActive ? 'Keyboard Active' : 'Resume Typing';
            }
        }
    }

    function syncKeyboardBanner(): void {
        arenaEl?.classList.toggle('is-focused', isKeyboardActive);
        if (kbPill) {
            kbPill.textContent = isKeyboardActive
                ? lang === 'sv'
                    ? 'Skriv A–Ö · Enter för att gissa'
                    : 'Typing Active · Type A–Z + Enter'
                : 'Click Play or Board to type';
            kbPill.classList.toggle('is-complete', isKeyboardActive);
        }
        syncSettingsUi();
    }

    function renderKeyboardLayout(): void {
        if (!keyboardEl) return;
        const rows = lang === 'sv' ? KB_SV : KB_EN;
        keyboardEl.innerHTML = rows
            .map(
                row => `
                <div class="wd-kb-row">
                    ${row
                        .map(k => {
                            const wide = k === 'ENTER' || k === 'BACK' ? 'is-wide' : '';
                            const label = k === 'BACK' ? '⌫' : k;
                            return `<button type="button" class="wd-key ${wide}" data-wd-key="${k}">${label}</button>`;
                        })
                        .join('')}
                </div>
            `
            )
            .join('');

        keyboardEl.querySelectorAll<HTMLButtonElement>('[data-wd-key]').forEach(btn => {
            btn.addEventListener('pointerdown', (e: PointerEvent) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                e.preventDefault();
                e.stopPropagation();
                activateWordle();
                const k = btn.getAttribute('data-wd-key') ?? '';
                processKey(k);
            });
        });
    }

    function loadDailyState(): void {
        const todayKey = getTodayDateKey();
        const saved = dailyMap[lang];

        if (saved && saved.date === todayKey) {
            targetWord = saved.target;
            guesses = [...saved.guesses];
            status = saved.status;
            hasStartedBoard = guesses.length > 0 || status !== 'playing';
        } else {
            targetWord = pickDailyWord(todayKey, lang);
            guesses = [];
            status = 'playing';
            hasStartedBoard = false;
            dailyMap[lang] = {
                date: todayKey,
                target: targetWord,
                guesses: [],
                status: 'playing'
            };
            saveLangDailyMap(dailyMap);
        }
        currentGuess = '';
    }

    function startUnlimitedGame(): void {
        const bank = lang === 'sv' ? SV_ANSWERS : EN_ANSWERS;
        const prev = targetWord;
        let next = bank[Math.floor(Math.random() * bank.length)];
        if (bank.length > 1 && next === prev) {
            next = bank[(bank.indexOf(prev) + 1) % bank.length];
        }
        targetWord = next;
        guesses = [];
        currentGuess = '';
        status = 'playing';
        hasStartedBoard = true;
        showMessage(
            lang === 'sv' ? 'Nytt slumpat 5-bokstavsord redo.' : 'Unlimited Practice: New 5-letter word ready.'
        );
        renderBoard();
        syncSettingsUi();
    }

    function renderBoard(): void {
        if (!boardEl) return;

        const keyStates: Record<string, TileState | undefined> = {};
        const rowsHtml: string[] = [];

        for (let r = 0; r < MAX_ROWS; r++) {
            const submittedGuess = r < guesses.length ? guesses[r] : null;
            const evalStates = submittedGuess ? evaluateGuess(submittedGuess, targetWord) : null;
            const isCurrentRow = r === guesses.length && status === 'playing';

            const tiles: string[] = [];
            for (let c = 0; c < WORD_LEN; c++) {
                let letter = '';
                let tileClass: TileState = 'empty';

                if (submittedGuess && evalStates) {
                    letter = submittedGuess[c];
                    tileClass = evalStates[c];
                    const prevPrio = statePriority(keyStates[letter]);
                    if (statePriority(tileClass) > prevPrio) {
                        keyStates[letter] = tileClass;
                    }
                } else if (isCurrentRow && c < currentGuess.length) {
                    letter = currentGuess[c];
                    tileClass = 'tbd';
                }

                tiles.push(`<div class="wd-tile is-${tileClass}">${letter}</div>`);
            }

            rowsHtml.push(`<div class="wd-row">${tiles.join('')}</div>`);
        }

        boardEl.innerHTML = rowsHtml.join('');

        keyboardEl?.querySelectorAll<HTMLButtonElement>('[data-wd-key]').forEach(btn => {
            const k = btn.getAttribute('data-wd-key') ?? '';
            btn.classList.remove('is-absent', 'is-present', 'is-correct');
            const st = keyStates[k];
            if (st === 'correct' || st === 'present' || st === 'absent') {
                btn.classList.add(`is-${st}`);
            }
        });

        if (status === 'won') {
            showMessage(
                lang === 'sv'
                    ? `✓ Rätt ord "${targetWord}" på ${guesses.length}/6!`
                    : `✓ Solved "${targetWord}" in ${guesses.length}/6!`,
                'mint'
            );
        } else if (status === 'lost') {
            showMessage(
                lang === 'sv'
                    ? `Slut på gissningar — ordet var ${targetWord}`
                    : `Out of guesses — word was ${targetWord}`,
                'rose'
            );
        }
    }

    function validateHardMode(guess: string): string | null {
        if (!hardMode || guesses.length === 0) return null;
        const lastGuess = guesses[guesses.length - 1];
        const lastEval = evaluateGuess(lastGuess, targetWord);

        for (let i = 0; i < WORD_LEN; i++) {
            if (lastEval[i] === 'correct' && guess[i] !== lastGuess[i]) {
                return lang === 'sv'
                    ? `Hard Mode: Plats ${i + 1} måste vara ${lastGuess[i]}`
                    : `Hard Mode: Position ${i + 1} must be ${lastGuess[i]}`;
            }
        }
        for (let i = 0; i < WORD_LEN; i++) {
            if (lastEval[i] === 'present' && !guess.includes(lastGuess[i])) {
                return lang === 'sv'
                    ? `Hard Mode: Gissningen måste innehålla ${lastGuess[i]}`
                    : `Hard Mode: Guess must include ${lastGuess[i]}`;
            }
        }
        return null;
    }

    function submitCurrentGuess(): void {
        if (status !== 'playing') return;
        if (currentGuess.length < WORD_LEN) {
            shakeCurrentRow();
            showMessage(lang === 'sv' ? 'Behöver 5 bokstäver' : 'Not enough letters (need 5)', 'rose');
            return;
        }

        const validSet = lang === 'sv' ? SV_VALID_SET : EN_VALID_SET;
        if (!validSet.has(currentGuess)) {
            shakeCurrentRow();
            showMessage(
                lang === 'sv'
                    ? `"${currentGuess}" finns inte i svenska ordlistan`
                    : `"${currentGuess}" is not in the word list`,
                'rose'
            );
            return;
        }

        const hardErr = validateHardMode(currentGuess);
        if (hardErr) {
            shakeCurrentRow();
            showMessage(hardErr, 'rose');
            return;
        }

        hasStartedBoard = true;
        guesses.push(currentGuess);
        const won = currentGuess === targetWord;
        const lost = !won && guesses.length >= MAX_ROWS;
        currentGuess = '';

        if (won) status = 'won';
        else if (lost) status = 'lost';

        const state = callbacks.getState();

        if (mode === 'daily') {
            const dailyEntry: WordleDailyProgress = {
                date: getTodayDateKey(),
                target: targetWord,
                guesses: [...guesses],
                status
            };
            dailyMap[lang] = dailyEntry;
            saveLangDailyMap(dailyMap);
            state.wordleDaily = dailyEntry;
        }

        if (won || lost) {
            if (mode === 'daily') {
                if (won) {
                    state.pbs.wordleWins += 1;
                    state.pbs.wordleStreak += 1;
                } else {
                    state.pbs.wordleStreak = 0;
                }
            }
            callbacks.persist();
            refreshPb();
            renderBoard();
            syncSettingsUi();

            const scoreVal = won ? 7 - guesses.length : 0;
            const tag = lang.toUpperCase();
            const summary = won ? `${guesses.length}/6 (${tag}: ${targetWord})` : `X/6 (${tag}: ${targetWord})`;
            callbacks.onModuleComplete('wordle', scoreVal, summary, won);
        } else {
            callbacks.persist();
            showMessage('');
            renderBoard();
            syncSettingsUi();
        }
    }

    function activateWordle(): void {
        hasStartedBoard = true;
        if (!isKeyboardActive) {
            isKeyboardActive = true;
            syncKeyboardBanner();
            callbacks.onModuleStart('wordle');
        }
    }

    function processKey(rawKey: string): boolean {
        if (!isKeyboardActive) return false;

        if (rawKey === 'Escape') {
            isKeyboardActive = false;
            syncKeyboardBanner();
            return true;
        }

        if (status !== 'playing') return false;

        if (rawKey === 'Backspace' || rawKey === 'BACK') {
            if (currentGuess.length > 0) {
                currentGuess = currentGuess.slice(0, -1);
                showMessage('');
                renderBoard();
            }
            return true;
        }

        if (rawKey === 'Enter' || rawKey === 'ENTER') {
            submitCurrentGuess();
            return true;
        }

        const pattern = lang === 'sv' ? /^[a-zA-ZåäöÅÄÖ]$/ : /^[a-zA-Z]$/;
        if (pattern.test(rawKey)) {
            if (currentGuess.length < WORD_LEN) {
                currentGuess += rawKey.toUpperCase();
                showMessage('');
                renderBoard();
            }
            return true;
        }

        return false;
    }

    langBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const nextLang = btn.getAttribute('data-wd-lang') as WordleLang | null;
            if (!nextLang || nextLang === lang) return;
            lang = nextLang;
            langBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
            });
            renderKeyboardLayout();
            showMessage('');
            if (mode === 'daily') {
                loadDailyState();
                renderBoard();
            } else {
                startUnlimitedGame();
            }
            syncSettingsUi();
        });
    });

    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const next = btn.getAttribute('data-wd-mode') as WordleMode | null;
            if (!next || next === mode) return;
            mode = next;
            modeBtns.forEach(b => {
                b.classList.toggle('active', b === btn);
            });
            newUnlimitedBtn?.classList.toggle('is-hidden', mode !== 'unlimited');
            if (mode === 'daily') {
                showMessage('');
                loadDailyState();
                renderBoard();
            } else {
                startUnlimitedGame();
            }
            syncSettingsUi();
        });
    });

    hardCheck?.addEventListener('change', () => {
        if (guesses.length > 0 && status === 'playing') {
            hardCheck.checked = hardMode;
            return;
        }
        hardMode = hardCheck.checked;
        syncSettingsUi();
    });

    newUnlimitedBtn?.addEventListener('click', () => {
        activateWordle();
        startUnlimitedGame();
    });

    activateBtn?.addEventListener('click', () => {
        activateWordle();
        arenaEl?.focus({ preventScroll: true });
    });

    arenaEl?.addEventListener('click', () => {
        activateWordle();
    });

    loadDailyState();
    renderKeyboardLayout();
    refreshPb();
    syncKeyboardBanner();
    renderBoard();

    return {
        activate: (): void => {
            activateWordle();
            arenaEl?.focus({ preventScroll: true });
        },
        isActive: (): boolean => isKeyboardActive,
        resetToday: (): void => {
            dailyMap.en = undefined;
            dailyMap.sv = undefined;
            try {
                localStorage.removeItem(DAILY_BY_LANG_KEY);
            } catch {
                // Ignore storage errors
            }
            callbacks.getState().wordleDaily = null;
            if (mode === 'daily') {
                loadDailyState();
            } else {
                startUnlimitedGame();
            }
            isKeyboardActive = false;
            showMessage('');
            renderBoard();
            syncKeyboardBanner();
            refreshPb();
        },
        handleKey: (key: string): boolean => processKey(key),
        stop: (): void => {
            isKeyboardActive = false;
            syncKeyboardBanner();
        }
    };
}
