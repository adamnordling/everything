import { readRecord, writeJson } from '../../core/storage';
import { req } from '../../core/dom';
import { mountCards } from './cards';
import { mountCoin } from './coin';
import { mountDice } from './dice';
import { mountLists } from './lists';
import { mountNumbers } from './numbers';
import { mountOracle } from './oracle';
import './randomPicker.css';
import { initStrip } from '../../core/scrollStrip';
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
    const o = readRecord(PREFS_KEY);
    return { tab: TABS.find(t => t === o['tab']) ?? 'dice' };
}

export function initRandomPicker(stage: HTMLElement): void {
    stage.innerHTML = template;

    const prefs = loadPrefs();
    const save = (): void => {
        writeJson(PREFS_KEY, prefs);
    };

    const tabs = stage.querySelectorAll<HTMLButtonElement>('#rp-tabs button');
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
        stage.querySelector('#rp-tabs .active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        save();
    };

    tabs.forEach(b => {
        b.addEventListener('click', () => {
            showTab(TABS.find(t => t === b.dataset['tab']) ?? 'dice');
        });
    });
    initStrip(req('#rp-tabs', stage));
    showTab(prefs.tab);
}
