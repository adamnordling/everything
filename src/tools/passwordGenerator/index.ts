import { req } from '../../core/dom';
import { mountJwt } from './jwt';
import { mountKeys } from './keys';
import { mountPasswords } from './passwords';
import { mountTotp } from './totp';
import './passwordGenerator.css';
import template from './passwordGeneratorView.html?raw';

const TABS = ['jwt', 'totp', 'passwords', 'keys'] as const;
type Tab = (typeof TABS)[number];

const MOUNTS: Record<Tab, (host: HTMLElement) => void> = {
    jwt: mountJwt,
    totp: mountTotp,
    passwords: mountPasswords,
    keys: mountKeys
};

let isInitialized = false;

export function initPasswordGenerator(): void {
    const stage = document.getElementById('view-tool-password-generator');
    if (!stage || isInitialized) return;
    isInitialized = true;
    if (!stage.hasChildNodes()) stage.innerHTML = template;

    const tabs = stage.querySelectorAll<HTMLButtonElement>('#pg-tabs button');
    const mounted = new Set<Tab>();

    const showTab = (tab: Tab): void => {
        tabs.forEach(b => b.classList.toggle('active', b.dataset['tab'] === tab));
        for (const t of TABS) req(`[data-pane="${t}"]`, stage).hidden = t !== tab;
        if (!mounted.has(tab)) {
            mounted.add(tab);
            MOUNTS[tab](req(`[data-pane="${tab}"]`, stage));
        }
    };

    tabs.forEach(b => {
        b.addEventListener('click', () => {
            const tab = TABS.find(t => t === b.dataset['tab']);
            if (tab) showTab(tab);
        });
    });
    showTab('jwt');
}
