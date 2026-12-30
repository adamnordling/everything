import { escapeHtml, scrollBehavior } from '../../../../core/dom';
import { readJson, writeJson } from '../../../../core/storage';
import { localDateKey } from '../../../../core/dates';
import type { ModuleCallbacks, WordleDailyProgress } from '../../types';
import { EN_ANSWERS, EN_VALID_SET, SV_ANSWERS, SV_VALID_SET, type WordleLang } from './wordleDictionary';
import { getWordleGuideHtml } from './wordleGuide';

type WordleMode = 'daily' | 'unlimited';
type TileState = 'empty' | 'tbd' | 'absent' | 'present' | 'correct';

const DAILY_BY_LANG_KEY = 'everything:brain-training:wordle:v1';

const MAX_ROWS = 6;
const WORD_LEN = 5;

/** On-screen rows for touch devices; a phone's own keyboard covers the board and cannot be relied on to erase. */
const KEY_ROWS: Record<WordleLang, string[]> = {
    en: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
    sv: ['QWERTYUIOPÅ', 'ASDFGHJKLÖÄ', 'ZXCVBNM']
};

function pickDailyWord(dateKey: string, lang: WordleLang): string {
    const bank = lang === 'sv' ? SV_ANSWERS : EN_ANSWERS;
    const seed = `${dateKey}:${lang}`;
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    const idx = Math.abs(hash) % bank.length;
    return bank[idx] as string;
}

function evaluateGuess(guess: string, target: string): TileState[] {
    const result: TileState[] = ['absent', 'absent', 'absent', 'absent', 'absent'];
    const remaining: Record<string, number | undefined> = {};

    for (let i = 0; i < WORD_LEN; i++) {
        const tCh = target[i] as string;
        if (guess[i] === tCh) {
            result[i] = 'correct';
        } else {
            remaining[tCh] = (remaining[tCh] ?? 0) + 1;
        }
    }

    for (let i = 0; i < WORD_LEN; i++) {
        if (result[i] === 'correct') continue;
        const gCh = guess[i] as string;
        const avail = remaining[gCh] ?? 0;
        if (avail > 0) {
            result[i] = 'present';
            remaining[gCh] = avail - 1;
        }
    }

    return result;
}

function loadLangDailyMap(): Partial<Record<WordleLang, WordleDailyProgress>> {
    const todayKey = localDateKey();
    const parsed = readJson(DAILY_BY_LANG_KEY);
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
}

function saveLangDailyMap(map: Partial<Record<WordleLang, WordleDailyProgress>>): void {
    writeJson(DAILY_BY_LANG_KEY, map);
}

export function mountWordle(
    container: HTMLElement,
    guideMount: HTMLElement,
    callbacks: ModuleCallbacks
): {
    activate: () => void;
    isActive: () => boolean;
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
    let targetWord = pickDailyWord(localDateKey(), lang);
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

                <div class="ff-feedback font-mono" id="wd-message"></div>

                <div class="wd-board" id="wd-board"></div>
                <div class="wd-keys" id="wd-keys"></div>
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
    const keysEl = container.querySelector<HTMLElement>('#wd-keys');

    const isTouch = (): boolean => window.matchMedia('(pointer: coarse)').matches;

    // On touch the board and its keys are brought into view together
    function focusKeyboard(): void {
        arenaEl?.focus({ preventScroll: true });
        if (isTouch()) arenaEl?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
    }

    function showReveal(won: boolean): void {
        if (!messageEl) return;
        const label = won
            ? lang === 'sv'
                ? `Löst på ${guesses.length}/6`
                : `Solved in ${guesses.length}/6`
            : lang === 'sv'
              ? 'Ordet var'
              : 'The word was';
        const letters = Array.from(targetWord)
            .map((ch, i) => `<span class="wd-reveal-tile" style="--i: ${i}">${escapeHtml(ch)}</span>`)
            .join('');
        messageEl.className = `wd-reveal font-mono ${won ? 'is-won' : 'is-lost'}`;
        messageEl.innerHTML = `<span>${label}</span><span class="wd-reveal-word">${letters}</span>`;
    }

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
                activateBtn.textContent = 'Resume Typing';
            }
            activateBtn.classList.toggle('is-hidden', isKeyboardActive);
        }
    }

    function syncKeyboardBanner(): void {
        arenaEl?.classList.toggle('is-focused', isKeyboardActive);
        if (kbPill) {
            kbPill.textContent = isKeyboardActive
                ? isTouch()
                    ? lang === 'sv'
                        ? 'Tryck på tangenterna nedan'
                        : 'Tap the keys below'
                    : lang === 'sv'
                      ? 'Skriv A–Ö · Enter för att gissa'
                      : 'Typing Active · Type A–Z + Enter'
                : 'Click Play or Board to type';
            kbPill.classList.toggle('is-complete', isKeyboardActive);
        }
        syncSettingsUi();
    }

    function loadDailyState(): void {
        const todayKey = localDateKey();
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

    /** Left open past midnight: a word not started, or already finished, makes way for today's. */
    function showTodaysWord(): void {
        if (mode !== 'daily' || dailyMap[lang]?.date === localDateKey()) return;
        if (guesses.length > 0 && status === 'playing') return;
        showMessage('');
        loadDailyState();
        renderBoard();
        syncSettingsUi();
    }

    const playedWords = new Set<string>();

    function startUnlimitedGame(): void {
        const bank = lang === 'sv' ? SV_ANSWERS : EN_ANSWERS;
        playedWords.add(targetWord).add(pickDailyWord(localDateKey(), lang));
        let pool = bank.filter(word => !playedWords.has(word));
        if (pool.length === 0) pool = bank.filter(word => word !== targetWord);
        targetWord = pool[Math.floor(Math.random() * pool.length)] as string;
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
                    letter = submittedGuess[c] as string;
                    tileClass = evalStates[c] as TileState;
                } else if (isCurrentRow && c < currentGuess.length) {
                    letter = currentGuess[c] as string;
                    tileClass = 'tbd';
                }
                const cursor = isCurrentRow && c === currentGuess.length ? ' is-cursor' : '';

                tiles.push(`<div class="wd-tile is-${tileClass}${cursor}">${letter}</div>`);
            }

            rowsHtml.push(`<div class="wd-row">${tiles.join('')}</div>`);
        }

        boardEl.innerHTML = rowsHtml.join('');

        renderKeys();

        if (status !== 'playing') showReveal(status === 'won');
    }

    function renderKeys(): void {
        if (!keysEl) return;
        const rank: Record<TileState, number> = { empty: 0, tbd: 0, absent: 1, present: 2, correct: 3 };
        const known = new Map<string, TileState>();
        for (const guess of guesses) {
            evaluateGuess(guess, targetWord).forEach((result, i) => {
                const letter = guess[i] as string;
                if (rank[result] > rank[known.get(letter) ?? 'empty']) known.set(letter, result);
            });
        }
        const key = (value: string, label: string, cls: string): string =>
            `<button type="button" class="wd-key ${cls}" data-key="${value}" aria-label="${value}">${label}</button>`;
        const rows = KEY_ROWS[lang].map((letters, row) => {
            const keys = Array.from(letters, ch => key(ch, ch, `is-${known.get(ch) ?? 'empty'}`));
            if (row === 2) {
                keys.unshift(key('Enter', 'ENTER', 'is-wide'));
                keys.push(key('Backspace', '⌫', 'is-wide'));
            }
            return `<div class="wd-key-row">${keys.join('')}</div>`;
        });
        keysEl.innerHTML = rows.join('');
        keysEl.classList.toggle('is-hidden', status !== 'playing');
    }

    function validateHardMode(guess: string): string | null {
        if (!hardMode || guesses.length === 0) return null;
        const lastGuess = guesses[guesses.length - 1] as string;
        const lastEval = evaluateGuess(lastGuess, targetWord);

        for (let i = 0; i < WORD_LEN; i++) {
            if (lastEval[i] === 'correct' && guess[i] !== lastGuess[i]) {
                return lang === 'sv'
                    ? `Hard Mode: Plats ${i + 1} måste vara ${lastGuess[i]}`
                    : `Hard Mode: Position ${i + 1} must be ${lastGuess[i]}`;
            }
        }
        for (let i = 0; i < WORD_LEN; i++) {
            if (lastEval[i] === 'present' && !guess.includes(lastGuess[i] as string)) {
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
                // The day the word belongs to, which midnight may have passed
                date: dailyMap[lang]?.date ?? localDateKey(),
                target: targetWord,
                guesses: [...guesses],
                status
            };
            // The other language may have been played in another tab
            Object.assign(dailyMap, loadLangDailyMap());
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
            messageEl?.scrollIntoView({ block: 'nearest' });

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
        showTodaysWord();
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

        if (rawKey === 'Backspace') {
            if (currentGuess.length > 0) {
                currentGuess = currentGuess.slice(0, -1);
                showMessage('');
                renderBoard();
            }
            return true;
        }

        if (rawKey === 'Enter') {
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
        focusKeyboard();
    });

    arenaEl?.addEventListener('click', e => {
        activateWordle();
        if (!(e.target as HTMLElement).closest('button')) focusKeyboard();
    });

    keysEl?.addEventListener('click', e => {
        const key = (e.target as HTMLElement).closest<HTMLElement>('[data-key]')?.dataset['key'];
        if (!key) return;
        activateWordle();
        processKey(key);
    });

    loadDailyState();
    refreshPb();
    syncKeyboardBanner();
    renderBoard();

    return {
        activate: (): void => {
            activateWordle();
            focusKeyboard();
        },
        isActive: (): boolean => isKeyboardActive && status === 'playing',
        handleKey: (key: string): boolean => processKey(key),
        stop: (): void => {
            isKeyboardActive = false;
            syncKeyboardBanner();
        }
    };
}
