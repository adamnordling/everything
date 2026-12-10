import { req } from '../../core/dom';
import './dnsLookup.css';
import template from './dnsLookupView.html?raw';
import { mountHealth } from './health';
import { mountLookup } from './lookup';
import { mountRace } from './race';

const TABS = ['lookup', 'health', 'race'] as const;
type Tab = (typeof TABS)[number];

export function initDnsLookup(stage: HTMLElement): void {
    stage.innerHTML = template;

    const tabs = stage.querySelectorAll<HTMLButtonElement>('#dl-tabs button');
    const pane = (t: Tab): HTMLElement => req(`[data-pane="${t}"]`, stage);

    const showTab = (tab: Tab): void => {
        tabs.forEach(b => b.classList.toggle('active', b.dataset['tab'] === tab));
        for (const t of TABS) pane(t).hidden = t !== tab;
    };

    const health = mountHealth(pane('health'));
    mountLookup(pane('lookup'), domain => {
        showTab('health');
        health.run(domain);
    });
    mountRace(pane('race'));

    tabs.forEach(b => {
        b.addEventListener('click', () => {
            const tab = TABS.find(t => t === b.dataset['tab']);
            if (tab) showTab(tab);
        });
    });
}
