import { req } from '../../core/dom';
import { mountCards } from './cards';
import { mountCoin } from './coin';
import { mountDice } from './dice';
import { mountLists } from './lists';
import { mountNumbers } from './numbers';
import { mountOracle } from './oracle';
import './randomizer.css';
import { soundState } from './sound';
import template from './randomizerView.html?raw';
import { mountWheel } from './wheel';

const PREFS_KEY = 'everything_random_v1';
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

function loadPrefs(): { tab: Tab; muted: boolean } {
    try {
        const r: unknown = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null');
        const o = typeof r === 'object' && r !== null ? (r as Record<string, unknown>) : {};
        return { tab: TABS.find(t => t === o['tab']) ?? 'dice', muted: o['muted'] === true };
    } catch {
        return { tab: 'dice', muted: false };
    }
}

let isInitialized = false;

export function initRandomizer(): void {
    const stage = document.getElementById('view-tool-random');
    if (!stage || isInitialized) return;
    isInitialized = true;
    if (!stage.hasChildNodes()) stage.innerHTML = template;

    const prefs = loadPrefs();
    soundState.muted = prefs.muted;
    const save = (): void => {
        try {
            localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
        } catch {
            // Storage unavailable.
        }
    };

    const tabs = stage.querySelectorAll<HTMLButtonElement>('#rd-tabs button');
    const mute = req('#rd-mute', stage);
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
        mute.textContent = soundState.muted ? '🔇 Sound off' : '🔊 Sound on';
        mute.setAttribute('aria-pressed', String(soundState.muted));
    };
    mute.addEventListener('click', () => {
        soundState.muted = !soundState.muted;
        prefs.muted = soundState.muted;
        renderMute();
        save();
    });

    tabs.forEach(b => b.addEventListener('click', () => showTab(TABS.find(t => t === b.dataset['tab']) ?? 'dice')));
    renderMute();
    showTab(prefs.tab);
}
