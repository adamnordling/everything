import { readRecord, writeJson } from '../../core/storage';
import { FLASHCARD_DECKS } from './flashcardsData';
import { confetti } from './confetti';
import { syncDecks, today, without } from './dailyProgress';
import { DECK_PATH } from './deckPath';
import type { FlashcardDeck, FlashcardItem, FlashcardProgressState } from './types';
import { renderVisual } from './visuals/index';
import { createSandbox } from './vim/sandbox';
import template from './codingFlashcardsView.html?raw';
import './codingFlashcards.css';
import { escapeHtml, keepFocus } from '../../core/dom';
import { isSpaceOnButton } from '../../core/focus';
import { shuffle } from '../../core/rng';
const STORAGE_KEY = 'everything:coding-flashcards:v1';

export function initCodingFlashcards(stage: HTMLElement): void {
    stage.innerHTML = template;

    let state: FlashcardProgressState = {
        activeDeckId: (FLASHCARD_DECKS[0] as FlashcardDeck).id,
        doneIds: [],
        completedOn: {}
    };

    const parsed = readRecord(STORAGE_KEY) as Partial<FlashcardProgressState & { masteredIds?: string[] }>;
    if (Object.keys(parsed).length) {
        const rawIds = Array.isArray(parsed.doneIds)
            ? parsed.doneIds
            : Array.isArray(parsed.masteredIds)
              ? parsed.masteredIds
              : [];
        state = {
            activeDeckId:
                typeof parsed.activeDeckId === 'string' && FLASHCARD_DECKS.some(d => d.id === parsed.activeDeckId)
                    ? parsed.activeDeckId
                    : (FLASHCARD_DECKS[0] as FlashcardDeck).id,
            doneIds: rawIds,
            completedOn: { ...parsed.completedOn }
        };
    }

    const persist = (): void => {
        writeJson(STORAGE_KEY, state);
    };

    // DOM refs
    const globalStatsEl = document.getElementById('cf-global-stats');
    const deckTreeEl = document.getElementById('cf-deck-tree');
    const activeTitleEl = document.getElementById('cf-active-title');
    const activeSubEl = document.getElementById('cf-active-subtitle');
    const deckProgressBadge = document.getElementById('cf-deck-progress-badge');
    const deckProgressBar = document.getElementById('cf-deck-progress-bar');
    const topicStripEl = document.getElementById('cf-topic-strip');

    const shuffleBtn = document.getElementById('cf-shuffle-btn');
    const resetDeckBtn = document.getElementById('cf-reset-deck-btn');

    const drillStageEl = document.getElementById('cf-drill-stage');

    const cardSurface = document.getElementById('cf-card-surface');
    const cardTopicEl = document.getElementById('cf-card-topic');
    const cardCounterEl = document.getElementById('cf-card-counter');
    const cardQuestionEl = document.getElementById('cf-card-question');
    const cardVisualEl = document.getElementById('cf-card-visual');
    const cardHintEl = document.getElementById('cf-card-hint');
    const cardAnswerBox = document.getElementById('cf-card-answer-box');
    const cardAnswerEl = document.getElementById('cf-card-answer');
    const flipPromptEl = document.getElementById('cf-flip-prompt');
    const deckDoneBanner = document.getElementById('cf-deck-done-banner');

    const prevBtn = document.getElementById('cf-prev-btn');
    const nextBtn = document.getElementById('cf-next-btn');

    let selectedTopic = 'all';
    /** The deck finished just now, so its tile can celebrate once. */
    let celebrating: string | null = null;
    let currentCardIdx = 0;
    let isFlipped = false;
    let shuffledOrder: string[] | null = null;

    const sandbox = drillStageEl
        ? createSandbox(drillStageEl, {
              reveal: flipCurrentCard,
              next: () => {
                  advanceCard(1);
              },
              prev: () => {
                  advanceCard(-1);
              },
              solved: cardId => {
                  isFlipped = true;
                  markCardDone(cardId);
                  renderSidebar();
                  renderStage();
              }
          })
        : null;

    function getActiveDeck(): FlashcardDeck {
        return FLASHCARD_DECKS.find(d => d.id === state.activeDeckId) ?? (FLASHCARD_DECKS[0] as FlashcardDeck);
    }

    function getFilteredCards(): FlashcardItem[] {
        const deck = getActiveDeck();
        let cards = deck.cards.filter(card => selectedTopic === 'all' || card.topic === selectedTopic);

        if (shuffledOrder) {
            const orderMap = new Map<string, number>();
            shuffledOrder.forEach((id, i) => orderMap.set(id, i));
            cards = [...cards].sort((a, b) => (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999));
        }

        return cards;
    }

    /** Starts finished decks over on a new day, and celebrates one that has just been finished. */
    function syncProgress(celebrate: boolean): void {
        const { finished, changed } = syncDecks(state, FLASHCARD_DECKS, today());
        if (changed) persist();
        const id = finished[0];
        if (!celebrate || !id) return;
        celebrating = id;
        const all = FLASHCARD_DECKS.every(deck => state.completedOn[deck.id]);
        confetti(all ? 300 : 110);
    }

    function markCardDone(cardId: string): void {
        if (!state.doneIds.includes(cardId)) {
            state.doneIds.push(cardId);
            persist();
            syncProgress(true);
        }
    }

    function renderSidebar(): void {
        const doneSet = new Set(state.doneIds);
        const totalCards = FLASHCARD_DECKS.reduce((sum, d) => sum + d.cards.length, 0);
        const totalDone = FLASHCARD_DECKS.reduce((sum, d) => sum + d.cards.filter(c => doneSet.has(c.id)).length, 0);

        if (globalStatsEl) {
            globalStatsEl.textContent = `${totalDone} / ${totalCards} Done`;
            globalStatsEl.classList.toggle('is-complete', totalDone === totalCards && totalCards > 0);
        }

        if (!deckTreeEl) return;
        deckTreeEl.innerHTML = '';
        let nextMarked = false;

        DECK_PATH.forEach((step, i) => {
            const deck = FLASHCARD_DECKS.find(d => d.id === step.id);
            if (!deck) return;
            const doneCount = deck.cards.filter(c => doneSet.has(c.id)).length;
            const isDone = doneCount === deck.cards.length && deck.cards.length > 0;
            // The first unfinished deck in the path is the suggested one
            const isNext = !isDone && !nextMarked;
            nextMarked ||= isNext;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.dataset['key'] = deck.id;
            btn.title = deck.title;
            btn.className = 'cf-deck-btn';
            btn.classList.toggle('active', deck.id === state.activeDeckId);
            btn.classList.toggle('is-complete', isDone);
            btn.classList.toggle('is-next', isNext);
            btn.classList.toggle('just-done', deck.id === celebrating);
            btn.setAttribute('aria-pressed', String(deck.id === state.activeDeckId));
            // Spreads the path around the colour wheel
            btn.style.setProperty('--hue', String(Math.round((i * 360) / DECK_PATH.length)));
            btn.style.setProperty('--progress', `${deck.cards.length ? (doneCount / deck.cards.length) * 100 : 0}%`);
            btn.innerHTML = `
                <span class="cf-deck-name">${i + 1}. ${escapeHtml(step.name)}</span>
                <span class="cf-deck-count">${isDone ? '✓ Done' : `${doneCount}/${deck.cards.length}`}</span>
            `;
            btn.addEventListener('click', () => {
                state.activeDeckId = deck.id;
                selectedTopic = 'all';
                currentCardIdx = 0;
                isFlipped = false;
                shuffledOrder = null;
                persist();
                keepFocus(deckTreeEl, renderAll);
            });
            deckTreeEl.appendChild(btn);
        });
        celebrating = null;
    }

    function renderTopics(): void {
        if (!topicStripEl) return;
        const deck = getActiveDeck();
        const topics = Array.from(new Set(deck.cards.map(c => c.topic)));

        topicStripEl.innerHTML = '';
        ['all', ...topics].forEach(topic => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.dataset['key'] = topic;
            btn.className = `hotkey-cat-btn ${selectedTopic === topic ? 'active' : ''}`;
            btn.textContent = topic === 'all' ? `All (${deck.cards.length})` : topic;
            btn.addEventListener('click', () => {
                // The selected topic doubles as the toggle for the collapsed list
                if (topic === selectedTopic) {
                    topicStripEl.classList.toggle('is-open');
                    return;
                }
                topicStripEl.classList.remove('is-open');
                selectedTopic = topic;
                currentCardIdx = 0;
                isFlipped = false;
                keepFocus(topicStripEl, renderStage);
            });
            topicStripEl.appendChild(btn);
        });
    }

    function renderStage(): void {
        const deck = getActiveDeck();
        const doneSet = new Set(state.doneIds);
        const deckDone = deck.cards.filter(c => doneSet.has(c.id)).length;
        const isDeckComplete = deckDone === deck.cards.length && deck.cards.length > 0;
        const pct = deck.cards.length > 0 ? Math.round((deckDone / deck.cards.length) * 100) : 0;

        if (activeTitleEl) activeTitleEl.textContent = deck.title;
        if (activeSubEl) activeSubEl.textContent = deck.subtitle;
        if (deckProgressBadge) {
            deckProgressBadge.textContent = isDeckComplete
                ? `✓ ${deckDone} / ${deck.cards.length} Done`
                : `${deckDone} / ${deck.cards.length}`;
            deckProgressBadge.classList.toggle('is-complete', isDeckComplete);
        }
        if (deckProgressBar) {
            deckProgressBar.style.width = `${pct}%`;
            deckProgressBar.classList.toggle('is-complete', isDeckComplete);
        }
        if (deckDoneBanner) {
            deckDoneBanner.style.display = isDeckComplete ? 'inline-flex' : 'none';
        }
        if (shuffleBtn) {
            shuffleBtn.textContent = shuffledOrder ? 'Unshuffle' : 'Shuffle';
            shuffleBtn.classList.toggle('highlight', shuffledOrder !== null);
        }

        renderTopics();

        const cards = getFilteredCards();

        if (cards.length === 0) {
            sandbox?.load(null);
            cardSurface?.classList.remove('flipped', 'hide-visual-unflipped');
            if (cardTopicEl) cardTopicEl.textContent = 'Empty';
            if (cardCounterEl) cardCounterEl.textContent = '0 / 0';
            if (cardQuestionEl) cardQuestionEl.textContent = 'No flashcards match your filter.';
            if (cardVisualEl) cardVisualEl.innerHTML = '';
            if (cardHintEl) cardHintEl.style.display = 'none';
            if (cardAnswerBox) cardAnswerBox.style.display = 'none';
            if (flipPromptEl) flipPromptEl.textContent = '';
            return;
        }

        if (currentCardIdx >= cards.length) currentCardIdx = 0;
        if (currentCardIdx < 0) currentCardIdx = cards.length - 1;

        const card = cards[currentCardIdx] as FlashcardItem;
        const isCardDone = doneSet.has(card.id);
        sandbox?.load(deck.id, card.id, isFlipped);

        cardSurface?.classList.toggle('flipped', isFlipped);
        cardSurface?.classList.toggle('hide-visual-unflipped', !card.isHotkey);
        if (!isFlipped && cardSurface) {
            cardSurface.getBoundingClientRect();
        }

        if (cardTopicEl) {
            cardTopicEl.textContent = isCardDone ? `${card.topic} · ✓` : card.topic;
            cardTopicEl.classList.toggle('is-complete', isCardDone);
        }
        if (cardCounterEl) cardCounterEl.textContent = `${currentCardIdx + 1} / ${cards.length}`;
        if (cardQuestionEl) cardQuestionEl.textContent = card.prompt;
        if (cardVisualEl) cardVisualEl.innerHTML = renderVisual(card.visual);

        if (cardHintEl) {
            if (card.hint) {
                cardHintEl.textContent = `Hint: ${card.hint}`;
                cardHintEl.style.display = 'block';
            } else {
                cardHintEl.style.display = 'none';
            }
        }

        if (cardAnswerBox) cardAnswerBox.style.display = 'flex';
        if (cardAnswerEl) {
            cardAnswerEl.textContent = card.answer;
            cardAnswerEl.classList.toggle('is-hotkey', Boolean(card.isHotkey));
        }
        if (flipPromptEl) {
            flipPromptEl.textContent = isFlipped
                ? 'Alt+N or → for next card'
                : 'Click card, Space or Alt+R to reveal · Alt+N / Alt+P or → / ← to navigate';
        }
    }

    function flipCurrentCard(): void {
        const cards = getFilteredCards();
        if (cards.length === 0) return;
        isFlipped = !isFlipped;
        if (isFlipped) {
            markCardDone((cards[currentCardIdx] as FlashcardItem).id);
            renderSidebar();
        }
        renderStage();
    }

    function advanceCard(delta: number): void {
        const cards = getFilteredCards();
        if (cards.length === 0) return;
        currentCardIdx = (currentCardIdx + delta + cards.length) % cards.length;
        isFlipped = false;
        renderStage();
    }

    function renderAll(): void {
        renderSidebar();
        renderStage();
    }

    cardSurface?.addEventListener('click', flipCurrentCard);

    prevBtn?.addEventListener('click', () => {
        advanceCard(-1);
    });

    nextBtn?.addEventListener('click', () => {
        advanceCard(1);
    });

    // Toggle Shuffle / Unshuffle
    shuffleBtn?.addEventListener('click', () => {
        if (shuffledOrder) {
            shuffledOrder = null;
        } else {
            shuffledOrder = shuffle(getActiveDeck().cards.map(c => c.id));
        }
        currentCardIdx = 0;
        isFlipped = false;
        renderStage();
    });

    resetDeckBtn?.addEventListener('click', () => {
        const deck = getActiveDeck();
        const deckIds = new Set(deck.cards.map(c => c.id));
        state.doneIds = state.doneIds.filter(id => !deckIds.has(id));
        state.completedOn = without(state.completedOn, deck.id);
        currentCardIdx = 0;
        isFlipped = false;
        persist();
        renderAll();
    });

    // Keyboard shortcuts when Flashcards view is active
    window.addEventListener('keydown', (e: KeyboardEvent) => {
        if (stage.style.display === 'none') return;
        if (
            e.target instanceof HTMLInputElement ||
            e.target instanceof HTMLTextAreaElement ||
            e.target instanceof HTMLSelectElement
        ) {
            return;
        }
        if (e.ctrlKey || e.metaKey) return;

        // The same card keys as inside the Vim practice box
        if (e.altKey) {
            // Alt+Left is the browser's Back, so only these three are taken
            if (e.code === 'KeyR') flipCurrentCard();
            else if (e.code === 'KeyN') advanceCard(1);
            else if (e.code === 'KeyP') advanceCard(-1);
            else return;
            e.preventDefault();
            return;
        }

        if (isSpaceOnButton(e)) return;
        if (e.code === 'Space') {
            e.preventDefault();
            flipCurrentCard();
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            advanceCard(1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            advanceCard(-1);
        }
    });

    // A tab left open overnight catches up when it is looked at again
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible') return;
        syncProgress(false);
        renderAll();
    });

    syncProgress(false);
    renderAll();
}
