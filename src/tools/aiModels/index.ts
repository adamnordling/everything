import { req } from '../../core/dom';
import { readJson, writeJson } from '../../core/storage';
import { mountBoard } from './board';
import { mountCompare } from './compare';
import { mountCost } from './cost';
import { loadModels, type Dataset } from './data';
import { mountFree } from './free';
import { ago, categoriesFor } from './insights';
import { mountFresh } from './fresh';
import { node, type Hub, type Tab } from './ui';
import './aiModels.css';
import template from './aiModelsView.html?raw';

const PINS_KEY = 'everything:ai-models:pins:v1';
const MAX_PINS = 4;
const TABS: Tab[] = ['board', 'new', 'cost', 'free', 'compare'];

interface Pane {
    refresh: () => void;
}

export function initAiModels(stage: HTMLElement): void {
    stage.innerHTML = template;

    const status = req('#am-status', stage);
    const refreshButton = req<HTMLButtonElement>('#am-refresh', stage);
    const compareTab = req('#am-tabs [data-tab="compare"]', stage);
    const pane = (tab: Tab): HTMLElement => req(`[data-pane="${tab}"]`, stage);

    let active: Tab = 'board';
    let panes: Partial<Record<Tab, Pane>> = {};
    let pins = ((): string[] => {
        const saved = readJson(PINS_KEY);
        return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
    })();

    function showTab(tab: Tab): void {
        active = tab;
        stage.querySelectorAll<HTMLButtonElement>('#am-tabs button').forEach(b => {
            b.classList.toggle('active', b.dataset['tab'] === tab);
        });
        for (const t of TABS) pane(t).hidden = t !== tab;
        panes[tab]?.refresh();
    }

    stage.querySelectorAll<HTMLButtonElement>('#am-tabs button').forEach(b => {
        b.addEventListener('click', () => {
            const tab = TABS.find(t => t === b.dataset['tab']);
            if (tab) showTab(tab);
        });
    });

    function mount(data: Dataset): void {
        const all = data.models;
        const list = all.filter(m => !m.duplicate);
        // A pin for a model that is gone is dropped
        pins = pins.filter(id => all.some(m => m.id === id));

        const updateCount = (): void => {
            compareTab.textContent = pins.length > 0 ? `Compare (${String(pins.length)})` : 'Compare';
        };
        updateCount();

        const hub: Hub = {
            all,
            list,
            categories: categoriesFor(list),
            pins,
            show: (tab, preset) => {
                if (preset) board.apply(preset);
                showTab(tab);
            },
            togglePin: id => {
                const at = pins.indexOf(id);
                if (at >= 0) pins.splice(at, 1);
                else pins.push(id);
                // The oldest pin makes room for a new one
                while (pins.length > MAX_PINS) pins.shift();
                writeJson(PINS_KEY, pins);
                updateCount();
            }
        };

        for (const t of TABS) pane(t).replaceChildren();
        const board = mountBoard(pane('board'), hub);
        panes = {
            board,
            new: mountFresh(pane('new'), hub),
            cost: mountCost(pane('cost'), hub),
            free: mountFree(pane('free'), hub),
            compare: mountCompare(pane('compare'), hub, updateCount)
        };

        status.textContent = `${String(list.length)} models · ${data.stale ? 'offline copy from' : 'updated'} ${ago(data.savedAt)}`;
        showTab(active);
    }

    function failed(message: string): void {
        status.textContent = '';
        for (const t of TABS) pane(t).replaceChildren();
        pane('board').append(node('p', 'am-empty', message, ' Check your connection and press Refresh.'));
        showTab('board');
    }

    async function start(force: boolean): Promise<void> {
        refreshButton.disabled = true;
        status.textContent = 'Loading models…';
        try {
            mount(await loadModels(force));
        } catch {
            failed('The model list could not be loaded.');
        } finally {
            refreshButton.disabled = false;
        }
    }

    refreshButton.addEventListener('click', () => {
        void start(true);
    });
    void start(false);
}
