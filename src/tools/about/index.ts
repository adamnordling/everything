import { createSectionRail } from '../../core/sectionRail';
import './about.css';

/** The page is static markup in index.html, so crawlers can read it; only its CSS and rail load on demand. */
export function initAbout(panel: HTMLElement): void {
    const hero = panel.querySelector<HTMLElement>('.ab-hero');
    const groups = [...panel.querySelectorAll<HTMLElement>('.ab-group')].map(target => ({
        label: target.textContent.trim(),
        target
    }));
    createSectionRail(panel, 'About')(hero ? [{ label: 'About', target: hero }, ...groups] : groups);
}
