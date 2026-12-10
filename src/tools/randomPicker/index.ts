import { req } from '../../core/dom';
import { mountCards } from './cards';
import { mountCoin } from './coin';
import { mountDice } from './dice';
import { mountLists } from './lists';
import { mountNumbers } from './numbers';
import { mountOracle } from './oracle';
import './randomPicker.css';
import { soundState } from './sound';
import template from './randomPickerView.html?raw';
import { mountWheel } from './wheel';

const PREFS_KEY = 'everything:random-picker:v1';
const TABS = ['dice', 'wheel', 'coin', 'numbers', 'lists', 'cards', 'oracle'] as const;
type Tab = (typeof TABS)[number];

const MOUNTS: Record<Tab, (host: HTMLElement) => void> = {
    dice: mountDice,
    wheel: mountWheel,
    coin: mountCoin,
    numbers: mountNumbers,
    lists: mountLists,
    cards: mountCards,
    oracle: mountOracle
};

function loadPrefs(): { tab: Tab } {
    try {
        const r: unknown = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null');
        const o = typeof r === 'object' && r !== null ? (r as Record<string, unknown>) : {};
        return { tab: TABS.find(t => t === o['tab']) ?? 'dice' };
    } catch {
        return { tab: 'dice' };
    }
}

let isInitialized = false;

export function initRandomPicker(): void {
    const stage = document.getElementById('view-tool-random-picker');
    if (!stage || isInitialized) return;
    isInitialized = true;
    if (!stage.hasChildNodes()) stage.innerHTML = template;

    const prefs = loadPrefs();
    const save = (): void => {
        try {
            localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
        } catch {
            // Storage unavailable.
        }
    };

    const tabs = stage.querySelectorAll<HTMLButtonElement>('#rp-tabs button');
    const mute = req('#rp-mute', stage);
    const mounted = new Set<Tab>();

    const showTab = (tab: Tab): void => {
        prefs.tab = tab;
        tabs.forEach(b => b.classList.toggle('active', b.dataset['tab'] === tab));
        for (const t of TABS) {
            const pane = req(`[data-pane="${t}"]`, stage);
            pane.hidden = t !== tab;
        }
        if (!mounted.has(tab)) {
            mounted.add(tab);
            MOUNTS[tab](req(`[data-pane="${tab}"]`, stage));
        }
        save();
    };

    const renderMute = (): void => {
        mute.classList.toggle('is-muted', soundState.muted);
        const wave = soundState.muted
            ? '<line x1="22" y1="9" x2="16" y2="15"></line><line x1="16" y1="9" x2="22" y2="15"></line>'
            : '<path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"></path>';
        mute.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>${wave}</svg> ${soundState.muted ? 'Sound off' : 'Sound on'}`;
        mute.setAttribute('aria-pressed', String(soundState.muted));
    };
    mute.addEventListener('click', () => {
        soundState.muted = !soundState.muted;
        renderMute();
    });

    tabs.forEach(b => {
        b.addEventListener('click', () => {
            showTab(TABS.find(t => t === b.dataset['tab']) ?? 'dice');
        });
    });
    renderMute();
    showTab(prefs.tab);
}
